import type { ReactNode } from "react";
import { DieFace } from "@/features/live-game-session/match/components/stage/drawn-phone";
import { TeamMascot } from "@/features/live-game-session/match/components/stage/team-mascot";

/**
 * The small drawing beside each step of a brief: what the player will see or
 * press, in the board's own colours. No game's picture, and no answer.
 */
export type BriefArt =
  | "look"
  | "pointer"
  | "nearest"
  | "answer"
  | "opponent-read"
  | "either-point"
  | "hidden"
  | "read"
  | "plus-minus"
  | "levels"
  | "die"
  | "ladder"
  | "number"
  | "deal"
  | "keep-or-give"
  | "more";

const line = {
  className: "stroke-brand-navy",
  strokeWidth: 3.5,
  strokeLinejoin: "round",
  strokeLinecap: "round",
} as const;

const GOLD = "hsl(var(--brand-gold))";
const MINT = "#5FD69C";
const CORAL = "#FF7A6B";
const LAVENDER = "#EAE4FA";
const NAVY = "#1B173B";

function Sheet({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 84 72" className="h-full w-full">
      {children}
    </svg>
  );
}

/** Words on a drawing; `ltr` keeps «+1» from turning into «1+». */
function Mark({
  x,
  y,
  size = 22,
  fill = NAVY,
  children,
}: {
  x: number;
  y: number;
  size?: number;
  fill?: string;
  children: ReactNode;
}) {
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fontWeight={700}
      textAnchor="middle"
      direction="ltr"
      fill={fill}
    >
      {children}
    </text>
  );
}

const Frame = ({ sky, hill }: { sky: string; hill: string }) => (
  <>
    <rect x={8} y={6} width={60} height={42} rx={8} fill={sky} {...line} />
    <path d="M10 44L28 24L42 38L50 30L66 44" fill={hill} {...line} />
  </>
);

const Badge = ({
  x,
  fill,
  children,
}: {
  x: number;
  fill: string;
  children: ReactNode;
}) => (
  <>
    <rect x={x} y={20} width={36} height={32} rx={10} fill={fill} {...line} />
    <Mark x={x + 18} y={43}>
      {children}
    </Mark>
  </>
);

const Bubble = ({ children }: { children: ReactNode }) => (
  <>
    <path
      d="M12 6H72C76 6 78 8 78 12V42C78 46 76 48 72 48H36L22 62V48H12C8 48 6 46 6 42V12C6 8 8 6 12 6Z"
      fill="#FFFFFF"
      {...line}
    />
    {children}
  </>
);

/** A character with something beside it. */
function Beside({ slot, children }: { slot: "1" | "2"; children: ReactNode }) {
  return (
    <span className="flex h-full items-center justify-center gap-1">
      <TeamMascot slot={slot} className="h-[48px] w-auto flex-none" />
      <svg viewBox="0 0 36 48" className="h-[46px] w-auto flex-none">
        {children}
      </svg>
    </span>
  );
}

