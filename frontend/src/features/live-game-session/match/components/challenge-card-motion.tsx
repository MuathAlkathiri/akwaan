"use client";

import gsap from "gsap";
import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import type { ChallengeCardTileKey } from "../challenge-card.presentation";

/**
 * The pre-challenge card's three tiles told as short pictures instead of
 * sentences. Each picture is a small loop drawn in SVG; one GSAP timeline plays
 * them in order, lifting the tile that is playing, so the three read as one
 * story: what you do, how you answer, how you win.
 *
 * The pictures are built from the same few pieces (a team's face, a phone, a
 * button, a tick and a cross, a +1 and a −1), so a new challenge composes its
 * three from them rather than drawing from scratch.
 *
 * Motion is a nicety, never the message: under `prefers-reduced-motion`, or
 * where the browser cannot say (tests), the pictures stand still on their
 * resting frame and the caption under each carries the meaning.
 */
export interface ChallengeMotion {
  stages: Record<ChallengeCardTileKey, ReactNode>;
  /** Builds the loop. Targets are `[data-a="…"]` inside the card. */
  timeline: (tl: gsap.core.Timeline, show: (tile: number) => () => void) => void;
}

const NAVY = "stroke-brand-navy";

/* ── Read your opponent ──────────────────────────────────────────────── */

const ryoPlay = (
  <svg viewBox="0 0 200 120" aria-hidden className="size-full">
    {/* Their team answering on a card of three options. */}
    <rect x="112" y="16" width="74" height="88" rx="12" strokeWidth="2.5" className={`fill-team-1-tint ${NAVY}`} />
    <circle cx="149" cy="12" r="9" strokeWidth="2.5" className={`fill-team-1-base ${NAVY}`} />
    {[32, 54, 76].map((y) => (
      <rect key={y} x="122" y={y} width="54" height="16" rx="8" strokeWidth="2" className={`fill-white ${NAVY}`} />
    ))}
    <rect data-a="pick" x="122" y="54" width="54" height="16" rx="8" strokeWidth="2" opacity="0" className={`fill-team-1-base ${NAVY}`} />
    <circle data-a="tap" cx="168" cy="98" r="7" opacity="0" className="fill-brand-navy" />
    {/* Your team, watching their faces. */}
    <circle cx="52" cy="66" r="34" strokeWidth="2.5" className={`fill-team-2-base ${NAVY}`} />
    <circle cx="38" cy="60" r="10" strokeWidth="2" className={`fill-white ${NAVY}`} />
    <circle cx="66" cy="60" r="10" strokeWidth="2" className={`fill-white ${NAVY}`} />
    <g data-a="pupils" className="fill-brand-navy">
      <circle cx="38" cy="60" r="4.5" />
      <circle cx="66" cy="60" r="4.5" />
    </g>
    <path data-a="brow" d="M27 45 l14 4 M77 45 l-14 4" strokeWidth="3" strokeLinecap="round" className={NAVY} />
    <path d="M42 84 q10 5 20 0" fill="none" strokeWidth="2.5" strokeLinecap="round" className={NAVY} />
    <g data-a="hmm">
      <circle cx="90" cy="22" r="13" strokeWidth="2" className={`fill-white ${NAVY}`} />
      <text x="90" y="28" textAnchor="middle" fontSize="17" fontWeight="800" className="fill-brand-purple">
        ؟
      </text>
    </g>
  </svg>
);

