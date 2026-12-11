import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { PLAYER_CHARACTERS } from "../../components/player-characters";

/**
 * The pieces every «كيف تنلعب» picture is drawn from: a stage, a team's face,
 * a phone, a button, a tick and a cross, a number, a finger. Each is plain SVG
 * in the sticker style — navy outline, flat brand fill — on a 200×120 stage.
 *
 * Anything a timeline moves carries `data-a`, which the timeline targets as
 * `[data-a="…"]` inside the card. Every picture's resting frame (what it shows
 * with no motion at all) has to read on its own.
 */

export const NAVY = "stroke-brand-navy";

export const FILL = {
  white: "fill-white",
  navy: "fill-brand-navy",
  mint: "fill-brand-mint",
  "mint-tint": "fill-brand-mint-tint",
  coral: "fill-brand-coral",
  "coral-tint": "fill-brand-coral-tint",
  gold: "fill-brand-gold",
  lavender: "fill-brand-lavender",
  purple: "fill-brand-purple",
  cyan: "fill-brand-cyan",
  t1: "fill-team-1-base",
  t2: "fill-team-2-base",
  "t1-tint": "fill-team-1-tint",
} as const;
export type Tone = keyof typeof FILL;

export const a = (name: string) => `[data-a="${name}"]`;

/** Scales and turns a piece about its own centre. */
export const ORIGIN = { transformOrigin: "50% 50%" } as const;

export function Stage({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 200 120" aria-hidden className="size-full">
      {children}
    </svg>
  );
}

/** Words on the stage, in the display face. */
export function Word({
  x,
  y,
  size = 12,
  tone = "navy",
  a: name,
  children,
}: {
  x: number;
  y: number;
  size?: number;
  tone?: Tone;
  a?: string;
  children: ReactNode;
}) {
  return (
    <text
      data-a={name}
      x={x}
      y={y}
      textAnchor="middle"
      fontSize={size}
      fontWeight={800}
      className={cn("font-display", FILL[tone])}
    >
      {children}
    </text>
  );
}

/**
 * A big score like «+1» or «−5»: a flat fill with a navy outline drawn behind
 * it, so the outline frames the glyph instead of cutting into it.
 */
export function Num({
  x,
  y,
  size = 36,
  tone = "mint",
  a: name,
  hidden,
  children,
}: {
  x: number;
  y: number;
  size?: number;
  tone?: Tone;
  a?: string;
  hidden?: boolean;
  children: ReactNode;
}) {
  return (
    <text
      data-a={name}
      x={x}
      y={y}
      textAnchor="middle"
      direction="ltr"
      fontSize={size}
      fontWeight={900}
      strokeWidth={size / 7}
      strokeLinejoin="round"
      paintOrder="stroke"
      opacity={hidden ? 0 : undefined}
      className={cn("font-display", FILL[tone], NAVY)}
    >
      {children}
    </text>
  );
}

/** Which Akwaan character stands for each team in the pictures. */
const TEAM_CHARACTER = { 1: "astronaut", 2: "alien" } as const;

/**
 * A team, as one of the Akwaan characters (the ones players pick when they
 * join), filled in the team's colour. `r` is roughly its radius on the stage.
 *
 * Named characters carry three things a timeline moves to give them a mood:
 * `<name>-face` (blinks, glances), `<name>-joy` (sparkles) and `<name>-sweat`
 * (a drop of worry). See `blink`, `cheer`, `worry` and `think`.
 */
