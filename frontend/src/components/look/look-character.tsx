import type { ReactNode } from "react";
import type { TeamSlot } from "@/lib/team-identity";

/**
 * The players' characters, whole: head, body, arms and shoes, in four poses.
 *
 * The heads are the ones in `player-characters.tsx` (same silhouettes, same
 * colours), so a player finds the same character on their phone and on the big
 * screen. One hand draws all twelve: one outline weight, one arm, one shoe.
 * Never crop one inside a circle; use `PlayerCharacterIcon` where only a head
 * fits.
 */
export type LookPose = "stand" | "cheer" | "sad" | "phone";

const INK = "#1B173B";
const CREAM = "#F7F4ED";
const GOLD = "#EFCF8E";
const PURPLE = "#6A4FC9";
const LAVENDER = "#CFC5F0";
/** The outline's weight in the drawing's own units, whatever the part's scale. */
const LINE = 6.5;

type Point = readonly [number, number];

interface Figure {
  /** The character's own colour: its head and hands. */
  fill: string;
  /** Its suit; a character without one is all head, with limbs of its colour. */
  suit?: string;
  shoe: string;
  /** How much the head's 120-unit box grows, and the point that anchors it. */
  scale: number;
  anchor: Point;
  /** Behind the head (a ring's back, a comet's tail), in the head's units. */
  behind?: ReactNode;
  head: ReactNode;
  /** Over the head and under the face: a visor, a porthole. */
  front?: ReactNode;
  eyes: readonly [Point, Point] | readonly [Point];
  eye: "dot" | "bar" | "arc" | "globe";
  mouth: Point;
}

