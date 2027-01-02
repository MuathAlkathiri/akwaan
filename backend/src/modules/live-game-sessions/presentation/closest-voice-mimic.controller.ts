import { randomUUID } from 'crypto';
import {
  Body,
  Controller,
  Get,
  Inject,
  Logger,
  NotFoundException,
  Param,
  Post,
  Req,
  Res,
  UseFilters,
  UseGuards,
  UseInterceptors,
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
import {
  LIVE_SESSION_CLOCK,
  LiveSessionClock,
} from '../application/live-session-clock';
import { LiveSessionActor } from '../application/live-session-actor';
import { LiveSessionViewerLinks } from '../application/live-session-viewer-link.service';
import { ParticipantCredentialService } from '../application/participant-credential.service';
import { isViewerToken } from '../domain/live-session-viewer-link';
import { eligibleParticipantsOf } from '../application/start-top5.use-case';
import { SubmitGameplayCommand } from '../application/submit-gameplay-command.use-case';
import {
  VOICE_MIMIC_CLIP_MAX_BYTES,
  VoiceMimicClipStore,
} from '../application/voice-mimic-clip.store';
import { measureVoiceActivity } from '../application/voice-mimic-judge.service';
import { VoiceMimicJudgingService } from '../application/voice-mimic-judging.service';
import {
  CLOSEST_MODE_KEY,
  ClosestRuntimeItem,
  closestAnswerAction,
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
import { RefusedCommandInterceptor } from './refused-command.interceptor';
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
/** Verdicts for the other team can commit while a take is being received. */
const COMMIT_ATTEMPTS = 5;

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

/**
 * How long a take plays, for the reveal's stages: read from the audio when it
 * is WAV (what phones send), else what the phone measured, else unknown.
 */
function takeSeconds(buffer: Buffer, declaredMs?: number): number | undefined {
  const ms = measureVoiceActivity(buffer)?.durationMs || declaredMs;
  return ms ? ms / 1000 : undefined;
}

@ApiTags('live-closest-voice-mimic')
@ApiBearerAuth()
@UseFilters(LiveSessionHttpExceptionFilter)
@UseInterceptors(RefusedCommandInterceptor)
@Controller('live-game-sessions/:sessionId/closest')
export class ClosestVoiceMimicController {
  private readonly logger = new Logger(ClosestVoiceMimicController.name);

  constructor(
    @Inject(GAMEPLAY_RUNTIME_REPOSITORY)
    private readonly runtimes: GameplayRuntimeRepository,
    @Inject(LIVE_GAME_SESSION_REPOSITORY)
    private readonly sessions: LiveGameSessionRepository,
    @Inject(LIVE_SESSION_CLOCK)
    private readonly clock: LiveSessionClock,
    private readonly judging: VoiceMimicJudgingService,
    private readonly clips: VoiceMimicClipStore,
    private readonly submitCommand: SubmitGameplayCommand,
    private readonly participantCredentials: ParticipantCredentialService,
    private readonly jwt: JwtService,
    private readonly viewerLinks: LiveSessionViewerLinks,
  ) {}

  /**
   * Takes one team's recording. The turn ends as soon as the take is
   * committed, and the answer never carries a score: the judge works behind
   * the play and both scores appear together at the reveal.
   */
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

    // Everything is checked before a take is kept or a judge call is spent.
    const teams = JSON.parse(String(modeState.teamIdsJson ?? '[]')) as string[];
    const assignments = parseTeamActionAssignments(modeState.teamActionJson);
    const participantId = participant.actor.participantId;
    const submittedBy = JSON.parse(
      String(modeState.submittedByJson ?? '{}'),
    ) as Record<string, string>;
    if (Object.values(submittedBy).includes(participantId)) {
      // The same take again, after a lost answer: it is already in.
      return { received: true as const };
    }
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

    const roundId = body.roundId ?? activeRound.id;
    const sequence: Record<string, number> =
      typeof body.assignmentSequence === 'number'
        ? { assignmentSequence: body.assignmentSequence }
        : {};
    const rawAudio = body.audioBase64?.trim() ?? '';
    const take =
      body.skip === true || !rawAudio
        ? null
        : parseBase64Audio(rawAudio, body.mimeType);

    if (!take || take.buffer.length === 0) {
      const snapshot = await this.executeWithRetry({
        sessionId,
        roundId,
        actor: participant.actor,
        commandType: 'submit-estimate',
        payload: {
          value: 0,
          ...sequence,
          voiceCommentAr: SKIP_COMMENT_AR,
          voiceJudgeSource: 'dsp-fallback',
        },
      });
      return { received: true as const, snapshot };
    }

    const clipId = this.clips.save({ sessionId, teamId, ...take });
    const voiceSeconds = takeSeconds(take.buffer, body.durationMs);
    let snapshot;
    try {
      snapshot = await this.executeWithRetry({
        sessionId,
        roundId,
        actor: participant.actor,
        commandType: 'receive-voice-take',
        payload: {
          voiceClipId: clipId,
          ...sequence,
          ...(voiceSeconds !== undefined ? { voiceSeconds } : {}),
        },
      });
    } catch (error) {
      this.clips.delete(sessionId, clipId);
      throw error;
    }

    this.judging.start({
      sessionId,
      roundId,
      itemId: currentItem.id,
      teamId,
      clipId,
      take,
      brief: {
        referenceAudioUrl: extractReferenceAudioUrl(currentItem.media),
        clipKind: currentItem.slider.clipKind ?? 'speech',
        promptAr: extractPromptAr(currentItem.prompt),
        targetTranscript: currentItem.slider.targetTranscript,
      },
      durationMs: body.durationMs,
    });
    return { received: true as const, snapshot };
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
      // A reveal that was silent for the room, with nobody's name or id.
      this.logger.warn('A voice-mimic take was asked for and is not held');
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

    // A copy of the TV plays the takes at the reveal, as the TV does.
    if (isViewerToken(token)) {
      const viewer = await this.viewerLinks.authenticate(token);
      if (viewer.sessionId === sessionId) return;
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

  private async executeWithRetry(input: {
    sessionId: string;
    roundId: string;
    actor: LiveSessionActor;
    commandType: string;
    payload: Record<string, string | number>;
  }) {
    for (let attempt = 0; attempt < COMMIT_ATTEMPTS; attempt += 1) {
      const freshSession = await this.sessions.findById(input.sessionId);
      if (!freshSession) throw new LiveSessionNotFoundError(input.sessionId);
      const freshRuntime = await this.runtimes.findBySessionId(input.sessionId);
      if (!freshRuntime) {
        throw new GameplayRuntimeNotFoundError(input.sessionId);
      }

      try {
        // The server's own commands: a phone cannot send them itself.
        return await this.submitCommand.execute(
          {
            sessionId: input.sessionId,
            roundId: input.roundId,
            actor: input.actor,
            commandId: randomUUID(),
            expectedSessionRevision: freshSession.revision,
            expectedRuntimeRevision: freshRuntime.revision,
            commandType: input.commandType,
            payload: input.payload,
          },
          { serverOwned: true },
        );
      } catch (error) {
        if (
          attempt < COMMIT_ATTEMPTS - 1 &&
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
