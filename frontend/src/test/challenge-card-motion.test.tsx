import { render } from "@testing-library/react";
import gsap from "gsap";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CHALLENGE_CARD_CAPTIONS } from "../features/live-game-session/match/challenge-card.presentation";
import {
  CHALLENGE_MOTION,
  challengeMotion,
} from "../features/live-game-session/match/components/challenge-card-motion";

/** Told in sentences on purpose: both are paused by the owner (2026-12-17). */
const IN_WORDS = ["rakkibha", "one-clue"];

const PICTURED = [
  "read-your-opponent",
  "bomb",
  "closest",
  "top-5",
  "moving-xo",
  "combo",
  "first-note",
  "ekshifni",
  "la-tahriqha",
  "travel-call",
  "eraser",
  "marhala",
  "odd-piece",
  "qassa-athar",
  "laqatha",
];

afterEach(() => {
  vi.restoreAllMocks();
});

describe("challenge card pictures", () => {
  it("draws every challenge but the two told in words", () => {
    expect(Object.keys(CHALLENGE_MOTION).sort()).toEqual([...PICTURED].sort());
    expect(Object.keys(CHALLENGE_CARD_CAPTIONS).sort()).toEqual([...PICTURED].sort());
    for (const key of IN_WORDS) {
      expect(challengeMotion(key), key).toBeUndefined();
      expect(CHALLENGE_CARD_CAPTIONS[key], key).toBeUndefined();
    }
  });

  it.each(PICTURED)("plays «%s» on targets its pictures really draw", (key) => {
    const motion = challengeMotion(key)!;
    const { container } = render(
      <div>
        {Object.values(motion.stages).map((stage, i) => (
          <div key={i}>{stage}</div>
        ))}
      </div>,
    );
    // GSAP warns, rather than throws, when a selector matches nothing.
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const shown: number[] = [];
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ paused: true });
      motion.timeline(tl, (tile) => () => shown.push(tile));
      tl.progress(1);
    }, container);
    ctx.revert();

    expect(warn).not.toHaveBeenCalled();
    // The three tiles light in order: what you do, how you answer, how you win.
    expect(shown).toEqual([0, 1, 2]);
    const names = Array.from(container.querySelectorAll("[data-a]"), (el) =>
      el.getAttribute("data-a"),
    );
    expect(new Set(names).size, "data-a names are unique").toBe(names.length);
  });
});
