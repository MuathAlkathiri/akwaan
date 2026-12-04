import type { RevealVerdict } from "../components/use-reveal-cue";

/**
 * One resolved question, in the one shape the reveal card understands.
 *
 * Every challenge maps its own state onto this with a small pure adapter, so
 * the card never learns what a bomb or a clue is. The verdict is from the
 * room's point of view: `correct` means some team got it right, `wrong` means
 * the acting team answered and missed, `nobody` means time ran out.
 */
export type RevealMoment = {
  key: string;
  /** The server's instant: drives the beat and the sound. */
  resolvedAt: string;
  verdict: RevealVerdict;
  /** Shown whenever non-empty; an empty string hides the answer row. */
  correctAnswer: string;
  correctMedia?: { kind: "image" | "colour"; value: string };
  teamId?: string | null;
  submittedAnswer?: string | null;
  points?: number;
  detail?: string;
  /**
   * Sound only: no card on any surface and no phone vibration, just the
   * verdict's cue on the room's screen. Bomb sets it for a wrong attempt,
   * whose phone already says so and whose question is still live.
   */
  cueOnly?: true;
};

/** A key unique per item, so a repeated snapshot of one moment is one moment. */
export function revealKey(
  modeKey: string,
  itemIndex: number | string,
  resolvedAt: string,
): string {
  return `${modeKey}:${itemIndex}:${resolvedAt}`;
}
