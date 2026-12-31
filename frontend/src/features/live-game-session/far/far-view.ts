"use client";

import { createContext, useContext } from "react";
import { CLOSEST_VOICE_MIMIC_MODE } from "../closest-value";
import { readComboView } from "../match/combo.presentation";
import { readTravelCallView } from "../match/travel-call.presentation";
import { readEkshifniView } from "../match/ekshifni.presentation";
import { readEraserView } from "../match/eraser.presentation";
import { readMarhalaView } from "../match/marhala.presentation";
import { readMovingXoView } from "../match/moving-xo.presentation";
import { readOddPieceHotspotView } from "../match/odd-piece.presentation";
import { readQassaAtharView } from "../match/qassa-athar.presentation";
import { phoneCanAct } from "../match/phone-turn";
import { readPicker } from "../match/next-pick";
import type { GameplayRuntimeSnapshot, LiveSessionSnapshot } from "../model";
import type { CopyBoard } from "./copy-bridge";

/** What the phone of a player who has everything on it is showing. */
export interface FarView {
  /** The TV's copy stands over the controls; else the phone's own full screen. */
  copyUp: boolean;
  /** اكشفني's open picture, from that copy: the server sends a phone none. */
  board?: CopyBoard | undefined;
}

const FarViewContext = createContext<FarView | undefined>(undefined);
export const FarViewProvider = FarViewContext.Provider;

/** `undefined` on every other phone, which then draws what it always did. */
export const useFarView = () => useContext(FarViewContext);

const isBoardOf = (
  board: CopyBoard | undefined,
  runtime: Pick<GameplayRuntimeSnapshot, "runtimeId">,
  imageIndex: number,
) => board?.runtimeId === runtime.runtimeId && board.imageIndex === imageIndex;

/** The picture this phone shows for `runtime`, while no copy stands over it. */
export function useFarBoard(
  runtime: Pick<GameplayRuntimeSnapshot, "runtimeId">,
  imageIndex: number,
): CopyBoard | undefined {
  const view = useFarView();
  return view && !view.copyUp && isBoardOf(view.board, runtime, imageIndex)
    ? view.board
    : undefined;
}

/**
 * Whether this phone must also show the question the room reads on the TV:
 * a far player's phone while no copy of the TV stands over it.
 */
export function useShowsQuestion(): boolean {
  const view = useFarView();
  return view !== undefined && !view.copyUp;
}

const read = <T>(value: unknown): T | undefined => {
  if (typeof value !== "string") return undefined;
  try {
    return JSON.parse(value) as T;
  } catch {
    return undefined;
  }
};
type Media = { media?: { type?: string } | null | undefined } | null;
const isClip = (item: Media | undefined) =>
  item?.media?.type === "audio" || item?.media?.type === "video";

/**
 * Whether the TV's copy stands over the controls now.
 *
 * Only a question of football's four challenges has a full phone screen, and
 * only one without a clip to watch: that plays in the copy. The reveal is the
 * TV's to tell, so the copy is back for it. A challenge whose controls already
 * hold the question and need the whole phone has it while its player acts, and
 * so has the drawing in «رسمسح». Every other moment and challenge has the copy.
 * Before the Match the room's own page says all there is.
 */