const DRAWINGS: Record<BriefArt, ReactNode> = {
  look: (
    <Sheet>
      <Frame sky="#9AD0F5" hill={GOLD} />
      <circle cx={66} cy={50} r={15} fill="#FFFFFF" {...line} />
      <Mark x={66} y={58}>
        3
      </Mark>
    </Sheet>
  ),
  pointer: (
    <Sheet>
      <g transform="translate(8 0) scale(0.9)">
        <Frame sky="#DADCE4" hill="#A9ADBA" />
      </g>
      <defs>
        <linearGradient id="trial-brief-hues">
          {[0, 60, 120, 180, 240, 300, 360].map((hue) => (
            <stop
              key={hue}
              offset={hue / 360}
              stopColor={`hsl(${hue} 85% 55%)`}
            />
          ))}
        </linearGradient>
      </defs>
      <rect
        x={6}
        y={54}
        width={72}
        height={11}
        rx={5.5}
        fill="url(#trial-brief-hues)"
        {...line}
        strokeWidth={3}
      />
      <circle cx={34} cy={59.5} r={9} fill="#FFFFFF" {...line} />
    </Sheet>
  ),
  nearest: (
    <Sheet>
      <path d="M14 50H70" fill="none" {...line} strokeDasharray="1 8" />
      <circle
        cx={14}
        cy={50}
        r={9}
        {...line}
        className="fill-team-2-base stroke-brand-navy"
      />
      <circle
        cx={47}
        cy={50}
        r={9}
        {...line}
        className="fill-team-1-base stroke-brand-navy"
      />
      <path
        d="M68 8L73 19L85 20L76 28L79 40L68 33.5L57 40L60 28L51 20L63 19Z"
        transform="translate(-4 2)"
        fill={GOLD}
        {...line}
        strokeWidth={3}
      />
    </Sheet>
  ),
  number: (
    <Sheet>
      <Mark x={42} y={34} size={32}>
        75
      </Mark>
      <rect
        x={6}
        y={48}
        width={72}
        height={11}
        rx={5.5}
        fill={LAVENDER}
        {...line}
        strokeWidth={3}
      />
      <circle cx={52} cy={53.5} r={9} fill={GOLD} {...line} />
    </Sheet>
  ),
  deal: (
    <Sheet>
      {[-16, 0, 16].map((turn) => (
        <rect
          key={turn}
          x={26}
          y={12}
          width={32}
          height={44}
          rx={7}
          fill={turn === 16 ? "#FFFFFF" : "#57429F"}
          transform={`rotate(${turn} 42 78)`}
          {...line}
          strokeWidth={3}
        />
      ))}
      <Mark x={54} y={42} size={24}>
        ؟
      </Mark>
    </Sheet>
  ),
  "keep-or-give": (
    <Sheet>
      {[
        { y: 5, fill: GOLD, arrow: "M56 20H28M38 11L28 20L38 29" },
        { y: 39, fill: LAVENDER, arrow: "M28 54H56M46 45L56 54L46 63" },
      ].map(({ y, fill, arrow }) => (
        <g key={y}>
          <rect
            x={6}
            y={y}
            width={72}
            height={30}
            rx={9}
            fill={fill}
            {...line}
            strokeWidth={3}
          />
          <path d={arrow} fill="none" {...line} strokeWidth={4} />
        </g>
      ))}
    </Sheet>
  ),
  more: (
    <span className="flex h-full items-end justify-center gap-2">
      {(
        [
          ["1", 3],
          ["2", 2],
        ] as const
      ).map(([slot, count]) => (
        <span key={slot} className="flex flex-col items-center gap-0.5">
          <svg viewBox="0 0 30 30" className="h-[28px] w-auto">
            {Array.from({ length: count }, (_, at) => (
              <rect
                key={at}
                x={2}
                y={21 - at * 9}
                width={26}
                height={7}
                rx={3}
                fill={slot === "1" ? MINT : "#FFFFFF"}
                {...line}
                strokeWidth={2.5}
              />
            ))}
          </svg>
          <TeamMascot slot={slot} className="h-[30px] w-auto" />
        </span>
      ))}
    </span>
  ),
  answer: (
    <Sheet>
      {[6, 29, 52].map((y, index) => (
        <g key={y}>
          <rect
            x={6}
            y={y}
            width={72}
            height={16}
            rx={7}
            fill={index === 1 ? MINT : LAVENDER}
            {...line}
            strokeWidth={3}
          />
          <path
            d={`M44 ${y + 8}H66`}
            fill="none"
            {...line}
            strokeWidth={index === 1 ? 4 : 3}
          />
        </g>
      ))}
      <path d="M18 37L23 42L32 32" fill="none" {...line} strokeWidth={4} />
    </Sheet>
  ),
  "opponent-read": (
    <Beside slot="2">
      <Mark x={18} y={36} size={36}>
        ؟
      </Mark>
    </Beside>
  ),
  "either-point": (
    <span className="flex h-full items-center justify-center gap-2">
      {(["1", "2"] as const).map((slot) => (
        <span key={slot} className="flex flex-col items-center gap-1">
          <TeamMascot slot={slot} className="h-[30px] w-auto" />
          <svg viewBox="0 0 36 28" className="h-[26px] w-auto">
            <rect
              x={2}
              y={2}
              width={32}
              height={24}
              rx={8}
              fill={MINT}
              {...line}
              strokeWidth={3}
            />
            <Mark x={18} y={20} size={17}>
              +1
            </Mark>
          </svg>
        </span>
      ))}
    </span>
  ),
  hidden: (
    <Beside slot="2">
      <rect
        x={3}
        y={3}
        width={30}
        height={42}
        rx={7}
        fill="#57429F"
        {...line}
        strokeWidth={3}
      />
      <Mark x={18} y={33} size={27} fill="#FFFFFF">
        ؟
      </Mark>
    </Beside>
  ),
  read: (
    <Sheet>
      <Bubble>
        <path
          d="M18 27L25 34L37 20"
          fill="none"
          stroke="#17945A"
          strokeWidth={6}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M50 20L64 34M64 20L50 34"
          fill="none"
          stroke="#E2503F"
          strokeWidth={6}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Bubble>
    </Sheet>
  ),
  "plus-minus": (
    <Sheet>
      <Badge x={45} fill={MINT}>
        +1
      </Badge>
      <Badge x={3} fill={CORAL}>
        −1
      </Badge>
    </Sheet>
  ),
  levels: (
    <Sheet>
      {[
        [58, 18, MINT],
        [32, 34, GOLD],
        [6, 54, CORAL],
      ].map(([x, height, fill]) => (
        <rect
          key={x}
          x={Number(x)}
          y={64 - Number(height)}
          width={20}
          height={Number(height)}
          rx={5}
          fill={String(fill)}
          {...line}
        />
      ))}
    </Sheet>
  ),
  die: (
    <span className="flex h-full items-center justify-center">
      <DieFace value={3} size={50} />
    </span>
  ),
  ladder: (
    <Sheet>
      <path
        d="M14 64L30 8M30 66L46 10M18 52H33M22 38H37M26 24H41"
        fill="none"
        {...line}
        strokeWidth={8}
      />
      <path
        d="M14 64L30 8M30 66L46 10M18 52H33M22 38H37M26 24H41"
        fill="none"
        stroke={MINT}
        strokeWidth={3.5}
        strokeLinecap="round"
      />
      <path
        d="M56 12C76 22 48 42 72 60"
        fill="none"
        {...line}
        strokeWidth={15}
      />
      <path
        d="M56 12C76 22 48 42 72 60"
        fill="none"
        stroke={CORAL}
        strokeWidth={8.5}
        strokeLinecap="round"
      />
    </Sheet>
  ),
};

export function BriefDrawing({ art }: { art: BriefArt }) {
  return (
    <span aria-hidden className="block h-[60px] w-[78px] flex-none">
      {DRAWINGS[art]}
    </span>
  );
}
