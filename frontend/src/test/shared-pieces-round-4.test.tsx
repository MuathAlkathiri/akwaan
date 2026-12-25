import { readFileSync } from "node:fs";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ChallengeResultActionContext } from "@/features/live-game-session/match/components/challenge-result-action";
import { OddPieceResultRecap } from "@/features/live-game-session/match/components/odd-piece-result-recap";
import {
  BurntPot,
  DrawnPhone,
} from "@/features/live-game-session/match/components/stage/drawn-phone";
import type { MatchChallengeResult } from "@/features/live-game-session/match/types";
import type { LiveSessionSnapshot } from "@/features/live-game-session/model";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
}));

/** The box a mark stands in: its colour is the mark's own. */
const ground = (mark: Element) => mark.parentElement!.className;
const glass = () =>
  screen.getByTestId("drawn-phone").firstElementChild!.firstElementChild!;

describe("the drawn phone's marks", () => {
  it.each(["right", "wrong"] as const)("draws the %s mark white", (state) => {
    const { container } = render(<DrawnPhone slot="1" state={state} />);
    const mark = container.querySelector("svg")!;
    expect(mark).toHaveAttribute("stroke", "currentColor");
    expect(ground(mark)).toContain("text-white");
  });

  it.each(["right", "wrong"] as const)(
    "draws the %s mark white over a choice too",
    (tone) => {
      const { container } = render(
        <DrawnPhone
          slot="1"
          state="result"
          result={{ tone, label: "اختاروا", value: "جدة" }}
        />,
      );
      expect(ground(container.querySelector("svg")!)).toContain("text-white");
    },
  );

  it("keeps the locked phone's tick dark on its gold", () => {
    const { container } = render(<DrawnPhone slot="1" state="locked" />);
    expect(ground(container.querySelector("svg")!)).not.toContain("text-white");
  });

  it("writes points white on green, and dark on gold and white", () => {
    const { rerender } = render(
      <DrawnPhone slot="1" state="points" figure="+4" chipTone="mint" />,
    );
    const chip = () => screen.getByText("+4").closest("strong")!;
    expect(chip()).toHaveClass("text-white");
    for (const tone of ["gold", "white"] as const) {
      rerender(<DrawnPhone slot="1" state="points" figure="+4" chipTone={tone} />);
      expect(chip()).not.toHaveClass("text-white");
    }
  });

  it("darkens a burnt dish's glass, and draws the pot light enough for it", () => {
    render(<DrawnPhone slot="1" state="burnt" />);
    expect(glass()).not.toHaveClass("bg-white");
    expect(glass()).toHaveClass("bg-[var(--look-page)]");
    const { container } = render(<BurntPot />);
    expect(container.innerHTML).not.toContain("--brand-navy");
  });
});

describe("the green of a right answer", () => {
  it("carries small white text: 4.5 to 1 or more", () => {
    const css = readFileSync("src/app/globals.css", "utf8");
    const hex = /--look-right: #([0-9a-f]{6});/.exec(css)![1]!;
    const [r, g, b] = [0, 2, 4]
      .map((at) => parseInt(hex.slice(at, at + 2), 16) / 255)
      .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    const light = 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
    expect(1.05 / (light + 0.05)).toBeGreaterThanOrEqual(4.5);
  });
});

describe("«القطعة الدخيلة»'s result", () => {
  it("says «اللي بعده» only over a button", () => {
    const recap = (
      <OddPieceResultRecap
        result={
          {
            id: "r-1",
            challengeKey: "odd-piece",
            tie: false,
            winnerTeamId: "a",
            details: { totals: { a: 2, b: 1 }, rounds: [] },
          } as unknown as MatchChallengeResult
        }
        snapshot={
          {
            teams: [
              { id: "a", name: "أسود الشمال", active: true },
              { id: "b", name: "صقور الرياض", active: true },
            ],
            participants: [],
          } as unknown as LiveSessionSnapshot
        }
      />
    );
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
  });
});
