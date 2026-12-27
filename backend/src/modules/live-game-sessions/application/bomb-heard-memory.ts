/**
 * What the holder's mic last heard for the question on screen (owner,
 * 2026-12-27: most English names were refused, and a skipped or timed-out
 * question kept no trace of what had been said).
 *
 * A reading that is not the answer changes nothing and is saved nowhere, so it
 * waits here until its question closes; the skip or the timeout then records it
 * beside its event, where a wrong answer already keeps `heard`. In memory and
 * per process: a restart loses at most one question's evidence.
 */
const KEPT_READINGS = 3;
const MAX_READING = 120;
const MAX_SESSIONS = 2_000;

interface Heard {
  roundId: string;
  itemIndex: number;
  readings: string[];
}

export class BombHeardMemory {
  private readonly bySession = new Map<string, Heard>();

  note(
    sessionId: string,
    roundId: string,
    itemIndex: number,
    reading: string,
  ): void {
    const said = reading
      .replace(/\p{Cf}/gu, '')
      .trim()
      .slice(-MAX_READING);
    if (!said) return;
    let heard = this.bySession.get(sessionId);
    if (heard?.roundId !== roundId || heard.itemIndex !== itemIndex) {
      if (this.bySession.size >= MAX_SESSIONS) this.bySession.clear();
      heard = { roundId, itemIndex, readings: [] };
      this.bySession.set(sessionId, heard);
    }
    const last = heard.readings.at(-1);
    // A sentence grows as it is said: keep its longest form, not every step.
    if (last !== undefined && said.startsWith(last)) heard.readings.pop();
    heard.readings.push(said);
    heard.readings = heard.readings.slice(-KEPT_READINGS);
  }

  /** What was heard for this question, oldest first, or nothing. */
  recall(
    sessionId: string,
    roundId: string,
    itemIndex: number,
  ): string | undefined {
    const heard = this.bySession.get(sessionId);
    return heard?.roundId === roundId && heard.itemIndex === itemIndex
      ? heard.readings.join(' | ')
      : undefined;
  }
}