const ryoAnswer = (
  <svg viewBox="0 0 200 120" aria-hidden className="size-full">
    <rect x="62" y="6" width="76" height="108" rx="14" strokeWidth="2.5" className={`fill-white ${NAVY}`} />
    <rect x="88" y="12" width="24" height="4" rx="2" className="fill-brand-navy" />
    <g data-a="trust">
      <rect x="70" y="30" width="60" height="30" rx="10" strokeWidth="2" className={`fill-brand-mint-tint ${NAVY}`} />
      <rect data-a="trust-on" x="70" y="30" width="60" height="30" rx="10" strokeWidth="3" opacity="0" className={`fill-brand-mint ${NAVY}`} />
      <text x="100" y="50" textAnchor="middle" fontSize="12" fontWeight="700" className="fill-brand-navy">
        متأكد
      </text>
    </g>
    <g data-a="doubt">
      <rect x="70" y="70" width="60" height="30" rx="10" strokeWidth="2" className={`fill-brand-coral-tint ${NAVY}`} />
      <rect data-a="doubt-on" x="70" y="70" width="60" height="30" rx="10" strokeWidth="3" opacity="0" className={`fill-brand-coral ${NAVY}`} />
      <text x="100" y="90" textAnchor="middle" fontSize="12" fontWeight="700" className="fill-brand-navy">
        شاكك
      </text>
    </g>
    <g data-a="finger" opacity="0" className="fill-brand-navy">
      <circle cx="0" cy="0" r="11" opacity="0.18" />
      <circle cx="0" cy="0" r="6" />
    </g>
  </svg>
);

const ryoWin = (
  <svg viewBox="0 0 200 120" aria-hidden className="size-full">
    <g data-a="chip">
      <rect x="20" y="16" width="66" height="26" rx="13" strokeWidth="2" className={`fill-brand-mint ${NAVY}`} />
      <text x="53" y="34" textAnchor="middle" fontSize="12" fontWeight="700" className="fill-brand-navy">
        متأكد
      </text>
    </g>
    <g data-a="right">
      <circle cx="53" cy="78" r="24" strokeWidth="2.5" className={`fill-brand-mint ${NAVY}`} />
      <path d="M42 78 l8 8 l15 -16" fill="none" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" className={NAVY} />
    </g>
    <g data-a="wrong" opacity="0">
      <circle cx="53" cy="78" r="24" strokeWidth="2.5" className={`fill-brand-coral ${NAVY}`} />
      <path d="M44 69 l18 18 M62 69 l-18 18" strokeWidth="4" strokeLinecap="round" className={NAVY} />
    </g>
    <text data-a="plus" x="140" y="82" textAnchor="middle" fontSize="40" fontWeight="900" direction="ltr" strokeWidth="1.2" className={`fill-brand-mint ${NAVY}`}>
      +1
    </text>
    <text data-a="minus" x="140" y="82" textAnchor="middle" fontSize="40" fontWeight="900" direction="ltr" strokeWidth="1.2" opacity="0" className={`fill-brand-coral ${NAVY}`}>
      −1
    </text>
  </svg>
);