export function Face({
  x,
  y,
  r = 20,
  team,
  a: name,
}: {
  x: number;
  y: number;
  r?: number;
  team: 1 | 2;
  a?: string;
}) {
  const character = PLAYER_CHARACTERS[TEAM_CHARACTER[team]];
  const s = (r * 2.6) / 120;
  const d = r * 0.3;
  return (
    <g data-a={name}>
      <g
        transform={`translate(${x - 60 * s} ${y - 60 * s}) scale(${s})`}
        strokeWidth={4.5}
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <g transform="translate(5 5)" className={cn(FILL.navy, NAVY)}>
          {character.body}
        </g>
        <g className={cn(FILL[team === 1 ? "t1" : "t2"], NAVY)}>{character.body}</g>
        <g data-a={name ? `${name}-face` : undefined}>{character.face}</g>
      </g>
      {name ? (
        <>
          <g data-a={`${name}-joy`} opacity={0}>
            <Star x={x + r * 1.05} y={y - r * 0.9} r={r * 0.3} />
            <Star x={x - r * 1.1} y={y - r * 0.6} r={r * 0.22} />
          </g>
          <path
            data-a={`${name}-sweat`}
            d={`M${x + r * 0.95} ${y - r * 0.95} q${d * 0.9} ${d * 1.2} 0 ${d * 1.6} q${-d * 0.9} ${-d * 0.4} 0 ${-d * 1.6} z`}
            opacity={0}
            strokeWidth={1.8}
            strokeLinejoin="round"
            className={cn(FILL.cyan, NAVY)}
          />
        </>
      ) : null}
    </g>
  );
}

export function Phone({
  x,
  y,
  w,
  h,
  children,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  children?: ReactNode;
}) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={12} strokeWidth={2.5} className={cn(FILL.white, NAVY)} />
      <rect x={x + w / 2 - 10} y={y + 6} width={20} height={4} rx={2} className={FILL.navy} />
      {children}
    </g>
  );
}

/**
 * A button with a quiet resting fill and a bright pressed fill laid over it;
 * the timeline presses it by fading in `on`.
 */
export function Btn({
  x,
  y,
  w,
  h,
  label,
  rest = "lavender",
  on = "gold",
  a: name,
  onA,
  size = 12,
  pressed,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  rest?: Tone;
  on?: Tone;
  a?: string;
  onA?: string;
  size?: number;
  pressed?: boolean;
}) {
  return (
    <g data-a={name}>
      <rect x={x} y={y} width={w} height={h} rx={h / 3} strokeWidth={2} className={cn(FILL[rest], NAVY)} />
      <rect
        data-a={onA}
        x={x}
        y={y}
        width={w}
        height={h}
        rx={h / 3}
        strokeWidth={3}
        opacity={pressed ? 1 : 0}
        className={cn(FILL[on], NAVY)}
      />
      <Word x={x + w / 2} y={y + h / 2 + size * 0.38} size={size}>
        {label}
      </Word>
    </g>
  );
}

