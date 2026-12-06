import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { BatchQuickReview } from "@/features/content-engine-review/batch-quick-review";
import type { ReviewCandidate } from "@/features/content-engine-review/types";
import { hueColour } from "@/features/live-game-session/closest-colour";

/**
 * «تذكّر اللون»'s answer is a hue. The card showed "340", which the reviewer
 * cannot hold against the picture; it shows the colour the game will play.
 */
describe("a colour answer on the batch screen", () => {
  it("shows the colour the game draws, beside the degrees", () => {
    const candidate = {
      candidateId: "colour-1",
      reviewStatus: "pending",
      reviewRevision: 0,
      mediaPlan: [],
      draft: {
        prompt: { ar: "وش كان لون البالون؟" },
        answerPayload: { mode: "closest", correctValue: 340 },
        mechanicPayload: { closestSlider: { mode: "colour-hue", min: 0, max: 360, step: 1 } },
      },
    } as unknown as ReviewCandidate;
    render(<BatchQuickReview candidates={[candidate]} onChanged={vi.fn()} onOpenDetail={vi.fn()} />);

    const card = screen.getByTestId("batch-card-colour-1");
    const swatch = within(card).getByTestId("batch-card-colour");
    expect(swatch).toHaveStyle({ backgroundColor: hueColour(340) });
    expect(within(card).getByTestId("batch-card-answer")).toHaveTextContent("تذكّر اللون · 340°");
  });
});
