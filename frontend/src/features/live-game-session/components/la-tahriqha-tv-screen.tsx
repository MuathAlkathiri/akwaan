"use client";

import type { CSSProperties, ReactNode } from "react";
import { BidiText } from "@/components/akwaan/bidi-text";
import { LookStage } from "@/components/look/look-stage";
import look from "@/components/look/look.module.css";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import {
  PlayField,
  PlayTopRow,
  TeamDot,
  type FieldTeam,
} from "../match/components/stage/play-field";
import { useStageGlow } from "../match/components/stage/stage-context";
import {
  LA_TAHRIQHA_CHALLENGE_NAME,
  LA_TAHRIQHA_OUTSIDE_GAP_MS,
  LA_TAHRIQHA_REVEAL_BOXES,
  laTahriqhaFlipStagger,
  type LaTahriqhaCardView,
  type LaTahriqhaOutsideView,
  type LaTahriqhaSlotView,
} from "../match/la-tahriqha.presentation";
import { FitLabel, type LabelSizes } from "./fit-label";
import styles from "./la-tahriqha.module.css";

/** The drawings' own line, as on every character. */
const LINE = "var(--look-ink)";
/** What a burn costs, on a pale card. */
const BURN_TINT = "color-mix(in srgb, var(--look-wrong) 20%, white)";
/** A name on the dark page stands on its own card. */
const CARD = "bg-[var(--look-cream)] text-[color:var(--look-ink)]";

/**
 * «لا تحرقها» on the room's screen: the top row (the Scope, the dish or the
 * verdict over its line, the clock or the way on), and the field with each
 * team as a narrow column at its edge and the dish between.
 */
export function LaTahriqhaTvScreen({
  scope,
  title,
  titleSize = "xl",
  subtitle,
  end,
  teams,
  center,
  rayColor,
  testId,
}: {
  scope?: string;
  title: ReactNode;
  titleSize?: "xl" | "lg" | "md";
  subtitle?: ReactNode;
  end?: ReactNode;
  teams: readonly [FieldTeam, FieldTeam];
  center: ReactNode;
  rayColor: string;
  testId: string;
}) {
  return (
    <LookStage
      glow={useStageGlow(rayColor)}
      data-testid={testId}
      className="relative isolate flex min-h-[635px] flex-1 flex-col overflow-hidden rounded-[28px] font-play"
    >
      <PlayTopRow
        {...(scope ? { scope } : {})}
        challengeName={LA_TAHRIQHA_CHALLENGE_NAME}
        title={title}
        titleSize={titleSize}
        {...(subtitle ? { subtitle } : {})}
        sideWidth={210}
        {...(end ? { end } : {})}
      />
      <PlayField
        columns
        teams={teams}
        rayColor={rayColor}
        center={
          <div
            data-testid="la-tahriqha-center"
            className="box-border flex h-full w-full flex-col items-center justify-center gap-5 px-2.5 pb-[18px] pt-3 text-center"
          >
            {center}
          </div>
        }
      />
    </LookStage>
  );
}

/** The dish under its lid, «؟» on the dome: nothing of it shows yet. */
export function DishCover({ compact = false }: { compact?: boolean }) {
  return (
    <svg
      role="img"
      aria-label="الطبق مغطى"
      data-testid="la-tahriqha-cover"
      viewBox="0 0 380 190"
      className="block max-w-full flex-none"
      style={{ height: compact ? 170 : 236, width: compact ? 340 : 472 }}
    >
      <g
        stroke={LINE}
        strokeWidth="6"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <g className={styles.lid}>
          <circle cx="190" cy="24" r="13" fill="var(--look-gold-deep)" />
          <path
            d="M72 146c0-64 50-108 118-108s118 44 118 108z"
            fill="var(--look-lavender)"
          />
          <path
            d="M102 122c6-30 26-50 52-58"
            fill="none"
            stroke="white"
            strokeWidth="9"
          />
        </g>
        <rect
          x="40"
          y="146"
          width="300"
          height="22"
          rx="11"
          fill="var(--look-gold-deep)"
        />
      </g>
      <text
        x="194"
        y="126"
        textAnchor="middle"
        fontWeight="800"
        fontSize="62"
        fill={LINE}
      >
        ؟
      </text>
    </svg>
  );
}

