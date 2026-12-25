"use client";

import { Gamepad2, Hand, Trophy, type LucideIcon } from "lucide-react";
import { useRef } from "react";
import look from "@/components/look/look.module.css";
import { cn } from "@/lib/utils";
import {
  CHALLENGE_CARD_CAPTIONS,
  CHALLENGE_CARD_TILES,
  challengeCardCopy,
  type ChallengeCardTileKey,
} from "../challenge-card.presentation";
import { challengeMotion, useChallengeMotion } from "./challenge-card-motion";

/** Numbers stay left-to-right inside Arabic text so «−3» does not flip. */
function withNumerals(text: string) {
  return text.split(/([+−-]?\d+)/).map((part, index) =>
    index % 2 === 1 ? (
      <bdi key={index} dir="ltr" className="akwaan-numeral">
        {part}
      </bdi>
    ) : (
      part
    ),
  );
}

/** One icon per tile position, the same on every challenge. */
const TILE_ICON: Record<ChallengeCardTileKey, LucideIcon> = {
  play: Gamepad2,
  answer: Hand,
  win: Trophy,
};

/**
 * The pre-challenge card «كيف تنلعب»: three tiles — what you do, how you
 * answer, how you win. A challenge told in pictures shows a short loop in each
 * tile with four or five words under it; the others show their sentence beside
 * the tile's icon. Nothing else sits on the card: the full rules, «انتبهوا»
 * included, are the card's spoken description for screen readers. The
 * challenge's name is the band's above it, so the card does not repeat it.
 */
export function ChallengeCard({
  challengeKey,
  description,
  className,
}: {
  challengeKey: string;
  description?: string;
  className?: string;
}) {
  const scope = useRef<HTMLElement>(null);
  const copy = challengeCardCopy(challengeKey);
  const captions = CHALLENGE_CARD_CAPTIONS[challengeKey];
  const motion = captions ? challengeMotion(challengeKey) : undefined;
  const active = useChallengeMotion(motion, scope);
  if (!copy && !description) return null;
  return (
    <section
      ref={scope}
      data-testid="challenge-card"
      data-motion={motion ? "on" : undefined}
      aria-labelledby="challenge-card-title"
      className={cn(
        "flex w-full flex-col gap-3 rounded-[22px] bg-[var(--look-surface)] px-4 py-4 font-play text-white sm:px-5",
        className,
      )}
    >
      <h2
        id="challenge-card-title"
        className="m-0 text-h3 font-normal [font-family:var(--look-title-font)]"
      >
        كيف تنلعب
      </h2>
      {copy ? (
        <>
          {(motion || copy.heads) && (
            <p className="sr-only" data-testid="challenge-card-rules">
              {(motion
                ? [copy.play, copy.answer, copy.win, copy.heads]
                : [copy.heads]
              )
                .filter(Boolean)
                .join(". ")}
            </p>
          )}
          <ul
            aria-hidden={motion ? true : undefined}
            className="grid flex-1 list-none grid-cols-1 gap-3 p-0 sm:grid-cols-3 sm:gap-4"
          >
            {CHALLENGE_CARD_TILES.map(({ key, label }, index) => {
              const Icon = TILE_ICON[key];
              const lifted = active === index;
              return (
                <li
                  key={key}
                  data-testid="challenge-card-tile"
                  data-tile={key}
                  data-active={lifted ? "true" : undefined}
                  className={cn(
                    look.light,
                    "flex items-center gap-3 rounded-2xl bg-[var(--look-cream)] p-2.5 text-start text-[color:var(--look-ink)] outline outline-4 transition-[transform,outline-color] duration-300 motion-reduce:transition-none",
                    motion ? "sm:flex-col sm:items-stretch" : "px-3.5 py-3",
                    lifted
                      ? "-translate-y-1 outline-[color:var(--look-gold)]"
                      : "outline-transparent",
                  )}
                >
                  {motion ? (
                    <span className="grid aspect-[200/120] w-24 shrink-0 place-items-center overflow-hidden rounded-xl bg-white sm:aspect-auto sm:min-h-[110px] sm:w-full sm:flex-1 [&>svg]:max-h-[170px]">
                      {motion.stages[key]}
                    </span>
                  ) : (
                    <span
                      aria-hidden
                      className="grid size-12 shrink-0 place-items-center rounded-full bg-[var(--look-purple)] text-white"
                    >
                      <Icon className="size-6" strokeWidth={2.4} />
                    </span>
                  )}
                  <div className="flex min-w-0 flex-col gap-0.5 sm:px-1">
                    <span className="text-small font-bold text-[color:var(--look-on-soft)]">
                      {label}
                    </span>
                    <span className="text-body font-extrabold leading-snug">
                      {withNumerals(motion ? captions![key] : copy[key])}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      ) : (
        <p className="text-center text-lead font-bold leading-snug">
          {withNumerals(description!)}
        </p>
      )}
    </section>
  );
}
