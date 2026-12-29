import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import * as api from "@/features/content-engine-review/api";
import { BatchQuickReview } from "@/features/content-engine-review/batch-quick-review";
import type { ReviewCandidate } from "@/features/content-engine-review/types";

const WARNING = "البحث لقى كلام يخالف الجواب";

const question = (id: string, over: Record<string, unknown> = {}): ReviewCandidate =>
  ({
    candidateId: id,
    reviewStatus: "pending",
    reviewRevision: 2,
    mediaPlan: [],
    reviewEligibility: { quickReview: { eligible: true, reasons: [], mediaSteps: [] } },
    draft: {
      prompt: { ar: `سؤال ${id}` },
      answerPayload: {
        mode: "multiple_choice",
        options: [{ id: "a", label: { ar: "جواب" } }],
        correctOptionId: "a",
      },
    },
    ...over,
  }) as unknown as ReviewCandidate;

const clean = question("clean");
const against = question("against", {
  searchContradiction: {
    sources: [{ name: "ESPN", url: "https://espn.test/a", excerpt: "in the 52nd minute" }],
  },
});

const openDetail = vi.fn();
const show = (candidates: ReviewCandidate[]) =>
  render(<BatchQuickReview candidates={candidates} onChanged={vi.fn()} onOpenDetail={openDetail} />);
const card = () => within(screen.getByTestId("batch-card-against"));
const publishAll = () => screen.getByTestId("button-approve-batch");

afterEach(() => {
  vi.restoreAllMocks();
});

/** Owner, 2026-12-22: no contradicted question is accepted without its warning. */
describe("a question the search disagrees with, in the batch", () => {
  it("is left out of the one-tap publish and its count; the rest goes", async () => {
    const bulk = vi.spyOn(api, "bulkApproveAndPublishCandidates").mockResolvedValue({
      results: [{ candidateId: "clean", status: "approved" }],
      approvedCount: 1,
      failedCount: 0,
    });
    show([against, clean]);
    expect(publishAll()).toHaveTextContent("انشر الكل (1)");
    fireEvent.click(publishAll());
    await waitFor(() => expect(bulk).toHaveBeenCalledTimes(1));
    expect(bulk.mock.calls[0][0].map((item) => item.candidateId)).toEqual(["clean"]);
  });

  it("shows what the search found, and opens it alone to be accepted there", () => {
    show([against, clean]);
    expect(card().getByRole("region", { name: WARNING })).toHaveTextContent("in the 52nd minute");
    fireEvent.click(card().getByRole("button", { name: "افتحه واقبله" }));
    expect(openDetail).toHaveBeenCalledWith("against");
    expect(within(screen.getByTestId("batch-card-clean")).queryByText(WARNING)).toBeNull();
  });

  it("says what the checks could not settle, and keeps only the serious ones out of the one tap", () => {
    const second = "ممكن فيه جواب ثاني صح: «عطر رجالي»";
    const unproven = "ما لقينا مصدر يثبت المعلومة";
    show([
      question("against", { checkNotes: [{ text: second, alone: true }] }),
      question("clean", { checkNotes: [{ text: unproven, alone: false }] }),
    ]);
    expect(card().getByText(second)).toBeVisible();
    expect(screen.getByText(unproven)).toBeVisible();
    expect(publishAll()).toHaveTextContent("انشر الكل (1)");
    expect(screen.getByText(/1 يبي نظرك/)).toBeVisible();
    fireEvent.click(card().getByRole("button", { name: "افتحه واقبله" }));
    expect(openDetail).toHaveBeenCalledWith("against");
  });

  it("publishes nothing when it is the only question", () => {
    show([against]);
    expect(publishAll()).toBeDisabled();
  });

  it("can still be rejected here, and taking the mark off never publishes it", async () => {
    const bulk = vi.spyOn(api, "bulkApproveAndPublishCandidates");
    const reject = vi.spyOn(api, "rejectCandidate").mockResolvedValue(against);
    show([against]);
    const mark = () => {
      fireEvent.click(card().getByRole("button", { name: "رفض" }));
      fireEvent.click(within(card().getByRole("group", { name: "سبب الرفض" })).getAllByRole("button")[0]);
    };
    mark();
    fireEvent.click(card().getByRole("button", { name: "تراجع" }));
    expect(publishAll()).toBeDisabled();
    mark();
    fireEvent.click(publishAll());
    await waitFor(() => expect(reject).toHaveBeenCalledWith("against", expect.anything()));
    expect(bulk).not.toHaveBeenCalled();
  });
});
