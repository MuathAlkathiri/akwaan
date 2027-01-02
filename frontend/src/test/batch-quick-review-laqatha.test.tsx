import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { BatchQuickReview } from "@/features/content-engine-review/batch-quick-review";
import type { ReviewCandidate } from "@/features/content-engine-review/types";

// Another challenge's map, which this card never draws.
vi.mock("@/features/live-game-session/components/travel-call-map", () => ({ TravelCallMap: () => null }));

const CLUES = [
  "عيد ميلاد يخوّفهم كلهم",
  "جنود صغار يتجسسون على الهدايا",
  "جارهم ولد يخرّب كل شي عنده",
  "واحد فيهم مقتنع إنه رائد فضاء",
  "ألعاب تتحرك إذا طلع Andy من الغرفة",
];
const source = (index: number) => `https://pixar.fandom.com/wiki/Scene_${index}`;

const film = (notes: Array<{ code: string; detail: string }> = []): ReviewCandidate =>
  ({
    candidateId: "f1",
    reviewStatus: "pending",
    reviewRevision: 0,
    mediaReviewRevision: 1,
    mediaPlan: [],
    authoring: {
      laqathaFilm: {
        clues: CLUES.map((text, index) => ({ text, source: source(index), quote: `quote ${index}` })),
        notes,
      },
    },
    draft: {
      prompt: { ar: "خمّن الفيلم من الأدلة الخمسة" },
      answerPayload: { mode: "match", acceptedAnswers: ["Toy Story", "حكاية لعبة", "توي ستوري"] },
      mechanicPayload: {
        variant: "laqatha",
        // Stored out of order on purpose: the card goes by `order`.
        clues: CLUES.map((ar, index) => ({ order: index + 1, value: 5 - index, text: { ar } })).reverse(),
      },
    },
  }) as unknown as ReviewCandidate;

const show = (candidate: ReviewCandidate) => {
  render(<BatchQuickReview candidates={[candidate]} onChanged={vi.fn()} onOpenDetail={vi.fn()} />);
  return within(screen.getByTestId("batch-card-f1"));
};
const textsOf = (nodes: HTMLElement[]) => nodes.map((node) => node.textContent);

describe("a القطها candidate on the batch screen", () => {
  it("shows the five clues as they come up, the film, and what else is right", () => {
    const card = show(film());
    expect(textsOf(card.getAllByTestId("laqatha-clue"))).toEqual(CLUES);
    expect(textsOf(card.getAllByTestId("laqatha-points"))).toEqual(["5", "4", "3", "2", "1"]);
    expect(card.getByTestId("batch-card-answer")).toHaveTextContent(/^Toy Story$/);
    expect(card.getByTestId("laqatha-accepted")).toHaveTextContent("حكاية لعبة · توي ستوري");
    expect(card.queryByTestId("laqatha-weak")).toBeNull();
  });

  it("links each clue to its page, until the clue is changed", () => {
    const edited = film();
    (edited.draft!.mechanicPayload as unknown as { clues: { text: { ar: string } }[] }).clues[4].text.ar =
      "شي ثاني";
    const links = show(edited).getAllByTestId("laqatha-clue-source");
    expect(links.map((link) => link.getAttribute("href"))).toEqual([1, 2, 3, 4].map(source));
  });

  it("says what the engine found weak", () => {
    const card = show(film([{ code: "LAQATHA_ORDER", detail: "clue 1" }]));
    expect(card.getByTestId("laqatha-weak")).toHaveTextContent("فيه دليل أسهل من اللي بعده");
  });
});
