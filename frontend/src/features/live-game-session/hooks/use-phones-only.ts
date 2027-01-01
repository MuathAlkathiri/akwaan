"use client";

import { useMobileParticipantId } from "../match/components/mobile-gameplay-shell";
import type { LiveSessionSnapshot } from "../model";
import { useLiveSession } from "./live-session-context";

export type PhonesOnlyPlayer = LiveSessionSnapshot["participants"][number];

export interface PhonesOnly {
  me: PhonesOnlyPlayer;
  /** Absent until the friend is in. */
  opponent?: PhonesOnlyPlayer;
  /** This phone opened the room, so it starts the game. */
  isHost: boolean;
  /** The player who opened the room. */
  host?: PhonesOnlyPlayer;
}

/**
 * The two players of a Match played on phones only, seen from this phone.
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
  const opponent = snapshot.participants.find(
    (one) =>
      one.role === "team-player" &&
      one.id !== me.id &&
      one.presence !== "removed",
  );
  const host = snapshot.participants.find(
    (one) => one.id === snapshot.hostParticipantId,
  );
  return {
    me,
    ...(opponent ? { opponent } : {}),
    isHost: snapshot.hostParticipantId === me.id,
    ...(host ? { host } : {}),
  };
}

export function usePhonesOnly(participantId?: string): PhonesOnly | undefined {
  const { snapshot } = useLiveSession();
  const fromShell = useMobileParticipantId();
  return phonesOnlyOf(snapshot, participantId ?? fromShell);
}
