"use client";

import { Gamepad2, Hand, Trophy, type LucideIcon } from "lucide-react";
import { useRef } from "react";
import { STICKER } from "@/components/akwaan/sticker";
import { cn } from "@/lib/utils";
import {
  CHALLENGE_CARD_CAPTIONS,
  CHALLENGE_CARD_TILES,
  challengeCardCopy,
  type ChallengeCardTileKey,
} from "../challenge-card.presentation";
import { challengeMotion, useChallengeMotion } from "./challenge-card-motion";

/** Numbers stay left-to-right inside Arabic text so «−5» does not flip. */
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

/**
 * One colour per tile position, the same on every challenge, so the colour
 * says "this is the how-you-win tile" rather than anything about the content.
 * Brand purple, cyan and gold only: blue and pink are the teams, mint and coral
 * are right and wrong.
 */
const TILE_LOOK: Record<
  ChallengeCardTileKey,
  { icon: LucideIcon; tile: string; lifted: string; badge: string }
> = {
  play: {
    icon: Gamepad2,
    tile: "bg-[hsl(var(--brand-purple)/0.14)] shadow-[3px_4px_0_hsl(var(--brand-purple))]",
    lifted: "shadow-[5px_8px_0_hsl(var(--brand-purple))]",
    badge: "bg-brand-purple",
  },
  answer: {
    icon: Hand,
    tile: "bg-[hsl(var(--brand-cyan)/0.18)] shadow-[3px_4px_0_hsl(var(--brand-cyan))]",
    lifted: "shadow-[5px_8px_0_hsl(var(--brand-cyan))]",
    badge: "bg-brand-cyan",
  },
  win: {
    icon: Trophy,
    tile: "bg-[hsl(var(--brand-gold)/0.24)] shadow-[3px_4px_0_hsl(var(--brand-gold))]",
    lifted: "shadow-[5px_8px_0_hsl(var(--brand-gold))]",
    badge: "bg-brand-gold",
  },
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
        STICKER.base,
        "flex w-full flex-col gap-3 rounded-[22px] bg-brand-paper px-4 py-4 text-brand-navy sm:px-5",
        className,
      )}
    >
      <h2
        id="challenge-card-title"
        className="font-display text-body font-extrabold"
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
              const look = TILE_LOOK[key];
              const Icon = look.icon;
              const lifted = active === index;
              return (
                <li
                  key={key}
                  data-testid="challenge-card-tile"
                  data-tile={key}
                  data-active={lifted ? "true" : undefined}
                  className={cn(
                    "flex items-center gap-3 rounded-2xl border-[2.5px] border-brand-navy p-2.5 text-start transition-[transform,box-shadow] duration-300 motion-reduce:transition-none",
                    motion ? "sm:flex-col sm:items-stretch" : "px-3.5 py-3",
                    look.tile,
                    lifted && cn("-translate-y-1", look.lifted),
                  )}
                >
                  {motion ? (
                    <span className="grid aspect-[200/120] w-24 shrink-0 place-items-center overflow-hidden rounded-xl border-2 border-brand-navy bg-white sm:aspect-auto sm:min-h-[110px] sm:w-full sm:flex-1 [&>svg]:max-h-[170px]">
                      {motion.stages[key]}
                    </span>
                  ) : (
                    <span
                      aria-hidden
                      className={cn(
                        "grid size-12 shrink-0 place-items-center rounded-full border-[2.5px] border-brand-navy text-brand-navy",
                        look.badge,
                      )}
                    >
                      <Icon className="size-6" strokeWidth={2.4} />
                    </span>
                  )}
                  <div className="flex min-w-0 flex-col gap-0.5 sm:px-1">
                    <span className="text-small font-bold text-brand-slate">
                      {label}
                    </span>
                    <span className="font-display text-body font-extrabold leading-snug">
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
