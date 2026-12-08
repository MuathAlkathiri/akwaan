import { Gamepad2, Hand, Trophy, Zap, type LucideIcon } from "lucide-react";
import { STICKER } from "@/components/akwaan/sticker";
import { cn } from "@/lib/utils";
import {
  CHALLENGE_CARD_TILES,
  challengeCardCopy,
} from "../challenge-card.presentation";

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
  (typeof CHALLENGE_CARD_TILES)[number]["key"],
  { icon: LucideIcon; tile: string; badge: string }
> = {
  play: {
    icon: Gamepad2,
    tile: "bg-[hsl(var(--brand-purple)/0.14)] shadow-[3px_4px_0_hsl(var(--brand-purple))]",
    badge: "bg-brand-purple",
  },
  answer: {
    icon: Hand,
    tile: "bg-[hsl(var(--brand-cyan)/0.18)] shadow-[3px_4px_0_hsl(var(--brand-cyan))]",
    badge: "bg-brand-cyan",
  },
  win: {
    icon: Trophy,
    tile: "bg-[hsl(var(--brand-gold)/0.24)] shadow-[3px_4px_0_hsl(var(--brand-gold))]",
    badge: "bg-brand-gold",
  },
};

/**
 * The static pre-challenge card: «كيف تنلعب» in three tiles — what you do, how
 * you answer, how you win — and, for a challenge with a twist, one «انتبهوا»
 * line. The challenge's name is the band's above it, so the card does not
 * repeat it.
 */
export function ChallengeCard({
  challengeKey,
  description,
}: {
  challengeKey: string;
  description?: string;
}) {
  const copy = challengeCardCopy(challengeKey);
  if (!copy && !description) return null;
  return (
    <section
      data-testid="challenge-card"
      aria-label="كيف تنلعب"
      className={cn(
        STICKER.base,
        "flex w-full flex-col gap-4 rounded-[22px] bg-brand-paper px-4 py-4 text-brand-navy sm:px-6 sm:py-5",
      )}
    >
      {copy ? (
        <>
          <ul className="grid list-none grid-cols-1 gap-3 p-0 sm:grid-cols-3">
            {CHALLENGE_CARD_TILES.map(({ key, label }) => {
              const look = TILE_LOOK[key];
              const Icon = look.icon;
              return (
                <li
                  key={key}
                  data-testid="challenge-card-tile"
                  data-tile={key}
                  className={cn(
                    "flex items-center gap-3 rounded-2xl border-[2.5px] border-brand-navy px-3.5 py-3 text-start sm:flex-col sm:items-center sm:gap-2 sm:px-3 sm:py-4 sm:text-center",
                    look.tile,
                  )}
                >
                  <span
                    aria-hidden
                    className={cn(
                      "grid size-12 shrink-0 place-items-center rounded-full border-[2.5px] border-brand-navy text-brand-navy sm:size-14",
                      look.badge,
                    )}
                  >
                    <Icon className="size-6 sm:size-7" strokeWidth={2.4} />
                  </span>
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <span className="text-small font-bold text-brand-slate">
                      {label}
                    </span>
                    <span className="font-display text-body font-extrabold leading-snug">
                      {withNumerals(copy[key])}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
          {copy.heads && (
            <p
              data-testid="challenge-card-heads"
              className="flex items-start gap-2.5 rounded-2xl border-2 border-dashed border-brand-navy bg-white px-4 py-3 text-body font-bold leading-snug"
            >
              <Zap
                className="mt-0.5 size-5 shrink-0 text-brand-navy"
                aria-hidden
              />
              <span>
                <span className="font-extrabold">انتبهوا: </span>
                {withNumerals(copy.heads)}
              </span>
            </p>
          )}
        </>
      ) : (
        <p className="text-center text-lead font-bold leading-snug">
          {withNumerals(description!)}
        </p>
      )}
    </section>
  );
}
