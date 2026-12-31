import { phonesPresentationSurfaces } from '../domain/phones-presentation';
import { Injectable } from '@nestjs/common';
import { GameplayModeRegistry } from '../domain/gameplay-mode.registry';
import { GameplayRuntime } from '../domain/gameplay-runtime';
import { LiveGameSession } from '../domain/live-game-session';
import {
  currentNavigator,
  currentRyoNavigator,
  GameplayAuthorization,
  navigatorPending,
} from './gameplay-authorization';
import { LiveSessionActor } from './live-session-actor';
import { canSeeVisibility } from '../domain/gameplay-interaction.plugin';
import {
  PresentationSurfaceCapability,
  PresentationSurfaceRequirement,
} from '../domain/gameplay-mode.plugin';
import {
  RYO_MODE_KEY,
  RYO_REVEAL_PHASE,
  ryoItemAudioUrl,
  ryoItemVideo,
} from '../domain/ryo-gameplay.plugin';
import { RyoOwnChoice, ryoOwnChoice } from '../domain/ryo-private-choice';
import type { GameplayRuntimeState } from '../domain/gameplay-runtime';

/**
 * The clip a held presentation is waiting on, if the mechanic in play has one.
 *
 * Keyed on the mode rather than asked of every plugin: اقرأ خصمك is currently
 * the only mechanic whose fair-start barrier guards an asset, and inventing a
 * plugin hook for one caller would be a contract nobody else implements. The
 * index is the runtime's own `currentItemIndex`, which is the item being
 * prepared in both the initial and the recurring case.
 */
function heldItemIndex(state: GameplayRuntimeState): number | undefined {
  if (state.modeKey !== RYO_MODE_KEY) return undefined;
  const index = Number(state.runtimeState.currentItemIndex ?? 0);
  return Number.isInteger(index) && index >= 0 ? index : undefined;
}

function preloadAudioUrl(state: GameplayRuntimeState): string | undefined {
  const index = heldItemIndex(state);
  if (index === undefined) return undefined;
  try {
    return ryoItemAudioUrl(state.runtimeState, index);
  } catch {
    return undefined;
  }
}

function preloadVideoUrl(state: GameplayRuntimeState): string | undefined {
  const index = heldItemIndex(state);
  return index === undefined
    ? undefined
    : ryoItemVideo(state.runtimeState, index)?.url;
}