const FIGURES: Record<string, Figure> = {
  astronaut: {
    fill: "#FFFFFF",
    suit: CREAM,
    shoe: PURPLE,
    scale: 1.95,
    anchor: [60, 92],
    head: (
      <>
        <path d="M60 22V10" fill="none" />
        <circle cx="60" cy="8" r="5" />
        <rect x="24" y="22" width="72" height="70" rx="26" />
      </>
    ),
    front: (
      <>
        <path d="M34 44q26 -16 52 0v26q-26 14 -52 0z" fill="#9FB3C8" />
        <path d="M40 46q10 -5 18 -2" fill="none" stroke="#FFFFFF" />
      </>
    ),
    eyes: [
      [50, 55],
      [70, 55],
    ],
    eye: "dot",
    mouth: [60, 65],
  },
  alien: {
    fill: "#B49AE8",
    suit: PURPLE,
    shoe: GOLD,
    scale: 1.9,
    anchor: [60, 94],
    head: (
      <>
        <path d="M40 22 32 6M80 22 88 6" fill="none" />
        <circle cx="31" cy="5" r="5" />
        <circle cx="89" cy="5" r="5" />
        <path d="M60 16c22 0 34 18 34 38 0 24-14 40-34 40S26 78 26 54c0-20 12-38 34-38z" />
      </>
    ),
    eyes: [[60, 52]],
    eye: "globe",
    mouth: [60, 81],
  },
  robot: {
    fill: "#9FB3C8",
    suit: CREAM,
    shoe: PURPLE,
    scale: 1.85,
    anchor: [60, 94],
    head: (
      <>
        <path d="M60 28V12" fill="none" />
        <circle cx="60" cy="9" r="5.5" />
        <rect x="12" y="50" width="12" height="24" rx="5" />
        <rect x="96" y="50" width="12" height="24" rx="5" />
        <rect x="24" y="28" width="72" height="66" rx="16" />
      </>
    ),
    eyes: [
      [46, 54],
      [74, 54],
    ],
    eye: "bar",
    mouth: [60, 75],
  },
  planet: {
    fill: "#E8B84B",
    shoe: CREAM,
    scale: 2.1,
    anchor: [60, 58],
    behind: <path d="M18 72C2 62 30 38 60 36" fill="none" />,
    head: <circle cx="60" cy="58" r="34" />,
    front: (
      // The ring's near half, under the face.
      <>
        <path
          d="M27 47C8 58 10 74 34 74 62 74 104 56 106 42 106 35 98 34 88 38"
          fill="none"
          strokeWidth="8"
        />
        <path
          d="M27 47C8 58 10 74 34 74 62 74 104 56 106 42 106 35 98 34 88 38"
          fill="none"
          stroke={LAVENDER}
          strokeWidth="3.6"
        />
      </>
    ),
    eyes: [
      [49, 48],
      [69, 46],
    ],
    eye: "dot",
    mouth: [60, 58],
  },
  star: {
    fill: "#E8B84B",
    shoe: PURPLE,
    scale: 2.12,
    anchor: [60, 60],
    head: (
      <path d="M60 8Q66 8 73 42Q106 42 110 48T82 70Q94 100 90 105T60 87Q34 108 29 104T38 70Q8 52 11 47T47 42Q54 8 60 8z" />
    ),
    eyes: [
      [50, 54],
      [70, 54],
    ],
    eye: "dot",
    mouth: [60, 69],
  },
  moon: {
    fill: CREAM,
    suit: PURPLE,
    shoe: GOLD,
    scale: 1.8,
    anchor: [56, 102],
    head: <path d="M78 14a46 46 0 1 0 14 72A38 38 0 0 1 78 14z" />,
    eyes: [
      [32, 53],
      [48, 57],
    ],
    eye: "dot",
    mouth: [42, 73],
  },
  rocket: {
    fill: "#E88BB7",
    shoe: PURPLE,
    scale: 2.15,
    anchor: [60, 54],
    behind: (
      <>
        <path d="M36 66 18 92h18zM84 66l18 26H84z" fill={PURPLE} />
        <path d="M48 78h24l-5 18H53z" fill={GOLD} />
      </>
    ),
    head: <path d="M60 6c17 14 26 34 26 56v20H34V62c0-22 9-42 26-56z" />,
    front: <circle cx="60" cy="44" r="16" fill="#FFFFFF" />,
    eyes: [
      [54, 44],
      [66, 44],
    ],
    eye: "dot",
    mouth: [60, 68],
  },
  ufo: {
    fill: "#C9D2E0",
    suit: "#E88BB7",
    shoe: PURPLE,
    scale: 1.95,
    anchor: [60, 70],
    head: (
      <>
        <path d="M60 6c18 0 28 14 28 42H32c0-28 10-42 28-42z" />
        <path d="M16 48h88c0 14-20 22-44 22S16 62 16 48z" />
      </>
    ),
    front: (
      <g fill={GOLD} strokeWidth="2.4">
        <circle cx="34" cy="56" r="4" />
        <circle cx="60" cy="60" r="4" />
        <circle cx="86" cy="56" r="4" />
      </g>
    ),
    eyes: [
      [50, 25],
      [70, 25],
    ],
    eye: "dot",
    mouth: [60, 37],
  },
  comet: {
    fill: "#E9A36A",
    shoe: PURPLE,
    scale: 2.4,
    anchor: [60, 60],
    behind: (
      <>
        {["M40 40 22 12", "M52 34 44 2", "M64 34 68 8"].map((d) => (
          <g key={d} fill="none">
            <path d={d} strokeWidth="9.4" />
            <path d={d} stroke={GOLD} strokeWidth="4" />
          </g>
        ))}
      </>
    ),
    head: <circle cx="60" cy="58" r="28" />,
    eyes: [
      [51, 54],
      [69, 54],
    ],
    eye: "dot",
    mouth: [60, 67],
  },
  sun: {
    fill: "#E9A36A",
    shoe: PURPLE,
    scale: 2.05,
    anchor: [60, 60],
    behind: (
      <>
        {/* None below: a ray there would show between the legs. */}
        {[0, 45, 90, 270, 315].map((angle) => (
          <g key={angle} fill="none" transform={`rotate(${angle} 60 60)`}>
            <path d="M60 14v10" strokeWidth="11" />
            <path d="M60 14v10" stroke={GOLD} strokeWidth="4.8" />
          </g>
        ))}
      </>
    ),
    head: <circle cx="60" cy="60" r="32" />,
    eyes: [
      [50, 55],
      [70, 55],
    ],
    eye: "dot",
    mouth: [60, 69],
  },
  satellite: {
    fill: "#9FB3C8",
    suit: LAVENDER,
    shoe: PURPLE,
    scale: 1.75,
    anchor: [60, 90],
    head: (
      <>
        <path d="M60 32V16" fill="none" />
        <circle cx="60" cy="12" r="5" />
        <path d="M30 60h60" fill="none" />
        <rect x="8" y="44" width="22" height="32" rx="5" fill={PURPLE} />
        <rect x="90" y="44" width="22" height="32" rx="5" fill={PURPLE} />
        <rect x="35" y="30" width="50" height="60" rx="14" />
      </>
    ),
    eyes: [
      [52, 54],
      [68, 54],
    ],
    eye: "dot",
    mouth: [60, 70],
  },
  nebula: {
    fill: "#E88BB7",
    shoe: GOLD,
    scale: 1.95,
    anchor: [60, 60],
    head: (
      <path d="M38 36c-14 2-22 12-22 24s10 22 24 22c6 10 18 14 28 10 12 6 26 0 30-12 10-6 12-20 4-28-2-14-16-22-28-18-10-8-28-6-36 2z" />
    ),
    eyes: [
      [49, 56],
      [71, 56],
    ],
    eye: "arc",
    mouth: [60, 70],
  },
};

