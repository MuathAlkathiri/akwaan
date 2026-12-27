import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { BOMB_SKIP_PENALTY_SECONDS } from "../../bomb-rules";
import type { ChallengeMotion } from "./challenge-card-motion";
import {
  a,
  Btn,
  Cross,
  Face,
  FILL,
  Finger,
  NAVY,
  Num,
  ORIGIN,
  Phone,
  pop,
  Stage,
  Star,
  tap,
  Tick,
  Word,
  blink,
  cheer,
  think,
  worry,
  type Tone,
} from "./challenge-motion-kit";

/**
 * The «كيف تنلعب» pictures of every challenge but «اقرأ خصمك» (which lives
 * beside the hook) and the two still told in sentences, «ركّبها» and
 * «بدليل واحد»: both are paused by the owner (`PAUSED_CHALLENGE_KEYS` in
 * `../lobby-challenges.ts`), so neither gets pictures until the owner decides.
 *
 * Each picture is drawn at its resting frame, the one a still card shows; the
 * timeline starts by setting the first frame and ends back on the resting one.
 * Things in a row read right to left, as the room reads.
 */

type Timeline = Parameters<ChallengeMotion["timeline"]>[0];

const hold = (tl: Timeline, seconds: number) => tl.to({}, { duration: seconds });

const shake = (tl: Timeline, target: string, position?: string) =>
  tl.to(
    target,
    { rotation: 8, ...ORIGIN, duration: 0.07, repeat: 5, yoyo: true, ease: "sine.inOut" },
    position,
  );

/* ── Shared props ────────────────────────────────────────────────────── */

function Bomb({ x, y, r = 12, a: name }: { x: number; y: number; r?: number; a?: string }) {
  return (
    <g data-a={name}>
      <path
        d={`M${x + r * 0.5} ${y - r * 0.85} q${r * 0.5} ${-r * 0.6} ${r} ${-r * 0.4}`}
        fill="none"
        strokeWidth={2}
        strokeLinecap="round"
        className={NAVY}
      />
      <circle cx={x} cy={y} r={r} strokeWidth={2.5} className={cn(FILL.navy, NAVY)} />
      <circle cx={x - r * 0.35} cy={y - r * 0.35} r={r * 0.22} opacity={0.6} className={FILL.white} />
      <Star x={x + r * 1.5} y={y - r * 1.25} r={r * 0.45} />
    </g>
  );
}

/** A round «جاوب» buzzer with a ring that a timeline pulses outwards. */
function Buzzer({ x, y, r, a: name, ring }: { x: number; y: number; r: number; a: string; ring: string }) {
  return (
    <g>
      <circle data-a={ring} cx={x} cy={y} r={r} fill="none" strokeWidth={3} opacity={0} className="stroke-brand-purple" />
      <ellipse cx={x} cy={y + r * 0.3} rx={r} ry={r * 0.8} className={FILL.navy} />
      <g data-a={name}>
        <circle cx={x} cy={y} r={r} strokeWidth={3} className={cn(FILL.purple, NAVY)} />
        <Word x={x} y={y + r * 0.2} size={r * 0.55} tone="white">
          جاوب
        </Word>
      </g>
    </g>
  );
}

const ring = (tl: Timeline, target: string, position?: string) =>
  tl.fromTo(
    target,
    { opacity: 0.9, scale: 1, ...ORIGIN },
    { opacity: 0, scale: 1.5, duration: 0.6, immediateRender: false },
    position,
  );

function Bar({ x, y, w, h, tone, a: name }: { x: number; y: number; w: number; h: number; tone: Tone; a?: string }) {
  return (
    <rect data-a={name} x={x} y={y} width={w} height={h} rx={h / 2} strokeWidth={2} className={cn(FILL[tone], NAVY)} />
  );
}

/* ── القنبلة ──────────────────────────────────────────────────────────── */

const ARC = 2 * Math.PI * 26;

const BOMB: ChallengeMotion = {
  stages: {
    play: (
      <Stage>
        <path d="M152 40 Q100 -4 48 40" fill="none" strokeWidth={2} strokeDasharray="4 5" strokeLinecap="round" opacity={0.4} className={NAVY} />
        <Face x={152} y={84} r={22} team={1} a="bomb-us" />
        <Face x={48} y={84} r={22} team={2} a="bomb-them" />
        <Tick x={182} y={52} r={11} a="bomb-right" />
        <Bomb x={48} y={42} r={11} a="bomb-bomb" />
      </Stage>
    ),
    answer: (
      <Stage>
        <circle cx={142} cy={60} r={34} strokeWidth={2.5} className={cn(FILL.white, NAVY)} />
        <circle
          data-a="bomb-arc"
          cx={142}
          cy={60}
          r={26}
          fill="none"
          strokeWidth={8}
          strokeDasharray={ARC}
          strokeDashoffset={100}
          transform="rotate(-90 142 60)"
          className="stroke-brand-coral"
        />
        <Num x={142} y={68} size={22} tone="coral" a="bomb-minus">
          {`−${BOMB_SKIP_PENALTY_SECONDS}`}
        </Num>
        <Btn x={20} y={46} w={72} h={30} label="تخطّي" a="bomb-skip" onA="bomb-skip-on" />
        <Finger a="bomb-finger" />
      </Stage>
    ),
    win: (
      <Stage>
        <Face x={176} y={38} r={12} team={1} />
        <Face x={176} y={86} r={12} team={2} a="bomb-loser" />
        <Bar x={36} y={30} w={124} h={16} tone="white" />
        <rect data-a="bomb-t1" x={38} y={32} width={84} height={12} rx={6} className={FILL.t1} />
        <Bar x={36} y={78} w={124} h={16} tone="white" />
        <rect data-a="bomb-t2" x={38} y={80} width={0} height={12} rx={6} className={FILL.t2} />
        <Bomb x={16} y={86} r={10} a="bomb-held" />
        <Cross x={30} y={102} r={9} a="bomb-lost" />
      </Stage>
    ),
  },
  timeline: (tl, show) => {
    tl.call(show(0))
      .set(a("bomb-bomb"), { x: 104, y: 0 })
      .set(a("bomb-right"), { opacity: 0 });
    hold(tl, 0.3);
    pop(tl, a("bomb-right"));
    cheer(tl, "bomb-us", "<");
    tl.to(a("bomb-bomb"), { x: 0, duration: 0.8, ease: "none" }, "+=.15")
      .to(a("bomb-bomb"), { y: -28, duration: 0.4, ease: "power1.out" }, "<")
      .to(a("bomb-bomb"), { y: 0, duration: 0.4, ease: "power1.in" }, ">");
    worry(tl, "bomb-them");
    hold(tl, 0.6);

    tl.call(show(1))
      .set(a("bomb-arc"), { strokeDashoffset: 20 })
      .set([a("bomb-minus"), a("bomb-skip-on")], { opacity: 0 })
      .set(a("bomb-finger"), { x: 100, y: 112, opacity: 0 })
      .to(a("bomb-arc"), { strokeDashoffset: 55, duration: 1, ease: "none" });
    tap(tl, a("bomb-skip"), a("bomb-skip-on"), 82, 70, a("bomb-finger"));
    tl.to(a("bomb-arc"), { strokeDashoffset: 100, duration: 0.35 });
    pop(tl, a("bomb-minus"), "<");
    tl.to(a("bomb-finger"), { opacity: 0, duration: 0.3 }, "+=.4").to(
      a("bomb-skip-on"),
      { opacity: 0, duration: 0.2 },
      "<",
    );
    hold(tl, 0.4);

    tl.call(show(2))
      .set(a("bomb-t1"), { attr: { width: 120 } })
      .set(a("bomb-t2"), { attr: { width: 120 } })
      .set(a("bomb-lost"), { opacity: 0 })
      .to(a("bomb-t1"), { attr: { width: 84 }, duration: 1.4, ease: "none" })
      .to(a("bomb-t2"), { attr: { width: 0 }, duration: 1.4, ease: "none" }, "<");
    shake(tl, a("bomb-held"), "-=.6");
    pop(tl, a("bomb-lost"));
    worry(tl, "bomb-loser", "<");
    hold(tl, 0.9);
  },
};

/* ── الأقرب ───────────────────────────────────────────────────────────── */

