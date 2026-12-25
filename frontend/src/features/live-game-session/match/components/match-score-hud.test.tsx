import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MatchScoreHud } from "./match-score-hud";

const teams = [
  { id: "t1", name: "الفريق الأول", score: 0 },
  { id: "t2", name: "الفريق الثاني", score: 1 },
] as never;

describe("MatchScoreHud team names", () => {
  it("gives the usual names room and trims only a longer one", () => {
    render(
      <MatchScoreHud
        teams={teams}
        canScore={false}
        canArmDouble={false}
        onScore={() => undefined}
        onArmDouble={() => undefined}
      />,
    );
    for (const name of ["الفريق الأول", "الفريق الثاني"]) {
      const label = screen.getByText(name);
      expect(label.className).toMatch(/\btruncate\b/);
      // «الفريق الثاني» is thirteen letters: the narrowest cap holds it.
      expect(label.className).toMatch(/max-w-\[13ch\]/);
      expect(label).toHaveAttribute("title", name);
    }
  });

  it("keeps an empty place for a score that may not be shown yet", () => {
    render(
      <MatchScoreHud
        teams={[
          { id: "t1", name: "أسود الشمال", score: null },
          { id: "t2", name: "صقور الرياض", score: 0 },
        ]}
        canScore={false}
        canArmDouble={false}
        onScore={() => undefined}
        onArmDouble={() => undefined}
      />,
    );
    expect(screen.getByTestId("hud-team-1")).toHaveTextContent(/^أسود الشمال$/);
    expect(screen.getByTestId("hud-team-1").querySelector("strong")).toBeEmptyDOMElement();
    // Nought is a score.
    expect(screen.getByTestId("hud-team-2")).toHaveTextContent("0");
  });
});
