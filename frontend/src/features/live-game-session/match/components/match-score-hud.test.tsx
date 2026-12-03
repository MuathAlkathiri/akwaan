import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MatchScoreHud } from "./match-score-hud";

const teams = [
  { id: "t1", name: "الفريق الأول", score: 0 },
  { id: "t2", name: "الفريق الثاني", score: 1 },
] as never;

describe("MatchScoreHud team names", () => {
  it("shows each name whole, never cut to «الفريق الـ…»", () => {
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
      expect(label.className).not.toMatch(/\btruncate\b|max-w-/);
      expect(label.className).toMatch(/\bshrink-0\b/);
      expect(label.className).toMatch(/\bwhitespace-nowrap\b/);
    }
  });
});
