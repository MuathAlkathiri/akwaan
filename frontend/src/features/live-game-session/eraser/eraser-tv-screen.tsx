"use client";

import type { ReactNode } from "react";
import { Shield } from "lucide-react";
import { BidiText } from "@/components/akwaan/bidi-text";
import type { LookPose } from "@/components/look/look-character";
import { LookStage } from "@/components/look/look-stage";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { PlayTopRow } from "../match/components/stage/play-field";
import { useStageGlow } from "../match/components/stage/stage-context";
import { TeamMascot } from "../match/components/stage/team-mascot";
import {
  ERASER_BLOCKS_PER_ROUND,
  ERASER_CHALLENGE_NAME,
} from "../match/eraser.presentation";
import styles from "./eraser.module.css";

/** «رسمسح» on the room's screen: the top row over the two teams and the page. */
export function EraserTvScreen({
  scope,
  round,
  title,
  subtitle,
  end,
  children,
  testId,
  rayColor,
}: {
  scope?: string;
  round: { current: number; total: number };
  title: ReactNode;
  subtitle?: ReactNode;
  end?: ReactNode;
  children: ReactNode;
  testId: string;
  rayColor: string;
}) {
  return (
    <LookStage
      glow={useStageGlow(rayColor)}
      data-testid={testId}
      className="relative isolate flex min-h-[635px] flex-1 flex-col overflow-hidden rounded-[28px] font-play"
    >
      <PlayTopRow
        {...(scope ? { scope } : {})}
        challengeName={ERASER_CHALLENGE_NAME}
        progress={round}
        title={title}
        {...(subtitle ? { subtitle } : {})}
        sideWidth={270}
        {...(end ? { end } : {})}
      />
      {children}
    </LookStage>
  );
}

/** The page between the two teams, as tall as the field. */
export function EraserTvPage({ children }: { children: ReactNode }) {
  return (
    <div className="box-border flex h-full w-full pb-6 pt-1">
      <div className={styles.fit}>{children}</div>
    </div>
  );
}

/** The challenge's own name on the empty page: who draws, and who erases. */
export function EraserTwoColourName({
  drawSlot,
  eraseSlot,
}: {
  drawSlot: TeamSlot;
  eraseSlot: TeamSlot;
}) {
  return (
    <div
      className={cn(styles.board, "flex items-center justify-center")}
      data-testid="eraser-two-colour-name"
    >
      <strong
        aria-label={ERASER_CHALLENGE_NAME}
        className="font-normal leading-[1.6] [font-family:var(--look-title-font)] [font-size:clamp(72px,24cqmin,150px)]"
      >
        {/* The joiners keep «م» and «س» one word across the two colours. */}
        <span
          aria-hidden
          style={{ color: `hsl(var(--team-${drawSlot}-base))` }}
        >
          {"رسم\u200d"}
        </span>
        <span
          aria-hidden
          style={{ color: `hsl(var(--team-${eraseSlot}-base))` }}
        >
          {"\u200dسح"}
        </span>
      </strong>
    </div>
  );
}

function Standing({ slot, pose }: { slot: TeamSlot; pose?: LookPose }) {
  return (
    <TeamMascot
      slot={slot}
      {...(pose ? { pose } : {})}
      className="mx-auto size-[136px] flex-none"
    />
  );
}

/** The drawing team's side: what they guessed so far, and their «صدّ!». */
export function DrawingSide({
  slot,
  guesses,
  guardUsed,
  pose,
}: {
  slot: TeamSlot;
  guesses: readonly string[];
  guardUsed: boolean;
  pose?: LookPose;
}) {
  return (
    <div className="flex w-[250px] flex-col items-center gap-3 pb-16">
      <ul
        aria-label="تخميناتهم"
        data-testid="eraser-tv-guesses"
        className="m-0 flex h-[152px] w-full list-none flex-col items-center justify-end gap-2 overflow-hidden p-0"
      >
        {guesses.slice(-3).map((guess, index, shown) => (
          <li
            key={`${guesses.length - shown.length + index}`}
            className={cn(
              "box-border max-w-full truncate rounded-[18px] px-4 text-[24px] font-bold leading-[44px]",
              index === shown.length - 1
                ? "bg-white text-[color:var(--look-ink)]"
                : "bg-[color-mix(in_srgb,var(--look-on)_14%,transparent)] text-[color:var(--look-on-soft)]",
            )}
          >
            <BidiText>{guess}</BidiText>
          </li>
        ))}
      </ul>
      <span
        data-testid="eraser-tv-guard"
        className={cn(
          "flex items-center gap-2 rounded-full px-4 text-[20px] font-bold leading-[38px]",
          guardUsed
            ? "bg-[color-mix(in_srgb,var(--look-on)_10%,transparent)] text-[color:var(--look-on-soft)]"
            : "bg-[var(--look-gold)] text-[color:var(--look-ink)]",
        )}
      >
        <Shield aria-hidden className="size-5" strokeWidth={2.4} />
        {guardUsed ? "استخدموا الصدّة" : "معهم صدّة"}
      </span>
      <Standing slot={slot} pose={pose} />
    </div>
  );
}

/** The erasing team's side: the blocks their eraser still has. */
export function ErasingSide({
  slot,
  left,
  pose,
}: {
  slot: TeamSlot;
  left: number;
  pose?: LookPose;
}) {
  return (
    <div className="flex w-[250px] flex-col items-center gap-4 pb-16">
      <span
        role="img"
        aria-label={`باقي من الممحاة ${left} من ${ERASER_BLOCKS_PER_ROUND}`}
        data-testid="eraser-tv-left"
        className="grid grid-cols-5 gap-1.5"
      >
        {Array.from({ length: ERASER_BLOCKS_PER_ROUND }, (_unused, index) => (
          <i
            key={index}
            aria-hidden
            className="box-border block size-7 rounded-[8px] border-2 transition-colors duration-300 motion-reduce:transition-none"
            style={{
              borderColor: `hsl(var(--team-${slot}-base))`,
              background:
                index < left ? `hsl(var(--team-${slot}-base))` : "transparent",
              opacity: index < left ? 1 : 0.45,
            }}
          />
        ))}
      </span>
      <span className="text-[20px] font-bold leading-7 text-[color:var(--look-on-soft)]">
        {left > 0 ? "باقي من الممحاة" : "خلصت الممحاة"}
      </span>
      <Standing slot={slot} pose={pose} />
    </div>
  );
}
