import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  KeyWordTitle,
  splitKeyWord,
} from "@/features/live-game-session/match/components/key-word-title";

describe("the underlined word of a title", () => {
  it.each([
    ["اقرأ خصمك", "اقرأ ", "خصمك"],
    ["القنبلة", "", "القنبلة"],
    ["وين التُقطت هذي الصورة؟", "وين التُقطت هذي ", "الصورة؟"],
    // A Latin or number run stays in one piece, or its words swap places.
    ["مين فاز بكأس FIFA World Cup 2022؟", "مين فاز بكأس ", "FIFA World Cup 2022؟"],
    ["كم هدف في 2010؟", "كم هدف في ", "2010؟"],
    ["God of War", "", "God of War"],
    // A letter stuck to a number is not a word of its own.
    ["مين فاز سنة 2010م؟", "مين فاز سنة ", "2010م؟"],
  ])("«%s»", (text, rest, mark) => {
    expect(splitKeyWord(text)).toEqual([rest, mark]);
  });

  it("reads as the whole sentence", () => {
    render(<KeyWordTitle text="كم هدف في 2010؟" />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      /^كم هدف في 2010؟$/,
    );
  });
});