/** Up to six slots share one row; more go onto two. */
function slotColumns(count: number): number {
  return count <= 6 ? Math.max(1, count) : Math.ceil(count / 2);
}

/** One «؟» for every ingredient a team can write, none named. */
export function HiddenSlots({ count }: { count: number }) {
  return (
    <ul
      aria-label={`${count} خانات للمكونات`}
      data-testid="la-tahriqha-hidden-slots"
      data-count={count}
      className="m-0 grid w-full list-none gap-3 p-0"
      style={{
        gridTemplateColumns: `repeat(${slotColumns(count)}, minmax(0, 1fr))`,
      }}
    >
      {Array.from({ length: count }, (_unused, index) => (
        <li
          key={index}
          className="box-border flex h-[78px] items-center justify-center rounded-[18px] bg-[color-mix(in_srgb,var(--look-on)_13%,transparent)] text-[36px] font-extrabold text-[color:var(--look-on-soft)]"
        >
          ؟
        </li>
      ))}
    </ul>
  );
}

function FlameIcon({ size = 20 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="var(--look-low)"
      aria-hidden
      className="flex-none"
    >
      <path d="M12.5 2.5c.6 3.6 5.8 5.5 5.8 11a6.3 6.3 0 0 1-12.6 0c0-2.4 1.1-4 2.5-5.4.2 1.7.9 2.7 2 3.1-.6-3.5.2-6.6 2.3-8.7z" />
    </svg>
  );
}

export { FlameIcon as LaTahriqhaFlame };

/** What a dish pays: 3، 4، the gold 7 for all five, and the burn. */
export function PointsLegend() {
  const items: Array<{ top: string; bottom: ReactNode; fill: string }> = [
    { top: "3 نقاط", bottom: "3 صح", fill: "var(--look-cream)" },
    { top: "4 نقاط", bottom: "4 صح", fill: "var(--look-cream)" },
    { top: "7 نقاط", bottom: "5 صح", fill: "var(--look-gold)" },
    {
      top: "ينحرق",
      bottom: (
        <>
          <FlameIcon />
          وحدة غلط
        </>
      ),
      fill: BURN_TINT,
    },
  ];
  return (
    <ul
      aria-label="النقاط"
      data-testid="la-tahriqha-legend"
      className="m-0 flex w-full list-none gap-3 p-0"
    >
      {items.map((item) => (
        <li
          key={item.top}
          className="min-w-0 flex-1 rounded-[18px] px-2 pb-2 pt-1.5 text-center text-[color:var(--look-ink)]"
          style={{ background: item.fill }}
        >
          <strong className="block whitespace-nowrap text-[27px] font-normal leading-9 [font-family:var(--look-title-font)]">
            {item.top}
          </strong>
          <span className="flex items-center justify-center gap-[5px] whitespace-nowrap text-[18px] font-medium leading-[26px]">
            {item.bottom}
          </span>
        </li>
      ))}
    </ul>
  );
}

/**
 * The eight cards of a card dish while it is live: names only, the same for
 * the whole room. Nothing says which belong.
 */
export function CardBoard({ cards }: { cards: readonly LaTahriqhaCardView[] }) {
  return (
    <ul
      aria-label="المكونات"
      data-testid="la-tahriqha-cards"
      className="m-0 grid w-full list-none grid-cols-4 gap-3 p-0"
    >
      {cards.map((card) => (
        <li
          key={card.localId}
          data-testid={`la-tahriqha-card-${card.localId}`}
          className={cn(
            CARD,
            "box-border flex h-[84px] items-center justify-center rounded-[18px] px-3 font-question text-[24px] font-bold leading-[30px]",
          )}
        >
          <span className="line-clamp-2 break-words">
            <BidiText>{card.label}</BidiText>
          </span>
        </li>
      ))}
    </ul>
  );
}

/**
 * The dish uncovered: the lid lifted off a steaming plate on the same gold
 * base. One drawing for every dish (owner, 2026-12-19), so no food shows on it
 * and the name under it says which dish this was.
 */
