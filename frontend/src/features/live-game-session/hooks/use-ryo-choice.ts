"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type RyoChoiceAck = { ok: true } | { ok: false; code: string };

/** Answers that sending again cannot change. */
const FINAL = new Set([
  "RYO_CHOICE_UNAVAILABLE",
  "SUBMISSION_POLICY_VIOLATION",
  "INVALID_RYO_SUBMISSION",
  "RYO_NOT_ASSIGNED_PARTICIPANT",
]);
const RETRY_MS = 600;
const MAX_TRIES = 6;

/**
 * A pick only this phone and the server know about.
 *
 * The server answers it to nobody else, and does not announce it here either,
 * so the phone shows its own latest pick and falls back to the server's
 * (`stored`) after a reload. One save is in flight at a time and only the
 * latest pick follows it, so quick changes of mind land in order.
 *
 * `save: false` holds the pick on the phone, for a read whose first word is
 * still on its way as an ordinary submission.
 */
export function useRyoChoice<T extends string>(input: {
  /** The question and the player: a new one starts with nothing picked. */
  id: string;
  stored: T | undefined;
  save: boolean;
  send: (value: T) => Promise<RyoChoiceAck>;
}): { value: T | undefined; choose: (value: T) => void } {
  const { id, stored, save } = input;
  const [local, setLocal] = useState<{ id: string; value: T }>();
  const value = local?.id === id ? local.value : stored;
  // Gone with its question or its turn. A pick kept across a turn that left and
  // came back would write over what the replacement chose in between.
  if (local && local.id !== id) setLocal(undefined);

  const send = useRef(input.send);
  send.current = input.send;
  const kept = useRef<{ id: string; value: T | undefined }>({
    id,
    value: stored,
  });
  if (kept.current.id !== id || (!local && stored !== undefined)) {
    kept.current = { id, value: stored };
  }
  const wanted = useRef<{ id: string; value: T | undefined }>({ id, value });
  wanted.current = { id, value };
  const saving = useRef(false);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  const allowed = useRef(save);
  allowed.current = save;

  const flush = useCallback(async () => {
    if (saving.current) return;
    saving.current = true;
    let tries = 0;
    try {
      while (alive.current && allowed.current) {
        const next = { ...wanted.current };
        if (next.value === undefined || kept.current.value === next.value)
          return;
        const ack = await send
          .current(next.value)
          .catch((): RyoChoiceAck => ({ ok: false, code: "NO_ANSWER" }));
        if (wanted.current.id !== next.id) continue;
        if (ack.ok) {
          kept.current = { id: next.id, value: next.value };
          tries = 0;
          continue;
        }
        tries += 1;
        if (FINAL.has(ack.code) || tries >= MAX_TRIES) {
          // Not kept, so the phone must not go on claiming it was.
          const back = kept.current.value;
          wanted.current = { id: next.id, value: back };
          setLocal(
            back === undefined ? undefined : { id: next.id, value: back },
          );
          return;
        }
        await new Promise((resolve) => setTimeout(resolve, RETRY_MS));
      }
    } finally {
      saving.current = false;
    }
  }, []);

  useEffect(() => {
    if (save) void flush();
  }, [save, value, id, flush]);

  const choose = useCallback(
    (next: T) => {
      wanted.current = { id, value: next };
      setLocal({ id, value: next });
    },
    [id],
  );
  return { value, choose };
}
