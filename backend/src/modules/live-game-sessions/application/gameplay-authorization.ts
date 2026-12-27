import { Injectable } from '@nestjs/common';
import {
  GameplayAuthorizationRequirement,
  GameplayModePlugin,
  MODE_COMMAND_TYPES,
} from '../domain/gameplay-mode.plugin';
import { GameplayRuntimeState } from '../domain/gameplay-runtime';
import { LiveGameSessionState } from '../domain/live-game-session';
import { LiveSessionForbiddenError } from '../domain/live-session.errors';
import { LiveSessionActor } from './live-session-actor';
import {
  RYO_MODE_KEY,
  RYO_REVEAL_PHASE,
  RyoNavigator,
  ryoNavigator,
} from '../domain/ryo-gameplay.plugin';
import {
  CLOSEST_MODE_KEY,
  CLOSEST_REVEAL_PHASE,
  closestNavigator,
} from '../domain/closest-gameplay.plugin';
import { EligibleParticipant } from '../domain/team-action-assignment';
import { TeamNavigator } from '../domain/team-navigator';
import { BOMB_MODE_KEY } from '../domain/bomb-gameplay.plugin';
import {
  COMBO_MODE_KEY,
  comboNavigator,
} from '../domain/combo-gameplay.plugin';
import {
  FIRST_NOTE_MODE_KEY,
  FIRST_NOTE_REVEAL_PHASE,
  firstNoteNavigator,
} from '../domain/first-note-gameplay.plugin';
import {
  LAQATHA_MODE_KEY,
  LAQATHA_REVEAL_PHASE,
  laqathaNavigator,
} from '../domain/laqatha-gameplay.plugin';
import {
  LA_TAHRIQHA_MODE_KEY,
  LA_TAHRIQHA_REVEAL_PHASE,
  laTahriqhaNavigator,
} from '../domain/la-tahriqha-gameplay.plugin';
import {
  ERASER_MODE_KEY,
  ERASER_REVEAL_PHASE,
  eraserNavigator,
} from '../domain/eraser-gameplay.plugin';
import {
  TRAVEL_CALL_MODE_KEY,
  TRAVEL_CALL_REVEAL_PHASE,
  travelCallNavigator,
} from '../domain/travel-call-gameplay.plugin';
import {
  ODD_PIECE_MODE_KEY,
  ODD_PIECE_REVEAL_PHASE,
  oddPieceNavigator,
} from '../domain/odd-piece-hotspot-gameplay.plugin';
import {
  QASSA_ATHAR_MODE_KEY,
  QASSA_ATHAR_REVEAL_PHASES,
  qassaAtharNavigator,
} from '../domain/qassa-athar-gameplay.plugin';
import {
  bombStartNavigator,
  bombStartPending,
} from '../domain/bomb-holder-setup';

/**
 * The player who may move اقرأ خصمك past its held reveal right now, from the
 * live roster. One function for the permission and for the snapshot, so the
 * phone that is shown the button is exactly the phone the server accepts.
 */
export function currentRyoNavigator(
  session: LiveGameSessionState,
  runtime: GameplayRuntimeState,
): RyoNavigator | undefined {
  if (runtime.modeKey !== RYO_MODE_KEY || !runtime.activeRound) {
    return undefined;
  }
  try {
    return ryoNavigator({
      runtimeState: runtime.runtimeState,
      roundState: runtime.activeRound.modeState ?? {},
      participants: session.participants
        .filter(
          (candidate) =>
            candidate.role === 'team-player' && !candidate.removedAt,
        )
        .map((candidate) => ({
          participantId: candidate.id,
          teamId: candidate.teamId,
          connected: candidate.connected,
        })),
      captains: Object.fromEntries(
        session.teams.map((team) => [team.id, team.captainParticipantId]),
      ),
    });
  } catch {
    return undefined;
  }
}

/** Session team players in roster order, as every navigator rule reads them. */
function rosterOf(session: LiveGameSessionState): EligibleParticipant[] {
  return session.participants
    .filter(
      (candidate) => candidate.role === 'team-player' && !candidate.removedAt,
    )
    .map((candidate) => ({
      participantId: candidate.id,
      teamId: candidate.teamId,
      connected: candidate.connected,
    }));
}

function captainsOf(
  session: LiveGameSessionState,
): Record<string, string | undefined> {
  return Object.fromEntries(
    session.teams.map((team) => [team.id, team.captainParticipantId]),
  );
}

/**
 * Whether the mechanic in play is holding a reveal that somebody may move the
 * room past — the only moment a navigator exists.
 */
