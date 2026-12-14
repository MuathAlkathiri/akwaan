import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { BatchQuickReview } from "@/features/content-engine-review/batch-quick-review";
import type { ReviewCandidate } from "@/features/content-engine-review/types";

/**
 * أفضل 5 on the batch screen (owner, 2026-12-14: one tap, not a detailed
 * review per card). The card shows everything the reviewer judges: what is
 * ranked and by what source, the five in order, and the five traps.
 */
const ranked = ["الهلال", "النصر", "الاتحاد", "الأهلي", "الشباب"];
const traps = ["الفتح", "التعاون", "الفيصلي", "الرائد", "الحزم"];

const top5Card = (eligible: boolean): ReviewCandidate =>
  ({
    candidateId: "t1",
    reviewStatus: "pending",
    reviewRevision: 0,
    mediaReviewRevision: 0,
    draft: {
      prompt: { ar: "أفضل 5 أندية من حيث فارق الأهداف في الدوري السعودي موسم 2022/23" },
      answerPayload: { mode: "top_5" },
      mechanicPayload: {
        variant: "keep-or-give",
        title: "أفضل 5 أندية من حيث فارق الأهداف",
        instruction: "احتفظ أو دسّها",
        rankingBasis: "فارق الأهداف",
        sourceLabel: "جدول الدوري",
        sourceUrl: "https://example.org/table",
        asOfDate: "2023-06-01",
        // Shuffled, as the composer hands them out.
        entries: [
          { id: "e3", label: ranked[2], rank: 3 },
          { id: "t1", label: traps[0], rank: null },
          { id: "e1", label: ranked[0], rank: 1 },
          { id: "t2", label: traps[1], rank: null },
          { id: "e5", label: ranked[4], rank: 5 },
          { id: "t3", label: traps[2], rank: null },
          { id: "e2", label: ranked[1], rank: 2 },
          { id: "t4", label: traps[3], rank: null },
          { id: "e4", label: ranked[3], rank: 4 },
          { id: "t5", label: traps[4], rank: null },
        ],
      },
    },
    reviewEligibility: {
      quickReview: { eligible, reasons: eligible ? [] : ["x"] },
    },
  }) as unknown as ReviewCandidate;

describe("an أفضل 5 candidate on the batch screen", () => {
  it("shows the ranking, its source and date, the five in order and the five traps", () => {
    render(
      <BatchQuickReview candidates={[top5Card(true)]} onChanged={vi.fn()} onOpenDetail={vi.fn()} />,
    );
    const card = screen.getByTestId("batch-card-t1");
    expect(within(card).getByTestId("batch-card-answer")).toHaveTextContent("5 مرتبة · 5 فخ");
    expect(within(card).getByTestId("batch-card-top5-basis")).toHaveTextContent("فارق الأهداف");
    expect(within(card).getByTestId("batch-card-top5-basis")).toHaveTextContent("2023-06-01");
    expect(within(card).getByTestId("batch-card-top5-source").getAttribute("href")).toBe(
      "https://example.org/table",
    );
    ranked.forEach((label, index) => {
      expect(within(card).getByTestId(`batch-card-top5-rank-${index + 1}`)).toHaveTextContent(label);
    });
    const shown = within(card)
      .getAllByTestId("batch-card-top5-trap")
      .map((li) => li.textContent);
    expect(shown).toEqual(traps);
  });

  it("counts an eligible أفضل 5 card toward the one-tap approval of the batch", () => {
    render(
      <BatchQuickReview candidates={[top5Card(true)]} onChanged={vi.fn()} onOpenDetail={vi.fn()} />,
    );
    expect(screen.getByTestId("button-approve-batch")).toHaveTextContent("(1)");
    expect(screen.getByTestId("button-approve-batch")).not.toBeDisabled();
  });
});