const CLOSEST: ChallengeMotion = {
  stages: {
    play: (
      <Stage>
        <line x1={20} y1={84} x2={180} y2={84} strokeWidth={3} strokeLinecap="round" className={NAVY} />
        {[40, 60, 80, 100, 120, 140, 160].map((x) => (
          <line key={x} x1={x} y1={80} x2={x} y2={88} strokeWidth={2} strokeLinecap="round" className={NAVY} />
        ))}
        <g data-a="cl-pin">
          <line x1={128} y1={46} x2={128} y2={84} strokeWidth={2.5} className={NAVY} />
          <circle cx={128} cy={32} r={15} strokeWidth={2.5} className={cn(FILL.gold, NAVY)} />
          <Word x={128} y={38} size={17}>
            ؟
          </Word>
        </g>
        <g data-a="cl-g1">
          <Face x={150} y={104} r={9} team={1} a="cl-f1" />
        </g>
        <g data-a="cl-g2">
          <Face x={80} y={104} r={9} team={2} a="cl-f2" />
        </g>
      </Stage>
    ),
    answer: (
      <Stage>
        {(
          [
            [110, 1, "84", "cl-n1", "cl-k1"],
            [20, 2, "148", "cl-n2", "cl-k2"],
          ] as const
        ).map(([x, team, value, n, k]) => (
          <g key={team}>
            <Phone x={x} y={8} w={70} h={104} />
            <circle cx={x + 35} cy={28} r={7} strokeWidth={2} className={cn(FILL[team === 1 ? "t1" : "t2"], NAVY)} />
            <rect x={x + 9} y={42} width={52} height={30} rx={8} strokeWidth={2} className={cn(FILL.lavender, NAVY)} />
            <Word x={x + 35} y={64} size={19} a={n}>
              {value}
            </Word>
            <Tick x={x + 35} y={92} r={9} a={k} />
          </g>
        ))}
      </Stage>
    ),
    win: (
      <Stage>
        <line x1={16} y1={76} x2={184} y2={76} strokeWidth={3} strokeLinecap="round" className={NAVY} />
        <rect data-a="cl-gap" x={127} y={70} width={13} height={12} rx={3} strokeWidth={2} className={cn(FILL.mint, NAVY)} />
        <g data-a="cl-target">
          <line x1={127} y1={36} x2={127} y2={76} strokeWidth={2.5} className={NAVY} />
          <rect x={105} y={14} width={44} height={24} rx={12} strokeWidth={2.5} className={cn(FILL.gold, NAVY)} />
          <Word x={127} y={31} size={14}>
            132
          </Word>
        </g>
        <circle cx={87} cy={76} r={4} className={FILL.navy} />
        <circle cx={140} cy={76} r={4} className={FILL.navy} />
        <Face x={87} y={98} r={11} team={1} a="cl-far" />
        <Face x={140} y={98} r={11} team={2} a="cl-near" />
        <Num x={174} y={58} size={28} a="cl-plus">
          +1
        </Num>
      </Stage>
    ),
  },
  timeline: (tl, show) => {
    tl.call(show(0))
      .set([a("cl-g1"), a("cl-g2")], { opacity: 0 })
      .fromTo(a("cl-pin"), { y: -80 }, { y: 0, duration: 0.8, ease: "bounce.out", immediateRender: false });
    pop(tl, a("cl-g1"), "+=.2");
    pop(tl, a("cl-g2"), "+=.15");
    think(tl, "cl-f1", "+=.1");
    think(tl, "cl-f2", "<.15");
    blink(tl, "cl-f1", "+=.1");
    hold(tl, 0.9);

    tl.call(show(1)).set([a("cl-n1"), a("cl-k1"), a("cl-n2"), a("cl-k2")], { opacity: 0 });
    pop(tl, a("cl-n1"), "+=.2");
    pop(tl, a("cl-k1"), "+=.2");
    pop(tl, a("cl-n2"), "+=.2");
    pop(tl, a("cl-k2"), "+=.2");
    hold(tl, 0.8);

    tl.call(show(2))
      .set([a("cl-gap"), a("cl-plus")], { opacity: 0 })
      .fromTo(a("cl-target"), { y: -70 }, { y: 0, duration: 0.7, ease: "bounce.out", immediateRender: false })
      .fromTo(
        a("cl-gap"),
        { opacity: 1, scaleX: 0, transformOrigin: "0% 50%" },
        { scaleX: 1, duration: 0.4, immediateRender: false },
        "+=.2",
      );
    pop(tl, a("cl-plus"), "+=.1");
    cheer(tl, "cl-near", "<");
    blink(tl, "cl-far", "<.3");
    hold(tl, 1);
  },
};

/* ── توب 5 ────────────────────────────────────────────────────────────── */

function Card({
  x,
  y,
  w = 30,
  h = 44,
  trap,
  a: name,
  backA,
}: {
  x: number;
  y: number;
  w?: number;
  h?: number;
  trap?: boolean;
  a?: string;
  /** A face-down back laid over the card, hidden at rest; a timeline flips it. */
  backA?: string;
}) {
  return (
    <g data-a={name}>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={6}
        strokeWidth={2.5}
        className={cn(trap ? FILL.coral : FILL.lavender, NAVY)}
      />
      {trap ? (
        <Word x={x + w / 2} y={y + h / 2 + w * 0.27} size={w * 0.75} tone="white">
          !
        </Word>
      ) : (
        <Star x={x + w / 2} y={y + h / 2} r={w * 0.24} />
      )}
      {backA ? (
        <g data-a={backA} opacity={0}>
          <rect x={x} y={y} width={w} height={h} rx={6} strokeWidth={2.5} className={cn(FILL.purple, NAVY)} />
          <Word x={x + w / 2} y={y + h / 2 + w * 0.2} size={w * 0.55} tone="white">
            ؟
          </Word>
        </g>
      ) : null}
    </g>
  );
}

/** Turns a card over: shrink to an edge, swap the face, open again. */
const flip = (tl: Timeline, card: string, back: string, position?: string) =>
  tl
    .to(card, { scaleX: 0, ...ORIGIN, duration: 0.15, ease: "power1.in" }, position)
    .set(back, { opacity: 0 })
    .to(card, { scaleX: 1, duration: 0.2, ease: "back.out(2)" });

const TOP_FIVE: ChallengeMotion = {
  stages: {
    play: (
      <Stage>
        <Face x={168} y={82} r={20} team={1} a="t5-us" />
        <Face x={34} y={84} r={20} team={2} />
        <g data-a="t5-turn">
          <rect x={140} y={14} width={52} height={24} rx={12} strokeWidth={2.5} className={cn(FILL.gold, NAVY)} />
          <Word x={166} y={31} size={12}>
            دوركم
          </Word>
        </g>
        {[8, 4, 0].map((d) => (
          <rect
            key={d}
            x={70 + d}
            y={44 - d}
            width={28}
            height={40}
            rx={6}
            strokeWidth={2.5}
            className={cn(FILL.purple, NAVY)}
          />
        ))}
        <Word x={84} y={70} size={16} tone="white">
          ؟
        </Word>
        <Card x={110} y={50} w={26} h={38} a="t5-dealt" backA="t5-dealt-back" />
      </Stage>
    ),
    answer: (
      <Stage>
        <Phone x={60} y={4} w={80} h={112} />
        <Card x={86} y={16} w={28} h={40} trap a="t5-card" />
        <Btn x={66} y={62} w={68} h={20} label="احتفظ" rest="mint-tint" on="mint" size={11} />
        <Btn
          x={66}
          y={88}
          w={68}
          h={20}
          label="دسّها"
          on="gold"
          size={11}
          a="t5-pass"
          onA="t5-pass-on"
          pressed
        />
        <Finger a="t5-finger" />
      </Stage>
    ),
    win: (
      <Stage>
        <Face x={160} y={88} r={20} team={1} a="t5-keep" />
        <Face x={40} y={88} r={20} team={2} a="t5-them" />
        <Card x={147} y={14} w={26} h={38} a="t5-good" />
        <Card x={27} y={14} w={26} h={38} trap a="t5-bad" />
        <Num x={114} y={50} size={26} a="t5-plus">
          +1
        </Num>
      </Stage>
    ),
  },
  timeline: (tl, show) => {
    tl.call(show(0))
      .set(a("t5-turn"), { opacity: 0 })
      .set(a("t5-dealt"), { x: -40, y: -6, opacity: 0 })
      .set(a("t5-dealt-back"), { opacity: 1 });
    pop(tl, a("t5-turn"), "+=.2");
    blink(tl, "t5-us", "<.2");
    tl.to(a("t5-dealt"), { opacity: 1, duration: 0.1 }, "+=.2").to(a("t5-dealt"), {
      x: 0,
      y: 0,
      duration: 0.5,
    });
    flip(tl, a("t5-dealt"), a("t5-dealt-back"), "+=.2");
    think(tl, "t5-us", "+=.1");
    hold(tl, 0.4);

    tl.call(show(1))
      .set(a("t5-pass-on"), { opacity: 0 })
      .set(a("t5-card"), { x: 0, opacity: 1 })
      .set(a("t5-finger"), { x: 170, y: 116, opacity: 0 });
    pop(tl, a("t5-card"), "+=.2");
    tap(tl, a("t5-pass"), a("t5-pass-on"), 124, 104, a("t5-finger"));
    tl.to(a("t5-card"), { x: -90, opacity: 0, duration: 0.45, ease: "power2.in" }, "+=.15")
      .to(a("t5-finger"), { opacity: 0, duration: 0.3 }, "<")
      .set(a("t5-card"), { x: 0 });
    pop(tl, a("t5-card"), "+=.3");
    hold(tl, 0.3);

    tl.call(show(2))
      .set(a("t5-plus"), { opacity: 0 })
      .fromTo(a("t5-good"), { x: -60, y: 20 }, { x: 0, y: 0, duration: 0.6, immediateRender: false })
      .fromTo(a("t5-bad"), { x: 60, y: 20 }, { x: 0, y: 0, duration: 0.6, immediateRender: false }, "<");
    pop(tl, a("t5-plus"));
    cheer(tl, "t5-keep", "<");
    worry(tl, "t5-them", "<");
    hold(tl, 0.4);
  },
};

