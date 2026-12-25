import { act, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ChallengeResultActionContext } from "@/features/live-game-session/match/components/challenge-result-action";
import { ClosestTvQuestion } from "@/features/live-game-session/components/closest-tv-screen";
import { KeyWordTitle } from "@/features/live-game-session/match/components/key-word-title";
import { RyoResultRecap } from "@/features/live-game-session/match/components/ryo-result-recap";
import { SoundPrompt } from "@/features/live-game-session/match/components/question-reveal-layer";
import { PodiumResult } from "@/features/live-game-session/match/components/podium-result";
import { DeciderSlotContext } from "@/features/live-game-session/match/components/stage/decider-highlight";
import {
  FieldMascot,
  PlayField,
  PlayTopRow,
  type FieldTeam,
} from "@/features/live-game-session/match/components/stage/play-field";
import { UnderlinedTitle } from "@/features/live-game-session/match/components/underlined-title";
import type { MatchChallengeResult } from "@/features/live-game-session/match/types";
import type { LiveSessionSnapshot } from "@/features/live-game-session/model";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
}));

/** What the screen shows, spaces and all (`toHaveTextContent` folds them). */
const written = (node: Element) => node.textContent;

/** The dots, each drawn in the play face: the titles' face makes them one dot. */
const dots = (node: Element) =>
  Array.from(node.querySelectorAll(".font-play")).filter(
    (span) => span.textContent === "…",
  );

describe("a title with a line under its last word", () => {
  it("is spaced as it was written", () => {
    const { container } = render(<UnderlinedTitle text="وين تحطونها؟" />);
    expect(written(container)).toBe("وين تحطونها؟");
  });

  it.each([
    ["at the end", "نسمع الجواب…"],
    ["in the middle", "دوركم… يلا جاوبوا"],
  ])("draws «…» as three dots %s", (_where, text) => {
    const { container } = render(<UnderlinedTitle text={text} />);
    expect(written(container)).toBe(text);
    expect(dots(container)).toHaveLength(1);
  });

  it("draws «…» as three dots in a heading and in the play row too", () => {
    render(
      <>
        <KeyWordTitle text="نجهّز التحدي…" />
        <PlayTopRow challengeName="القنبلة" title="لحظة…" />
      </>,
    );
    const [heading] = screen.getAllByRole("heading");
    expect(written(heading!)).toBe("نجهّز التحدي…");
    expect(dots(heading!)).toHaveLength(1);
    expect(dots(screen.getByTestId("play-title"))).toHaveLength(1);
  });

  it("needs no help from «مين أقرب»: one set of dots, the text unbroken", () => {
    render(
      <ClosestTvQuestion
        form="number"
        title="كم فيلم في السلسلة…"
        teams={[
          { id: "a", name: "أسود الشمال", slot: "1" },
          { id: "b", name: "صقور الرياض", slot: "2" },
        ]}
        doing={["moving", "moving"]}
        rayColor="#1f5c2e"
        progress={{ current: 1, total: 3 }}
      />,
    );
    const title = screen.getByTestId("play-title");
    expect(written(title)).toBe("كم فيلم في السلسلة…");
    expect(dots(title)).toHaveLength(1);
  });
});

describe("the characters on the play field", () => {
  const team = (slot: "1" | "2"): FieldTeam => ({
    id: slot,
    name: `فريق ${slot}`,
    slot,
    status: "ينتظرون",
    phone: null,
  });

  it("stand on the screen's foot, never pulled below it", () => {
    render(
      <>
        <PlayField teams={[team("1"), team("2")]} rayColor="#1f5c2e" />
        <FieldMascot slot="1" pose="sad" />
      </>,
    );
    const mascots = screen.getAllByTestId("field-mascot");
    expect(mascots).toHaveLength(3);
    for (const mascot of mascots) expect(mascot.className).not.toMatch(/-mb-/);
  });
});

describe("the way on after a result", () => {
  const result = {
    id: "r-1",
    challengeKey: "bomb",
    tie: false,
    winnerTeamId: "a",
    teams: [],
    matchTotals: [],
    awards: [],
    recap: { items: [], rounds: [] },
  } as unknown as MatchChallengeResult;
  const snapshot = {
    teams: [
      { id: "a", name: "أسود الشمال", active: true },
      { id: "b", name: "صقور الرياض", active: true },
    ],
    participants: [],
  } as unknown as LiveSessionSnapshot;
  const screens = {
    podium: (
      <PodiumResult
        result={result}
        snapshot={snapshot}
        sound={false}
        testId="recap"
        podiumTestId="podium"
        outcome="win"
        listTitle="الأسئلة"
        listLabel="الأسئلة"
        total={() => 1}
        totalTestId={() => "total"}
      >
        {null}
      </PodiumResult>
    ),
    ryo: <RyoResultRecap result={result} snapshot={snapshot} />,
  };

  it.each(Object.entries(screens))(
    "says «اللي بعده» only over a button (%s)",
    (_name, recap) => {
      const { rerender } = render(recap);
      expect(screen.queryByText("اللي بعده")).toBeNull();
      rerender(
        <ChallengeResultActionContext.Provider
          value={{ label: "اختاروا التحدي", onClick: vi.fn(), disabled: false }}
        >
          {recap}
        </ChallengeResultActionContext.Provider>,
      );
      expect(screen.getByText("اللي بعده")).toBeInTheDocument();
      expect(screen.getByTestId("challenge-result-continue")).toBeEnabled();
    },
  );
});

describe("«اضغط لتشغيل الأصوات»", () => {
  it("stands in the strip under the header, off the stage", () => {
    const strip = document.body.appendChild(document.createElement("div"));
    const { container } = render(
      <DeciderSlotContext.Provider value={strip}>
        <SoundPrompt />
      </DeciderSlotContext.Provider>,
    );
    expect(container).toBeEmptyDOMElement();
    expect(strip).toHaveTextContent("اضغط لتشغيل الأصوات");
    act(() => strip.remove());
  });

  it("still shows on a screen without that strip", () => {
    const { container } = render(<SoundPrompt />);
    expect(container).toHaveTextContent("اضغط لتشغيل الأصوات");
  });
});
