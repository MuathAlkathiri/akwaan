import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  BombTvScreen,
  type BombTvTeam,
} from "@/features/live-game-session/components/bomb-tv-screen";
import type { BombMoment } from "@/features/live-game-session/components/bomb-view-model";

const TEAMS: [BombTvTeam, BombTvTeam] = [
  { id: "a", name: "أسود الشمال", slot: "1", seconds: 32, share: 0.7 },
  { id: "b", name: "صقور الرياض", slot: "2", seconds: 21, share: 0.5 },
];

const show = (moment: BombMoment) =>
  render(
    <BombTvScreen
      prompt="وش اسم هذا الملعب؟"
      picture={<div data-testid="picture" />}
      teams={TEAMS}
      activeTeamId="b"
      moment={moment}
      rayColor="#fff"
    />,
  );

const beat = (over: Partial<Extract<BombMoment, { kind: "beat" }>> = {}) =>
  ({
    kind: "beat",
    right: true,
    teamId: "b",
    answer: "أنفيلد",
    passes: true,
    hurry: false,
    ms: 700,
    ...over,
  }) as BombMoment;

describe("the closed question on the Bomb's screen", () => {
  it("names a right answer in the box, green with a tick, beside its own question", () => {
    show(beat());
    const box = screen.getByTestId("bomb-answer-box");
    expect(box).toHaveTextContent("أنفيلد");
    expect(box.className).toContain("bg-[var(--look-right)]");
    expect(screen.getByLabelText("صح")).toBeInTheDocument();
    expect(screen.getByTestId("play-title")).toHaveTextContent(
      "وش اسم هذا الملعب؟",
    );
    expect(screen.getByTestId("picture")).toBeInTheDocument();
  });

  it("names a skipped one quietly, with no tick and no flight", () => {
    show(beat({ right: false, passes: false }));
    const box = screen.getByTestId("bomb-answer-box");
    expect(box).toHaveTextContent("أنفيلد");
    expect(box.className).not.toContain("--look-right");
    expect(screen.queryByLabelText("صح")).toBeNull();
    expect(screen.queryByTestId("bomb-flight")).toBeNull();
  });

  it("flies the bomb behind the picture and lands it inside the beat", () => {
    show(beat());
    const flight = screen.getByTestId("bomb-flight");
    expect(flight).toHaveClass("-z-[1]");
    expect(parseInt(flight.style.animationDuration, 10)).toBeLessThan(700);
  });

  it("keeps the box empty when the answer is not known", () => {
    show(beat({ answer: undefined }));
    expect(screen.getByTestId("bomb-answer-box")).toBeEmptyDOMElement();
  });

  it("names the boom's answer in the same box", () => {
    show({ kind: "boom", loserTeamId: "a", answer: "أنفيلد" });
    expect(screen.getByTestId("bomb-answer-box")).toHaveTextContent("أنفيلد");
  });
});
