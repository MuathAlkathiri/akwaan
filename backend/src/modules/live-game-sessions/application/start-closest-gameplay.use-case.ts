import { randomInt, randomUUID } from 'crypto';
import { Inject, Injectable } from '@nestjs/common';
import { ContentItemRepository } from '../../world-content/persistence/content-item.repository';
import { ChallengeTypeRepository } from '../../world-content/persistence/challenge-type.repository';
import { WorldChallengeConfigurationRepository } from '../../world-content/persistence/world-challenge-configuration.repository';
import {
  ChallengeAnswerMode,
  ContentItemStatus,
  ContentMediaType,
  WorldChallengeSlotKey,
} from '../../world-content/domain/world-content.constants';
import {
  CLOSEST_VOICE_MIMIC_DEFAULT_MAX_RECORD_SECONDS,
  CLOSEST_VOICE_MIMIC_MAX_SCORE,
  CLOSEST_VOICE_MIMIC_PLAY_MAX_SECONDS,
  ClosestSliderConfig,
  ContentItemMedia,
} from '../../world-content/domain/world-content.types';
import {
  GAMEPLAY_RUNTIME_REPOSITORY,
  GameplayRuntimeRepository,
} from '../domain/gameplay-runtime.repository';
import {
  LIVE_GAME_SESSION_REPOSITORY,
  LiveGameSessionRepository,
} from '../domain/live-game-session.repository';
import { LiveSessionDomainError } from '../domain/live-session.errors';
import { toSafeRevealPicture } from '../domain/safe-question-media';
import { startingTeamOf } from '../domain/starting-team';
import {
  CLOSEST_ITEM_COUNT,
  CLOSEST_MODE_KEY,
  closestAnswerAction,
  closestItemTimerSeconds,
} from '../domain/closest-gameplay.plugin';
import { colourPartVersion } from '../domain/colour-part';
import {
  assignNextTeamActionOrHold,
  buildTeamRotations,
  createTeamActionAssignmentState,
  serializeTeamActionAssignments,
} from '../domain/team-action-assignment';
import { eligibleParticipantsOf, teamCaptainsOf } from './start-top5.use-case';
import {
  CreateGameplayRuntime,
  GetGameplayRuntime,
} from './gameplay-runtime.queries';
import {
  CreateGameplayRound,
  StartGameplayRound,
  StartGameplayRuntime,
} from './gameplay-runtime.lifecycle';

/** How the engine files «كم طوّلت الصرخة؟» (`sound-length.ts`). */
const ASKS_SOUND_LENGTH = /^family-bank:scream-length:/;

/**
 * A question that asks how long its sound lasts plays the whole of it. Those
 * published on 2026-12-31 hold only its opening, and the whole as their reveal.
 */
export function closestSoundLengthMedia(item: {
  media?: ContentItemMedia | null;
  revealMedia?: ContentItemMedia | null;
  metadata?: { entityId?: string } | null;
}): ContentItemMedia | undefined {
  if (!ASKS_SOUND_LENGTH.test(item.metadata?.entityId ?? '')) return undefined;
  return [item.revealMedia, item.media].find(
    (media): media is ContentItemMedia =>
      media?.type === ContentMediaType.AUDIO && Boolean(media.assets?.[0]?.url),
  );
}

export function normalizeRuntimeSlider(
  slider: ClosestSliderConfig | undefined,
): ClosestSliderConfig | undefined {
  if (!slider) return undefined;
  if (slider.mode === 'voice-mimic') {
    const trimmedTranscript =
      typeof slider.targetTranscript === 'string'
        ? slider.targetTranscript.trim()
        : '';
    return {
      mode: 'voice-mimic',
      min: 0,
      max: CLOSEST_VOICE_MIMIC_MAX_SCORE,
      step: slider.step ?? 1,
      clipKind: slider.clipKind,
      maxRecordSeconds: Math.min(
        slider.maxRecordSeconds ??
          CLOSEST_VOICE_MIMIC_DEFAULT_MAX_RECORD_SECONDS,
        CLOSEST_VOICE_MIMIC_PLAY_MAX_SECONDS,
      ),
      ...(trimmedTranscript ? { targetTranscript: trimmedTranscript } : {}),
      ...(typeof slider.clipSeconds === 'number'
        ? { clipSeconds: slider.clipSeconds }
        : {}),
    };
  }
  if (slider.mode === 'colour-hue') {
    // Where the part is stays on the server; a player gets finished layers.
    const { paint, ...rest } = slider;
    void paint;
    return rest;
  }
  if (slider.mode === 'between-anchors' || 'answerLabel' in slider) {
    // The answer in words, for the reveal only. Between anchors alone, and
    // never empty: a blank label shows nothing, so it is not carried.
    const { answerLabel, ...rest } = slider as ClosestSliderConfig & {
      answerLabel?: unknown;
    };
    const label =
      slider.mode === 'between-anchors' && typeof answerLabel === 'string'
        ? answerLabel.trim()
        : '';
    return { ...rest, ...(label ? { answerLabel: label } : {}) };
  }
  return slider;
}

