import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { BatchQuickReview } from "@/features/content-engine-review/batch-quick-review";
import type { ReviewCandidate } from "@/features/content-engine-review/types";

/**
 * خمّن المخفي from the engine (D-138): the reviewer judges an animal by its
 * record — the names it answers to, one value per column and the source of
 * each value.
 */
const animalCard = (sources: Record<string, string>): ReviewCandidate =>
  ({
    candidateId: "a1",
    reviewStatus: "pending",
    reviewRevision: 0,
    mediaReviewRevision: 0,
    draft: {
      prompt: { ar: "الأسد" },
      answerPayload: {
        mode: "match",
        acceptedAnswers: ["الأسد", "سبع", "Lion"],
      },
      mechanicPayload: {
        variant: "qassa-athar-animal",
        animalId: "lion",
        values: {
          class: "mammal",
          diet: "carnivore",
          habitat: "savanna",
          weightKg: 190,
          legs: 4,
        },
        sources,
      },
    },
  }) as unknown as ReviewCandidate;

const all = {
  class: "https://example.org/lion",
  diet: "https://example.org/lion",
  habitat: "https://example.org/lion",
  weightKg: "https://example.org/lion-weight",
  legs: "https://example.org/lion",
};

describe("a خمّن المخفي candidate on the batch screen", () => {
  it("shows the name, the names it answers to and every column with its label", () => {
    render(
      <BatchQuickReview
        candidates={[animalCard(all)]}
        onChanged={vi.fn()}
        onOpenDetail={vi.fn()}
      />,
    );
    const card = screen.getByTestId("batch-card-a1");
    expect(within(card).getByTestId("batch-card-answer")).toHaveTextContent(
      "الأسد · سبع · Lion",
    );
    expect(
      within(card).getByTestId("batch-card-animal-class"),
    ).toHaveTextContent("ثدييات");
    expect(
      within(card).getByTestId("batch-card-animal-diet"),
    ).toHaveTextContent("ياكل لحم");
    expect(
      within(card).getByTestId("batch-card-animal-habitat"),
    ).toHaveTextContent("سهول أفريقيا");
    expect(
      within(card).getByTestId("batch-card-animal-weightKg"),
    ).toHaveTextContent("190 كجم");
    expect(
      within(card).getByTestId("batch-card-animal-legs"),
    ).toHaveTextContent("4");
    expect(
      within(card)
        .getByTestId("batch-card-animal-source-weightKg")
        .getAttribute("href"),
    ).toBe("https://example.org/lion-weight");
  });

  it("says when a value has no source", () => {
    const { weightKg: _omit, ...rest } = all;
    void _omit;
    render(
      <BatchQuickReview
        candidates={[animalCard(rest)]}
        onChanged={vi.fn()}
        onOpenDetail={vi.fn()}
      />,
    );
    expect(screen.getByTestId("batch-card-animal-weightKg")).toHaveTextContent(
      "بدون مصدر",
    );
    expect(
      screen.queryByTestId("batch-card-animal-source-weightKg"),
    ).toBeNull();
  });
});