/* ── إكس أو المتحرّكة ─────────────────────────────────────────────────── */

/** The centre of a cell on the 3×3 board (row, column from the right). */
const cell = (row: number, col: number) => [126 - col * 26, 34 + row * 26] as const;

function Board({ children }: { children?: ReactNode }) {
  return (
    <g>
      <rect x={55} y={15} width={90} height={90} rx={12} strokeWidth={2.5} className={cn(FILL.white, NAVY)} />
      {[87, 113].map((v) => (
        <g key={v}>
          <line x1={v} y1={23} x2={v} y2={97} strokeWidth={2.5} strokeLinecap="round" className={NAVY} />
          <line x1={63} y1={v - 40} x2={137} y2={v - 40} strokeWidth={2.5} strokeLinecap="round" className={NAVY} />
        </g>
      ))}
      {children}
    </g>
  );
}

function Piece({ at, team, a: name, ghost }: { at: readonly [number, number]; team: 1 | 2; a?: string; ghost?: boolean }) {
  const [x, y] = cell(...at);
  return (
    <circle
      data-a={name}
      cx={x}
      cy={y}
      r={9}
      strokeWidth={2.5}
      strokeDasharray={ghost ? "3 3" : undefined}
      className={cn(ghost ? "fill-none" : FILL[team === 1 ? "t1" : "t2"], NAVY)}
    />
  );
}

const MOVING_XO: ChallengeMotion = {
  stages: {
    play: (
      <Stage>
        <Board>
          <Piece at={[0, 2]} team={2} />
          <Piece at={[2, 0]} team={1} />
          <Piece at={[1, 1]} team={1} a="xo-new" />
        </Board>
        <Tick x={172} y={60} r={14} a="xo-right" />
      </Stage>
    ),
    answer: (
      <Stage>
        <Board>
          <Piece at={[0, 0]} team={1} ghost a="xo-ghost" />
          <Piece at={[1, 2]} team={1} />
          <Piece at={[2, 1]} team={1} />
          <Piece at={[1, 1]} team={1} a="xo-old" />
        </Board>
        {[40, 60, 80].map((y) => (
          <circle key={y} cx={172} cy={y} r={7} strokeWidth={2} className={cn(FILL.t1, NAVY)} />
        ))}
      </Stage>
    ),
    win: (
      <Stage>
        <Board>
          <Piece at={[0, 2]} team={2} />
          <Piece at={[2, 0]} team={2} />
          <Piece at={[0, 0]} team={1} />
          <Piece at={[1, 1]} team={1} />
          <Piece at={[2, 2]} team={1} />
          <line data-a="xo-line" x1={134} y1={26} x2={66} y2={94} strokeWidth={7} strokeLinecap="round" strokeDasharray={100} strokeDashoffset={0} className="stroke-brand-gold" />
        </Board>
        <Star x={172} y={40} r={12} a="xo-star" />
        <Star x={28} y={84} r={9} a="xo-star2" />
      </Stage>
    ),
  },
  timeline: (tl, show) => {
    tl.call(show(0)).set([a("xo-right"), a("xo-new")], { opacity: 0 });
    pop(tl, a("xo-right"), "+=.3");
    pop(tl, a("xo-new"), "+=.3");
    hold(tl, 1);

    const [fx, fy] = cell(0, 0);
    const [tx, ty] = cell(1, 1);
    tl.call(show(1))
      .set(a("xo-old"), { x: fx - tx, y: fy - ty })
      .set(a("xo-ghost"), { opacity: 0 })
      .to(a("xo-old"), { scale: 1.25, ...ORIGIN, duration: 0.18, repeat: 3, yoyo: true }, "+=.3")
      .set(a("xo-ghost"), { opacity: 1 })
      .to(a("xo-old"), { x: 0, y: 0, duration: 0.6, ease: "power2.inOut" });
    hold(tl, 1);

    tl.call(show(2))
      .set([a("xo-star"), a("xo-star2")], { opacity: 0 })
      .fromTo(a("xo-line"), { strokeDashoffset: 100 }, { strokeDashoffset: 0, duration: 0.6, immediateRender: false }, "+=.3");
    pop(tl, a("xo-star"));
    pop(tl, a("xo-star2"), "-=.15");
    hold(tl, 1);
  },
};

/* ── كومبو ────────────────────────────────────────────────────────────── */

const STACK: { y: number; tone: Tone }[] = [
  { y: 86, tone: "purple" },
  { y: 70, tone: "cyan" },
  { y: 54, tone: "gold" },
  { y: 38, tone: "mint" },
];

const COMBO: ChallengeMotion = {
  stages: {
    play: (
      <Stage>
        <line x1={50} y1={102} x2={150} y2={102} strokeWidth={3} strokeLinecap="round" className={NAVY} />
        {STACK.map(({ y, tone }, i) => (
          <g key={y}>
            <rect data-a={`cb-p${i}`} x={70} y={y} width={60} height={14} rx={5} strokeWidth={2.5} className={cn(FILL[tone], NAVY)} />
            <Tick x={150} y={y + 7} r={7} a={`cb-k${i}`} />
          </g>
        ))}
      </Stage>
    ),
    answer: (
      <Stage>
        <g data-a="cb-break">
          <rect x={46} y={10} width={108} height={28} rx={14} strokeWidth={2.5} className={cn(FILL.coral, NAVY)} />
          <Word x={100} y={29} size={13} tone="white">
            كسر الكومبو
          </Word>
        </g>
        <g data-a="cb-hold" opacity={0.35}>
          <Btn x={108} y={62} w={72} h={34} label="ثبّت" rest="mint-tint" on="mint" />
        </g>
        <Btn x={20} y={62} w={72} h={34} label="كمّل" a="cb-go" onA="cb-go-on" pressed />
        <Finger a="cb-finger" />
      </Stage>
    ),
    win: (
      <Stage>
        <line x1={50} y1={102} x2={150} y2={102} strokeWidth={3} strokeLinecap="round" className={NAVY} />
        {STACK.map(({ y, tone }, i) => (
          <rect key={y} data-a={`cb-w${i}`} x={70} y={y} width={60} height={14} rx={5} strokeWidth={2.5} className={cn(FILL[tone], NAVY)} />
        ))}
        <Cross x={100} y={62} r={20} a="cb-wrong" />
      </Stage>
    ),
  },
  timeline: (tl, show) => {
    tl.call(show(0)).set(
      STACK.flatMap((_, i) => [a(`cb-p${i}`), a(`cb-k${i}`)]),
      { opacity: 0 },
    );
    STACK.forEach((_, i) => {
      tl.fromTo(
        a(`cb-p${i}`),
        { y: -40, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.4, ease: "bounce.out", immediateRender: false },
        "+=.15",
      );
      pop(tl, a(`cb-k${i}`), "-=.1");
    });
    hold(tl, 0.8);

    tl.call(show(1))
      .set(a("cb-break"), { y: -50, opacity: 0 })
      .set(a("cb-hold"), { opacity: 1 })
      .set(a("cb-go-on"), { opacity: 0 })
      .set(a("cb-finger"), { x: 100, y: 116, opacity: 0 })
      .to(a("cb-finger"), { opacity: 1, x: 144, y: 84, duration: 0.5 }, "+=.2")
      .to(a("cb-break"), { y: 0, opacity: 1, duration: 0.45, ease: "back.out(2)" }, "+=.2")
      .to(a("cb-hold"), { opacity: 0.35, duration: 0.25 });
    tap(tl, a("cb-go"), a("cb-go-on"), 84, 90, a("cb-finger"));
    tl.to(a("cb-finger"), { opacity: 0, duration: 0.3 }, "+=.4");
    hold(tl, 0.4);

    tl.call(show(2)).set([...STACK.map((_, i) => a(`cb-w${i}`)), a("cb-wrong")], { opacity: 0 });
    STACK.forEach((_, i) => {
      tl.fromTo(
        a(`cb-w${i}`),
        { y: -30, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.25, immediateRender: false },
        "+=.05",
      );
    });
    pop(tl, a("cb-wrong"), "+=.3");
    const fly = [
      [-60, -30],
      [50, 25],
      [-40, -15],
      [65, 40],
    ];
    STACK.forEach((_, i) => {
      tl.to(
        a(`cb-w${i}`),
        { x: fly[i][0], y: 50, rotation: fly[i][1], opacity: 0, ...ORIGIN, duration: 0.6, ease: "power2.in" },
        i === 0 ? "+=.2" : "<.05",
      );
    });
    hold(tl, 0.5);
    tl.set(
      STACK.map((_, i) => a(`cb-w${i}`)),
      { x: 0, y: 0, rotation: 0, opacity: 1 },
    );
  },
};

/* ── أول نوتة ─────────────────────────────────────────────────────────── */

