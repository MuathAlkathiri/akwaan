import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  BUTTON_LINES,
  OnePlayerProvider,
  useButtonLines,
} from "@/features/live-game-session/components/button-lines";
import { TapGuard } from "@/features/solo-trial/challenges/shared";

function Line() {
  return <p>{useButtonLines().top5Keep}</p>;
}

describe("the line under a deciding button", () => {
  it("speaks to the team unless a player is the whole side", () => {
    const { rerender } = render(<Line />);
    expect(screen.getByText("لو من أفضل 5، لكم نقطة")).toBeInTheDocument();
    rerender(
      <OnePlayerProvider value>
        <Line />
      </OnePlayerProvider>,
    );
    expect(screen.getByText("لو من أفضل 5، لك نقطة")).toBeInTheDocument();
  });

  it("speaks to one player in the solo trial", () => {
    render(
      <TapGuard>
        <Line />
      </TapGuard>,
    );
    expect(screen.getByText("لو من أفضل 5، لك نقطة")).toBeInTheDocument();
  });

  it("never speaks to one player as a team", () => {
    for (const line of Object.values(BUTTON_LINES.one))
      expect(line).not.toMatch(/كم\b|كم |هم |لكم|لهم|تقدرون/);
  });
});
