import { randomUUID } from 'crypto';
import {
  Body,
  Controller,
  Get,
  Inject,
  NotFoundException,
  Param,
  Post,
  Req,
  Res,
  UseFilters,
  UseGuards,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  IsBoolean,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import { Request, Response } from 'express';
import { JwtPayload } from '../../auth/auth.types';
import { LIVE_SESSION_CLOCK, LiveSessionClock } from '../application/live-session-clock';
import { LiveSessionActor } from '../application/live-session-actor';
import { ParticipantCredentialService } from '../application/participant-credential.service';
import { eligibleParticipantsOf } from '../application/start-top5.use-case';
import { SubmitGameplayCommand } from '../application/submit-gameplay-command.use-case';
import {
  VOICE_MIMIC_CLIP_MAX_BYTES,
  VoiceMimicClipStore,
} from '../application/voice-mimic-clip.store';
import {
  settleHeadToHead,
  VoiceMimicJudgeService,
  VoiceMimicJudgeUnavailableError,
} from '../application/voice-mimic-judge.service';
import {
  CLOSEST_MODE_KEY,
  ClosestRuntimeItem,
  closestAnswerAction,
  VoiceMimicJudgeSource,
} from '../domain/closest-gameplay.plugin';
import {
  GAMEPLAY_RUNTIME_REPOSITORY,
  GameplayRuntimeRepository,
} from '../domain/gameplay-runtime.repository';
import {
  LIVE_GAME_SESSION_REPOSITORY,
  LiveGameSessionRepository,
} from '../domain/live-game-session.repository';
import {
  GameplayRuntimeNotFoundError,
  LiveSessionDomainError,
  LiveSessionForbiddenError,
  LiveSessionNotFoundError,
} from '../domain/live-session.errors';
import {
  assertTeamActionAuthorized,
  assignmentFor,
  parseTeamActionAssignments,
} from '../domain/team-action-assignment';
import { LiveSessionHttpExceptionFilter } from './live-session-http-exception.filter';
import {
  CurrentLiveParticipant,
  ParticipantCredentialGuard,
} from './participant-auth';

const SKIP_COMMENT_AR = 'ما سجّل محاولة هالمرة!';
const STALE_RETRY_CODES = new Set([
  'STALE_REVISION',
  'STALE_RUNTIME_REVISION',
  'CONCURRENT_UPDATE',
]);

export class SubmitVoiceMimicDto {
  @IsOptional()
  @IsString()
  roundId?: string;

  @IsOptional()
  @IsString()
  audioBase64?: string;

  @IsOptional()
  @IsString()
  mimeType?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  durationMs?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  assignmentSequence?: number;

  @IsOptional()
  @IsBoolean()
  skip?: boolean;
}

function extractReferenceAudioUrl(media: unknown): string | null {
  if (!media || typeof media !== 'object') return null;
  const candidate = media as {
    type?: unknown;
    assets?: Array<{ url?: unknown }>;
  };
  if (candidate.type !== 'audio') return null;
  const url = candidate.assets?.[0]?.url;
  return typeof url === 'string' && url.trim() ? url.trim() : null;
}

function extractPromptAr(prompt: unknown): string | undefined {
  if (typeof prompt === 'string') return prompt.trim() || undefined;
  if (prompt && typeof prompt === 'object' && 'ar' in prompt) {
    const ar = (prompt as { ar?: unknown }).ar;
    if (typeof ar === 'string' && ar.trim()) return ar.trim();
  }
  return undefined;
}

function parseBase64Audio(
  rawBase64: string,
  declaredMimeType?: string,
): { buffer: Buffer; mimeType: string } {
  const trimmed = rawBase64.trim();
  let mimeFromUri: string | undefined;
  let payload = trimmed;

  const dataUriMatch = /^data:([^;,\s]+(?:;[^;,\s]+)*);base64,(.*)$/i.exec(
    trimmed,
  );
  if (dataUriMatch) {
    mimeFromUri = dataUriMatch[1];
    payload = dataUriMatch[2].trim();
  }

  // Fast upper-bound rejection before allocating a huge buffer.
  const estimatedBytes = Math.ceil((payload.length * 3) / 4);
  if (estimatedBytes > VOICE_MIMIC_CLIP_MAX_BYTES + 4) {
    throw new LiveSessionDomainError(
      'VOICE_MIMIC_AUDIO_TOO_LARGE',
      `Audio recording exceeds the ${VOICE_MIMIC_CLIP_MAX_BYTES} byte limit`,
    );
  }

  const buffer = Buffer.from(payload, 'base64');
  if (buffer.length > VOICE_MIMIC_CLIP_MAX_BYTES) {
    throw new LiveSessionDomainError(
      'VOICE_MIMIC_AUDIO_TOO_LARGE',
      `Audio recording exceeds the ${VOICE_MIMIC_CLIP_MAX_BYTES} byte limit`,
    );
  }

  const rawMime = (declaredMimeType ?? mimeFromUri ?? 'audio/webm').trim();
  const mimeType = rawMime.toLowerCase().startsWith('audio/')
    ? rawMime
    : 'audio/webm';
  return { buffer, mimeType };
}

@ApiTags('live-closest-voice-mimic')
@ApiBearerAuth()
@UseFilters(LiveSessionHttpExceptionFilter)
@Controller('live-game-sessions/:sessionId/closest')
export class ClosestVoiceMimicController {
  constructor(
    @Inject(GAMEPLAY_RUNTIME_REPOSITORY)
    private readonly runtimes: GameplayRuntimeRepository,
    @Inject(LIVE_GAME_SESSION_REPOSITORY)
    private readonly sessions: LiveGameSessionRepository,
    @Inject(LIVE_SESSION_CLOCK)
    private readonly clock: LiveSessionClock,
    private readonly judge: VoiceMimicJudgeService,
    private readonly clips: VoiceMimicClipStore,
    private readonly submitCommand: SubmitGameplayCommand,
    private readonly participantCredentials: ParticipantCredentialService,
    private readonly jwt: JwtService,
  ) {}

  @UseGuards(ParticipantCredentialGuard)
  @Post('voice-mimic')
  async submitVoiceMimic(
    @Param('sessionId') sessionId: string,
    @Body() body: SubmitVoiceMimicDto,
    @CurrentLiveParticipant()
    participant: { actor: LiveSessionActor },
  ) {
    if (
      participant.actor.kind !== 'participant' ||
      participant.actor.sessionId !== sessionId
    ) {
      throw new LiveSessionForbiddenError();
    }

    const session = await this.sessions.findById(sessionId);
    if (!session) throw new LiveSessionNotFoundError(sessionId);
    const runtime = await this.runtimes.findBySessionId(sessionId);
    if (!runtime) throw new GameplayRuntimeNotFoundError(sessionId);

    const runtimeState = runtime.serialize();
    if (runtimeState.modeKey !== CLOSEST_MODE_KEY) {
      throw new LiveSessionDomainError(
        'VOICE_MIMIC_NOT_ACTIVE',
        'Active challenge is not Closest',
      );
    }

    const activeRound = runtimeState.activeRound;
    if (!activeRound || activeRound.status !== 'active') {
      throw new LiveSessionDomainError(
        'MODE_COMMAND_UNAVAILABLE',
        'No active Closest round is accepting voice-mimic submissions',
      );
    }
    if (body.roundId && body.roundId !== activeRound.id) {
      throw new LiveSessionDomainError(
        'GAMEPLAY_ROUND_MISMATCH',
        'The gameplay command targets a stale round',
      );
    }

    const modeState = runtimeState.runtimeState;
    if (modeState.phase !== 'collecting') {
      throw new LiveSessionDomainError(
        'MODE_COMMAND_UNAVAILABLE',
        'This Closest item is not accepting answers',
      );
    }

    const items = JSON.parse(
      String(modeState.itemsJson ?? '[]'),
    ) as ClosestRuntimeItem[];
    const currentItem = items[Number(modeState.currentItemIndex)];
    if (!currentItem || currentItem.slider?.mode !== 'voice-mimic') {
      throw new LiveSessionDomainError(
        'VOICE_MIMIC_NOT_ACTIVE',
        'The current Closest item is not a voice-mimic item',
      );
    }

    // Pre-validate team action assignment BEFORE spending any AI judge call.
    const teams = JSON.parse(String(modeState.teamIdsJson ?? '[]')) as string[];
    const answers = JSON.parse(
      String(modeState.answersJson ?? '{}'),
    ) as Record<string, number>;
    const assignments = parseTeamActionAssignments(modeState.teamActionJson);
    const participantId = participant.actor.participantId;
    const teamId = teams.find(
      (id) =>
        assignmentFor(assignments, closestAnswerAction(id))?.participantId ===
        participantId,
    );
    if (!teamId) {
      throw new LiveSessionDomainError(
        'CLOSEST_NOT_ASSIGNED_PARTICIPANT',
        'Only the assigned answerer may submit for their team',
      );
    }
    assertTeamActionAuthorized(assignments, {
      action: closestAnswerAction(teamId),
      participantId,
      participants: eligibleParticipantsOf(session.serialize()),
      now: this.clock.now(),
      ...(typeof body.assignmentSequence === 'number'
        ? { sequence: body.assignmentSequence }
        : {}),
    });
    if (answers[teamId] !== undefined) {
      throw new LiveSessionDomainError(
        'CLOSEST_TEAM_ALREADY_SUBMITTED',
        'This team already submitted an estimate',
      );
    }

    const rawAudio = body.audioBase64?.trim() ?? '';
    const isSkip = body.skip === true || !rawAudio;
    const roundId = body.roundId ?? activeRound.id;

    if (isSkip) {
      const snapshot = await this.submitEstimateWithRetry({
        sessionId,
        roundId,
        actor: participant.actor,
        value: 0,
        assignmentSequence: body.assignmentSequence,
        voiceCommentAr: SKIP_COMMENT_AR,
        voiceJudgeSource: 'dsp-fallback',
      });
      return {
        score: 0,
        commentAr: SKIP_COMMENT_AR,
        judgeSource: 'dsp-fallback' as const,
        clipId: null,
        snapshot,
      };
    }

    const decoded = parseBase64Audio(rawAudio, body.mimeType);
    if (decoded.buffer.length === 0) {
      const snapshot = await this.submitEstimateWithRetry({
        sessionId,
        roundId,
        actor: participant.actor,
        value: 0,
        assignmentSequence: body.assignmentSequence,
        voiceCommentAr: SKIP_COMMENT_AR,
        voiceJudgeSource: 'dsp-fallback',
      });
      return {
        score: 0,
        commentAr: SKIP_COMMENT_AR,
        judgeSource: 'dsp-fallback' as const,
        clipId: null,
        snapshot,
      };
    }

    // Stop this team's clock the moment its take is in: judging can take
    // longer than the seconds the team had left.
    await this.executeWithRetry({
      sessionId,
      roundId,
      actor: participant.actor,
      commandType: 'receive-voice-take',
      payload:
        typeof body.assignmentSequence === 'number'
          ? { assignmentSequence: body.assignmentSequence }
          : {},
    });

    // The other team's take, when it is already in and was heard by the
    // model: the two are then compared side by side, while this take is
    // judged, so the head-to-head adds no waiting.
    const rival = this.rivalTake(sessionId, modeState, teams, teamId, answers);
    const referenceAudioUrl = extractReferenceAudioUrl(currentItem.media);
    const clipKind = currentItem.slider.clipKind ?? 'speech';
    const promptAr = extractPromptAr(currentItem.prompt);

    let judged;
    let headToHead: 'first' | 'second' | null = null;
    try {
      [judged, headToHead] = await Promise.all([
        this.judge.judge({
          referenceAudioUrl,
          attemptBuffer: decoded.buffer,
          attemptMimeType: decoded.mimeType,
          clipKind,
          promptAr,
          targetTranscript: currentItem.slider.targetTranscript,
          attemptDurationMs: body.durationMs,
        }),
        rival
          ? this.judge
              .compareTakes({
                referenceAudioUrl,
                first: rival.clip,
                second: { buffer: decoded.buffer, mimeType: decoded.mimeType },
                clipKind,
                promptAr,
              })
              .catch(() => null)
          : Promise.resolve(null),
      ]);
    } catch (error) {
      // Nothing is recorded: the team gets its remaining time back and can
      // send the same take again.
      await this.executeWithRetry({
        sessionId,
        roundId,
        actor: participant.actor,
        commandType: 'release-voice-take',
        payload:
          typeof body.assignmentSequence === 'number'
            ? { assignmentSequence: body.assignmentSequence }
            : {},
      }).catch(() => undefined);
      if (error instanceof VoiceMimicJudgeUnavailableError) {
        throw new LiveSessionDomainError(
          'VOICE_MIMIC_JUDGE_UNAVAILABLE',
          'The voice judge is unavailable right now; send the take again',
        );
      }
      throw error;
    }

    // Each take keeps its own comment; only this take's number moves, and
    // only when the side-by-side listen disagrees with the two scores.
    if (rival && judged.source === 'ai') {
      judged = {
        ...judged,
        score: settleHeadToHead({
          firstScore: rival.score,
          secondScore: judged.score,
          winner: headToHead,
        }),
      };
    }

    const clipId = this.clips.save({
      sessionId,
      teamId,
      buffer: decoded.buffer,
      mimeType: decoded.mimeType,
    });

    const snapshot = await this.submitEstimateWithRetry({
      sessionId,
      roundId,
      actor: participant.actor,
      value: judged.score,
      assignmentSequence: body.assignmentSequence,
      voiceClipId: clipId,
      voiceCommentAr: judged.commentAr,
      voiceJudgeSource: judged.source,
    });

    return {
      score: judged.score,
      commentAr: judged.commentAr,
      judgeSource: judged.source,
      clipId,
      snapshot,
    };
  }

  /** The other team's model-judged take on this item, if it is still held. */
  private rivalTake(
    sessionId: string,
    modeState: Record<string, unknown>,
    teams: string[],
    teamId: string,
    answers: Record<string, number>,
  ): { score: number; clip: { buffer: Buffer; mimeType: string } } | null {
    const rivalTeamId = teams.find((id) => id !== teamId);
    if (!rivalTeamId || typeof answers[rivalTeamId] !== 'number') return null;
    let meta: Record<string, { clipId?: unknown; judgeSource?: unknown }>;
    try {
      meta = JSON.parse(String(modeState.voiceMetaJson ?? '{}'));
    } catch {
      return null;
    }
    const rivalMeta = meta?.[rivalTeamId];
    if (
      rivalMeta?.judgeSource !== 'ai' ||
      typeof rivalMeta.clipId !== 'string'
    ) {
      return null;
    }
    const clip = this.clips.get(sessionId, rivalMeta.clipId);
    return clip ? { score: answers[rivalTeamId], clip } : null;
  }

  @Get('voice-mimic-clips/:clipId')
  async getVoiceMimicClip(
    @Param('sessionId') sessionId: string,
    @Param('clipId') clipId: string,
    @Req() req: Request,
    @Res() res: Response,
  ): Promise<void> {
    await this.assertSessionMemberOrHost(sessionId, req.headers.authorization);

    const clip = this.clips.get(sessionId, clipId);
    if (!clip) {
      throw new NotFoundException('Voice mimic clip not found or expired');
    }

    res.setHeader('Content-Type', clip.mimeType);
    res.setHeader('Content-Length', String(clip.buffer.length));
    res.setHeader('Cache-Control', 'no-store');
    res.send(clip.buffer);
  }

  private async assertSessionMemberOrHost(
    sessionId: string,
    authorizationHeader?: string,
  ): Promise<void> {
    if (!authorizationHeader?.startsWith('Bearer ')) {
      throw new LiveSessionForbiddenError();
    }
    const token = authorizationHeader.slice(7).trim();
    if (!token) {
      throw new LiveSessionForbiddenError();
    }

    try {
      const actor = await this.participantCredentials.authenticate(token);
      if (actor.kind === 'participant' && actor.sessionId === sessionId) {
        return;
      }
    } catch {
      // Fall through to Host JWT verification.
    }

    try {
      const payload = await this.jwt.verifyAsync<JwtPayload>(token);
      const session = await this.sessions.findById(sessionId);
      if (session && session.controllerActorId === payload.sub) {
        return;
      }
    } catch {
      // Invalid or unauthorized JWT.
    }

    throw new LiveSessionForbiddenError();
  }

  private submitEstimateWithRetry(input: {
    sessionId: string;
    roundId: string;
    actor: LiveSessionActor;
    value: number;
    assignmentSequence?: number;
    voiceClipId?: string;
    voiceCommentAr: string;
    voiceJudgeSource: VoiceMimicJudgeSource;
  }) {
    return this.executeWithRetry({
      sessionId: input.sessionId,
      roundId: input.roundId,
      actor: input.actor,
      commandType: 'submit-estimate',
      payload: {
        value: input.value,
        ...(typeof input.assignmentSequence === 'number'
          ? { assignmentSequence: input.assignmentSequence }
          : {}),
        ...(input.voiceClipId ? { voiceClipId: input.voiceClipId } : {}),
        voiceCommentAr: input.voiceCommentAr,
        voiceJudgeSource: input.voiceJudgeSource,
      },
    });
  }

  private async executeWithRetry(input: {
    sessionId: string;
    roundId: string;
    actor: LiveSessionActor;
    commandType: string;
    payload: Record<string, string | number>;
  }) {
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const freshSession = await this.sessions.findById(input.sessionId);
      if (!freshSession) throw new LiveSessionNotFoundError(input.sessionId);
      const freshRuntime = await this.runtimes.findBySessionId(input.sessionId);
      if (!freshRuntime) {
        throw new GameplayRuntimeNotFoundError(input.sessionId);
      }

      try {
        return await this.submitCommand.execute({
          sessionId: input.sessionId,
          roundId: input.roundId,
          actor: input.actor,
          commandId: randomUUID(),
          expectedSessionRevision: freshSession.revision,
          expectedRuntimeRevision: freshRuntime.revision,
          commandType: input.commandType,
          payload: input.payload,
        });
      } catch (error) {
        if (
          attempt === 0 &&
          error instanceof LiveSessionDomainError &&
          STALE_RETRY_CODES.has(error.code)
        ) {
          continue;
        }
        throw error;
      }
    }
    throw new LiveSessionDomainError(
      'CONCURRENT_UPDATE',
      'Unable to commit voice-mimic command due to concurrent update',
    );
  }
}