/** A limb: its colour over a wider stroke of ink. */
function Limb({ d, fill, width }: { d: string; fill: string; width: number }) {
  return (
    <>
      <path d={d} fill="none" strokeWidth={width + 13} />
      <path d={d} fill="none" stroke={fill} strokeWidth={width} />
    </>
  );
}

function Face({ figure, pose }: { figure: Figure; pose: LookPose }) {
  const { eye, eyes, mouth } = figure;
  const [mx, my] = mouth;
  // Looking at the phone, or at the floor.
  const drop = pose === "phone" ? 2.6 : pose === "sad" ? 1.6 : 0;
  return (
    <g strokeWidth={5.2 / figure.scale + 0.4}>
      {eyes.map(([x, y], index) => {
        const inward = index === 0 ? 1 : -1;
        const brow =
          pose === "sad" && eyes.length === 2 ? (
            <path
              d={`M${x - 5} ${y - 7 + inward * 2.4}L${x + 5} ${y - 7 - inward * 2.4}`}
              fill="none"
            />
          ) : null;
        if (eye === "globe") {
          return (
            <g key={index}>
              <ellipse
                cx={x}
                cy={y}
                rx="20"
                ry="17"
                fill="#FFFFFF"
                strokeWidth={LINE / figure.scale}
              />
              <circle
                cx={x}
                cy={y + drop * 1.8 + 1}
                r="7.6"
                fill={INK}
                stroke="none"
              />
              <circle
                cx={x + 3}
                cy={y + drop * 1.8 - 2}
                r="2.5"
                fill="#FFFFFF"
                stroke="none"
              />
              {(pose === "sad" || pose === "phone") && (
                <path
                  d={`M${x - 20} ${y - 1}a20 17 0 0 1 40 0z`}
                  fill="#9A7FD6"
                  strokeWidth={LINE / figure.scale}
                />
              )}
            </g>
          );
        }
        if (pose === "cheer" || (eye === "arc" && pose === "stand")) {
          return (
            <path
              key={index}
              d={`M${x - 5} ${y + 2}q5 -7.5 10 0`}
              fill="none"
            />
          );
        }
        if (pose === "phone") {
          // Lids down, reading what is in its hands.
          return (
            <path key={index} d={`M${x - 5} ${y}q5 6.5 10 0`} fill="none" />
          );
        }
        return (
          <g key={index}>
            {eye === "bar" ? (
              <rect
                x={x - 7.5}
                y={y - 6 + drop}
                width="15"
                height={pose === "sad" ? 9 : 12}
                rx="4"
                fill={INK}
                stroke="none"
              />
            ) : (
              <circle cx={x} cy={y + drop} r="4.8" fill={INK} stroke="none" />
            )}
            {brow}
          </g>
        );
      })}
      {pose === "cheer" ? (
        <>
          <path
            d={`M${mx - 10} ${my - 2}q10 4 20 0q-1 11 -10 11t-10 -11z`}
            fill={INK}
            strokeWidth="2"
          />
          <path
            d={`M${mx - 4.5} ${my + 6.6}q4.5 -3.6 9 0q-4.500 3 -9 0z`}
            fill="#FF9DB8"
            stroke="none"
          />
        </>
      ) : pose === "sad" ? (
        <path d={`M${mx - 7} ${my + 4}q7 -7.500 14 0`} fill="none" />
      ) : pose === "phone" ? (
        <path d={`M${mx - 4} ${my}q4 3.500 8 0`} fill="none" />
      ) : (
        <path d={`M${mx - 8} ${my - 1}q8 8.500 16 0`} fill="none" />
      )}
    </g>
  );
}

/** Where an arm starts and ends for each build: in a suit, or all head. */
const ARMS = {
  suit: {
    down: ["M-46 -94Q-88 -70 -74 -34", [-72, -28]],
    up: ["M-44 -96Q-112 -112 -114 -178", [-114, -190]],
    phone: ["M-46 -92Q-78 -44 -24 -46", [-22, -48]],
    width: 22,
  },
  head: {
    down: ["M-62 -128Q-104 -112 -92 -76", [-91, -70]],
    up: ["M-60 -140Q-108 -150 -116 -204", [-116, -214]],
    phone: ["M-62 -118Q-86 -62 -26 -58", [-23, -60]],
    width: 18,
  },
} as const;

