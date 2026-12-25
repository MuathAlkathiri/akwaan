import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BRUTAL_MARKS, oldLookIn } from "./trial-look-marks";
import { ColourReveal } from "@/features/solo-trial/challenges/colour-challenge";
import { TapGuard, TrialHeader } from "@/features/solo-trial/challenges/shared";
import { TrialRyoAnswer } from "@/features/solo-trial/challenges/ryo-phone";
import { TrialBrief, briefSteps } from "@/features/solo-trial/brief";
import { offeredTrialPacks } from "@/features/solo-trial/packs";
import { ResultScreen } from "@/features/solo-trial/result-screen";
import { TrialDrawing } from "@/features/solo-trial/drawings";
import { RESULT_GLOW, TrialFrame } from "@/features/solo-trial/trial-frame";
import { TrialPage } from "@/features/solo-trial/trial-page";
import { TrialStart } from "@/features/solo-trial/trial-start";

/** The solo trial at `/try`, in the new look. */

vi.mock("@/features/solo-trial/track", async (load) => ({
  ...(await load<typeof import("@/features/solo-trial/track")>()),
  trackTrial: vi.fn(),
}));

const packs = offeredTrialPacks(new Date("2026-12-25T12:00:00Z"));
const files = JSON.parse(
  readFileSync(resolve(process.cwd(), "src/test/look-converted/try.json"), "utf8"),
) as string[];

beforeEach(() => window.localStorage.clear());
afterEach(cleanup);

const stage = (container: HTMLElement) =>
  container.querySelector<HTMLElement>("[data-look-stage]");
const underlined = () =>
  screen.getByRole("heading", { level: 1 }).querySelector("mark, [class*=mark]");

describe("the trial's files", () => {
  it.each(files)("%s keeps nothing of the old look", (file) => {
    const source = readFileSync(resolve(process.cwd(), "src", file), "utf8");
    for (const mark of BRUTAL_MARKS) expect(source).not.toMatch(mark);
  });
});

describe("the trial's pages", () => {
  it("opens on the charcoal page, its title underlined", () => {
    const { container } = render(<TrialStart packs={packs} />);
    expect(stage(container)).not.toBeNull();
    expect(container.querySelector("[data-trial-page=dark]")).not.toBeNull();
    expect(underlined()).toHaveTextContent(`${packs[0]!.opponent.name}؟`);
    expect(oldLookIn(container)).toEqual([]);
  });

  it("explains a challenge on the same page", () => {
    const { container } = render(<TrialPage pack={packs[0]!} startAtOnce />);
    expect(container.querySelector("[data-trial-page=dark]")).not.toBeNull();
    expect(underlined()).not.toBeNull();
    expect(oldLookIn(container)).toEqual([]);
  });

  it("explains every kind of challenge without the old look", () => {
    for (const challenge of packs.flatMap((pack) => pack.challenges)) {
      const { container, unmount } = render(
        <TrialBrief
          title="تحدي"
          opponentName="مقمق"
          steps={briefSteps(challenge, "مقمق")}
          onPlay={() => undefined}
        />,
      );
      expect(oldLookIn(container)).toEqual([]);
      unmount();
    }
  });

  it("plays on the cream phone", () => {
    const { container } = render(
      <TapGuard>
        <TrialHeader opponentName="مقمق" score={{ player: 1, opponent: 0 }} />
        <TrialRyoAnswer
          question={{
            id: "q",
            game: "لعبة",
            prompt: "سؤال؟",
            options: ["أول", "ثاني", "ثالث", "رابع"].map((label, id) => ({
              id: String(id),
              label,
            })),
            correctOptionId: "0",
          }}
          clock={{ seconds: 20, fraction: 1, urgentFrom: 5 }}
          onPick={() => undefined}
        />
      </TapGuard>,
    );
    expect(container.querySelector("[data-trial-page=dark]")).toBeNull();
    expect(oldLookIn(container)).toEqual([]);
  });

  it("underlines who was nearer", () => {
    const { container } = render(
      <ColourReveal
        item={{ id: "c", prompt: "؟", hue: 200, opponentHue: 100, drawing: "car" }}
        hue={200}
        opponentName="مقمق"
        taunt="سهلة."
        onNext={() => undefined}
      />,
    );
    expect(underlined()).toHaveTextContent("الأقرب!");
    expect(oldLookIn(container)).toEqual([]);
  });

  it("tells the result on the charcoal page, both characters whole", async () => {
    const result = {
      wins: { player: 2, opponent: 1 },
      winner: "player" as const,
      score: 70,
      max: 100,
    };
    const { container } = render(
      <TrialFrame glow={RESULT_GLOW.player}>
        <ResultScreen
          pack={packs[0]!}
          result={result}
          shared={result}
          rounds={[{ name: "المرحلة", winner: "player" }]}
          onReplay={() => undefined}
          onEvent={() => undefined}
        />
      </TrialFrame>,
    );
    await act(async () => undefined);
    expect(stage(container)!.style.getPropertyValue("--look-glow")).toBe(
      RESULT_GLOW.player,
    );
    expect(container.querySelector("[data-trial-page=dark]")).not.toBeNull();
    expect(underlined()).toHaveTextContent("2-1");
    expect(oldLookIn(container)).toEqual([]);
  });
});

it("draws its objects without a hard shadow", () => {
  const { container } = render(<TrialDrawing drawing="car" fill="#f00" />);
  expect(container.querySelector("g[transform='translate(6 7)']")).toBeNull();
});
