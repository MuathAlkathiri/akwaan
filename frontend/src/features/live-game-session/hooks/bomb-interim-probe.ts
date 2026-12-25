/**
 * When a reading still being spoken is worth asking the server about.
 *
 * القنبلة's phone hears a sentence grow word by word. Each new reading could
 * hold the answer, and only the server can say — the phone never learns what
 * is accepted. This decides which readings are sent: not the same one twice,
 * not faster than the server will judge them, and always the newest, so the
 * reading that completes the name is never the one that was dropped.
 */

/** Above the server's own floor (150 ms), so a probe is never thrown away. */
export const BOMB_PROBE_INTERVAL_MS = 250;
/** A room talking over the player makes a long sentence; the name is recent. */
export const BOMB_PROBE_MAX_WORDS = 12;

export interface BombInterimProbe {
  /** A new reading of the sentence in progress. */
  offer: (reading: string) => void;
  /**
   * The same question, waiting for the verdict: does this finished reading hold
   * the answer? Asked past the interval, so the server never drops it.
   */
  ask: (reading: string) => Promise<boolean>;
  /** The picture or the turn changed: nothing waiting belongs to the new one. */
  reset: () => void;
}

export function createBombInterimProbe(
  send: (heard: string) => Promise<boolean> | void,
): BombInterimProbe {
  let lastSentAt = Number.NEGATIVE_INFINITY;
  let lastSent = "";
  let waiting: string | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const fire = (heard: string) => {
    lastSentAt = Date.now();
    lastSent = heard;
    waiting = undefined;
    return send(heard);
  };
  const recentWords = (reading: string) =>
    reading
      .split(/\s+/)
      .filter(Boolean)
      .slice(-BOMB_PROBE_MAX_WORDS)
      .join(" ");

  return {
    offer(reading) {
      const heard = recentWords(reading);
      if (!heard || heard === lastSent) {
        // Back to what was already asked: whatever was waiting is stale.
        if (heard) waiting = undefined;
        return;
      }
      const wait = lastSentAt + BOMB_PROBE_INTERVAL_MS - Date.now();
      if (wait <= 0) {
        fire(heard);
        return;
      }
      waiting = heard;
      if (timer !== undefined) return;
      timer = setTimeout(() => {
        timer = undefined;
        if (waiting !== undefined) fire(waiting);
      }, wait);
    },
    async ask(reading) {
      const wait = lastSentAt + BOMB_PROBE_INTERVAL_MS - Date.now();
      if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
      return (await fire(recentWords(reading))) ?? false;
    },
    reset() {
      if (timer !== undefined) clearTimeout(timer);
      timer = undefined;
      waiting = undefined;
      lastSent = "";
    },
  };
}
