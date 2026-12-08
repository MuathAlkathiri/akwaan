"use client";

import gsap from "gsap";
import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import type { ChallengeCardTileKey } from "../challenge-card.presentation";
import {
  a,
  Btn,
  Cross,
  Finger,
  Num,
  ORIGIN,
  pop,
  Stage,
  tap,
  Tick,
  Word,
  FILL,
  NAVY,
} from "./challenge-motion-kit";
import { SCENES } from "./challenge-motion-scenes";

/**
 * The pre-challenge card's three tiles told as short pictures instead of
 * sentences. Each picture is a small loop drawn in SVG; one GSAP timeline plays
 * them in order, lifting the tile that is playing, so the three read as one
 * story: what you do, how you answer, how you win.
 *
 * The pictures are built from the same few pieces (`challenge-motion-kit`),
 * so a new challenge composes its three from them rather than drawing from
 * scratch. Names given to `data-a` must be unique across a challenge's three
 * pictures: the timeline finds them anywhere in the card.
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

/* ── Read your opponent ──────────────────────────────────────────────── */

const READ_YOUR_OPPONENT: ChallengeMotion = {
  stages: {
    play: (
      <Stage>
        {/* Their team answering on a card of three options. */}
        <rect x="112" y="16" width="74" height="88" rx="12" strokeWidth="2.5" className={`${FILL["t1-tint"]} ${NAVY}`} />
        <circle cx="149" cy="12" r="9" strokeWidth="2.5" className={`${FILL.t1} ${NAVY}`} />
        {[32, 54, 76].map((y) => (
          <rect key={y} x="122" y={y} width="54" height="16" rx="8" strokeWidth="2" className={`${FILL.white} ${NAVY}`} />
        ))}
        <rect data-a="ryo-pick" x="122" y="54" width="54" height="16" rx="8" strokeWidth="2" className={`${FILL.t1} ${NAVY}`} />
        <circle data-a="ryo-tap" cx="168" cy="98" r="7" opacity="0" className={FILL.navy} />
        {/* Your team, watching their faces. */}
        <circle cx="52" cy="66" r="34" strokeWidth="2.5" className={`${FILL.t2} ${NAVY}`} />
        <circle cx="38" cy="60" r="10" strokeWidth="2" className={`${FILL.white} ${NAVY}`} />
        <circle cx="66" cy="60" r="10" strokeWidth="2" className={`${FILL.white} ${NAVY}`} />
        <g data-a="ryo-pupils" className={FILL.navy}>
          <circle cx="43" cy="60" r="4.5" />
          <circle cx="71" cy="60" r="4.5" />
        </g>
        <path data-a="ryo-brow" d="M27 45 l14 4 M77 45 l-14 4" strokeWidth="3" strokeLinecap="round" className={NAVY} />
        <path d="M42 84 q10 5 20 0" fill="none" strokeWidth="2.5" strokeLinecap="round" className={NAVY} />
        <g data-a="ryo-hmm">
          <circle cx="90" cy="22" r="13" strokeWidth="2" className={`${FILL.white} ${NAVY}`} />
          <Word x={90} y={28} size={17} tone="purple">؟</Word>
        </g>
      </Stage>
    ),
    answer: (
      <Stage>
        <rect x="62" y="6" width="76" height="108" rx="14" strokeWidth="2.5" className={`${FILL.white} ${NAVY}`} />
        <rect x="88" y="12" width="24" height="4" rx="2" className={FILL.navy} />
        <Btn x={70} y={30} w={60} h={30} label="متأكد" rest="mint-tint" on="mint" a="ryo-trust" onA="ryo-trust-on" />
        <Btn x={70} y={70} w={60} h={30} label="شاكك" rest="coral-tint" on="coral" a="ryo-doubt" onA="ryo-doubt-on" />
        <Finger a="ryo-finger" />
      </Stage>
    ),
    win: (
      <Stage>
        <g data-a="ryo-chip">
          <rect x="20" y="16" width="66" height="26" rx="13" strokeWidth="2" className={`${FILL.mint} ${NAVY}`} />
          <Word x={53} y={34}>متأكد</Word>
        </g>
        <Tick x={53} y={78} r={24} a="ryo-right" />
        <Cross x={53} y={78} r={24} a="ryo-wrong" hidden />
        <Num x={140} y={84} size={40} a="ryo-plus">+1</Num>
        <Num x={140} y={84} size={40} tone="coral" a="ryo-minus" hidden>−1</Num>
      </Stage>
    ),
  },
  timeline: (tl, show) => {
    tl.set(a("ryo-finger"), { x: 175, y: 112 })
      // 1 · they answer, you watch their faces
      .call(show(0))
      .set([a("ryo-hmm"), a("ryo-tap"), a("ryo-pick")], { opacity: 0 })
      .set(a("ryo-pupils"), { x: -5, y: 0 })
      .to(a("ryo-pupils"), { x: 0, duration: 0.35 })
      .to(a("ryo-tap"), { opacity: 1, duration: 0.15 }, "+=.15")
      .fromTo(a("ryo-tap"), { attr: { cx: 168, cy: 98 } }, { attr: { cx: 149, cy: 62 }, duration: 0.45, immediateRender: false })
      .to(a("ryo-pick"), { opacity: 1, duration: 0.15 })
      .to(a("ryo-tap"), { opacity: 0, duration: 0.2 })
      .to(a("ryo-pupils"), { x: -7, y: 2, duration: 0.3 }, "+=.1")
      .to(a("ryo-pupils"), { x: 0, y: 0, duration: 0.3 })
      .to(a("ryo-brow"), { y: -3, duration: 0.2 }, "<");
    pop(tl, a("ryo-hmm"));
    tl.to(a("ryo-brow"), { y: 0, duration: 0.2 }, "+=.5")
      // 2 · tap «متأكد», then «شاكك»
      .call(show(1))
      .set([a("ryo-trust-on"), a("ryo-doubt-on")], { opacity: 0 });
    tap(tl, a("ryo-trust"), a("ryo-trust-on"), 122, 54, a("ryo-finger"));
    tl.to(a("ryo-finger"), { x: 122, y: 94, duration: 0.45 }, "+=.4")
      .set(a("ryo-trust-on"), { opacity: 0 })
      .to(a("ryo-doubt"), { scale: 0.92, ...ORIGIN, duration: 0.12 })
      .to(a("ryo-doubt-on"), { opacity: 1, duration: 0.12 }, "<")
      .to(a("ryo-doubt"), { scale: 1, duration: 0.2 })
      .to(a("ryo-finger"), { opacity: 0, x: 175, y: 112, duration: 0.4 }, "+=.4")
      // 3 · a right read is +1, a wrong one −1
      .call(show(2))
      .set([a("ryo-plus"), a("ryo-minus"), a("ryo-wrong")], { opacity: 0 })
      .set(a("ryo-right"), { opacity: 1 });
    pop(tl, a("ryo-chip"));
    pop(tl, a("ryo-right"));
    pop(tl, a("ryo-plus"));
    tl.to(a("ryo-plus"), { opacity: 0, y: -12, duration: 0.3 }, "+=.7").to(
      a("ryo-right"),
      { opacity: 0, scale: 0.6, duration: 0.2 },
      "<",
    );
    pop(tl, a("ryo-wrong"));
    pop(tl, a("ryo-minus"));
    tl.to({}, { duration: 0.9 })
      // Leave the last frame as the still picture shows it.
      .set(a("ryo-minus"), { opacity: 0, y: 0 })
      .set(a("ryo-wrong"), { opacity: 0 })
      .set([a("ryo-plus"), a("ryo-right")], { opacity: 1, y: 0, scale: 1 });
  },
};

/** The challenges whose card is told in pictures. The rest keep sentences. */
export const CHALLENGE_MOTION: Record<string, ChallengeMotion> = {
  "read-your-opponent": READ_YOUR_OPPONENT,
  ...SCENES,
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