export function navigatorPending(runtime: GameplayRuntimeState): boolean {
  if (!runtime.activeRound) return false;
  if (runtime.modeKey === RYO_MODE_KEY) {
    return runtime.runtimeState.phase === RYO_REVEAL_PHASE;
  }
  if (runtime.modeKey === CLOSEST_MODE_KEY) {
    return runtime.runtimeState.phase === CLOSEST_REVEAL_PHASE;
  }
  if (runtime.modeKey === COMBO_MODE_KEY) {
    return runtime.runtimeState.phase === 'run-complete';
  }
  if (runtime.modeKey === BOMB_MODE_KEY) {
    return bombStartPending(runtime.runtimeState);
  }
  if (runtime.modeKey === LAQATHA_MODE_KEY) {
    return runtime.runtimeState.phase === LAQATHA_REVEAL_PHASE;
  }
  if (runtime.modeKey === ODD_PIECE_MODE_KEY) {
    return runtime.runtimeState.phase === ODD_PIECE_REVEAL_PHASE;
  }
  if (runtime.modeKey === LA_TAHRIQHA_MODE_KEY) {
    return runtime.runtimeState.phase === LA_TAHRIQHA_REVEAL_PHASE;
  }
  if (runtime.modeKey === TRAVEL_CALL_MODE_KEY) {
    return runtime.runtimeState.phase === TRAVEL_CALL_REVEAL_PHASE;
  }
  if (runtime.modeKey === ERASER_MODE_KEY) {
    return runtime.runtimeState.phase === ERASER_REVEAL_PHASE;
  }
  if (runtime.modeKey === FIRST_NOTE_MODE_KEY) {
    return runtime.runtimeState.phase === FIRST_NOTE_REVEAL_PHASE;
  }
  if (runtime.modeKey === QASSA_ATHAR_MODE_KEY) {
    return QASSA_ATHAR_REVEAL_PHASES.includes(
      String(runtime.runtimeState.phase),
    );
  }
  return false;
}

/**
 * The player who may move the room past the held reveal right now, for every
 * mechanic that has one. One function for the permission and for the snapshot.
 */
export function currentNavigator(
  session: LiveGameSessionState,
  runtime: GameplayRuntimeState,
): TeamNavigator | undefined {
  if (!navigatorPending(runtime)) return undefined;
  if (runtime.modeKey === RYO_MODE_KEY) {
    return currentRyoNavigator(session, runtime);
  }
  if (runtime.modeKey === BOMB_MODE_KEY) {
    return bombStartNavigator({
      runtimeState: runtime.runtimeState,
      participants: rosterOf(session),
      captains: captainsOf(session),
    });
  }
  if (runtime.modeKey === LAQATHA_MODE_KEY) {
    return laqathaNavigator({
      runtimeState: runtime.runtimeState,
      participants: rosterOf(session),
      captains: captainsOf(session),
    });
  }
  if (runtime.modeKey === LA_TAHRIQHA_MODE_KEY) {
    return laTahriqhaNavigator({
      runtimeState: runtime.runtimeState,
      participants: rosterOf(session),
      captains: captainsOf(session),
    });
  }
  if (runtime.modeKey === TRAVEL_CALL_MODE_KEY) {
    return travelCallNavigator({
      runtimeState: runtime.runtimeState,
      participants: rosterOf(session),
      captains: captainsOf(session),
    });
  }
  if (runtime.modeKey === ERASER_MODE_KEY) {
    return eraserNavigator({
      runtimeState: runtime.runtimeState,
      participants: rosterOf(session),
      captains: captainsOf(session),
    });
  }
  if (runtime.modeKey === ODD_PIECE_MODE_KEY) {
    return oddPieceNavigator({
      runtimeState: runtime.runtimeState,
      participants: rosterOf(session),
      captains: captainsOf(session),
    });
  }
  if (runtime.modeKey === FIRST_NOTE_MODE_KEY) {
    return firstNoteNavigator({
      runtimeState: runtime.runtimeState,
      participants: rosterOf(session),
      captains: captainsOf(session),
    });
  }
  if (runtime.modeKey === QASSA_ATHAR_MODE_KEY) {
    return qassaAtharNavigator({
      runtimeState: runtime.runtimeState,
      participants: rosterOf(session),
      captains: captainsOf(session),
    });
  }
  if (runtime.modeKey === COMBO_MODE_KEY) {
    return comboNavigator({
      runtimeState: runtime.runtimeState,
      participants: rosterOf(session),
      captains: captainsOf(session),
    });
  }
  try {
    return closestNavigator({
      runtimeState: runtime.runtimeState,
      participants: rosterOf(session),
      captains: captainsOf(session),
    });
  } catch {
    return undefined;
  }
}

