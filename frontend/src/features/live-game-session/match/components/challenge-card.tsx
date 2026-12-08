import { Sparkle } from "lucide-react";
import { STICKER } from "@/components/akwaan/sticker";
import { cn } from "@/lib/utils";
import { challengeCardCopy } from "../challenge-card.presentation";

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
 * The static pre-challenge card: one sentence and three chips, no animation.
 * The challenge's name is the band's above it, so the card does not repeat it.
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
    <div
      data-testid="challenge-card"
      className={cn(
        STICKER.base,
        // `my-auto` centres it in the room it is given; never `justify-center`
        // on the parent, which pushes an overflowing card off both ends.
        "mx-auto my-auto flex w-full max-w-4xl flex-none flex-col items-center gap-4 rounded-[24px] bg-white px-5 py-5 text-center text-brand-navy shadow-[6px_7px_0_hsl(var(--brand-gold))] sm:gap-5 sm:px-8 sm:py-7",
      )}
    >
      <span className="inline-flex items-center gap-2 rounded-full bg-brand-lavender px-3.5 py-1 text-small font-extrabold">
        <Sparkle className="size-4 shrink-0" aria-hidden />
        كيف تلعبونه
      </span>
      <p className="max-w-3xl text-lead font-bold leading-snug sm:text-h3">
        {withNumerals(copy ? copy.line : description!)}
      </p>
      {copy && (
        <ul className="flex list-none flex-wrap justify-center gap-2.5 p-0 sm:gap-3">
          {copy.chips.map((chip) => (
            <li
              key={chip}
              data-testid="challenge-card-chip"
              className={cn(
                STICKER.small,
                "inline-flex min-h-[44px] items-center rounded-full bg-brand-paper px-4 text-body font-bold sm:min-h-[48px] sm:px-5",
              )}
            >
              {withNumerals(chip)}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