function Arms({
  build,
  pose,
  sleeve,
  hand,
}: {
  build: "suit" | "head";
  pose: LookPose;
  sleeve: string;
  hand: string;
}) {
  const arms = ARMS[build];
  const [d, [x, y]] =
    arms[pose === "cheer" ? "up" : pose === "phone" ? "phone" : "down"];
  const radius = build === "suit" ? 17 : 16;
  return (
    <>
      {/* One arm drawn, the other is its mirror. */}
      {[1, -1].map((side) => (
        <g key={side} transform={side === 1 ? undefined : "scale(-1 1)"}>
          <Limb d={d} fill={sleeve} width={arms.width} />
        </g>
      ))}
      {pose === "phone" && (
        <g transform={`translate(0 ${y - 10}) rotate(-5)`}>
          <rect x="-21" y="-34" width="42" height="68" rx="9" fill={PURPLE} />
          <circle cx="-8" cy="-21" r="5" fill={INK} stroke="none" />
        </g>
      )}
      <circle cx={x} cy={y} r={radius} fill={hand} />
      <circle cx={-x} cy={y} r={radius} fill={hand} />
    </>
  );
}

function Drawing({
  characterKey,
  pose,
  className,
  colours,
}: {
  characterKey: string;
  pose: LookPose;
  className?: string;
  colours?: Partial<Pick<Figure, "fill" | "suit" | "shoe">>;
}) {
  const known = Object.prototype.hasOwnProperty.call(FIGURES, characterKey)
    ? FIGURES[characterKey]
    : undefined;
  if (!known) return null;
  const figure: Figure = { ...known, ...colours };
  const build = figure.suit ? "suit" : "head";
  const limb = figure.suit ?? figure.fill;
  const [ax, ay] = figure.anchor;
  const arms = (
    <Arms build={build} pose={pose} sleeve={limb} hand={figure.fill} />
  );
  // Down in the dumps: the head hangs a little.
  const tilt = pose === "sad" ? 5 : 0;
  return (
    <svg
      viewBox="-140 -306 280 310"
      aria-hidden="true"
      // A player's mark; a team's character is nobody's own.
      data-character={colours ? undefined : characterKey}
      data-pose={pose}
      className={className}
    >
      <g
        stroke={INK}
        strokeWidth={LINE}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {[1, -1].map((side) => (
          <g key={side} transform={side === 1 ? undefined : "scale(-1 1)"}>
            <Limb
              d="M-26 -58L-28 -18"
              fill={figure.suit ? figure.fill : limb}
              width={28}
            />
            <path d="M-10 0h-50q-2 -26 24 -28h26z" fill={figure.shoe} />
          </g>
        ))}
        {/* Raised arms go behind the body; the others lie over it. */}
        {pose === "cheer" && arms}
        {figure.suit && (
          <>
            <path
              d="M-54 -36V-92q0 -46 54 -46t54 46V-36q-54 14 -108 0z"
              fill={figure.suit}
            />
            {pose !== "cheer" && arms}
          </>
        )}
        <g
          transform={`translate(0 ${figure.suit ? -112 : -136}) rotate(${tilt}) scale(${figure.scale}) translate(${-ax} ${-ay})`}
          strokeWidth={LINE / figure.scale}
          fill={figure.fill}
        >
          {figure.behind}
          {figure.head}
          {figure.front}
          <Face figure={figure} pose={pose} />
        </g>
        {!figure.suit && pose !== "cheer" && arms}
      </g>
    </svg>
  );
}

/** One of the twelve player characters, whole. Unknown keys draw nothing. */
export function LookCharacter({
  characterKey,
  pose,
  className,
}: {
  characterKey: string;
  pose: LookPose;
  className?: string;
}) {
  return (
    <Drawing
      characterKey={characterKey}
      pose={pose}
      {...(className ? { className } : {})}
    />
  );
}

/**
 * A whole team as one character: the first team's blue robot, the second
 * team's pink alien, as in the lobby. Colours are the game's own.
 */
export function TeamCharacter({
  slot,
  pose = "stand",
  className,
}: {
  slot: TeamSlot;
  pose?: LookPose;
  className?: string;
}) {
  return (
    <Drawing
      characterKey={slot === "1" ? "robot" : "alien"}
      pose={pose}
      {...(className ? { className } : {})}
      colours={
        slot === "1"
          ? { fill: "hsl(var(--team-1-base))", suit: CREAM, shoe: GOLD }
          : { fill: "hsl(var(--team-2-base))", suit: LAVENDER, shoe: GOLD }
      }
    />
  );
}