const READ_YOUR_OPPONENT: ChallengeMotion = {
  stages: { play: ryoPlay, answer: ryoAnswer, win: ryoWin },
  timeline: (tl, show) => {
    const c = { transformOrigin: "50% 50%" };
    const a = (name: string) => `[data-a="${name}"]`;
    tl.set(a("finger"), { x: 175, y: 112 })
      // 1 · they answer, you watch their faces
      .call(show(0))
      .set([a("hmm"), a("tap"), a("pick")], { opacity: 0 })
      .set(a("pupils"), { x: 0, y: 0 })
      .to(a("pupils"), { x: 5, duration: 0.35 })
      .to(a("tap"), { opacity: 1, duration: 0.15 }, "+=.15")
      .fromTo(a("tap"), { attr: { cx: 168, cy: 98 } }, { attr: { cx: 149, cy: 62 }, duration: 0.45 })
      .to(a("pick"), { opacity: 1, duration: 0.15 })
      .to(a("tap"), { opacity: 0, duration: 0.2 })
      .to(a("pupils"), { x: -2, y: 2, duration: 0.3 }, "+=.1")
      .to(a("pupils"), { x: 5, y: 0, duration: 0.3 })
      .to(a("brow"), { y: -3, duration: 0.2 }, "<")
      .fromTo(a("hmm"), { opacity: 0, scale: 0.3, ...c }, { opacity: 1, scale: 1, duration: 0.35, ease: "back.out(3)", immediateRender: false })
      .to(a("brow"), { y: 0, duration: 0.2 }, "+=.5")
      // 2 · tap «متأكد», then «شاكك»
      .call(show(1))
      .set([a("trust-on"), a("doubt-on")], { opacity: 0 })
      .to(a("finger"), { opacity: 1, x: 110, y: 52, duration: 0.5 })
      .to(a("trust"), { scale: 0.92, ...c, duration: 0.12 })
      .to(a("trust-on"), { opacity: 1, duration: 0.12 }, "<")
      .to(a("trust"), { scale: 1, duration: 0.2 })
      .to(a("finger"), { x: 110, y: 92, duration: 0.45 }, "+=.4")
      .set(a("trust-on"), { opacity: 0 })
      .to(a("doubt"), { scale: 0.92, ...c, duration: 0.12 })
      .to(a("doubt-on"), { opacity: 1, duration: 0.12 }, "<")
      .to(a("doubt"), { scale: 1, duration: 0.2 })
      .to(a("finger"), { opacity: 0, x: 175, y: 112, duration: 0.4 }, "+=.4")
      // 3 · a right read is +1, a wrong one −1
      .call(show(2))
      .set([a("plus"), a("minus"), a("wrong")], { opacity: 0 })
      .set(a("right"), { opacity: 1 })
      .fromTo(a("chip"), { scale: 0.4, ...c }, { scale: 1, duration: 0.3, ease: "back.out(3)", immediateRender: false })
      .fromTo(a("right"), { scale: 0, ...c }, { scale: 1, duration: 0.35, ease: "back.out(2.5)", immediateRender: false })
      .fromTo(a("plus"), { opacity: 0, y: 14, scale: 0.6, ...c }, { opacity: 1, y: 0, scale: 1, duration: 0.4, ease: "back.out(3)", immediateRender: false })
      .to(a("plus"), { opacity: 0, y: -12, duration: 0.3 }, "+=.7")
      .to(a("right"), { opacity: 0, scale: 0.6, duration: 0.2 }, "<")
      .fromTo(a("wrong"), { opacity: 0, scale: 0, ...c }, { opacity: 1, scale: 1, duration: 0.35, ease: "back.out(2.5)", immediateRender: false })
      .fromTo(a("minus"), { opacity: 0, y: 14, scale: 0.6, ...c }, { opacity: 1, y: 0, scale: 1, duration: 0.4, ease: "back.out(3)", immediateRender: false })
      .to({}, { duration: 0.9 });
  },
};

/** The challenges whose card is told in pictures. The rest keep sentences. */
export const CHALLENGE_MOTION: Record<string, ChallengeMotion> = {
  "read-your-opponent": READ_YOUR_OPPONENT,
};

export function challengeMotion(key: string): ChallengeMotion | undefined {
  return Object.prototype.hasOwnProperty.call(CHALLENGE_MOTION, key)
    ? CHALLENGE_MOTION[key]
    : undefined;
}

function prefersMotion() {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Plays a challenge's loop inside `scope` and reports which tile is on, or
 * -1 when nothing plays (reduced motion), in which case no tile is lifted.
 */
export function useChallengeMotion(
  motion: ChallengeMotion | undefined,
  scope: RefObject<HTMLElement | null>,
) {
  const [active, setActive] = useState(-1);
  const motionRef = useRef(motion);
  motionRef.current = motion;
  useEffect(() => {
    const current = motionRef.current;
    if (!current || !scope.current || !prefersMotion()) return;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        repeat: -1,
        repeatDelay: 0.6,
        defaults: { ease: "power2.out" },
      });
      current.timeline(tl, (tile) => () => setActive(tile));
    }, scope.current);
    return () => {
      ctx.revert();
      setActive(-1);
    };
  }, [motion, scope]);
  return active;
}