@Injectable()
export class GameplayAuthorization {
  can(
    requirement: GameplayAuthorizationRequirement,
    actor: LiveSessionActor,
    session: LiveGameSessionState,
    runtime: GameplayRuntimeState,
    provenance?: { serverOwned?: boolean },
  ): boolean {
    // An internal command is the server's own — a deadline it enforces. No
    // actor may send one; only in-process server code, which says so through
    // a provenance no socket or HTTP body can set.
    if (requirement === 'internal') return provenance?.serverOwned === true;
    const controller =
      actor.kind === 'user' && session.controllerActorId === actor.actorId;
    if (requirement === 'controller') return controller;
    const participant =
      actor.kind === 'participant'
        ? session.participants.find(
            (candidate) =>
              candidate.id === actor.participantId &&
              !candidate.removedAt &&
              candidate.credentialVersion === actor.credentialVersion,
          )
        : session.participants.find(
            (candidate) =>
              candidate.actorId === actor.actorId && !candidate.removedAt,
          );
    if (requirement === 'observer-safe') {
      return controller || Boolean(participant);
    }
    const connectedPlayer =
      participant?.role === 'team-player' && participant.connected;
    if (requirement === 'connected-player') return connectedPlayer;
    if (requirement === 'controller-or-connected-player') {
      return controller || connectedPlayer;
    }
    if (requirement === 'controller-or-ryo-navigator') {
      if (controller) return true;
      if (!connectedPlayer || runtime.modeKey !== RYO_MODE_KEY) return false;
      return (
        currentRyoNavigator(session, runtime)?.participantId === participant.id
      );
    }
    if (requirement === 'controller-or-navigator') {
      if (controller) return true;
      if (!connectedPlayer) return false;
      return (
        currentNavigator(session, runtime)?.participantId === participant.id
      );
    }
    const activeTeamPlayer =
      connectedPlayer &&
      Boolean(runtime.activeRound?.activeTeamId) &&
      participant.teamId === runtime.activeRound?.activeTeamId;
    if (requirement === 'active-team-player') return activeTeamPlayer;
    if (requirement === 'controller-or-active-team-player') {
      return controller || activeTeamPlayer;
    }
    const activeParticipant =
      connectedPlayer &&
      Boolean(runtime.activeRound?.activeParticipantId) &&
      participant.id === runtime.activeRound?.activeParticipantId;
    if (requirement === 'controller-or-active-participant') {
      return controller || activeParticipant;
    }
    return activeParticipant;
  }

  assert(
    requirement: GameplayAuthorizationRequirement,
    actor: LiveSessionActor,
    session: LiveGameSessionState,
    runtime: GameplayRuntimeState,
    provenance?: { serverOwned?: boolean },
  ): void {
    if (!this.can(requirement, actor, session, runtime, provenance)) {
      throw new LiveSessionForbiddenError();
    }
  }

  availableActions(
    actor: LiveSessionActor,
    session: LiveGameSessionState,
    runtime: GameplayRuntimeState,
    plugin: GameplayModePlugin,
  ): string[] {
    const actions: string[] = [];
    const controller =
      actor.kind === 'user' && session.controllerActorId === actor.actorId;
    if (controller) {
      if (runtime.status === 'initialized') actions.push('runtime:start');
      if (['awaiting-round', 'between-rounds'].includes(runtime.status)) {
        actions.push('round:create', 'runtime:complete');
      }
      if (runtime.activeRound?.status === 'pending') {
        actions.push('round:start', 'round:cancel');
      }
      if (runtime.activeRound?.status === 'active') {
        actions.push('round:pause', 'round:complete', 'round:cancel');
      }
      if (runtime.activeRound?.status === 'paused') {
        actions.push('round:resume', 'round:complete', 'round:cancel');
      }
      if (!['completed', 'cancelled'].includes(runtime.status)) {
        actions.push('runtime:cancel');
      }
    }
    for (const commandType of MODE_COMMAND_TYPES) {
      const modeCommand = plugin.command(commandType);
      if (
        modeCommand &&
        runtime.activeRound &&
        modeCommand.allowedRoundStatuses.includes(
          runtime.activeRound.status as 'active' | 'paused',
        ) &&
        this.can(modeCommand.authorization, actor, session, runtime)
      ) {
        actions.push(`mode:${commandType}`);
      }
    }
    const interaction = runtime.activeRound?.interaction;
    if (plugin.interaction && runtime.activeRound?.status === 'active') {
      if (controller && !interaction) actions.push('interaction:prepare');
      if (controller && interaction?.status === 'prepared') {
        actions.push('interaction:open', 'interaction:cancel');
      }
      if (controller && interaction?.status === 'open') {
        actions.push(
          'interaction:close',
          'interaction:cancel',
          'submission:adjudicate',
        );
      }
      if (
        controller &&
        ['closed', 'adjudicating'].includes(interaction?.status ?? '')
      ) {
        actions.push(
          'interaction:resolve',
          'interaction:cancel',
          'submission:adjudicate',
        );
      }
      if (
        interaction?.status === 'open' &&
        this.can(
          plugin.interaction.submissionAuthorization,
          actor,
          session,
          runtime,
        )
      ) {
        const participantId =
          actor.kind === 'participant' ? actor.participantId : undefined;
        const alreadySubmitted =
          plugin.interaction.submissionPolicy === 'one-per-participant' &&
          interaction.submissions.some(
            (submission) =>
              submission.participantId === participantId &&
              !['withdrawn', 'superseded'].includes(submission.status),
          );
        if (!alreadySubmitted) actions.push('submission:create');
      }
    }
    return actions;
  }
}
