import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  CandidateQuestionView,
  sourcesOf,
} from "@/features/content-engine-review/candidate-question-view";
import type { ReviewCandidate } from "@/features/content-engine-review/types";

const card = (over: Record<string, unknown> = {}): ReviewCandidate =>
  ({ candidateId: "c1", findings: [], mediaPlan: [], factVerification: null, ...over }) as unknown as ReviewCandidate;

const choice = card({
  draft: {
    prompt: { ar: "وش عاصمة اليابان؟" },
    answerPayload: {
      mode: "multiple_choice",
      options: [
        { id: "a", label: { ar: "أوساكا" } },
        { id: "b", label: { ar: "طوكيو" } },
        { id: "c", label: { ar: "كيوتو" } },
      ],
      correctOptionId: "b",
    },
  },
});

describe("the question card body", () => {
  it("lists every option and marks only the right one", () => {
    render(<CandidateQuestionView candidate={choice} showOptions />);
    expect(screen.getByText("وش عاصمة اليابان؟")).toBeInTheDocument();
    const options = screen.getAllByRole("listitem");
    expect(options.map((option) => option.textContent)).toEqual(["أوساكا", "طوكيو", "كيوتو"]);
    expect(screen.getAllByLabelText("الجواب الصحيح")).toHaveLength(1);
    expect(within(options[1]).getByLabelText("الجواب الصحيح")).toBeInTheDocument();
  });

  it("shows only the answer line without showOptions", () => {
    render(<CandidateQuestionView candidate={choice} />);
    expect(screen.getByTestId("batch-card-answer")).toHaveTextContent("طوكيو");
    expect(screen.queryByText("أوساكا")).toBeNull();
  });

  it("shows the number of a «مين أقرب» question", () => {
    render(
      <CandidateQuestionView
        showOptions
        candidate={card({
          draft: { prompt: { ar: "كم دقيقة؟" }, answerPayload: { mode: "closest", correctValue: 30 } },
        })}
      />,
    );
    expect(screen.getByTestId("batch-card-answer")).toHaveTextContent("30");
  });
});

describe("the sources of a question", () => {
  it("keeps https links only, one per address", () => {
    const evidence = (url: string, sourceName?: string, excerpt?: string) => ({ url, sourceName, excerpt });
    expect(
      sourcesOf(
        card({
          factVerification: {
            claims: [
              {
                evidence: [
                  evidence("https://a.test/1", "ويكيبيديا", "نص"),
                  evidence("http://b.test/2", "قديم"),
                  evidence("javascript:alert(1)", "سيئ"),
                ],
              },
              { evidence: [evidence("https://a.test/1", "ويكيبيديا"), evidence("https://c.test/3")] },
              {},
            ],
          },
        }),
      ),
    ).toEqual([
      { name: "ويكيبيديا", url: "https://a.test/1", excerpt: "نص" },
      { name: "c.test", url: "https://c.test/3", excerpt: null },
    ]);
  });

  it("is empty without a fact check", () => {
    expect(sourcesOf(card())).toEqual([]);
  });
});