const FIRST_NOTE: ChallengeMotion = {
  stages: {
    play: (
      <Stage>
        <g data-a="fn-note">
          <ellipse cx={112} cy={84} rx={14} ry={10} transform="rotate(-20 112 84)" strokeWidth={2.5} className={cn(FILL.purple, NAVY)} />
          <rect x={121} y={26} width={5} height={58} rx={2} className={FILL.navy} />
          <path d="M126 26 q18 8 16 28 q-4 -12 -16 -13 z" className={FILL.navy} />
        </g>
        {["M88 50 q-10 14 0 28", "M76 42 q-16 22 0 44", "M64 34 q-22 30 0 60"].map((d, i) => (
          <path key={d} data-a={`fn-wave${i}`} d={d} fill="none" strokeWidth={3} strokeLinecap="round" className={NAVY} />
        ))}
        <g data-a="fn-ask">
          <circle cx={164} cy={34} r={16} strokeWidth={2.5} className={cn(FILL.gold, NAVY)} />
          <Word x={164} y={40} size={17}>
            ؟
          </Word>
        </g>
      </Stage>
    ),
    answer: (
      <Stage>
        <Face x={174} y={34} r={14} team={1} />
        <g data-a="fn-c1">
          <rect x={66} y={20} width={88} height={28} rx={14} strokeWidth={2.5} className={cn(FILL.white, NAVY)} />
          <Word x={110} y={39} size={13}>
            5 ثواني
          </Word>
        </g>
        <Face x={174} y={84} r={14} team={2} a="fn-quick" />
        <g data-a="fn-c2">
          <rect x={66} y={70} width={88} height={28} rx={14} strokeWidth={2.5} className={cn(FILL.white, NAVY)} />
          <Word x={110} y={89} size={13}>
            3 ثواني
          </Word>
        </g>
        <g data-a="fn-first">
          <rect x={10} y={71} width={46} height={26} rx={13} strokeWidth={2.5} className={cn(FILL.gold, NAVY)} />
          <Word x={33} y={89} size={13}>
            أول
          </Word>
        </g>
      </Stage>
    ),
    win: (
      <Stage>
        <Face x={176} y={36} r={12} team={2} a="fn-win" />
        <Bar x={136} y={29} w={26} h={14} tone="t2" a="fn-short" />
        {[112, 90, 68].map((x, i) => (
          <Star key={x} x={x} y={36} r={9} a={`fn-s${i}`} />
        ))}
        <Face x={176} y={86} r={12} team={1} />
        <Bar x={50} y={79} w={112} h={14} tone="t1" a="fn-long" />
        <Star x={30} y={86} r={9} a="fn-s3" />
      </Stage>
    ),
  },
  timeline: (tl, show) => {
    tl.call(show(0))
      .set(a("fn-ask"), { opacity: 0 })
      .fromTo(
        [0, 1, 2].map((i) => a(`fn-wave${i}`)),
        { opacity: 0 },
        { opacity: 1, duration: 0.25, stagger: 0.18, repeat: 2, immediateRender: false },
      )
      .to(a("fn-note"), { y: -6, duration: 0.18, repeat: 5, yoyo: true, ease: "sine.inOut" }, "<");
    pop(tl, a("fn-ask"), "+=.1");
    hold(tl, 0.8);

    tl.call(show(1)).set([a("fn-c1"), a("fn-c2"), a("fn-first")], { opacity: 0 });
    pop(tl, a("fn-c1"), "+=.2");
    pop(tl, a("fn-c2"), "+=.25");
    pop(tl, a("fn-first"), "+=.3");
    cheer(tl, "fn-quick", "<");
    hold(tl, 1);

    const stars = [0, 1, 2, 3].map((i) => a(`fn-s${i}`));
    tl.call(show(2))
      .set(stars, { opacity: 0 })
      .fromTo(
        [a("fn-short"), a("fn-long")],
        { scaleX: 0, transformOrigin: "100% 50%" },
        { scaleX: 1, duration: 0.8, ease: "none", immediateRender: false },
      );
    stars.forEach((star, i) => pop(tl, star, i === 0 ? "+=.1" : "+=.08"));
    cheer(tl, "fn-win", "-=.3");
    hold(tl, 1);
  },
};

/* ── اكشفني ───────────────────────────────────────────────────────────── */

/** A covered portrait: a silhouette under a grid of tiles a timeline lifts. */
function Covered({
  x,
  y,
  w,
  h,
  prefix,
  open,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  prefix: string;
  open: number[];
}) {
  const cx = x + w / 2;
  const head = w * 0.19;
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={8} className={FILL.cyan} />
      <circle cx={cx} cy={y + h * 0.36} r={head} className={FILL.navy} />
      <path
        d={`M${x + w * 0.14} ${y + h} q0 ${-h * 0.36} ${w * 0.36} ${-h * 0.36} q${w * 0.36} 0 ${w * 0.36} ${h * 0.36} z`}
        className={FILL.navy}
      />
      {Array.from({ length: 9 }, (_, i) => (
        <rect
          key={i}
          data-a={`${prefix}${i}`}
          x={x + (i % 3) * (w / 3)}
          y={y + Math.floor(i / 3) * (h / 3)}
          width={w / 3}
          height={h / 3}
          rx={3}
          strokeWidth={2}
          opacity={open.includes(i) ? 0 : 1}
          className={cn(FILL.lavender, NAVY)}
        />
      ))}
      <rect x={x} y={y} width={w} height={h} rx={8} fill="none" strokeWidth={2.5} className={NAVY} />
    </g>
  );
}

const EK_OPEN = [4, 1, 8, 6];

const EKSHIFNI: ChallengeMotion = {
  stages: {
    play: (
      <Stage>
        <Covered x={58} y={12} w={84} h={96} prefix="ek-p" open={EK_OPEN} />
      </Stage>
    ),
    answer: (
      <Stage>
        <Buzzer x={100} y={58} r={34} a="ek-buzz" ring="ek-ring" />
        <Finger a="ek-finger" />
      </Stage>
    ),
    win: (
      <Stage>
        <Covered x={112} y={16} w={66} h={88} prefix="ek-w" open={EK_OPEN} />
        {(["5", "4", "3"] as const).map((n) => (
          <Num key={n} x={58} y={66} size={44} tone="gold" a={`ek-n${n}`} hidden={n !== "3"}>
            {n}
          </Num>
        ))}
        {[94, 76, 58, 40, 22].map((x, i) => (
          <g key={x} opacity={i > 2 ? 0.25 : undefined} data-a={`ek-s${i}`}>
            <Star x={x} y={96} r={8} />
          </g>
        ))}
      </Stage>
    ),
  },
  timeline: (tl, show) => {
    const play = Array.from({ length: 9 }, (_, i) => a(`ek-p${i}`));
    tl.call(show(0)).set(play, { opacity: 1 });
    EK_OPEN.forEach((i) => {
      tl.to(a(`ek-p${i}`), { opacity: 0, scale: 0.6, ...ORIGIN, duration: 0.3 }, "+=.35");
    });
    hold(tl, 0.8);
    tl.set(play, { scale: 1 });

    tl.call(show(1))
      .set(a("ek-finger"), { x: 160, y: 116, opacity: 0 })
      .to(a("ek-finger"), { opacity: 1, x: 100, y: 62, duration: 0.5 }, "+=.2")
      .to(a("ek-buzz"), { scale: 0.9, ...ORIGIN, duration: 0.1 })
      .to(a("ek-buzz"), { scale: 1, duration: 0.2 });
    ring(tl, a("ek-ring"), "<");
    ring(tl, a("ek-ring"), "+=.1");
    tl.to(a("ek-finger"), { opacity: 0, duration: 0.3 }, "+=.3");
    hold(tl, 0.3);

    const win = Array.from({ length: 9 }, (_, i) => a(`ek-w${i}`));
    tl.call(show(2))
      .set(win, { opacity: 1 })
      .set([a("ek-n4"), a("ek-n3")], { opacity: 0 })
      .set(a("ek-n5"), { opacity: 1 })
      .set([0, 1, 2, 3, 4].map((i) => a(`ek-s${i}`)), { opacity: 1 });
    hold(tl, 0.4);
    const steps: [number[], string, string, string][] = [
      [EK_OPEN.slice(0, 2), "ek-n5", "ek-n4", "ek-s4"],
      [EK_OPEN.slice(2), "ek-n4", "ek-n3", "ek-s3"],
    ];
    steps.forEach(([tiles, from, to, star]) => {
      tiles.forEach((i, k) =>
        tl.to(a(`ek-w${i}`), { opacity: 0, duration: 0.25 }, k === 0 ? "+=.3" : "+=.1"),
      );
      tl.set(a(from), { opacity: 0 }).to(a(star), { opacity: 0.25, duration: 0.2 });
      pop(tl, a(to), "<");
    });
    hold(tl, 1);
  },
};

/* ── لا تحرقها ────────────────────────────────────────────────────────── */

const DISH: Tone[] = ["mint", "gold", "purple", "cyan", "t1", "t2", "lavender", "white"];

function Pot() {
  return (
    <g>
      <path d="M58 84 h84 q0 30 -42 30 q-42 0 -42 -30 z" strokeWidth={2.5} strokeLinejoin="round" className={cn(FILL.navy, NAVY)} />
      <rect x={52} y={80} width={96} height={8} rx={4} strokeWidth={2.5} className={cn(FILL.white, NAVY)} />
    </g>
  );
}