@Injectable()
export class StartClosestGameplay {
  constructor(
    @Inject(LIVE_GAME_SESSION_REPOSITORY)
    private readonly sessions: LiveGameSessionRepository,
    @Inject(GAMEPLAY_RUNTIME_REPOSITORY)
    private readonly runtimes: GameplayRuntimeRepository,
    private readonly items: ContentItemRepository,
    private readonly challengeTypes: ChallengeTypeRepository,
    private readonly configurations: WorldChallengeConfigurationRepository,
    private readonly createRuntime: CreateGameplayRuntime,
    private readonly startRuntime: StartGameplayRuntime,
    private readonly createRound: CreateGameplayRound,
    private readonly startRound: StartGameplayRound,
    private readonly getRuntime: GetGameplayRuntime,
  ) {}

  async execute(input: {
    sessionId: string;
    actorId: string;
    worldId: string;
    slotKey: WorldChallengeSlotKey;
    contentItemIds: string[];
    /**
     * The team that picked this challenge on the board. Its captain (or its
     * players, in turn) moves the room past each reveal.
     */
    pickingTeamId?: string;
    /** The team that goes first; the first team when nobody named one. */
    startingTeamId?: string;
  }) {
    if (
      input.contentItemIds.length !== CLOSEST_ITEM_COUNT ||
      new Set(input.contentItemIds).size !== CLOSEST_ITEM_COUNT
    ) {
      throw new LiveSessionDomainError(
        'CLOSEST_REQUIRES_THREE_ITEMS',
        'Select exactly three distinct Closest items',
      );
    }
    const session = await this.sessions.findById(input.sessionId);
    if (!session || session.controllerActorId !== input.actorId) {
      throw new LiveSessionDomainError(
        'CLOSEST_LAUNCH_FORBIDDEN',
        'Only the session controller can launch Closest',
      );
    }
    const sessionState = session.serialize();
    if (sessionState.status !== 'active') {
      throw new LiveSessionDomainError(
        'SESSION_NOT_ACTIVE',
        'Start the live session before launching Closest',
      );
    }
    const configuration = await this.configurations.findByWorldAndSlot(
      input.worldId,
      input.slotKey,
    );
    const mechanic = configuration
      ? await this.challengeTypes.findById(
          String(configuration.challengeTypeId),
        )
      : null;
    if (!configuration || !mechanic || mechanic.slug !== CLOSEST_MODE_KEY) {
      throw new LiveSessionDomainError(
        'CLOSEST_SLOT_INVALID',
        'The selected board slot must use the canonical Closest mechanic',
      );
    }
    const documents = await Promise.all(
      input.contentItemIds.map((id) => this.items.findById(id)),
    );
    for (const item of documents) {
      if (
        !item ||
        item.status !== ContentItemStatus.READY ||
        String(item.worldId) !== input.worldId ||
        item.answerPayload.mode !== ChallengeAnswerMode.CLOSEST ||
        !Number.isFinite(item.answerPayload.correctValue) ||
        !item.compatibleChallengeTypeIds.some(
          (id) => String(id) === String(mechanic._id),
        )
      ) {
        throw new LiveSessionDomainError(
          'CLOSEST_CONTENT_INVALID',
          'Every Closest item must be ready, compatible, and have a finite correct value',
        );
      }
    }
    const teams = sessionState.teams
      .filter((team) => team.active)
      .map((team) => team.id);
    if (teams.length !== 2) {
      throw new LiveSessionDomainError(
        'CLOSEST_REQUIRES_TWO_TEAMS',
        'Closest requires exactly two active teams',
      );
    }
    const startingTeamId = startingTeamOf(teams, input.startingTeamId);
    const participants = eligibleParticipantsOf(sessionState);
    let assignments = createTeamActionAssignmentState(
      buildTeamRotations({
        teams,
        participants,
        randomIndex: (exclusiveMax) => randomInt(exclusiveMax),
        captains: teamCaptainsOf(sessionState),
      }),
    );
    for (const teamId of teams) {
      assignments = assignNextTeamActionOrHold(assignments, {
        teamId,
        action: closestAnswerAction(teamId),
        participants,
        now: new Date(),
      }).state;
    }
    const actor = { kind: 'user' as const, actorId: input.actorId };
    const now = new Date();
    const runtimeItems = documents.map((item) => {
      const slider = normalizeRuntimeSlider(
        (
          item!.mechanicPayload as
            { closestSlider?: ClosestSliderConfig } | undefined
        )?.closestSlider,
      );
      const colourPart = colourPartVersion(item!);
      const soundLength = closestSoundLengthMedia(item!);
      const wholePicture = toSafeRevealPicture(item!);
      return {
        id: String(item!._id),
        prompt: item!.prompt,
        media: soundLength ?? item!.media ?? null,
        ...(wholePicture ? { revealMedia: item!.revealMedia } : {}),
        correctValue: (
          item!.answerPayload as {
            mode: ChallengeAnswerMode.CLOSEST;
            correctValue: number;
          }
        ).correctValue,
        ...(slider ? { slider } : {}),
        ...(colourPart ? { colourPart } : {}),
        ...(soundLength ? { asksSoundLength: true } : {}),
      };
    });
    const firstItemTimerSeconds = closestItemTimerSeconds(runtimeItems[0]);
    await this.createRuntime.execute({
      sessionId: input.sessionId,
      actor,
      commandId: randomUUID(),
      expectedSessionRevision: session.revision,
      modeKey: CLOSEST_MODE_KEY,
      modeVersion: 1,
      initialState: {
        challengeId: randomUUID(),
        worldId: input.worldId,
        slotKey: input.slotKey,
        itemsJson: JSON.stringify(runtimeItems),
        teamIdsJson: JSON.stringify(teams),
        // Records first in «تقليد الصوت». Kept beside the team list, whose order
        // is where each estimate stands on screen.
        startingTeamId,
        currentItemIndex: 0,
        phase: 'collecting',
        answersJson: '{}',
        resultsJson: '[]',
        teamActionJson: serializeTeamActionAssignments(assignments),
        ...(input.pickingTeamId && teams.includes(input.pickingTeamId)
          ? { pickingTeamId: input.pickingTeamId }
          : {}),
        deadlineAt: new Date(
          now.getTime() + firstItemTimerSeconds * 1000,
        ).toISOString(),
      },
    });
    let runtime = (await this.runtimes.findBySessionId(input.sessionId))!;
    await this.startRuntime.execute({
      sessionId: input.sessionId,
      actor,
      commandId: randomUUID(),
      expectedSessionRevision: session.revision,
      expectedRuntimeRevision: runtime.revision,
    });
    runtime = (await this.runtimes.findBySessionId(input.sessionId))!;
    await this.createRound.execute({
      sessionId: input.sessionId,
      actor,
      commandId: randomUUID(),
      expectedSessionRevision: session.revision,
      expectedRuntimeRevision: runtime.revision,
      activeTeamId: startingTeamId,
    });
    runtime = (await this.runtimes.findBySessionId(input.sessionId))!;
    const roundId = runtime.serialize().activeRound!.id;
    await this.startRound.execute({
      sessionId: input.sessionId,
      roundId,
      actor,
      commandId: randomUUID(),
      expectedSessionRevision: session.revision,
      expectedRuntimeRevision: runtime.revision,
    });
    return this.getRuntime.execute(input.sessionId, actor);
  }
}
