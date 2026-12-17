import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { BatchQuickReview } from "@/features/content-engine-review/batch-quick-review";
import type { ReviewCandidate } from "@/features/content-engine-review/types";

/**
 * Which cards are asked for a picture.
 *
 * The batch screen showed "ما فيه صورة. اختر وحدة" on every card without one
 * — a text family included. «مسار اللاعب» was told in red to go upload a
 * picture its media contract never asks for, on a card that was otherwise
 * ready, and the reviewer had no way to tell that from a real blocker.
 */
const candidate = (over: Partial<ReviewCandidate>): ReviewCandidate =>
  ({
    candidateId: over.candidateId ?? "c1",
    reviewStatus: "pending",
    reviewRevision: 0,
    draft: { prompt: { ar: "سؤال" }, answerPayload: { mode: "multiple_choice", options: [{ id: "a", label: { ar: "جواب" } }], correctOptionId: "a" } },
    ...over,
  }) as ReviewCandidate;

const show = (candidates: ReviewCandidate[]) =>
  render(
    <BatchQuickReview candidates={candidates} onChanged={vi.fn()} onOpenDetail={vi.fn()} />,
  );

describe("the batch screen asks for a picture only where one is required", () => {
  it("says nothing about pictures on a text family's card", () => {
    // No gameplay slot at all: this family's question is not about a picture.
    show([candidate({ candidateId: "text-1", mediaPlan: [] })]);

    const card = screen.getByTestId("batch-card-text-1");
    expect(within(card).queryByText(/ما فيه صورة/)).toBeNull();
    expect(within(card).queryByText(/ارفع صورة/)).toBeNull();
  });

  it("asks for one where the contract registers a required gameplay picture", () => {
    show([
      candidate({
        candidateId: "image-1",
        mediaPlan: [
          { slotKey: "item-image", purpose: "gameplay", required: true, status: "planned" },
        ],
      } as Partial<ReviewCandidate>),
    ]);

    const card = screen.getByTestId("batch-card-image-1");
    expect(within(card).getByText(/ما فيه صورة/)).toBeInTheDocument();
    // And with nothing found, the reviewer is told to upload — on this card,
    // where it is true.
    expect(within(card).getByText(/ارفع صورة/)).toBeInTheDocument();
  });

  it("shows the picture itself once a slot holds one", () => {
    show([
      candidate({
        candidateId: "image-2",
        mediaPlan: [
          {
            slotKey: "item-image",
            purpose: "gameplay",
            required: true,
            status: "resolved",
            asset: { url: "/uploads/stadium.png" },
          },
        ],
      } as Partial<ReviewCandidate>),
    ]);

    const card = screen.getByTestId("batch-card-image-2");
    expect(within(card).queryByText(/ما فيه صورة/)).toBeNull();
    expect(card.querySelector("img")).toHaveAttribute(
      "src",
      expect.stringContaining("/uploads/stadium.png"),
    );
  });
});
