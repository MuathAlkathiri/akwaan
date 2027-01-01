import type { GameplayRuntimeSnapshot } from "../model";
import { readComboView } from "./combo.presentation";
import { readEkshifniView } from "./ekshifni.presentation";
import { readFirstNoteView } from "./first-note.presentation";
import { readLaTahriqhaView } from "./la-tahriqha.presentation";
import { readTravelCallView } from "./travel-call.presentation";
import { readEraserView } from "./eraser.presentation";
import { readLaqathaView } from "./laqatha.presentation";
import { readMarhalaView } from "./marhala.presentation";
import { readMovingXoView } from "./moving-xo.presentation";
import { readOddPieceHotspotView } from "./odd-piece.presentation";
import { readQassaAtharView } from "./qassa-athar.presentation";

/**
 * Whether this phone has something to press right now.
 *
 * `availableActions` alone cannot say. It is authorisation by role: most
 * mechanics list their actions for every connected player the whole challenge
 * long, and the projection then says whose turn it is in fields of its own.
 * These are the same fields each panel already uses to show or lock its
 * controls, so the header and the controls cannot disagree.
 *
 * Presentation only: the server authorises every command. A mechanic this does
 * not know keeps the old answer, so a new one is never silently told to wait.
 */
export function phoneCanAct(gameplay: GameplayRuntimeSnapshot): boolean {
  const actions = gameplay.availableActions;
  if (Array.isArray(actions) && actions.length === 0) return false;
  const state = gameplay.modeState;
  if (!state) return true;
  // Held until the room's screens are ready: nothing can be pressed yet.
  if ((state as { awaitingPresentation?: unknown }).awaitingPresentation) {
    return false;
  }

  switch (gameplay.mode?.key) {
    case "closest":
      return closestCanAct(state);
    case "one-clue":
      return (
        state.isAssignedActor === true &&
        state.ownAnswerLocked !== true &&
        state.phase !== "revealed" &&
        state.phase !== "completed" &&
        !parse<string[]>(state.eliminatedTeamIdsJson, []).includes(
          String(state.actorTeamId ?? ""),
        )
      );
    case "read-your-opponent":
      // Asking to hear the clip again is open to everyone and is not a turn.
      return (
        Boolean(actions?.includes("submission:create")) &&
        gameplay.activeRound?.interaction?.prompt?.payload.isAssignedActor ===
          true
      );
    case "combo": {
      const view = readComboView(state);
      const holds = view.isActiveTeam && view.isAssignedActor;
      // The other team's trick is a turn only on the phone that holds it.
      const holdsTrick =
        view.canArmComboBreak &&
        (view.breakHolderParticipantId === undefined || view.isBreakHolder);
      if (view.phase === "question") return holds || holdsTrick;
      // The hand-over: the navigator's phone starts the next run.
      if (view.phase === "run-complete") {
        return Boolean(actions?.includes("mode:advance-combo-run"));
      }
      return (
        (view.phase === "decision" || view.phase === "break-reveal") && holds
      );
    }
    case "ekshifni": {
      const view = readEkshifniView(state);
      return (
        view.phase === "playing" &&
        ((view.canReveal && view.isAssignedRevealer) ||
          (view.canAnswer && view.isAssignedAnswerer))
      );
    }
    case "first-note": {
      const view = readFirstNoteView(state);
      return (view.canBid || view.canAnswer) && view.isAssignedActor;
    }
    case "laqatha": {
      const view = readLaqathaView(state);
      return view.canClaim || view.canSubmit;
    }
    case "odd-piece": {
      const view = readOddPieceHotspotView(state);
      return (view.canClaim || view.canAnswer) && view.isAssignedActor;
    }
    case "la-tahriqha": {
      const view = readLaTahriqhaView(state);
      return (
        view.phase === "selecting" &&
        view.isDishCaptain &&
        !(view.actorTeamId && view.teamStatus[view.actorTeamId]?.locked)
      );
    }
    case "eraser": {
      const view = readEraserView(state);
      return view.phase === "choosing"
        ? view.offer.length > 0
        : view.phase === "drawing" &&
            view.role !== undefined &&
            view.role !== "watcher";
    }
    case "travel-call": {
      const view = readTravelCallView(state);
      return (
        view.phase === "playing" &&
        (view.isMapHolder ||
          (view.isTraveller && (view.traveller?.messagesLeft ?? 0) > 0)) &&
        !(view.actorTeamId && view.teamStatus[view.actorTeamId]?.locked)
      );
    }
    case "marhala": {
      const view = readMarhalaView(state);
      return (
        (view.phase === "difficulty-choice" || view.phase === "question") &&
        view.isActiveTeam &&
        view.isAssignedActor
      );
    }
    case "moving-xo": {
      const view = readMovingXoView(state);
      return (
        (view.phase === "answering" || view.phase === "placement") &&
        view.isAssignedActor
      );
    }
    case "qassa-athar": {
      const view = readQassaAtharView(state);
      return (
        view.phase === "awaiting_guess" &&
        view.isActiveTeam &&
        view.isAssignedActor
      );
    }
    // «ازرعوا الفخ» offers its commands to every phone and says whose press it
    // is; the earlier rules offered them to the one acting phone.
    case "top-5":
      return state.rules !== "traps" || state.isAssignedActor === true;
    case "rakkibha":
      return state.myTeamFinished !== true && state.phase !== "completed";
    default:
      // Bomb lists its actions for the one acting phone only.
      return true;
  }
}

