"use client";

import { useMobileParticipantId } from "../match/components/mobile-gameplay-shell";
import type { LiveSessionSnapshot } from "../model";
import { useLiveSession } from "./live-session-context";
import { isOnePlayerASide, seated } from "./one-player-a-side";

export type PhonesOnlyPlayer = LiveSessionSnapshot["participants"][number];

export interface PhonesOnly {
  me: PhonesOnlyPlayer;
  /** One player a side: the words speak to one, and a side is its player. */
  onePlayerASide: boolean;
  /** With one player a side, the other one. Absent until the friend is in. */
  opponent?: PhonesOnlyPlayer;
  /** Everyone on the other side. */
  opponents: PhonesOnlyPlayer[];
  /** This phone opened the room, so it starts the game. */
  isHost: boolean;
  /** The player who opened the room. */
  host?: PhonesOnlyPlayer;
}

/**
 * The players of a Match played on phones only, seen from this phone.
 *
 * `undefined` in every Match with a TV: a screen asks this once, and without
 * an answer it draws exactly what it always did.
 */
export function phonesOnlyOf(
  snapshot: LiveSessionSnapshot | undefined,
  participantId: string | undefined,
): PhonesOnly | undefined {
  if (snapshot?.screens !== "phones") return undefined;
  const me = snapshot.participants.find((one) => one.id === participantId);
  if (!me) return undefined;
  const onePlayerASide = isOnePlayerASide(snapshot);
  const opponents = seated(snapshot).filter((one) => one.teamId !== me.teamId);
  const host = snapshot.participants.find(
    (one) => one.id === snapshot.hostParticipantId,
  );
  return {
    me,
    onePlayerASide,
    opponents,
    ...(onePlayerASide && opponents[0] ? { opponent: opponents[0] } : {}),
    isHost: snapshot.hostParticipantId === me.id,
    ...(host ? { host } : {}),
  };
}

export function usePhonesOnly(participantId?: string): PhonesOnly | undefined {
  const { snapshot } = useLiveSession();
  const fromShell = useMobileParticipantId();
  return phonesOnlyOf(snapshot, participantId ?? fromShell);
}
