import { cleanup, render, screen } from "@testing-library/react";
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
      picture={<div data-testid="next-picture" />}
      teams={TEAMS}
      activeTeamId="a"
      moment={moment}
      rayColor="#fff"
    />,
  );

describe("a right answer on the Bomb's screen", () => {
  const pass: BombMoment = { kind: "pass", fromTeamId: "b", answer: "أنفيلد" };

  it("names the answer beside the title, outside the field with the next picture", () => {
    show(pass);
    const chip = screen.getByTestId("answer-chip");
    expect(chip).toHaveTextContent("أنفيلد");
    expect(screen.getByTestId("play-title")).toContainElement(chip);
    expect(screen.getByTestId("play-title")).toHaveTextContent("جاوبوا صح!");
    expect(screen.getByTestId("play-field")).not.toContainElement(chip);
    expect(screen.getByTestId("play-field")).toContainElement(
      screen.getByTestId("next-picture"),
    );
  });

  it("holds the next question's space under the title, unseen and unread", () => {
    show(pass);
    const held = screen.getByText("وش اسم هذا الملعب؟").closest("[aria-hidden]");
    expect(held).toHaveClass("invisible");
  });

  it("measures that space in the question's own face and size", () => {
    show(pass);
    const title = screen.getByTestId("play-title");
    const size = title.className.match(/text-\[\d+px\] leading-\[\d+px\]/)?.[0];
    expect(size).toBeTruthy();
    // The call is in the titles' face; the space it holds is in the question's.
    expect(title).toHaveClass("[font-family:var(--look-title-font)]");
    expect(title.querySelector("[aria-hidden]")).toHaveClass("font-question");
    cleanup();
    show({ kind: "play", hurry: false });
    expect(screen.getByTestId("play-title")).toHaveClass("font-question");
    expect(screen.getByTestId("play-title").className).toContain(size);
  });

  it("flies the bomb behind the picture", () => {
    show(pass);
    expect(screen.getByTestId("bomb-flight")).toHaveClass("-z-[1]");
  });

  it("keeps the title alone when the answer is not known", () => {
    show({ kind: "pass", fromTeamId: "b", answer: undefined });
    expect(screen.queryByTestId("answer-chip")).toBeNull();
    expect(screen.getByTestId("play-title")).toHaveTextContent("جاوبوا صح!");
  });

  it("leaves the boom's answer on its own question", () => {
    show({ kind: "boom", loserTeamId: "a", answer: "أنفيلد" });
    expect(screen.getByTestId("play-field")).toContainElement(
      screen.getByTestId("answer-chip"),
    );
  });
});