function Bit({ x, y, tone, a: name, bad }: { x: number; y: number; tone: Tone; a?: string; bad?: boolean }) {
  return (
    <g data-a={name}>
      <circle cx={x} cy={y} r={12} strokeWidth={2.5} className={cn(FILL[tone], NAVY)} />
      {bad ? (
        <Word x={x} y={y + 6} size={16} tone="white">
          !
        </Word>
      ) : (
        <circle cx={x - 4} cy={y - 4} r={3} opacity={0.6} className={FILL.white} />
      )}
    </g>
  );
}

/** Where a chosen ingredient rests in the pot. */
const IN_POT = [
  [84, 78],
  [100, 74],
  [116, 78],
] as const;

/** The five on offer in «how you answer», and which three go in the pot. */
const LT_ROW: (readonly [number, Tone])[] = [
  [172, "mint"],
  [136, "gold"],
  [100, "purple"],
  [64, "cyan"],
  [28, "t1"],
];
const LT_CHOSEN = [0, 2, 4];

const LA_TAHRIQHA: ChallengeMotion = {
  stages: {
    play: (
      <Stage>
        {DISH.map((tone, i) => (
          <Bit key={tone} x={154 - (i % 4) * 36} y={i < 4 ? 20 : 50} tone={tone} a={`lt-b${i}`} />
        ))}
        <Pot />
      </Stage>
    ),
    answer: (
      <Stage>
        {LT_ROW.map(([x, tone], i) =>
          LT_CHOSEN.includes(i) ? null : <Bit key={tone} x={x} y={24} tone={tone} />,
        )}
        {LT_CHOSEN.map((row, i) => (
          <Bit key={row} x={IN_POT[i][0]} y={IN_POT[i][1]} tone={LT_ROW[row][1]} a={`lt-in${i}`} />
        ))}
        <Pot />
      </Stage>
    ),
    win: (
      <Stage>
        {(["mint", "purple", "t1"] as const).map((tone, i) => (
          <Bit key={tone} x={IN_POT[i][0]} y={IN_POT[i][1]} tone={tone} />
        ))}
        <Bit x={100} y={66} tone="coral" bad a="lt-bad" />
        {[78, 100, 122].map((x, i) => (
          <g key={x} data-a={`lt-f${i}`}>
            <path
              d={`M${x} 78 c-12 -10 -8 -26 0 -40 c4 12 16 18 8 40 z`}
              strokeWidth={2.5}
              strokeLinejoin="round"
              className={cn(FILL.coral, NAVY)}
            />
            <path d={`M${x + 1} 76 c-5 -5 -4 -12 0 -18 c3 6 7 9 4 18 z`} className={FILL.gold} />
          </g>
        ))}
        <g data-a="lt-pot">
          <Pot />
        </g>
      </Stage>
    ),
  },
  timeline: (tl, show) => {
    tl.call(show(0)).set(DISH.map((_, i) => a(`lt-b${i}`)), { opacity: 0 });
    DISH.forEach((_, i) => pop(tl, a(`lt-b${i}`), i === 0 ? "+=.2" : "-=.22"));
    hold(tl, 1);

    tl.call(show(1));
    IN_POT.forEach(([x, y], i) =>
      tl.set(a(`lt-in${i}`), { x: LT_ROW[LT_CHOSEN[i]][0] - x, y: 24 - y }),
    );
    IN_POT.forEach((_, i) => {
      tl.to(a(`lt-in${i}`), { x: 0, duration: 0.5, ease: "power1.inOut" }, "+=.35").to(
        a(`lt-in${i}`),
        { y: 0, duration: 0.5, ease: "power2.in" },
        "<",
      );
    });
    hold(tl, 1);

    const flames = [0, 1, 2].map((i) => a(`lt-f${i}`));
    tl.call(show(2))
      .set(flames, { opacity: 0 })
      .fromTo(a("lt-bad"), { y: -60 }, { y: 0, duration: 0.6, ease: "power2.in", immediateRender: false }, "+=.3");
    shake(tl, a("lt-pot"));
    tl.fromTo(
      flames,
      { opacity: 1, scaleY: 0, transformOrigin: "50% 100%" },
      { scaleY: 1, duration: 0.35, stagger: 0.1, ease: "back.out(2)", immediateRender: false },
      "<",
    ).to(flames, { scaleY: 0.8, duration: 0.2, repeat: 3, yoyo: true, stagger: 0.07 });
    hold(tl, 0.6);
  },
};

/* ── رسالة من المسافر ─────────────────────────────────────────────────── */

/** A map sheet with one coast on it. */
function MapSheet({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={8} strokeWidth={2.5} className={cn(FILL.cyan, NAVY)} />
      <path
        d={`M${x + w * 0.2} ${y + h * 0.3} q${w * 0.2} ${-h * 0.22} ${w * 0.36} ${-h * 0.04} t${w * 0.24} ${h * 0.2} q${w * 0.06} ${h * 0.3} ${-w * 0.2} ${h * 0.32} t${-w * 0.36} ${-h * 0.1} q${-w * 0.12} ${-h * 0.2} ${-w * 0.04} ${-h * 0.38} z`}
        strokeWidth={2}
        strokeLinejoin="round"
        className={cn(FILL.white, NAVY)}
      />
    </g>
  );
}

function MapPin({ x, y, tone, a: name }: { x: number; y: number; tone: Tone; a: string }) {
  return (
    <g data-a={name}>
      <path
        d={`M${x} ${y} l-8 -15 a10 10 0 1 1 16 0 z`}
        strokeWidth={2.5}
        strokeLinejoin="round"
        className={cn(FILL[tone], NAVY)}
      />
      <circle cx={x} cy={y - 20} r={3.5} className={FILL.white} />
    </g>
  );
}

function Letter({ x, y, a: name }: { x: number; y: number; a: string }) {
  return (
    <g data-a={name}>
      <rect x={x - 17} y={y - 12} width={34} height={24} rx={4} strokeWidth={2.5} className={cn(FILL.gold, NAVY)} />
      <path d={`M${x - 15} ${y - 9} l15 11 l15 -11`} fill="none" strokeWidth={2.5} strokeLinejoin="round" className={NAVY} />
    </g>
  );
}

const TRAVEL_CALL: ChallengeMotion = {
  stages: {
    play: (
      <Stage>
        <Face x={152} y={66} r={24} team={1} a="tc-from" />
        <Letter x={100} y={42} a="tc-l0" />
        <Letter x={60} y={62} a="tc-l1" />
        <Letter x={98} y={84} a="tc-l2" />
      </Stage>
    ),
    answer: (
      <Stage>
        <Phone x={64} y={6} w={72} h={108}>
          <MapSheet x={70} y={22} w={60} h={78} />
        </Phone>
        <MapPin x={102} y={66} tone="t1" a="tc-pin" />
      </Stage>
    ),
    win: (
      <Stage>
        <MapSheet x={34} y={14} w={132} h={92} />
        <Star x={92} y={58} r={11} a="tc-star" />
        <MapPin x={112} y={62} tone="t1" a="tc-near" />
        <MapPin x={58} y={88} tone="t2" a="tc-far" />
        <Tick x={142} y={36} r={12} a="tc-right" />
      </Stage>
    ),
  },
  timeline: (tl, show) => {
    const letters = [0, 1, 2].map((i) => a(`tc-l${i}`));
    tl.call(show(0)).set(letters, { opacity: 0 });
    letters.forEach((letter) => pop(tl, letter, "+=.25"));
    hold(tl, 1);

    tl.call(show(1)).fromTo(
      a("tc-pin"),
      { x: -22, y: -26 },
      { x: 0, y: 0, duration: 0.8, ease: "power2.inOut", immediateRender: false },
      "+=.3",
    );
    hold(tl, 1);

    tl.call(show(2)).set([a("tc-star"), a("tc-right")], { opacity: 0 });
    tl.fromTo(
      [a("tc-near"), a("tc-far")],
      { y: -40, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.45, stagger: 0.2, ease: "power2.in", immediateRender: false },
      "+=.2",
    );
    pop(tl, a("tc-star"), "+=.3");
    pop(tl, a("tc-right"), "+=.2");
    hold(tl, 0.8);
  },
};

/* ── رسمسح ────────────────────────────────────────────────────────────── */

