import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { BatchQuickReview } from "@/features/content-engine-review/batch-quick-review";
import type { ReviewCandidate } from "@/features/content-engine-review/types";

/**
 * من أول نغمة from the engine (2026-12-08): the reviewer judges the song, the
 * clip and the one clue both teams see before bidding, so the card shows the
 * clue under its label, beside the song's accepted titles.
 */
const songCard = (): ReviewCandidate =>
  ({
    candidateId: "f1",
    reviewStatus: "pending",
    reviewRevision: 0,
    mediaReviewRevision: 1,
    draft: {
      prompt: { ar: "وش اسم الأغنية؟" },
      answerPayload: { mode: "match", acceptedAnswers: ["الأماكن", "Al Amaken"] },
      mechanicPayload: {
        variant: "first-note",
        contextualClue: { ar: "محمد عبده" },
        clueLabel: { ar: "الفنان" },
      },
    },
  }) as unknown as ReviewCandidate;

describe("a من أول نغمة candidate on the batch screen", () => {
  it("shows the pre-auction clue and the song title", () => {
    render(
      <BatchQuickReview candidates={[songCard()]} onChanged={vi.fn()} onOpenDetail={vi.fn()} />,
    );
    const card = screen.getByTestId("batch-card-f1");
    expect(within(card).getByTestId("batch-card-first-note-clue")).toHaveTextContent(
      "الفنان: محمد عبده",
    );
    expect(within(card).getByTestId("batch-card-answer")).toHaveTextContent(
      "الأماكن · Al Amaken",
    );
  });
});
