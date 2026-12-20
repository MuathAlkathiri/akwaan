import type { ReactNode } from "react";
import type { TrialDrawingName } from "./pack";

/**
 * Drawings whose colour is remembered when a picture will not load. Our own, in the game's style
 * (navy outline, hard shadow): no make, no kit and no console is copied.
 */

const NAVY = "#1B173B";
const PALE = "#EFECF8";

const CAR =
  "M14 92C14 78 22 70 40 68L84 64C92 63 98 62 108 62H176C200 62 222 70 228 86L230 104C230 112 226 116 218 116H24C16 116 12 112 12 104Z";
const BOOT =
  "M54 22C54 16 58 14 64 14H104C112 14 114 20 113 26C112 42 122 52 142 58L196 74C218 80 228 92 228 106C228 114 224 118 216 118H58C48 118 44 112 45 102C48 78 54 52 54 22Z";
const PAD =
  "M72 30H168C196 30 208 46 214 74L224 112C228 130 206 138 194 124L176 102H64L46 124C34 138 12 130 16 112L26 74C32 46 44 30 72 30Z";
const SHIRT =
  "M92 14L52 28C44 31 39 36 36 43L18 78L50 94L64 74V124C64 130 68 134 74 134H170C176 134 180 130 180 124V74L194 94L226 78L208 43C205 36 200 31 192 28L152 14C146 30 98 30 92 14Z";

const line = {
  stroke: NAVY,
  strokeWidth: 6,
  strokeLinejoin: "round",
  strokeLinecap: "round",
} as const;

function Car({ fill }: { fill: string }) {
  return (
    <>
      <g transform="translate(6 7)" fill={NAVY} {...line}>
        <path d={CAR} />
        <circle cx={62} cy={116} r={21} />
        <circle cx={184} cy={116} r={21} />
      </g>
      {/* The two seats and the wheel, above the open cabin. */}
      <path
        d="M112 64C110 48 114 40 124 40C132 40 134 48 134 64Z"
        fill="#FFFFFF"
        {...line}
      />
      <path
        d="M148 64C146 48 150 40 160 40C168 40 170 48 170 64Z"
        fill="#FFFFFF"
        {...line}
      />
      <path d="M82 64L70 36" fill="none" {...line} strokeWidth={8} />
      <path d={CAR} fill={fill} {...line} data-part="body" />
      <path
        d="M104 64V92C104 98 108 102 114 102H166C172 102 176 98 176 92V62"
        fill="none"
        {...line}
        strokeWidth={4.5}
      />
      <path d="M114 78H126" fill="none" {...line} />
      <rect
        x={16}
        y={80}
        width={18}
        height={13}
        rx={6}
        fill="#FFFFFF"
        {...line}
        strokeWidth={4.5}
      />
      <rect
        x={212}
        y={82}
        width={14}
        height={12}
        rx={4}
        fill={PALE}
        {...line}
        strokeWidth={4.5}
      />
      {[62, 184].map((cx) => (
        <g key={cx}>
          <circle cx={cx} cy={116} r={21} fill={NAVY} />
          <circle cx={cx} cy={116} r={10} fill="#FFFFFF" />
          <circle cx={cx} cy={116} r={3.5} fill={NAVY} />
        </g>
      ))}
    </>
  );
}

function Boot({ fill }: { fill: string }) {
  return (
    <>
      <g transform="translate(6 7)" fill={NAVY} {...line}>
        <path d={BOOT} />
      </g>
      {[64, 92, 158, 186, 212].map((x) => (
        <path
          key={x}
          d={`M${x - 7} 117H${x + 7}L${x + 4} 133H${x - 4}Z`}
          fill={NAVY}
          {...line}
          strokeWidth={4}
        />
      ))}
      <path d={BOOT} fill={fill} {...line} data-part="body" />
      <path d="M46 102H226" fill="none" {...line} strokeWidth={5} />
      {/* The tongue, the laces and a plain band: nobody's mark. */}
      <path
        d="M113 28C124 26 130 32 128 42L122 50"
        fill="#FFFFFF"
        {...line}
        strokeWidth={5}
      />
      <path
        d="M118 62L132 44M134 68L148 51M150 73L163 57"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth={6}
        strokeLinecap="round"
      />
      <path d="M54 34H110" fill="none" {...line} strokeWidth={5} />
      <circle
        cx={80}
        cy={76}
        r={10}
        fill="#FFFFFF"
        {...line}
        strokeWidth={4.5}
      />
    </>
  );
}

function Controller({ fill }: { fill: string }) {
  return (
    <>
      <g transform="translate(6 7)" fill={NAVY} {...line}>
        <path d={PAD} />
      </g>
      <path
        d="M50 34C52 22 62 18 78 20L82 32M190 34C188 22 178 18 162 20L158 32"
        fill={PALE}
        {...line}
      />
      <path d={PAD} fill={fill} {...line} data-part="body" />
      <path
        d="M60 54H72V66H84V78H72V90H60V78H48V66H60Z"
        fill="#FFFFFF"
        {...line}
        strokeWidth={4.5}
      />
      {[
        [174, 56],
        [190, 72],
        [158, 72],
        [174, 88],
      ].map(([cx, cy]) => (
        <circle
          key={`${cx}-${cy}`}
          cx={cx}
          cy={cy}
          r={8}
          fill="#FFFFFF"
          {...line}
          strokeWidth={4.5}
        />
      ))}
      <rect
        x={104}
        y={48}
        width={32}
        height={14}
        rx={7}
        fill="#FFFFFF"
        {...line}
        strokeWidth={4.5}
      />
      {[98, 142].map((cx) => (
        <circle
          key={cx}
          cx={cx}
          cy={88}
          r={12}
          fill={PALE}
          {...line}
          strokeWidth={5}
        />
      ))}
    </>
  );
}

/** A plain shirt: no badge, no number, nobody's kit. */
function Shirt({ fill }: { fill: string }) {
  return (
    <>
      <g transform="translate(6 7)" fill={NAVY} {...line}>
        <path d={SHIRT} />
      </g>
      <path d={SHIRT} fill={fill} {...line} data-part="body" />
      <path
        d="M92 14C98 42 146 42 152 14"
        fill="#FFFFFF"
        {...line}
        strokeWidth={5}
      />
      <path
        d="M64 74V56M180 74V56"
        fill="none"
        {...line}
        strokeWidth={4.5}
      />
    </>
  );
}

const DRAWINGS: Record<
  TrialDrawingName,
  (props: { fill: string }) => ReactNode
> = { car: Car, boot: Boot, controller: Controller, shirt: Shirt };

export function TrialDrawing({
  drawing,
  fill,
  className,
}: {
  drawing: TrialDrawingName;
  fill: string;
  className?: string;
}) {
  const Drawing = DRAWINGS[drawing];
  return (
    <svg
      viewBox="0 0 244 150"
      data-testid="trial-drawing"
      data-fill={fill}
      aria-hidden
      className={className}
    >
      <Drawing fill={fill} />
    </svg>
  );
}