/** A house in two parts, and the rubber that takes its roof. */
const ROOF = "M74 58 L100 32 L126 58";
const WALLS = "M80 58 V92 H120 V58 M94 92 V74 H106 V92";
const LINE = {
  fill: "none",
  strokeWidth: 4,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

function Paper({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  return (
    <rect x={x} y={y} width={w} height={h} rx={9} strokeWidth={2.5} className={cn(FILL.white, NAVY)} />
  );
}

function RubberPiece({ x, y, a: name }: { x: number; y: number; a: string }) {
  return (
    <g data-a={name}>
      <g transform={`translate(${x} ${y}) rotate(-38)`}>
        <rect x={-16} y={-9} width={32} height={18} rx={4} strokeWidth={2.5} className={cn(FILL.t2, NAVY)} />
        <rect x={-16} y={-9} width={12} height={18} rx={4} strokeWidth={2.5} className={cn(FILL.white, NAVY)} />
      </g>
    </g>
  );
}

const ERASER: ChallengeMotion = {
  stages: {
    play: (
      <Stage>
        <Paper x={52} y={14} w={96} h={92} />
        <path d={WALLS} {...LINE} className={NAVY} data-a="er-walls" />
        <path d={ROOF} {...LINE} className={NAVY} data-a="er-roof" />
        <Face x={176} y={62} r={19} team={1} a="er-draws" />
        <RubberPiece x={34} y={48} a="er-rubber" />
      </Stage>
    ),
    answer: (
      <Stage>
        <Phone x={64} y={6} w={72} h={108}>
          <rect x={72} y={24} width={56} height={22} rx={7} strokeWidth={2.2} className={cn(FILL.gold, NAVY)} />
          <Word x={100} y={41} size={15} a="er-guess">
            بيت
          </Word>
          <path d="M84 82 L100 66 L116 82 M88 82 V100 H112 V82" {...LINE} strokeWidth={3} className={NAVY} />
        </Phone>
      </Stage>
    ),
    win: (
      <Stage>
        <Paper x={68} y={26} w={80} h={80} />
        <g transform="translate(8 6)">
          <path d={WALLS} {...LINE} className={NAVY} />
          <path d={ROOF} {...LINE} className="stroke-team-2-base" data-a="er-back" />
        </g>
        <Tick x={150} y={30} r={13} a="er-right" />
        <Num x={38} y={72} size={34} tone="t1" a="er-points">
          +3
        </Num>
      </Stage>
    ),
  },
  timeline: (tl, show) => {
    tl.call(show(0))
      .set([a("er-walls"), a("er-roof")], { opacity: 0 })
      .set(a("er-rubber"), { x: 0 });
    tl.to(a("er-walls"), { opacity: 1, duration: 0.3 }, "+=.3");
    tl.to(a("er-roof"), { opacity: 1, duration: 0.3 }, "+=.3");
    tl.to(a("er-rubber"), { x: 50, duration: 0.7, ease: "power2.inOut" }, "+=.4");
    tl.to(a("er-roof"), { opacity: 0.12, duration: 0.3 }, "<.4");
    hold(tl, 0.9);

    tl.call(show(1));
    pop(tl, a("er-guess"), "+=.5");
    hold(tl, 1.1);

    tl.call(show(2)).set([a("er-back"), a("er-right"), a("er-points")], { opacity: 0 });
    tl.to(a("er-back"), { opacity: 1, duration: 0.5 }, "+=.3");
    pop(tl, a("er-right"), "+=.2");
    pop(tl, a("er-points"), "+=.2");
    hold(tl, 0.8);
    // The first picture at rest again, for a card that stops here.
    tl.set(a("er-roof"), { opacity: 1 }).set(a("er-rubber"), { x: 0 });
  },
};

/* ── المرحلة ──────────────────────────────────────────────────────────── */

/** A die showing 1–6, the steps a difficulty moves you on the board. */
const PIPS: Record<number, [number, number][]> = {
  1: [[0, 0]],
  3: [[-1, -1], [0, 0], [1, 1]],
  6: [[-1, -1], [-1, 0], [-1, 1], [1, -1], [1, 0], [1, 1]],
};

function Die({ x, y, s, n, a: name }: { x: number; y: number; s: number; n: 1 | 3 | 6; a?: string }) {
  const step = s * 0.27;
  return (
    <g data-a={name}>
      <rect x={x - s / 2} y={y - s / 2} width={s} height={s} rx={s * 0.22} strokeWidth={2.2} className={cn(FILL.white, NAVY)} />
      {PIPS[n].map(([col, row]) => (
        <circle key={`${col}${row}`} cx={x + col * step} cy={y + row * step} r={s * 0.09} className={FILL.navy} />
      ))}
    </g>
  );
}

const LEVELS = [
  { label: "سهل", tone: "mint-tint", die: 1 },
  { label: "وسط", tone: "lavender", die: 3 },
  { label: "صعب", tone: "coral-tint", die: 6 },
] as const;

/** The board in «how you win»: seven squares, read right to left. */
const MH_STEP = 24;
const mhSquare = (i: number) => 172 - i * MH_STEP;

const MARHALA: ChallengeMotion = {
  stages: {
    play: (
      <Stage>
        {LEVELS.map(({ label, tone, die }, i) => {
          const x = 134 - i * 60;
          return (
            <g key={label} data-a={`mh-l${i}`}>
              <Btn x={x} y={26} w={52} h={30} label={label} rest={tone} size={13} />
              <Die x={x + 26} y={84} s={28} n={die} />
            </g>
          );
        })}
      </Stage>
    ),
    answer: (
      <Stage>
        <Phone x={60} y={4} w={80} h={112} />
        {LEVELS.map(({ label, tone, die }, i) => (
          <g key={label}>
            <Btn
              x={68}
              y={22 + i * 30}
              w={44}
              h={24}
              label={label}
              rest={tone}
              on="gold"
              size={11}
              a={i === 2 ? "mh-hard" : undefined}
              onA={i === 2 ? "mh-hard-on" : undefined}
              pressed={i === 2}
            />
            <Die x={124} y={34 + i * 30} s={18} n={die} />
          </g>
        ))}
        <Finger a="mh-finger" />
      </Stage>
    ),
    win: (
      <Stage>
        <g>
          <rect x={134} y={8} width={52} height={26} rx={13} strokeWidth={2.5} className={cn(FILL["coral-tint"], NAVY)} />
          <Word x={160} y={26} size={12}>
            صعب
          </Word>
        </g>
        <Die x={112} y={21} s={24} n={6} a="mh-die" />
        {Array.from({ length: 7 }, (_, i) => (
          <rect
            key={i}
            x={mhSquare(i) - 10}
            y={80}
            width={20}
            height={20}
            rx={5}
            strokeWidth={2.2}
            className={cn(i === 6 ? FILL.gold : FILL.white, NAVY)}
          />
        ))}
        <Face x={mhSquare(6)} y={60} r={13} team={1} a="mh-token" />
      </Stage>
    ),
  },
  timeline: (tl, show) => {
    const levels = [0, 1, 2].map((i) => a(`mh-l${i}`));
    tl.call(show(0)).set(levels, { opacity: 0 });
    levels.forEach((level, i) => pop(tl, level, i === 0 ? "+=.2" : "+=.12"));
    tl.to(a("mh-l2"), { y: -6, duration: 0.2, repeat: 3, yoyo: true, ease: "sine.inOut" }, "+=.3");
    hold(tl, 0.8);

    tl.call(show(1))
      .set(a("mh-hard-on"), { opacity: 0 })
      .set(a("mh-finger"), { x: 160, y: 116, opacity: 0 });
    tap(tl, a("mh-hard"), a("mh-hard-on"), 104, 92, a("mh-finger"));
    tl.to(a("mh-finger"), { opacity: 0, duration: 0.3 }, "+=.5");
    hold(tl, 0.3);

    tl.call(show(2))
      .set(a("mh-token"), { x: 6 * MH_STEP, y: 0 })
      .fromTo(
        a("mh-die"),
        { rotation: -200, scale: 0.4, ...ORIGIN },
        { rotation: 0, scale: 1, duration: 0.6, ease: "back.out(1.6)", immediateRender: false },
        "+=.2",
      );
    for (let step = 5; step >= 0; step -= 1) {
      tl.to(a("mh-token"), { x: step * MH_STEP, duration: 0.22, ease: "none" }, "+=.04")
        .to(a("mh-token"), { y: -12, duration: 0.11, ease: "power1.out" }, "<")
        .to(a("mh-token"), { y: 0, duration: 0.11, ease: "power1.in" }, ">");
    }
    cheer(tl, "mh-token", "+=.05");
    hold(tl, 0.3);
  },
};

/* ── القطعة الغريبة ────────────────────────────────────────────────────── */

/** The front wheel, whose rim is the one that does not belong. */
const ODD_WHEEL = [148, 90] as const;

function Rim({ x, y, odd }: { x: number; y: number; odd?: boolean }) {
  if (odd) {
    return (
      <g>
        <circle cx={x} cy={y} r={10} strokeWidth={2} className={cn(FILL.gold, NAVY)} />
        <Star x={x} y={y} r={6} />
      </g>
    );
  }
  return (
    <g>
      <circle cx={x} cy={y} r={10} strokeWidth={2} className={cn(FILL.white, NAVY)} />
      {[0, 72, 144, 216, 288].map((deg) => {
        const t = (deg * Math.PI) / 180;
        return (
          <line
            key={deg}
            x1={x}
            y1={y}
            x2={x + 8 * Math.sin(t)}
            y2={y - 8 * Math.cos(t)}
            strokeWidth={2}
            strokeLinecap="round"
            className={NAVY}
          />
        );
      })}
      <circle cx={x} cy={y} r={2.5} className={FILL.navy} />
    </g>
  );
}

/**
 * A car seen from the side, ordinary except for one part: its front rim. The
 * odd-piece rounds change one thing in a real photo (a headlight, the grille,
 * a rim), so the picture shows exactly that.
 */
function Car({
  x = 0,
  y = 0,
  scale = 1,
  ring,
}: {
  x?: number;
  y?: number;
  scale?: number;
  ring?: { a: string; tone: "gold" | "mint" };
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path
        d="M18 90 V72 Q18 62 30 60 L58 56 L78 38 Q83 33 90 33 H126 Q133 33 138 39 L154 56 L172 59 Q184 61 184 73 V90 Z"
        strokeWidth={2.5}
        strokeLinejoin="round"
        className={cn(FILL.purple, NAVY)}
      />
      <path d="M84 42 L68 56 H104 V42 Z" strokeWidth={2} strokeLinejoin="round" className={cn(FILL.white, NAVY)} />
      <path d="M110 42 V56 H146 L132 42 Z" strokeWidth={2} strokeLinejoin="round" className={cn(FILL.white, NAVY)} />
      <line x1={107} y1={58} x2={107} y2={84} strokeWidth={2} className={NAVY} />
      <ellipse cx={179} cy={68} rx={4} ry={5} strokeWidth={2} className={cn(FILL.gold, NAVY)} />
      <rect x={18} y={64} width={5} height={9} rx={2} className={FILL.coral} />
      {[54, ODD_WHEEL[0]].map((cx) => (
        <g key={cx}>
          <circle cx={cx} cy={ODD_WHEEL[1]} r={17} strokeWidth={2.5} className={cn(FILL.navy, NAVY)} />
          <Rim x={cx} y={ODD_WHEEL[1]} odd={cx === ODD_WHEEL[0]} />
        </g>
      ))}
      {ring ? (
        <circle
          data-a={ring.a}
          cx={ODD_WHEEL[0]}
          cy={ODD_WHEEL[1]}
          r={23}
          fill="none"
          strokeWidth={5}
          className={ring.tone === "gold" ? "stroke-brand-gold" : "stroke-brand-mint"}
        />
      ) : null}
    </g>
  );
}

/** Where the odd rim sits once a car is placed with `x`, `y`, `scale`. */
const oddAt = (x: number, y: number, scale: number) =>
  [x + ODD_WHEEL[0] * scale, y + ODD_WHEEL[1] * scale] as const;

const OP_ANSWER = { x: 2, y: 26, scale: 0.6 };
const OP_WIN = { x: 0, y: 14, scale: 0.72 };

const ODD_PIECE: ChallengeMotion = {
  stages: {
    play: (
      <Stage>
        <line x1={8} y1={108} x2={192} y2={108} strokeWidth={2.5} strokeLinecap="round" className={NAVY} />
        <Car />
        <g data-a="op-glass">
          <line
            x1={ODD_WHEEL[0] + 15}
            y1={ODD_WHEEL[1] + 15}
            x2={ODD_WHEEL[0] + 26}
            y2={ODD_WHEEL[1] + 26}
            strokeWidth={6}
            strokeLinecap="round"
            className={NAVY}
          />
          <circle cx={ODD_WHEEL[0]} cy={ODD_WHEEL[1]} r={21} strokeWidth={4} fill="white" fillOpacity={0.25} className={NAVY} />
        </g>
      </Stage>
    ),
    answer: (
      <Stage>
        <Buzzer x={164} y={56} r={26} a="op-buzz" ring="op-ring" />
        <Car {...OP_ANSWER} ring={{ a: "op-touch", tone: "gold" }} />
        <Finger a="op-finger" />
      </Stage>
    ),
    win: (
      <Stage>
        <Car {...OP_WIN} ring={{ a: "op-found", tone: "mint" }} />
        <Num x={168} y={66} size={36} a="op-plus">
          +1
        </Num>
      </Stage>
    ),
  },
  timeline: (tl, show) => {
    const [ox, oy] = ODD_WHEEL;
    tl.call(show(0)).set(a("op-glass"), { x: 54 - ox, y: 0 });
    [
      [95 - ox, 50 - oy],
      [178 - ox, 68 - oy],
      [0, 0],
    ].forEach(([x, y]) => tl.to(a("op-glass"), { x, y, duration: 0.5, ease: "power1.inOut" }, "+=.3"));
    tl.to(a("op-glass"), { scale: 1.15, ...ORIGIN, duration: 0.18, repeat: 1, yoyo: true }, "+=.1");
    hold(tl, 0.8);

    const [tx, ty] = oddAt(OP_ANSWER.x, OP_ANSWER.y, OP_ANSWER.scale);
    tl.call(show(1))
      .set(a("op-touch"), { opacity: 0 })
      .set(a("op-finger"), { x: 190, y: 116, opacity: 0 })
      .to(a("op-finger"), { opacity: 1, x: 172, y: 66, duration: 0.45 }, "+=.2")
      .to(a("op-buzz"), { scale: 0.9, ...ORIGIN, duration: 0.1 })
      .to(a("op-buzz"), { scale: 1, duration: 0.2 });
    ring(tl, a("op-ring"), "<");
    tl.to(a("op-finger"), { x: tx, y: ty, duration: 0.6, ease: "power2.inOut" }, "+=.2");
    pop(tl, a("op-touch"));
    tl.to(a("op-finger"), { opacity: 0, duration: 0.3 }, "+=.4");
    hold(tl, 0.3);

    tl.call(show(2)).set([a("op-found"), a("op-plus")], { opacity: 0 });
    pop(tl, a("op-found"), "+=.3");
    pop(tl, a("op-plus"), "+=.15");
    hold(tl, 1);
  },
};

/* ── خمّن المخفي ─────────────────────────────────────────────────────────── */

/** The «the hidden one is bigger» cell: a miss that also points the way. */
function Up({ x, y, r, a: name }: { x: number; y: number; r: number; a?: string }) {
  return (
    <g data-a={name}>
      <circle cx={x} cy={y} r={r} strokeWidth={2.5} className={cn(FILL.coral, NAVY)} />
      <path
        d={`M${x} ${y + r * 0.5} V${y - r * 0.45} M${x - r * 0.4} ${y - r * 0.05} L${x} ${y - r * 0.5} L${x + r * 0.4} ${y - r * 0.05}`}
        fill="none"
        strokeWidth={r / 4.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={NAVY}
      />
    </g>
  );
}

const QA_ANIMALS = ["الأسد", "الجمل", "الصقر"];
/** Eight guesses, right to left: the first three pay 3, the next three 2, the last two 1. */
const QA_PIPS: Tone[] = ["mint", "mint", "mint", "gold", "gold", "gold", "lavender", "lavender"];
const QA_STEP = 20;
const qaPip = (i: number) => 170 - i * QA_STEP;

const QASSA_ATHAR: ChallengeMotion = {
  stages: {
    play: (
      <Stage>
        {/* The hidden animal. */}
        <g data-a="qa-card">
          <rect x={134} y={18} width={54} height={84} rx={12} strokeWidth={2.5} className={cn(FILL.lavender, NAVY)} />
          <Word x={161} y={74} size={40} tone="purple">
            ؟
          </Word>
        </g>
        {/* One guess, and what the table says about it. */}
        <g data-a="qa-guess">
          <rect x={14} y={16} width={104} height={26} rx={13} strokeWidth={2.5} className={cn(FILL.white, NAVY)} />
          <Word x={66} y={34} size={13}>
            الأسد
          </Word>
        </g>
        <Tick x={100} y={76} r={15} a="qa-c0" />
        <Cross x={66} y={76} r={15} a="qa-c1" />
        <Up x={32} y={76} r={15} a="qa-c2" />
      </Stage>
    ),
    answer: (
      <Stage>
        <Phone x={56} y={4} w={88} h={112} />
        {QA_ANIMALS.map((label, i) => (
          <Btn
            key={label}
            x={66}
            y={22 + i * 30}
            w={68}
            h={24}
            label={label}
            rest="white"
            on="gold"
            size={12}
            a={i === 1 ? "qa-pick" : undefined}
            onA={i === 1 ? "qa-pick-on" : undefined}
            pressed={i === 1}
          />
        ))}
        <Finger a="qa-finger" />
      </Stage>
    ),
    win: (
      <Stage>
        <Num x={100} y={62} size={44} a="qa-p3">+3</Num>
        <Num x={100} y={62} size={44} tone="gold" a="qa-p2" hidden>+2</Num>
        <Num x={100} y={62} size={44} tone="lavender" a="qa-p1" hidden>+1</Num>
        {QA_PIPS.map((tone, i) => (
          <circle key={i} cx={qaPip(i)} cy={94} r={7} strokeWidth={2.2} className={cn(FILL[tone], NAVY)} />
        ))}
        <circle data-a="qa-mark" cx={qaPip(0)} cy={94} r={11} fill="none" strokeWidth={3} className={NAVY} />
      </Stage>
    ),
  },
  timeline: (tl, show) => {
    const cells = [0, 1, 2].map((i) => a(`qa-c${i}`));
    // 1 · a hidden animal; a guess comes back as clues
    tl.call(show(0)).set([a("qa-guess"), ...cells], { opacity: 0 });
    shake(tl, a("qa-card"), "+=.2");
    pop(tl, a("qa-guess"), "+=.2");
    cells.forEach((cell) => pop(tl, cell, "+=.15"));
    hold(tl, 0.9);

    // 2 · pick an animal on the phone
    tl.call(show(1))
      .set(a("qa-pick-on"), { opacity: 0 })
      .set(a("qa-finger"), { x: 164, y: 116, opacity: 0 });
    tap(tl, a("qa-pick"), a("qa-pick-on"), 112, 66, a("qa-finger"));
    tl.to(a("qa-finger"), { opacity: 0, duration: 0.3 }, "+=.5");
    hold(tl, 0.3);

    // 3 · the earlier you find it, the more it pays
    const walk = (to: number) =>
      tl.to(a("qa-mark"), { x: -to * QA_STEP, duration: 0.18 * to, ease: "none" }, "+=.25");
    const swap = (from: string, to: string) => {
      tl.to(a(from), { opacity: 0, duration: 0.15 });
      pop(tl, a(to), "<");
    };
    tl.call(show(2))
      .set(a("qa-mark"), { x: 0 })
      .set([a("qa-p2"), a("qa-p1")], { opacity: 0 });
    pop(tl, a("qa-p3"), "+=.1");
    walk(2);
    tl.to(a("qa-mark"), { x: -3 * QA_STEP, duration: 0.2, ease: "none" }, "+=.3");
    swap("qa-p3", "qa-p2");
    tl.to(a("qa-mark"), { x: -5 * QA_STEP, duration: 0.36, ease: "none" }, "+=.25").to(
      a("qa-mark"),
      { x: -6 * QA_STEP, duration: 0.2, ease: "none" },
      "+=.3",
    );
    swap("qa-p2", "qa-p1");
    tl.to(a("qa-mark"), { x: -7 * QA_STEP, duration: 0.2, ease: "none" }, "+=.25");
    hold(tl, 0.9);
    // Back to the frame a still card shows.
    tl.set(a("qa-p1"), { opacity: 0 })
      .set(a("qa-p3"), { opacity: 1, scale: 1 })
      .set(a("qa-mark"), { x: 0 });
  },
};

/* ── القطها ───────────────────────────────────────────────────────────── */

/** A film clapperboard, for «this is about a movie». */
function Clapper({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <rect x={x} y={y + 7} width={26} height={17} rx={3} strokeWidth={2} className={cn(FILL.navy, NAVY)} />
      <g transform={`rotate(-14 ${x} ${y + 7})`}>
        <rect x={x} y={y} width={26} height={7} rx={1.5} strokeWidth={2} className={cn(FILL.white, NAVY)} />
        {[5, 13, 21].map((dx) => (
          <line key={dx} x1={x + dx} y1={y} x2={x + dx - 3} y2={y + 7} strokeWidth={2.5} className={NAVY} />
        ))}
      </g>
    </g>
  );
}

/** A padlock: the other team is locked out while one team answers. */
function Lock({ x, y, a: name }: { x: number; y: number; a?: string }) {
  return (
    <g data-a={name}>
      <path
        d={`M${x - 6} ${y} v-5 a6 6 0 0 1 12 0 v5`}
        fill="none"
        strokeWidth={3}
        strokeLinecap="round"
        className={NAVY}
      />
      <rect x={x - 10} y={y - 1} width={20} height={16} rx={4} strokeWidth={2.5} className={cn(FILL.gold, NAVY)} />
      <circle cx={x} cy={y + 7} r={2.5} className={FILL.navy} />
    </g>
  );
}

/** Three clues, right to left as the room reads, each one wider than the last. */
const LQ_CLUES: { y: number; w: number; tone: Tone }[] = [
  { y: 46, w: 58, tone: "lavender" },
  { y: 66, w: 74, tone: "cyan" },
  { y: 86, w: 90, tone: "mint" },
];
/** The points the movie is worth as each clue lands: 5, then 4, then 3. */
const LQ_REWARD = [5, 4, 3];

const LAQATHA: ChallengeMotion = {
  stages: {
    play: (
      <Stage>
        {/* The shared screen, where the clues come up one by one. */}
        <rect x={86} y={108} width={28} height={8} rx={3} strokeWidth={2} className={cn(FILL.navy, NAVY)} />
        <rect x={22} y={6} width={156} height={104} rx={12} strokeWidth={2.5} className={cn(FILL.white, NAVY)} />
        <Clapper x={140} y={14} />
        {/* What the movie is worth right now. */}
        <circle cx={48} cy={28} r={15} strokeWidth={2.5} className={cn(FILL.gold, NAVY)} />
        {LQ_REWARD.map((points, i) => (
          <g key={points} data-a={`lq-pts-${points}`} opacity={i === LQ_REWARD.length - 1 ? undefined : 0}>
            <Word x={48} y={35} size={20}>
              {points}
            </Word>
          </g>
        ))}
        {LQ_CLUES.map(({ y, w, tone }, i) => (
          <g key={y} data-a={`lq-clue-${i}`}>
            <circle cx={158} cy={y} r={8} strokeWidth={2} className={cn(FILL.navy, NAVY)} />
            <Word x={158} y={y + 4.5} size={11} tone="white">
              {i + 1}
            </Word>
            <Bar x={144 - w} y={y - 6} w={w} h={12} tone={tone} />
          </g>
        ))}
      </Stage>
    ),
    answer: (
      <Stage>
        <Face x={34} y={70} r={24} team={2} a="lq-them" />
        <Lock x={34} y={26} a="lq-lock" />
        <Buzzer x={104} y={62} r={26} a="lq-buzz" ring="lq-ring" />
        <Face x={168} y={70} r={24} team={1} a="lq-us" />
        <Finger a="lq-finger" />
      </Stage>
    ),
    win: (
      <Stage>
        <Face x={40} y={74} r={24} team={2} a="lq-other" />
        <Face x={160} y={74} r={24} team={1} a="lq-first" />
        <Tick x={100} y={48} r={18} a="lq-right" />
        <Num x={160} y={30} size={30} a="lq-plus">
          +3
        </Num>
        <Cross x={100} y={48} r={18} a="lq-wrong" hidden />
        <g data-a="lq-pass" opacity={0}>
          <path
            d="M128 98 Q100 114 72 98"
            fill="none"
            strokeWidth={3.5}
            strokeLinecap="round"
            className="stroke-brand-purple"
          />
          <path
            d="M80 92 L70 97 L78 106"
            fill="none"
            strokeWidth={3.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="stroke-brand-purple"
          />
        </g>
      </Stage>
    ),
  },
  timeline: (tl, show) => {
    const clues = LQ_CLUES.map((_, i) => a(`lq-clue-${i}`));
    const pts = LQ_REWARD.map((points) => a(`lq-pts-${points}`));
    // 1 · clues come up one by one, and the movie is worth less each time
    tl.call(show(0))
      .set(clues, { opacity: 0 })
      .set(pts, { opacity: 0 })
      .set(pts[0]!, { opacity: 1 });
    pop(tl, clues[0]!, "+=.2");
    [1, 2].forEach((i) => {
      pop(tl, clues[i]!, "+=.7");
      tl.set(pts[i - 1]!, { opacity: 0 }, "<").set(pts[i]!, { opacity: 1 }, "<");
    });
    hold(tl, 0.9);

    // 2 · the first team to press «جاوب» answers; the other waits
    tl.call(show(1))
      .set(a("lq-lock"), { opacity: 0 })
      .set(a("lq-finger"), { x: 190, y: 116, opacity: 0 })
      .to(a("lq-finger"), { opacity: 1, x: 112, y: 66, duration: 0.45 }, "+=.2")
      .to(a("lq-buzz"), { scale: 0.9, ...ORIGIN, duration: 0.1 })
      .to(a("lq-buzz"), { scale: 1, duration: 0.2 });
    ring(tl, a("lq-ring"), "<");
    pop(tl, a("lq-lock"), "+=.1");
    worry(tl, "lq-them", "<");
    tl.to(a("lq-finger"), { opacity: 0, duration: 0.3 }, "+=.4");
    hold(tl, 0.4);

    // 3 · right takes the points; wrong hands the chance to the others
    tl.call(show(2)).set([a("lq-wrong"), a("lq-pass")], { opacity: 0 });
    pop(tl, a("lq-right"), "+=.2");
    pop(tl, a("lq-plus"), "+=.1");
    cheer(tl, "lq-first", "<");
    tl.to([a("lq-right"), a("lq-plus")], { opacity: 0, duration: 0.25 }, "+=.6");
    pop(tl, a("lq-wrong"));
    pop(tl, a("lq-pass"), "+=.15");
    cheer(tl, "lq-other", "+=.1");
    hold(tl, 0.6);
    // Back to the frame a still card shows.
    tl.set([a("lq-wrong"), a("lq-pass")], { opacity: 0 }).set([a("lq-right"), a("lq-plus")], {
      opacity: 1,
      scale: 1,
    });
  },
};

export const SCENES: Record<string, ChallengeMotion> = {
  bomb: BOMB,
  closest: CLOSEST,
  "top-5": TOP_FIVE,
  "moving-xo": MOVING_XO,
  combo: COMBO,
  "first-note": FIRST_NOTE,
  ekshifni: EKSHIFNI,
  "la-tahriqha": LA_TAHRIQHA,
  "travel-call": TRAVEL_CALL,
  eraser: ERASER,
  marhala: MARHALA,
  "odd-piece": ODD_PIECE,
  "qassa-athar": QASSA_ATHAR,
  laqatha: LAQATHA,
};
