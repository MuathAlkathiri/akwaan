import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { BatchQuickReview } from "@/features/content-engine-review/batch-quick-review";
import type { ReviewCandidate } from "@/features/content-engine-review/types";

/**
 * لا تحرقها from the engine (2026-12-10): the reviewer judges a dish at a
 * glance — its picture (reveal only), its name and the eight cards with the
 * five that belong marked apart from the three traps.
 */
const cards = [
  ["رز", true],
  ["لحم مفروم", false],
  ["عدس", true],
  ["معكرونة", true],
  ["فول", false],
  ["حمص حب", true],
  ["برغل", false],
  ["صلصة طماطم", true],
] as const;

const dishCard = (revealUrl?: string): ReviewCandidate =>
  ({
    candidateId: "d1",
    reviewStatus: "pending",
    reviewRevision: 0,
    mediaReviewRevision: 0,
    draft: {
      prompt: { ar: "وش مكوّنات هذا الطبق؟" },
      answerPayload: { mode: "la_tahriqha" },
      mechanicPayload: {
        variant: "la-tahriqha",
        dishName: { ar: "كشري" },
        dishNote: { ar: "المصرية" },
        ingredients: cards.map(([label, correct], index) => ({
          localId: `ingredient-${index + 1}`,
          label: { ar: label },
          correct,
        })),
      },
      ...(revealUrl ? { revealMedia: { type: "image", assets: [{ url: revealUrl }] } } : {}),
    },
  }) as unknown as ReviewCandidate;

describe("a لا تحرقها candidate on the batch screen", () => {
  it("shows the dish name, the five correct cards and the three traps", () => {
    render(<BatchQuickReview candidates={[dishCard()]} onChanged={vi.fn()} onOpenDetail={vi.fn()} />);
    const card = screen.getByTestId("batch-card-d1");
    expect(within(card).getByTestId("batch-card-dish-name")).toHaveTextContent("كشري");
    expect(within(card).getByTestId("batch-card-dish-name")).toHaveTextContent("المصرية");
    const correct = within(card).getAllByTestId("batch-card-dish-card-correct");
    const traps = within(card).getAllByTestId("batch-card-dish-card-trap");
    expect(correct.map((node) => node.textContent)).toEqual(["رز", "عدس", "معكرونة", "حمص حب", "صلصة طماطم"]);
    expect(traps.map((node) => node.textContent)).toEqual(["لحم مفروم", "فول", "برغل"]);
    expect(within(card).getByTestId("batch-card-answer")).toHaveTextContent("5 صحيحة · 3 فخ");
  });

  it("shows the reveal picture when the engine found one, and says so when it did not", () => {
    const { unmount } = render(
      <BatchQuickReview
        candidates={[dishCard("/uploads/world-content/content-items/koshary.jpg")]}
        onChanged={vi.fn()}
        onOpenDetail={vi.fn()}
      />,
    );
    expect(screen.getByTestId("batch-card-dish-picture").getAttribute("src")).toContain("koshary.jpg");
    unmount();
    render(<BatchQuickReview candidates={[dishCard()]} onChanged={vi.fn()} onOpenDetail={vi.fn()} />);
    expect(screen.queryByTestId("batch-card-dish-picture")).toBeNull();
    expect(screen.getByTestId("batch-card-dish")).toHaveTextContent("بدون صورة للطبق");
  });
});

const typedDish = (): ReviewCandidate =>
  ({
    candidateId: "t1",
    reviewStatus: "pending",
    reviewRevision: 0,
    mediaReviewRevision: 0,
    draft: {
      prompt: { ar: "وش مكوّنات هذا الطبق؟" },
      answerPayload: { mode: "la_tahriqha" },
      mechanicPayload: {
        variant: "la-tahriqha",
        inputMode: "typed",
        dishName: { ar: "كبسة دجاج" },
        ingredients: [],
        ingredientKeys: ["رز", "هيل", "قرفة", "لومي", "طماطم", "قرنفل"],
        nameKeys: ["دجاج"],
      },
    },
  }) as unknown as ReviewCandidate;

describe("a typed لا تحرقها candidate on the batch screen", () => {
  it("shows every ingredient key, the name keys, and «N مكوّن صحيح» — no cards", () => {
    render(<BatchQuickReview candidates={[typedDish()]} onChanged={vi.fn()} onOpenDetail={vi.fn()} />);
    const card = screen.getByTestId("batch-card-t1");
    expect(within(card).getByTestId("batch-card-dish-name")).toHaveTextContent("كبسة دجاج");
    expect(within(card).getAllByTestId("batch-card-dish-key").map((node) => node.textContent)).toEqual([
      "رز",
      "هيل",
      "قرفة",
      "لومي",
      "طماطم",
      "قرنفل",
    ]);
    expect(within(card).getByTestId("batch-card-dish-name-keys")).toHaveTextContent("دجاج");
    expect(within(card).getByTestId("batch-card-answer")).toHaveTextContent("6 مكوّن صحيح");
    expect(within(card).queryByTestId("batch-card-dish-cards")).toBeNull();
    expect(within(card).queryByTestId("batch-card-dish-card-trap")).toBeNull();
  });

  it("leaves a cards dish unchanged beside it", () => {
    render(<BatchQuickReview candidates={[typedDish(), dishCard()]} onChanged={vi.fn()} onOpenDetail={vi.fn()} />);
    const cardsDish = screen.getByTestId("batch-card-d1");
    expect(within(cardsDish).getByTestId("batch-card-answer")).toHaveTextContent("5 صحيحة · 3 فخ");
    expect(within(cardsDish).queryByTestId("batch-card-dish-typed")).toBeNull();
  });
});