export function Tick({
  x,
  y,
  r = 14,
  a: name,
  hidden,
}: {
  x: number;
  y: number;
  r?: number;
  a?: string;
  hidden?: boolean;
}) {
  return (
    <g data-a={name} opacity={hidden ? 0 : undefined}>
      <circle cx={x} cy={y} r={r} strokeWidth={2.5} className={cn(FILL.mint, NAVY)} />
      <path
        d={`M${x - r * 0.45} ${y} l${r * 0.32} ${r * 0.32} l${r * 0.6} ${-r * 0.62}`}
        fill="none"
        strokeWidth={r / 4.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={NAVY}
      />
    </g>
  );
}

export function Cross({
  x,
  y,
  r = 14,
  a: name,
  hidden,
}: {
  x: number;
  y: number;
  r?: number;
  a?: string;
  hidden?: boolean;
}) {
  const d = r * 0.38;
  return (
    <g data-a={name} opacity={hidden ? 0 : undefined}>
      <circle cx={x} cy={y} r={r} strokeWidth={2.5} className={cn(FILL.coral, NAVY)} />
      <path
        d={`M${x - d} ${y - d} L${x + d} ${y + d} M${x + d} ${y - d} L${x - d} ${y + d}`}
        strokeWidth={r / 4.5}
        strokeLinecap="round"
        className={NAVY}
      />
    </g>
  );
}

/**
 * A fingertip. Drawn at the origin and hidden: a timeline places it with x/y
 * and fades it in, so a still picture never shows a stray dot.
 */
export function Finger({ a: name = "finger" }: { a?: string }) {
  return (
    <g data-a={name} opacity={0} className={FILL.navy}>
      <circle cx={0} cy={0} r={11} opacity={0.18} />
      <circle cx={0} cy={0} r={6} />
    </g>
  );
}

/** A five-pointed star, for points. */
export function Star({ x, y, r = 8, a: name }: { x: number; y: number; r?: number; a?: string }) {
  const points = Array.from({ length: 10 }, (_, i) => {
    const radius = i % 2 === 0 ? r : r * 0.45;
    const angle = (Math.PI / 5) * i - Math.PI / 2;
    return `${(x + radius * Math.cos(angle)).toFixed(1)},${(y + radius * Math.sin(angle)).toFixed(1)}`;
  }).join(" ");
  return (
    <polygon
      data-a={name}
      points={points}
      strokeWidth={1.8}
      strokeLinejoin="round"
      className={cn(FILL.gold, NAVY)}
    />
  );
}

type Timeline = gsap.core.Timeline;

/** Pops something in from nothing, with a small overshoot. */
export function pop(tl: Timeline, target: string, position?: string | number) {
  return tl.fromTo(
    target,
    { opacity: 0, scale: 0.3, ...ORIGIN },
    {
      opacity: 1,
      scale: 1,
      duration: 0.35,
      ease: "back.out(3)",
      immediateRender: false,
    },
    position,
  );
}

/**
 * The finger travels to (x, y) and presses the button `btn`, lighting its
 * pressed fill `on`.
 */
export function tap(
  tl: Timeline,
  btn: string,
  on: string,
  x: number,
  y: number,
  finger = a("finger"),
) {
  return tl
    .to(finger, { opacity: 1, x, y, duration: 0.45 })
    .to(btn, { scale: 0.92, ...ORIGIN, duration: 0.12 })
    .to(on, { opacity: 1, duration: 0.12 }, "<")
    .to(btn, { scale: 1, duration: 0.2 });
}

/* ── Moods for a named `Face` ─────────────────────────────────────────── */

export function blink(tl: Timeline, name: string, position?: string | number) {
  return tl.to(
    a(`${name}-face`),
    { scaleY: 0.12, ...ORIGIN, duration: 0.07, repeat: 1, yoyo: true, ease: "none" },
    position,
  );
}

/** A happy hop with sparkles. */
export function cheer(tl: Timeline, name: string, position?: string | number) {
  return tl
    .to(a(name), { y: -8, duration: 0.15, repeat: 3, yoyo: true, ease: "power1.out" }, position)
    .fromTo(
      a(`${name}-joy`),
      { opacity: 0, scale: 0.3, ...ORIGIN },
      { opacity: 1, scale: 1, duration: 0.3, ease: "back.out(3)", immediateRender: false },
      "<",
    )
    .to(a(`${name}-joy`), { opacity: 0, duration: 0.25 }, "<+.8");
}

/** A worried shake with a drop of sweat. */
export function worry(tl: Timeline, name: string, position?: string | number) {
  return tl
    .to(a(name), { rotation: 8, ...ORIGIN, duration: 0.07, repeat: 5, yoyo: true, ease: "sine.inOut" }, position)
    .fromTo(
      a(`${name}-sweat`),
      { opacity: 0, y: -4 },
      { opacity: 1, y: 0, duration: 0.25, immediateRender: false },
      "<",
    )
    .to(a(`${name}-sweat`), { opacity: 0, y: 6, duration: 0.3 }, "<+.8");
}

/** A slow tilt of the head, thinking it over. */
export function think(tl: Timeline, name: string, position?: string | number) {
  return tl.to(
    a(name),
    { rotation: -9, ...ORIGIN, duration: 0.35, repeat: 1, yoyo: true, ease: "sine.inOut" },
    position,
  );
}