function preloadOddPieceImageUrl(
  state: GameplayRuntimeState,
): string | undefined {
  if (state.modeKey !== 'odd-piece' || state.modeVersion !== 2)
    return undefined;
  try {
    const puzzles = JSON.parse(
      String(state.runtimeState.puzzlesJson),
    ) as Array<{
      modifiedImage?: { media?: { assets?: Array<{ url?: string }> } };
    }>;
    const puzzle = puzzles[Number(state.runtimeState.currentPuzzleIndex ?? 0)];
    const url = puzzle?.modifiedImage?.media?.assets?.[0]?.url;
    return typeof url === 'string' && url.trim() ? url : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Which question is being held, counted from one.
 *
 * Held state is redacted wholesale — no prompt, no options, not even an item
 * index — which was right while only the *first* item could ever be held: the
 * waiting screen could simply say "question 1 of 3". Now that an audio item 2
 * or 3 holds too, that label would be a lie on a television. An ordinal is not
 * content: the room watched the previous question resolve, so it already knows
 * which one is coming.
 */
function heldItemOrdinal(state: GameplayRuntimeState): number | undefined {
  const index = heldItemIndex(state);
  return index === undefined ? undefined : Math.min(index + 1, 3);
}

function acknowledgedPresentationParticipants(
  state: GameplayRuntimeState,
): Set<string> {
  try {
    const value = JSON.parse(
      String(state.runtimeState.presentationReadyParticipantIdsJson ?? '[]'),
    );
    return new Set(
      Array.isArray(value)
        ? value.filter((entry): entry is string => typeof entry === 'string')
        : [],
    );
  } catch {
    return new Set();
  }
}

/** Enough for a run of quick answers, without handing over the whole list. */
const UPCOMING_MEDIA_COUNT = 3;

export interface GameplayRuntimeSnapshot {
  runtimeId: string;
  sessionId: string;
  status: string;
  revision: number;
  /**
   * The Scope the question on screen came from — not the challenge's Scope,
   * which does not exist: one challenge draws from several, and the badge
   * changes from question to question.
   *
   * «مين فاز بنهائي 2014؟» has three right answers depending on the Scope,
   * and a player reading one sentence on a shared screen has nothing else to
   * tell them which was meant.
   *
   * Public name only, by design: this snapshot is read by every surface
   * including a player's phone, and a Scope's description and image are not
   * the phone's business. Absent when no question is showing, when the
   * mechanic's round is not an authored item, or for a runtime created
   * before names were attached — the card then shows no badge.
   */
  scope?: { name: string } | null;
  mode: { key: string; version: number; stateSchemaVersion: number };
  modeState: Record<string, string | number | boolean | null>;
  /**
   * Fair-start multi-surface shell: only ever present while a multi-surface
   * mechanic is still awaiting activation. Carries exactly the safe surface
   * capability for this actor (and never participant ids, teams, question text,
   * options, the numeric target, correct answers, or Steal/Trust state).
   */
  presentationSurface?: {
    running: boolean;
    /**
     * Whether this actor must acknowledge before the presentation activates.
     * Absent when the mechanic declares no required surfaces at all.
     */
    required?: boolean;
    capability?: PresentationSurfaceCapability;
    /** Safe V2 modified image URL used for decode-before-activation. */
    preloadImageUrl?: string;
    /** اقرأ خصمك's clip, for the shared screen to buffer. Never on a phone. */
    preloadVideoUrl?: string;
  };
  activeRound?: {
    id: string;
    sequence: number;
    status: string;
    activeTeamId?: string;
    activeParticipantId?: string;
    modeState: Record<string, string | number | boolean | null>;
    transitionRevision: number;
    createdAt: string;
    startedAt?: string;
    pausedAt?: string;
    resumedAt?: string;
    interaction?: {
      id: string;
      revision: number;
      status: string;
      prompt?: {
        id: string;
        type: string;
        schemaVersion: number;
        payload: Record<string, string | number | boolean | null>;
        visibleFrom?: string;
        deadlineAt?: string;
        metadata: Record<string, string | number | boolean | null>;
      };
      submissions: Array<{
        id: string;
        status: string;
        payload: Record<string, string | number | boolean | null>;
        receivedAt: string;
      }>;
      outcome?: {
        type: string;
        schemaVersion: number;
        payload: Record<string, string | number | boolean | null>;
        completionReason: string;
      };
    };
  };
  round?: { id: string; status: string };
  currentItem?: {
    id: string;
    index: number;
    totalItems: number;
    image: { url: string; altText?: string };
  };
  /**
   * The next few media files, for the controller's shared screen only, so the
   * next picture is decoded before it is due. Addresses and nothing else. A
   * phone never gets it: it could look ahead of the room.
   */
  upcomingMedia?: ReadonlyArray<{ type: 'image' | 'audio'; url: string }>;
  /**
   * The authored item on screen right now, as the content engine knows it.
   *
   * Here so that one shared control on the phone can carry a player's opinion
   * of any mechanic's question. Only an id: the question itself is already in
   * the round state the player is reading.
   */
  currentContentItemId?: string;
  prompt?: string;
  activeTeamId?: string;
  completedRounds: Array<{
    id: string;
    sequence: number;
    completedAt: string;
    completionReason: string;
  }>;
  transitions: Array<{
    revision: number;
    type: string;
    roundId?: string;
    timestamp: string;
  }>;
  availableActions: string[];
  /**
   * اقرأ خصمك only, and only while a resolved item's reveal is held: the
   * player whose phone moves the room on («السؤال اللي بعده» / «شوفوا
   * النتيجة»). `null` when nobody on the answering team is here to do it —
   * the host's button and the hold's own deadline still move on. Absent for
   * every other mechanic and phase. Projected to everyone: who navigates is
   * not a secret, and the other phones say so.
   */
  ryoNavigator?: {
    teamId: string;
    participantId: string;
    isCaptain: boolean;
  } | null;
  /**
   * اقرأ خصمك only: what *this* player has picked, so a reloaded phone returns
   * to the same place. Present for the one player holding the action and absent
   * for everybody else, the shared screen and their own teammates included.
   */
  ryoOwnChoice?: RyoOwnChoice;
  /**
   * Who may move the room past the reveal being held right now, for every
   * mechanic that holds one («اقرأ خصمك» between items, «مين أقرب» revealed).
   * Present only while an advance is pending; `null` then means nobody on the
   * navigating team is connected, so only the host (or the hold running out)
   * moves on. The same function decides the permission.
   */
  navigator?: {
    teamId: string;
    participantId: string;
    isCaptain: boolean;
  } | null;
  serverTimestamp: string;
}

/**
 * The view with every picture's `altText` blank, inside its JSON strings too.
 * A description can name what the question asks, and with no TV every phone
 * receives the picture, as a copy of the TV does. The screens fall back to their own neutral words.
 */
function withoutPictureDescriptions<T>(value: T): T {
  return blankAltText(value) as T;
}

function blankAltText(value: unknown): unknown {
  if (typeof value === 'string') {
    if (!value.includes('"altText"')) return value;
    try {
      return JSON.stringify(blankAltText(JSON.parse(value)));
    } catch {
      return value;
    }
  }
  if (Array.isArray(value)) return value.map(blankAltText);
  if (!value || typeof value !== 'object' || value instanceof Date) {
    return value;
  }
  return Object.fromEntries(
    Object.entries(value).map(([key, entry]) => [
      key,
      key === 'altText' ? '' : blankAltText(entry),
    ]),
  );
}

@Injectable()
export class GameplayRuntimeSnapshotMapper {
  constructor(
    private readonly modes: GameplayModeRegistry,
    private readonly authorization: GameplayAuthorization,
  ) {}

  toSnapshot(
    runtime: GameplayRuntime,
    session: LiveGameSession,
    actor: LiveSessionActor,
    now: Date,
  ): GameplayRuntimeSnapshot {
    const view = this.compose(runtime, session, actor, now);
    return session.onPhonesOnly || actor.kind === 'viewer'
      ? withoutPictureDescriptions(view)
      : view;
  }

  private compose(
    runtime: GameplayRuntime,
    session: LiveGameSession,
    actor: LiveSessionActor,
    now: Date,
  ): GameplayRuntimeSnapshot {
    const state = runtime.serialize();
    const sessionState = session.serialize();
    const plugin = this.modes.resolve(state.modeKey, state.modeVersion);
    const participant = sessionState.participants.find((candidate) =>
      actor.kind === 'participant'
        ? candidate.id === actor.participantId
        : candidate.actorId === actor.actorId,
    );
    const controller =
      actor.kind === 'user' && sessionState.controllerActorId === actor.actorId;
    const projectionActor = {
      controller,
      screen: controller || actor.kind === 'viewer',
      phonesOnly: session.onPhonesOnly,
      participantId: participant?.id,
      teamId: participant?.teamId,
      activeTeamId: state.activeRound?.activeTeamId,
    };
    const interaction = state.activeRound?.interaction;
    const interactionPlugin = plugin.interaction;
    const projectedRound = state.activeRound
      ? plugin.projectRoundState(state.activeRound.modeState)
      : undefined;
    // Fair-start: while a mechanic that opted into presentation activation is
    // still preparing, no playable content (prompt/media/private view) may reach
    // any client. This covers both the existing single-surface mechanics (a
    // declared `requiresPresentationActivation` deadline) and the multi-surface
    // contract (a mechanic declaring `requiredPresentationSurfaces`, e.g. RYO).
    // A prepared recurring presentation re-enters the awaiting state even though
    // the INITIAL activation already happened: content is hidden again and the
    // surfaces must acknowledge the new generation before it activates.
    const recurringPreparing = state.currentPresentation?.status === 'prepared';
    const awaitingPresentation =
      recurringPreparing ||
      (!state.presentationActivatedAt &&
        (plugin.deadline?.requiresPresentationActivation === true ||
          plugin.requiredPresentationSurfaces !== undefined));
    const requiredSurfaces =
      awaitingPresentation && plugin.requiredPresentationSurfaces
        ? phonesPresentationSurfaces(
            plugin.requiredPresentationSurfaces({
              runtimeState: state.runtimeState,
              roundState: state.activeRound?.modeState ?? {},
            }),
            state.phones,
          )
        : undefined;
    const activeOddPiecePhase =
      state.modeKey === 'odd-piece' &&
      state.modeVersion === 2 &&
      ['open', 'answering'].includes(String(state.runtimeState.phase));
    const reconnectSurface =
      !awaitingPresentation &&
      activeOddPiecePhase &&
      actor.kind === 'participant' &&
      projectionActor.participantId &&
      !acknowledgedPresentationParticipants(state).has(
        projectionActor.participantId,
      ) &&
      plugin.requiredPresentationSurfaces
        ? plugin
            .requiredPresentationSurfaces({
              runtimeState: state.runtimeState,
              roundState: state.activeRound?.modeState ?? {},
            })
            ?.find(
              (surface): surface is PresentationSurfaceRequirement =>
                surface.teamId !== undefined &&
                surface.teamId === projectionActor.teamId,
            )
        : undefined;
    // The safe shell: only this actor's capability (or no capability for a
    // spectator who is not part of the required set). Nothing sensitive.
    const heldOrdinal = awaitingPresentation
      ? heldItemOrdinal(state)
      : undefined;
    const presentationSurface = awaitingPresentation
      ? {
          running: true,
          ...(heldOrdinal !== undefined ? { itemOrdinal: heldOrdinal } : {}),
          // Why the barrier is stuck, when it is. A reason keyword only — it is
          // rendered on a television in front of both teams, so it says which
          // *class* of failure happened and nothing about the asset. `canRetry`
          // is the server's answer to "may this actor act on it", so the phones
          // show the message and only the host gets the button.
          ...(state.presentationFailure
            ? {
                failure: {
                  reason: state.presentationFailure.reason,
                  canRetry: projectionActor.controller === true,
                },
              }
            : {}),
          // Safe, server-issued identity the client echoes back on its recurring
          // acknowledgement. Never any readiness/connection/count detail.
          ...(recurringPreparing && state.currentPresentation
            ? { generation: state.currentPresentation.generation }
            : {}),
          ...(requiredSurfaces
            ? (() => {
                const capability = requiredSurfaces.find((surface) => {
                  if (
                    surface.capability === 'shared' &&
                    projectionActor.controller
                  ) {
                    return true;
                  }
                  return (
                    (surface.participantId !== undefined &&
                      projectionActor.participantId ===
                        surface.participantId) ||
                    (surface.participantId === undefined &&
                      surface.teamId !== undefined &&
                      projectionActor.teamId === surface.teamId)
                  );
                })?.capability;
                // Whether THIS actor is one of the surfaces that must
                // acknowledge. A missing capability cannot say so on its own: it
                // also means "no required set at all", where any valid actor may
                // acknowledge. Without the distinction a phone acknowledges a
                // `shared`-only mechanic it can never satisfy and is refused
                // PRESENTATION_SURFACE_INVALID on every question — the recovery
                // banner a real device showed. Absent when a mechanic declares
                // no required set, so single-surface behaviour is untouched.
                return {
                  required: capability !== undefined,
                  ...(capability ? { capability } : {}),
                  // The clip the shared screen is being asked to be ready for,
                  // and nothing else about the item. Projected only to the
                  // `shared` surface, which is the one that plays it; a phone
                  // acking the same generation never sees it. Without this the
                  // barrier would ask the screen to confirm readiness for an
                  // asset it had not been given, which is not readiness.
                  ...(capability === 'shared'
                    ? (() => {
                        const url = preloadAudioUrl(state);
                        const video = preloadVideoUrl(state);
                        return {
                          ...(url ? { preloadAudioUrl: url } : {}),
                          ...(video ? { preloadVideoUrl: video } : {}),
                        };
                      })()
                    : {}),
                  ...(actor.kind !== 'viewer' && preloadOddPieceImageUrl(state)
                    ? { preloadImageUrl: preloadOddPieceImageUrl(state) }
                    : {}),
                };
              })()
            : {}),
        }
      : reconnectSurface
        ? {
            running: true,
            required: true,
            capability: reconnectSurface.capability,
            ...(preloadOddPieceImageUrl(state)
              ? { preloadImageUrl: preloadOddPieceImageUrl(state) }
              : {}),
          }
        : undefined;
    // A mechanic holding its activation for a setup (Bomb's holders) may show
    // that setup — never content — inside the safe shell.
    const preparation =
      awaitingPresentation && !state.presentationActivatedAt
        ? plugin.projectPresentationPreparation?.(state.runtimeState)
        : undefined;
    const preparingModeState = {
      ...(preparation ?? {}),
      awaitingPresentation: true as const,
    };
    // Each mechanic answers for itself; a mechanic that does not implement it
    // simply has no verdict control on the phone.
    const currentContentItemId = plugin.currentContentItemId?.(
      state.runtimeState,
      projectedRound ?? {},
    );
    // Named at launch and read here, because the snapshot is synchronous and
    // the badge has to follow the question rather than the challenge.
    const scopeName =
      (currentContentItemId
        ? state.scopeNameByItemId?.[currentContentItemId]
        : undefined) ??
      plugin.currentScopeName?.(state.runtimeState, projectedRound ?? {});
    const currentItem =
      state.modeKey === 'bomb' && projectedRound?.phase === 'presenting'
        ? {
            id: `${String(projectedRound.questionId)}:${String(
              projectedRound.itemIndex,
            )}`,
            index: Number(projectedRound.itemIndex),
            totalItems: Number(projectedRound.itemCount),
            media: {
              type:
                (projectedRound.mediaType as 'none' | 'image' | 'audio') ??
                (projectedRound.imageUrl ? 'image' : 'none'),
              url: String(
                projectedRound.mediaUrl ?? projectedRound.imageUrl ?? '',
              ),
              ...(typeof projectedRound.altText === 'string' &&
              projectedRound.altText
                ? { altText: projectedRound.altText }
                : {}),
            },
            image: {
              url: String(projectedRound.imageUrl ?? ''),
              ...(typeof projectedRound.altText === 'string' &&
              projectedRound.altText
                ? { altText: projectedRound.altText }
                : {}),
            },
          }
        : undefined;
    const upcomingMedia =
      projectionActor.controller && !awaitingPresentation && state.activeRound
        ? (plugin.upcomingMedia?.(
            state.runtimeState,
            state.activeRound.modeState,
            UPCOMING_MEDIA_COUNT,
          ) ?? [])
        : [];
    const ownChoice =
      state.modeKey === RYO_MODE_KEY &&
      !awaitingPresentation &&
      actor.kind === 'participant'
        ? ryoOwnChoice(state, actor.participantId)
        : undefined;
    return {
      runtimeId: state.id,
      sessionId: state.sessionId,
      status: state.status,
      revision: state.revision,
      mode: {
        key: state.modeKey,
        version: state.modeVersion,
        stateSchemaVersion: state.stateSchemaVersion,
      },
      presentationSurface,
      // A mechanic that owns private per-participant information projects it
      // itself; everything else keeps the one shared projection.
      modeState: awaitingPresentation
        ? preparingModeState
        : (plugin.projectRuntimeStateForActor?.(
            state.runtimeState,
            projectionActor,
          ) ?? plugin.projectRuntimeState(state.runtimeState)),
      activeRound: state.activeRound
        ? {
            id: state.activeRound.id,
            sequence: state.activeRound.sequence,
            status: state.activeRound.status,
            activeTeamId: state.activeRound.activeTeamId,
            activeParticipantId: state.activeRound.activeParticipantId,
            modeState: awaitingPresentation
              ? preparingModeState
              : projectedRound!,
            transitionRevision: state.activeRound.transitionRevision,
            createdAt: state.activeRound.createdAt.toISOString(),
            startedAt: state.activeRound.startedAt?.toISOString(),
            pausedAt: state.activeRound.pausedAt?.toISOString(),
            resumedAt: state.activeRound.resumedAt?.toISOString(),
            interaction:
              interaction && interactionPlugin
                ? {
                    id: interaction.id,
                    revision: interaction.revision,
                    status: interaction.status,
                    prompt: canSeeVisibility(
                      interaction.prompt.visibility,
                      projectionActor,
                      {},
                      interaction.status,
                    )
                      ? {
                          id: interaction.prompt.id,
                          type: interaction.prompt.type,
                          schemaVersion: interaction.prompt.schemaVersion,
                          payload:
                            interactionPlugin.projectPrompt(
                              interaction.prompt,
                              projectionActor,
                              state.runtimeState,
                            ) ?? {},
                          visibleFrom:
                            interaction.prompt.visibleFrom?.toISOString(),
                          deadlineAt:
                            interaction.prompt.deadlineAt?.toISOString(),
                          metadata: interaction.prompt.metadata,
                        }
                      : undefined,
                    submissions: interaction.submissions.flatMap(
                      (submission) => {
                        const payload = interactionPlugin.projectSubmission(
                          submission,
                          projectionActor,
                        );
                        return payload
                          ? [
                              {
                                id: submission.id,
                                status: submission.status,
                                payload,
                                receivedAt: submission.receivedAt.toISOString(),
                              },
                            ]
                          : [];
                      },
                    ),
                    outcome: interaction.outcome
                      ? {
                          type: interaction.outcome.type,
                          schemaVersion: interaction.outcome.schemaVersion,
                          payload:
                            interactionPlugin.projectOutcome(
                              interaction.outcome,
                              projectionActor,
                            ) ?? {},
                          completionReason:
                            interaction.outcome.completionReason,
                        }
                      : undefined,
                  }
                : undefined,
          }
        : undefined,
      round: state.activeRound
        ? { id: state.activeRound.id, status: state.activeRound.status }
        : undefined,
      currentItem,
      ...(upcomingMedia.length ? { upcomingMedia } : {}),
      ...(currentContentItemId ? { currentContentItemId } : {}),
      ...(scopeName ? { scope: { name: scopeName } } : {}),
      prompt:
        typeof projectedRound?.prompt === 'string'
          ? projectedRound.prompt
          : undefined,
      activeTeamId: state.activeRound?.activeTeamId,
      completedRounds: state.completedRounds.map((round) => ({
        ...round,
        completedAt: round.completedAt.toISOString(),
      })),
      transitions: state.transitions.slice(-20).map((transition) => ({
        revision: transition.revision,
        type: transition.type,
        roundId: transition.roundId,
        timestamp: transition.timestamp.toISOString(),
      })),
      availableActions: this.authorization.availableActions(
        actor,
        sessionState,
        state,
        plugin,
      ),
      ...(ownChoice ? { ryoOwnChoice: ownChoice } : {}),
      ...(state.modeKey === RYO_MODE_KEY &&
      state.runtimeState.phase === RYO_REVEAL_PHASE
        ? { ryoNavigator: currentRyoNavigator(sessionState, state) ?? null }
        : {}),
      ...(navigatorPending(state)
        ? { navigator: currentNavigator(sessionState, state) ?? null }
        : {}),
      serverTimestamp: now.toISOString(),
    };
  }
}
