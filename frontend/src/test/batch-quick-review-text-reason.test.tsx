import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { BatchQuickReview } from "@/features/content-engine-review/batch-quick-review";
import type { ReviewCandidate } from "@/features/content-engine-review/types";

/**
 * A text question (no picture, no sound) that cannot go in one click said
 * nothing about why, so the reviewer was left guessing (staging batch
 * 6b15ab57, Marvel Rivals «اقرأ خصمك»). It shows the first reason.
 */
describe("a text question that needs the detailed review", () => {
  it("says why it cannot go in one click", () => {
    const candidate = {
      candidateId: "text-1",
      reviewStatus: "pending",
      reviewRevision: 0,
      mediaPlan: [],
      reviewEligibility: {
        quickReview: { eligible: false, reasons: ["توجد ملاحظات مانعة."] },
      },
      draft: {
        prompt: { ar: "مين فيهم مو Vanguard؟" },
        answerPayload: {
          mode: "multiple_choice",
          options: [{ id: "a", label: { ar: "Thor" } }],
          correctOptionId: "a",
        },
      },
    } as unknown as ReviewCandidate;
    render(<BatchQuickReview candidates={[candidate]} onChanged={vi.fn()} onOpenDetail={vi.fn()} />);
    expect(within(screen.getByTestId("batch-card-text-1")).getByText("توجد ملاحظات مانعة.")).toBeInTheDocument();
  });
});