export function DishPicture({
  dishName,
  compact = false,
}: {
  dishName: string;
  compact?: boolean;
}) {
  return (
    <div
      role="img"
      aria-label={`طبق ${dishName}`}
      data-testid="la-tahriqha-dish-picture"
      className={cn(
        "box-border flex max-w-full flex-none flex-col items-center",
        styles.flip,
      )}
      style={{ height: compact ? 170 : 216, width: compact ? 340 : 432 }}
    >
      <svg viewBox="30 2 320 182" aria-hidden className="min-h-0 w-full flex-1">
        <g
          stroke={LINE}
          strokeWidth="6"
          strokeLinejoin="round"
          strokeLinecap="round"
        >
          <g transform="translate(272 62) rotate(20) scale(.6)" strokeWidth="10">
            <circle cx="0" cy="-68" r="13" fill="var(--look-gold-deep)" />
            <path
              d="M-118 54c0-64 50-108 118-108s118 44 118 108z"
              fill="var(--look-lavender)"
            />
            <path
              d="M-88 30c6-30 26-50 52-58"
              fill="none"
              stroke="white"
              strokeWidth="11"
            />
          </g>
          <g fill="none" stroke="var(--look-cream)">
            <path d="M92 106c-13-13 13-25 0-42" />
            <path d="M130 102c-15-16 15-32 0-56" />
            <path d="M168 106c-13-13 13-25 0-42" />
          </g>
          <path d="M44 124h292c-10 22-36 32-66 32H110c-30 0-56-10-66-32z" fill="white" />
          <path d="M92 140h120" fill="none" stroke="var(--look-lavender)" />
          <rect
            x="40"
            y="156"
            width="300"
            height="20"
            rx="10"
            fill="var(--look-gold-deep)"
          />
        </g>
      </svg>
      <strong
        data-testid="la-tahriqha-dish-picture-name"
        className={cn(
          "line-clamp-2 max-w-full flex-none break-words px-3 text-center font-normal [font-family:var(--look-title-font)]",
          dishName.length > 24
            ? "text-[20px] leading-[25px]"
            : dishName.length > 15 || compact
              ? "text-[26px] leading-[36px]"
              : "text-[32px] leading-[42px]",
        )}
      >
        <BidiText>{dishName}</BidiText>
      </strong>
    </div>
  );
}

/** Names on the revealed cards: one row of up to six, or two rows past it. */
export const REVEAL_LABEL: LabelSizes = {
  oneLine: { max: 27, min: 17 },
  twoLineMax: 21,
};
export const REVEAL_LABEL_TWO_ROWS: LabelSizes = {
  oneLine: { max: 23, min: 17 },
  twoLineMax: 18,
};

/**
 * A long dish's reveal: each name on a chip as wide as the name, so nothing
 * shrinks. What the teams wrote comes first, green with their dots; the rest
 * of the dish follows on the pale card.
 */