export function copyStandsUp(
  snapshot: LiveSessionSnapshot | undefined,
  /** Whose phone, and the server's time: for the turn, and a question's end. */
  {
    participantId,
    serverNowMs,
    board,
  }: {
    participantId?: string | undefined;
    serverNowMs?: number | undefined;
    board?: CopyBoard | undefined;
  } = {},
) {
  if (!snapshot?.match) return false;
  if (snapshot.status === "waiting" || snapshot.status === "ready") {
    return false;
  }
  // Whoever picks the next challenge has the whole board on their phone.
  if (
    snapshot.match.stage.key === "board" &&
    participantId &&
    readPicker(snapshot.match)?.participantId === participantId
  ) {
    return false;
  }
  const runtime = snapshot.gameplay;
  if (snapshot.match.stage.key !== "challenge" || !runtime) return true;
  const state = (runtime.modeState ?? {}) as Record<string, unknown>;
  const round = runtime.activeRound;
  switch (runtime.mode.key) {
    // Its dial and its answer need the whole phone. A sound is only heard, and
    // the copy sounds out of sight too.
    case "bomb": {
      if (snapshot.bombResult || round?.modeState?.phase === "boom") {
        return true;
      }
      // The closed question stays up with its answer for a moment, while the
      // server is already on the next.
      const beat = read<{ until?: string; mediaType?: string } | null>(
        state.beatJson,
      );
      if (
        beat?.until &&
        serverNowMs !== undefined &&
        serverNowMs < Date.parse(beat.until)
      ) {
        return beat.mediaType === "video";
      }
      return (
        round?.modeState?.mediaType === "video" ||
        (runtime.currentItem as Media | undefined)?.media?.type === "video"
      );
    }
    case "closest": {
      const item = read<{
        media?: { type?: string };
        slider?: { mode?: string };
      }>(state.currentItemJson);
      return (
        state.phase === "revealed" ||
        state.phase === "completed" ||
        item?.slider?.mode === CLOSEST_VOICE_MIMIC_MODE ||
        isClip(item)
      );
    }
    case "read-your-opponent":
      return (
        Boolean(round?.interaction?.outcome) ||
        state.phase === "completed" ||
        isClip(read<Media>(round?.interaction?.prompt?.payload.itemJson))
      );
    case "top-5":
      // The ten names are on the phone for every plant and every turn, its own
      // or the other side's; what a name was, and the end, are the room's.
      if (state.rules === "traps") {
        return state.phase !== "planting" && state.phase !== "picking";
      }
      return (
        state.phase === "completed" || round?.modeState?.phase === "completed"
      );
    case "eraser":
      return readEraserView(runtime.modeState).phase !== "drawing";
    // The question, its picture and what is pressed are all on the phone already,
    // and need all of it.
    case "moving-xo": {
      const view = readMovingXoView(state);
      return view.phase === "answering" && view.question
        ? isClip(view.question)
        : view.phase !== "placement" || !phoneCanAct(runtime);
    }
    // Both sides need the question: one answers it, one bets on it.
    case "combo": {
      const view = readComboView(state);
      return view.phase !== "question" || !view.prompt;
    }
    // Its picture is on the phone once the copy has handed it over.
    case "ekshifni": {
      const view = readEkshifniView(runtime.modeState ?? {});
      return (
        view.phase !== "playing" || !isBoardOf(board, runtime, view.imageIndex)
      );
    }
    // The traveller's photo is on no other screen, and the map is pressed: both
    // need the phone. A player with neither watches the room's.
    case "travel-call": {
      const view = readTravelCallView(runtime.modeState ?? {});
      return !(
        (view.isTraveller &&
          view.traveller &&
          (view.phase === "briefing" || view.phase === "playing")) ||
        (view.phase === "playing" && !view.hasSeenPhoto)
      );
    }
    // The picture is searched and touched on the phone, by a teammate too.
    case "odd-piece": {
      const view = readOddPieceHotspotView(runtime.modeState ?? {});
      return (
        !view.modifiedImage ||
        (view.phase !== "open" && view.phase !== "answering")
      );
    }
    // The whole list of animals to pick from, for the side that guesses.
    case "qassa-athar": {
      const view = readQassaAtharView(runtime.modeState ?? {});
      return view.phase !== "awaiting_guess" || !view.isActiveTeam;
    }
    // Every clue so far and the answer under them, until this side is done.
    case "one-clue":
      return (
        state.phase !== "collecting" ||
        state.ownAnswerLocked === true ||
        (read<string[]>(state.eliminatedTeamIdsJson) ?? []).includes(
          String(state.actorTeamId ?? ""),
        )
      );
    case "first-note":
    case "la-tahriqha":
      return !phoneCanAct(runtime);
    // Choosing how hard needs the room's board; answering needs only the phone.
    case "marhala": {
      const view = readMarhalaView(state);
      return view.phase !== "question" || isClip(view) || !phoneCanAct(runtime);
    }
    default:
      return true;
  }
}
