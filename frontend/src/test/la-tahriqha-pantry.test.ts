import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { searchLaTahriqhaPantry } from "@/features/live-game-session/match/la-tahriqha.presentation";

/** The real pantry and dishes, through the phone's own suggestion search. */
const FOOD = resolve(__dirname, "../../../content-sources/food");
const read = (path: string) =>
  JSON.parse(readFileSync(resolve(FOOD, path), "utf8"));
const pantry = (
  read("pantry.json").entries as Array<{ canonicalKey: string; forms: string[] }>
).map(({ canonicalKey, forms }) => ({
  key: canonicalKey,
  label: forms.find((form) => /[\u0621-\u064A]/.test(form)) ?? canonicalKey,
  forms,
}));
const used = new Set<string>(
  ["saudi-gulf-dishes", "world-dishes"].flatMap((scope) =>
    (read(`${scope}/dishes.json`).dishes as Array<{ typedKeys?: string[] }>).flatMap(
      (dish) => dish.typedKeys ?? [],
    ),
  ),
);

describe("the real Food pantry on the phone", () => {
  it("offers the ingredient whichever of its names is written", () => {
    const hidden = pantry
      .filter((entry) => used.has(entry.key))
      .flatMap((entry) =>
        entry.forms
          .filter(
            (form) =>
              !searchLaTahriqhaPantry(pantry, form).some(
                (match) => match.key === entry.key,
              ),
          )
          .map((form) => `${entry.key}: ${form}`),
      );
    expect(hidden).toEqual([]);
  });

  it("holds more ingredients no dish uses than the test of a guess needs", () => {
    expect(pantry.filter((entry) => !used.has(entry.key)).length).toBeGreaterThan(
      used.size,
    );
  });
});