function closestCanAct(state: GameplayRuntimeSnapshot["modeState"]): boolean {
  if (state.phase === "revealed" || state.phase === "completed") return false;
  if (state.isAssignedActor !== true) return false;
  const team = String(state.actorTeamId ?? "");
  // «تقليد الصوت» is played one team at a time.
  if (state.voiceTurnTeamId && state.voiceTurnTeamId !== team) return false;
  return (
    parse<Record<string, boolean>>(state.submissionStatusJson, {})[team] !==
    true
  );
}

export interface ActingPlayer {
  participantId: string;
  /** Choosing something rather than answering a question. */
  choosing: boolean;
}

/**
 * The one player the shared screen may name as acting now.
 *
 * Only where the projection already tells the shared screen who it is. Where it
 * does not (اكشفني, من أول نغمة, القطعة الغريبة, لقطة), or where several phones
 * act at once, there is no single name and this returns nothing.
 */
export function actingPlayerOf(
  gameplay?: GameplayRuntimeSnapshot,
): ActingPlayer | undefined {
  const state = gameplay?.modeState;
  if (!gameplay || !state) return undefined;
  if ((state as { awaitingPresentation?: unknown }).awaitingPresentation) {
    return undefined;
  }
  const named = (id?: string | null, choosing = false) =>
    id ? { participantId: id, choosing } : undefined;

  switch (gameplay.mode?.key) {
    case "bomb":
      return gameplay.activeRound?.status === "active" &&
        gameplay.activeRound.modeState.phase === "presenting"
        ? named(gameplay.activeRound.activeParticipantId)
        : undefined;
    case "top-5":
      // Both teams plant at once, so only a turn has one name to say.
      if (state.rules === "traps") {
        return named(
          typeof state.pickerParticipantId === "string"
            ? state.pickerParticipantId
            : undefined,
          true,
        );
      }
      return gameplay.activeRound?.status === "active"
        ? named(gameplay.activeRound.activeParticipantId, true)
        : undefined;
    case "combo": {
      const view = readComboView(state);
      if (view.phase === "question") return named(view.assignedParticipantId);
      return view.phase === "decision"
        ? named(view.assignedParticipantId, true)
        : undefined;
    }
    case "marhala": {
      const view = readMarhalaView(state);
      if (view.phase === "question") return named(view.assignedParticipantId);
      return view.phase === "difficulty-choice"
        ? named(view.assignedParticipantId, true)
        : undefined;
    }
    case "moving-xo": {
      const view = readMovingXoView(state);
      if (view.phase === "answering") return named(view.assignedParticipantId);
      return view.phase === "placement"
        ? named(view.assignedParticipantId, true)
        : undefined;
    }
    case "qassa-athar": {
      const view = readQassaAtharView(state);
      return view.phase === "awaiting_guess"
        ? named(view.assignedParticipantId, true)
        : undefined;
    }
    case "closest": {
      const team = state.voiceTurnTeamId;
      if (typeof team !== "string" || state.phase === "revealed") {
        return undefined;
      }
      return named(
        parse<Record<string, string>>(state.assignedParticipantIdsJson, {})[
          team
        ],
      );
    }
    default:
      return undefined;
  }
}

function parse<T>(value: unknown, fallback: T): T {
  if (typeof value !== "string") return fallback;
  try {
    return (JSON.parse(value) as T) ?? fallback;
  } catch {
    return fallback;
  }
}
