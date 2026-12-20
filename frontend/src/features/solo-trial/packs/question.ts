import type { TrialQuestion } from "../pack";

/** `[right]` marks the right option; the list is the display order. */
export function question(
  id: string,
  game: string,
  prompt: string,
  labels: (string | [string])[],
  extra: Pick<TrialQuestion, "media" | "alternate"> = {},
): TrialQuestion {
  const options = labels.map((entry, index) => ({
    id: String.fromCharCode(97 + index),
    label: typeof entry === "string" ? entry : entry[0],
  }));
  const right = labels.findIndex((entry) => typeof entry !== "string");
  return {
    id,
    game,
    prompt,
    options,
    correctOptionId: options[right]?.id ?? "",
    ...extra,
  };
}

/**
 * An English name that ends in a mark or brackets, held together inside Arabic:
 * «Quick Step+» would otherwise show as «+Quick Step».
 */
export const ltr = (name: string) => `\u2066${name}\u2069`;
