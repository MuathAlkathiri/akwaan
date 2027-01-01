import words from "./words.json";

/**
 * Every word a result's picture can say, in its three sizes, drawn by
 * `scripts/make-brand-images.mjs`. `" "` is the space between two of them.
 * `PAD` is how far a letter may reach over its own edge.
 */
export const PAD = 24;
export type CardWord = { width: number; height: number; src: string };
export const CARD_WORDS: Record<
  "title" | "line" | "chip",
  Record<string, CardWord | undefined>
> = words;
