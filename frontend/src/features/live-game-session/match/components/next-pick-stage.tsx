"use client";

import { useCallback, useRef, useState } from "react";
import type { LiveSessionSnapshot } from "../../model";
import { teamIdentityOf } from "@/lib/team-identity";
import { useLiveSession } from "../../hooks/live-session-context";
import { localizeMatchError } from "../errors/match-errors";
import {
  canPickHere,
  canStartHere,
  pickGroups,
  readPicker,
  startBlockedLine,
  type PickGroup,
} from "../next-pick";
import {
  NextPickPhone,
  NextPickWait,
  PickerStartPhone,
} from "./next-pick-phone";

/**
 * An error line belongs to the state it was refused in. Once that state moves
 * on (a team reconnects, a slot is played, the picker changes) the line is
 * stale and goes; what is true now comes from the snapshot itself.
 */
function startStateKey(match: LiveSessionSnapshot["match"]): string {
  const preflight = match?.unified.preflight;
  return JSON.stringify([
    match ? canStartHere(match) : false,
    preflight?.readyToLaunch ?? null,
    preflight?.blockingReasons ?? [],
  ]);
}

function pickStateKey(match: LiveSessionSnapshot["match"]): string {
  return JSON.stringify([
    readPicker(match)?.participantId ?? null,
    (match?.unified.board.positions ?? []).map(
      (position) => `${position.positionKey}:${position.status}`,
    ),
  ]);
}

/**
 * Who chooses the next challenge, on a phone, on the board or a challenge
 * result: the picker gets the three World cards, everyone else whose turn it
 * is not gets «اختيار التحدي الجاي عند …». `null` when the server named no picker
 * (nobody connected, or an older server): the phone keeps its old wait.
 */
export function usePhoneNextPick(participantId: string | undefined) {
  const { snapshot } = useLiveSession();
  const match = snapshot?.match;
  const picker = readPicker(match);
  if (!participantId || !snapshot || !match || !picker) return null;
  if (canPickHere(match)) return <PhoneNextPick />;
  // The picker's own phone without the action (a snapshot in between) waits
  // on its old screen rather than offering cards the server would refuse.
  if (picker.participantId === participantId) return null;
  const person = snapshot.participants.find(
    (entry) => entry.id === picker.participantId,
  );
  if (!person) return null;
  return (
    <NextPickWait
      name={person.displayName}
      avatarKey={person.avatarKey}
      slot={teamIdentityOf(picker.teamId, snapshot.teams).slot}
      alone={snapshot.screens === "phones"}
    />
  );
}

function PhoneNextPick() {
  const { snapshot, pickNextChallenge, resync } = useLiveSession();
  const [pendingKey, setPendingKey] = useState<string>();
  const [failure, setFailure] = useState<{ message: string; key: string }>();
  const snapshotRef = useRef(snapshot);
  snapshotRef.current = snapshot;
  // One id per tapped position, so a retry is a replay rather than a second pick.
  const command = useRef<{ key: string; id: string }>();
  const match = snapshot?.match;

  const pick = useCallback(
    async (group: PickGroup, positionKey: string) => {
      if (pendingKey !== undefined || !pickNextChallenge) return;
      const position = group.positions.find(
        (entry) => entry.positionKey === positionKey,
      );
      if (!position) return;
      if (command.current?.key !== positionKey) {
        command.current = { key: positionKey, id: crypto.randomUUID() };
      }
      setPendingKey(positionKey);
      setFailure(undefined);
      try {
        await pickNextChallenge({
          commandId: command.current.id,
          occurrenceIndex: position.occurrenceIndex,
          slotKey: position.slotKey,
        });
        command.current = undefined;
      } catch (cause) {
        setFailure({
          message: localizeMatchError(cause).message,
          key: pickStateKey(snapshotRef.current?.match),
        });
        // Lost a race or read an old board: the fresh state answers both.
        command.current = undefined;
        resync?.();
      } finally {
        setPendingKey(undefined);
      }
    },
    [pendingKey, pickNextChallenge, resync],
  );

  if (!match) return null;
  // Once the state moves on, the refusal is history, even if it moves back.
  const stale = failure !== undefined && failure.key !== pickStateKey(match);
  if (stale) setFailure(undefined);
  const error = !stale ? failure?.message : undefined;
  return (
    <NextPickPhone
      groups={pickGroups(
        match.unified.occurrences,
        match.unified.board.positions,
      )}
      {...(pendingKey !== undefined ? { pendingKey } : {})}
      {...(error ? { error } : {})}
      alone={snapshot?.screens === "phones"}
      onPick={(group, key) => void pick(group, key)}
    />
  );
}

/**
 * The picker's phone at the preflight: «ابدأ التحدي». `null` on every other
 * phone, which keeps its own preflight screen.
 */
export function usePhonePickerStart(participantId: string | undefined) {
  const { snapshot } = useLiveSession();
  const match = snapshot?.match;
  const picker = readPicker(match);
  const preflight = match?.unified.preflight;
  if (!participantId || !match || !preflight || !picker) return null;
  // The picker keeps «ابدأ التحدي» (off, with the reason) while the room is
  // not ready; the action alone would hide it exactly when it should explain.
  if (picker.participantId !== participantId && !canStartHere(match)) {
    return null;
  }
  return <PhonePickerStart />;
}

function PhonePickerStart() {
  const { snapshot, startPickedChallenge, resync } = useLiveSession();
  const [starting, setStarting] = useState(false);
  const [failure, setFailure] = useState<{ message: string; key: string }>();
  const snapshotRef = useRef(snapshot);
  snapshotRef.current = snapshot;
  const commandId = useRef<string>();
  // A ref as well as state: two taps inside one frame both see `false` in
  // state, but only the first finds the ref clear.
  const inFlight = useRef(false);
  const match = snapshot?.match;
  const preflight = match?.unified.preflight;

  const start = useCallback(async () => {
    if (inFlight.current || !startPickedChallenge) return;
    inFlight.current = true;
    setStarting(true);
    setFailure(undefined);
    commandId.current ??= crypto.randomUUID();
    try {
      await startPickedChallenge({ commandId: commandId.current });
      commandId.current = undefined;
    } catch (cause) {
      setFailure({
        message: localizeMatchError(cause).message,
        key: startStateKey(snapshotRef.current?.match),
      });
      commandId.current = undefined;
      resync?.();
    } finally {
      inFlight.current = false;
      setStarting(false);
    }
  }, [resync, startPickedChallenge]);

  if (!match || !preflight) return null;
  const canStart = canStartHere(match) && Boolean(startPickedChallenge);
  // Enabled, disabled and the reason are read from the snapshot every render;
  // a refusal's own line stays only while nothing it depended on has changed,
  // and never doubles the reason the snapshot already gives.
  const blockedLine = startBlockedLine(
    preflight.blockingReasons,
    snapshot?.screens === "phones",
  );
  // Once the state moves on, the refusal is history, even if it moves back.
  const stale = failure !== undefined && failure.key !== startStateKey(match);
  if (stale) setFailure(undefined);
  const error = !stale && !blockedLine ? failure?.message : undefined;
  return (
    <PickerStartPhone
      challengeName={preflight.challengeName}
      {...(preflight.worldName ? { worldName: preflight.worldName } : {})}
      canStart={canStart}
      starting={starting}
      {...(blockedLine ? { blockedLine } : {})}
      {...(error ? { error } : {})}
      {...(snapshot?.screens === "phones"
        ? { howToPlay: preflight.challengeKey }
        : {})}
      onStart={() => void start()}
    />
  );
}