function RevealChips({
  slots,
  slotOf,
  animate,
}: {
  slots: readonly LaTahriqhaSlotView[];
  slotOf: (teamId: string) => TeamSlot;
  animate: boolean;
}) {
  const stagger = laTahriqhaFlipStagger(slots.length);
  const ordered = [
    ...slots.filter((slot) => slot.teamIds.length > 0),
    ...slots.filter((slot) => slot.teamIds.length === 0),
  ];
  return (
    <ul
      aria-label="مكونات الطبق"
      data-testid="la-tahriqha-reveal-slots"
      data-layout="chips"
      className="m-0 flex w-full list-none flex-wrap justify-center gap-2 p-0"
    >
      {ordered.map((slot, index) => {
        const written = slot.teamIds.length > 0;
        return (
          <li
            key={slot.key}
            data-testid={`la-tahriqha-slot-${index}`}
            data-written={written ? "true" : "false"}
            className={cn(
              "flex items-center gap-2 whitespace-nowrap rounded-2xl px-4 font-bold",
              slots.length > 20
                ? "text-[20px] leading-[38px]"
                : "text-[23px] leading-[44px]",
              written
                ? "bg-[var(--look-right)] text-white"
                : cn(look.light, CARD),
              animate && styles.flip,
            )}
            style={
              animate ? { animationDelay: `${index * stagger}ms` } : undefined
            }
          >
            <BidiText>{slot.label}</BidiText>
            {written && (
              <span className="flex items-center gap-1 rounded-full bg-white p-[3px]">
                {slot.teamIds.map((teamId) => (
                  <TeamDot key={teamId} slot={slotOf(teamId)} size={16} />
                ))}
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/**
 * The reveal: every true ingredient turning over one by one, each with the
 * dots of the teams that wrote it («محد كتبه» when neither did), then every
 * pick outside the dish in red with its team's dot.
 */
export function RevealSlots({
  slots,
  outside,
  slotOf,
  animate,
}: {
  slots: readonly LaTahriqhaSlotView[];
  outside: readonly LaTahriqhaOutsideView[];
  slotOf: (teamId: string) => TeamSlot;
  /** The reveal just arrived on this screen: turn the slots over. */
  animate: boolean;
}) {
  const two = slots.length > 6;
  const stagger = laTahriqhaFlipStagger(slots.length);
  const delay = (ms: number): CSSProperties | undefined =>
    animate ? { animationDelay: `${ms}ms` } : undefined;
  return (
    <>
      {slots.length > LA_TAHRIQHA_REVEAL_BOXES ? (
        <RevealChips slots={slots} slotOf={slotOf} animate={animate} />
      ) : (
        <ul
          aria-label="مكونات الطبق"
          data-testid="la-tahriqha-reveal-slots"
          className="m-0 grid w-full list-none gap-3 p-0"
          style={{
            gridTemplateColumns: `repeat(${slotColumns(slots.length)}, minmax(0, 1fr))`,
          }}
        >
          {slots.map((slot, index) => {
            const written = slot.teamIds.length > 0;
            return (
              <li
                key={slot.key}
                data-testid={`la-tahriqha-slot-${index}`}
                data-written={written ? "true" : "false"}
                className={cn(
                  "box-border flex flex-col items-center justify-center rounded-[18px] px-2",
                  written
                    ? "bg-[var(--look-right)] text-white"
                    : cn(look.light, CARD),
                  two ? "h-[74px]" : "h-[92px] gap-[5px]",
                  animate && styles.flip,
                )}
                style={delay(index * stagger)}
              >
                <FitLabel
                  text={slot.label}
                  sizes={two ? REVEAL_LABEL_TWO_ROWS : REVEAL_LABEL}
                  height={two ? 44 : 57}
                />
                <span
                  className={cn(
                    "flex h-6 items-center gap-1.5",
                    written && "rounded-full bg-white px-1.5",
                  )}
                >
                  {written ? (
                    slot.teamIds.map((teamId) => (
                      <TeamDot key={teamId} slot={slotOf(teamId)} size={18} />
                    ))
                  ) : (
                    <span className="whitespace-nowrap text-[17px] font-medium text-[color:var(--look-on-soft)]">
                      محد كتبه
                    </span>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      )}
      {outside.length > 0 && (
        <ul
          aria-label="مو من مكونات الطبق"
          data-testid="la-tahriqha-outside"
          className="m-0 flex list-none flex-wrap justify-center gap-2.5 p-0"
        >
          {outside.map((pick, index) => (
            <li
              key={`${pick.teamId}:${pick.key}`}
              data-testid={`la-tahriqha-outside-${index}`}
              className={cn(
                "flex items-center gap-2.5 rounded-2xl bg-[var(--look-wrong)] px-4 text-[24px] font-bold leading-[52px] text-white",
                animate && styles.flip,
              )}
              style={delay(
                slots.length * stagger +
                  LA_TAHRIQHA_OUTSIDE_GAP_MS +
                  index * stagger,
              )}
            >
              <span aria-hidden className="flex rounded-full bg-white p-[3px]">
                <TeamDot slot={slotOf(pick.teamId)} size={18} />
              </span>
              <BidiText>{pick.label}</BidiText>
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="3.2"
                strokeLinecap="round"
                aria-hidden
              >
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
