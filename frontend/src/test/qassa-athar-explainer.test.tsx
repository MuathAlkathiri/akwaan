import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  MechanicTutorialRenderer,
  SAMPLE_QASSA_ATHAR_TUTORIAL_SCENARIO,
} from "@/features/challenge-explainer";
import { sceneProjection } from "@/features/challenge-explainer/scene-projection";
import { readQassaAtharView } from "@/features/live-game-session/match/qassa-athar.presentation";

/**
 * «خمّن المخفي» as a three-step explainer, on the real panel.
 *
 * The scenario is the stored shape the server derives; the scene only decides
 * how much of it each step shows. The hidden animal must not be readable —
 * on the table, the phones or the search list — until the step that finds it.
 */

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/",
}));

const scenario = SAMPLE_QASSA_ATHAR_TUTORIAL_SCENARIO;
const hiddenName = scenario.hiddenAnimalNameAr;

const viewAt = (step: number, actor?: string) =>
  readQassaAtharView(sceneProjection(scenario, step, actor).runtime.modeState);

describe("qassa-athar explainer projection", () => {
  it("opens on a live round with no rows and the first team deciding", () => {
    const view = viewAt(0);
    expect(view.phase).toBe("awaiting_guess");
    expect(view.rows).toHaveLength(0);
    expect(view.clues).toHaveLength(0);
    expect(view.guessNumber).toBe(1);
    expect(view.activeTeamId).toBe("team-a");
    expect(view.columns.map((column) => column.key)).toEqual([
      "class",
      "diet",
      "habitat",
      "weightKg",
      "legs",
    ]);

    const deciding = sceneProjection(scenario, 0, "team-a").runtime;
    expect(deciding.availableActions).toEqual([
      "mode:submit-qassa-athar-guess",
    ]);
    expect(
      sceneProjection(scenario, 0, "team-b").runtime.availableActions,
    ).toEqual([]);
  });

  it("puts every guess but the winning one on the table in step 2", () => {
    const view = viewAt(1);
    expect(view.phase).toBe("awaiting_guess");
    expect(view.rows).toHaveLength(scenario.rows.length - 1);
    expect(
      view.rows.map((row) => (row.kind === "guess" ? row.animalId : null)),
    ).toEqual(["lion", "plains-zebra", "arabian-oryx"]);
    // The row's team is the scene's team id; nothing is marked found yet.
    expect(view.rows.map((row) => row.teamId)).toEqual([
      "team-a",
      "team-b",
      "team-a",
    ]);
    expect(view.rows.some((row) => row.kind === "guess" && row.correct)).toBe(
      false,
    );
    expect(view.clues).toEqual(scenario.clues);
    expect(view.guessNumber).toBe(scenario.outcome.guessNumber);
    expect(view.activeTeamId).toBe(scenario.outcome.winnerTeam);
    expect(view.pointsNow).toBe(scenario.outcome.points);
    expect(view.reveal).toBeUndefined();
  });

  it("adds the winning row and the outcome's points in step 3", () => {
    const view = viewAt(2);
    expect(view.phase).toBe("won");
    expect(view.rows).toHaveLength(scenario.rows.length);
    const last = view.rows.at(-1);
    expect(last?.kind === "guess" && last.correct).toBe(true);
    expect(view.reveal).toMatchObject({
      outcome: "won",
      animalId: scenario.hiddenAnimalId,
      nameAr: hiddenName,
      winnerTeamId: scenario.outcome.winnerTeam,
      points: scenario.outcome.points,
      guessesUsed: scenario.outcome.guessNumber,
    });
    expect(view.totals[scenario.outcome.winnerTeam]).toBe(
      scenario.outcome.points,
    );
  });

  it("never sends the hidden animal before it is found", () => {
    for (const step of [0, 1]) {
      for (const actor of [undefined, "team-a", "team-b"]) {
        const { runtime, snapshot } = sceneProjection(scenario, step, actor);
        expect(JSON.stringify(runtime)).not.toContain(hiddenName);
        expect(JSON.stringify(snapshot)).not.toContain(hiddenName);
        expect(JSON.stringify(runtime)).not.toContain(scenario.hiddenAnimalId);
      }
    }
  });
});

describe("qassa-athar explainer scene", () => {
  it("renders the three steps on the real panel and keeps the name hidden until the find", () => {
    const view = render(
      <MechanicTutorialRenderer
        scenario={SAMPLE_QASSA_ATHAR_TUTORIAL_SCENARIO}
      />,
    );
    const next = () =>
      fireEvent.click(screen.getByRole("button", { name: "التالي" }));

    // Step 1: an empty table on the screen, the search list on one phone.
    expect(
      screen.getByText(
        "خمّنوا حيوان. فيه حيوان مخفي، وكل فريق يخمّن في دوره من الجوال.",
      ),
    ).toBeInTheDocument();
    expect(screen.getAllByTestId("qassa-athar-panel")).toHaveLength(3);
    expect(screen.getByTestId("qassa-athar-table")).toBeInTheDocument();
    expect(screen.queryByTestId("qassa-athar-row-1")).toBeNull();
    expect(screen.getByTestId("qassa-athar-turn-row")).toBeInTheDocument();
    expect(screen.getAllByTestId("qassa-athar-search")).toHaveLength(1);
    expect(screen.getByTestId("qassa-athar-animal-lion")).toBeInTheDocument();
    expect(view.container.textContent).not.toContain(hiddenName);

    // Step 2: three rows, the clue summary on both phones.
    next();
    expect(screen.getByTestId("qassa-athar-row-3")).toBeInTheDocument();
    expect(screen.queryByTestId("qassa-athar-row-4")).toBeNull();
    expect(screen.getByTestId("qassa-athar-cell-1-weightKg")).toHaveAttribute(
      "data-verdict",
      "higher",
    );
    expect(screen.getAllByTestId("qassa-athar-summary")).toHaveLength(2);
    expect(screen.queryByTestId("qassa-athar-search")).toBeNull();
    expect(screen.queryByTestId("qassa-athar-reveal")).toBeNull();
    expect(view.container.textContent).not.toContain(hiddenName);

    // Step 3: the winning row, the animal and the points it paid.
    next();
    expect(screen.getByTestId("qassa-athar-row-4")).toHaveAttribute(
      "data-correct",
      "true",
    );
    const reveals = screen.getAllByTestId("qassa-athar-reveal");
    expect(reveals.length).toBeGreaterThan(0);
    for (const reveal of reveals) {
      expect(reveal).toHaveAttribute("data-outcome", "won");
      expect(reveal).toHaveTextContent(hiddenName);
      expect(reveal).toHaveTextContent("+ نقطتين");
    }
    expect(view.container.textContent).not.toMatch(/سلايدر/);
  });
});
