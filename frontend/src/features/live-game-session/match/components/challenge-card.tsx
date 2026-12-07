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

/** The static pre-challenge card: one sentence and three chips, no animation. */
export function ChallengeCard({
  challengeKey,
  challengeName,
  description,
}: {
  challengeKey: string;
  challengeName: string;
  description?: string;
}) {
  const copy = challengeCardCopy(challengeKey);
  return (
    <div
      data-testid="challenge-card"
      className="flex min-h-0 flex-1 flex-col items-center justify-center gap-5 px-4 text-center text-brand-navy"
    >
      <h2 className="font-display text-display font-black">{challengeName}</h2>
      {copy ? (
        <>
          <p className="max-w-3xl text-h3 font-bold">
            {withNumerals(copy.line)}
          </p>
          <ul className="flex list-none flex-wrap justify-center gap-3 p-0">
            {copy.chips.map((chip) => (
              <li
                key={chip}
                data-testid="challenge-card-chip"
                className={cn(
                  STICKER.small,
                  "inline-flex min-h-[48px] items-center gap-2 rounded-full bg-white px-5 text-body font-bold",
                )}
              >
                <Sparkle className="size-5 shrink-0" aria-hidden />
                {withNumerals(chip)}
              </li>
            ))}
          </ul>
        </>
      ) : (
        description && (
          <p className="max-w-3xl text-h3 font-bold">{description}</p>
        )
      )}
    </div>
  );
}
