import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { LiveSessionClockContext } from "@/features/live-game-session/hooks/live-session-clock-context";
import { LiveSessionContext } from "@/features/live-game-session/hooks/live-session-context";
import { MarhalaPhonePanel } from "@/features/live-game-session/components/marhala-phone-panel";
import { MobileGameplayShell } from "@/features/live-game-session/match/components/mobile-gameplay-shell";
import { MARHALA_MODE_KEY } from "@/features/live-game-session/match/marhala.presentation";
import type { GameplayRuntimeSnapshot } from "@/features/live-game-session/model";

/**
 * المرحلة on a player's phone — the last mechanic to join the controller system.
 *
 * The board, the routes and the pawns live on the shared screen. The phone's
 * job is a level, an answer and «ارموا النرد». It shows the stations a level
 * could reach (the range, never the roll), and must never compute a movement or
 * show a question the server has not activated.
 */

// The deadline is the server's, so the tests sit at the server's "now" rather
// than the wall clock — otherwise every fixture deadline is in the past.
const NOW_MS = Date.parse("2026-01-01T00:00:10.000Z");

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/join/live-session/ABC123",
}));

const TEAMS = [
  { id: "team-alpha", name: "أسود الشمال", active: true },
  { id: "team-beta", name: "صقور الرياض", active: true },
];
const PROMPT = "ما اسم بطل لعبة GTA San Andreas؟";

const shared = (over: Record<string, unknown> = {}) => ({
  phase: "difficulty-choice",
  activeTeamId: "team-alpha",
  teamIdsJson: JSON.stringify(["team-alpha", "team-beta"]),
  positionsJson: JSON.stringify({ "team-alpha": 5, "team-beta": 1 }),
  turnNumber: 3,
  availableDifficultiesJson: JSON.stringify(["easy", "medium", "hard"]),
  movementRangesJson: JSON.stringify({
    easy: { min: 1, max: 2 },
    medium: { min: 2, max: 4 },
    hard: { min: 4, max: 6 },
  }),
  actorTeamId: "team-alpha",
  isActiveTeam: true,
  ...over,
});

const questionState = (over: Record<string, unknown> = {}) =>
  shared({
    phase: "question",
    selectedDifficulty: "medium",
    deadlineAt: "2026-01-01T00:00:27.000Z",
    questionPrompt: JSON.stringify({ ar: PROMPT }),
    ...over,
  });

const ACTIONS = ["mode:choose-marhala-difficulty", "mode:submit-marhala-answer"];

const runtimeOf = (modeState: Record<string, unknown>, actions = ACTIONS) =>
  ({
    runtimeId: "runtime-1",
    sessionId: "session-1",
    mode: { key: MARHALA_MODE_KEY, version: 1, stateSchemaVersion: 1 },
    status: "round-active",
    revision: 4,
    availableActions: actions,
    activeRound: { id: "round-1", sequence: 1, status: "active", modeState },
    modeState,
  }) as unknown as GameplayRuntimeSnapshot;

const context = (gameplayCommand = vi.fn()) =>
  ({
    snapshot: {
      sessionId: "session-1",
      revision: 4,
      serverTimestamp: "2026-01-01T00:00:10.000Z",
      teams: TEAMS,
      participants: [
        { id: "p-1", displayName: "مُعاذ", teamId: "team-alpha", role: "player" },
      ],
      availableActions: [],
    },
    snapshotReceivedAtMs: NOW_MS,
    connection: "connected",
    gameplayCommand,
    resync: vi.fn(),
  }) as never;

const tree = (runtime: GameplayRuntimeSnapshot, cmd: ReturnType<typeof vi.fn>) => (
  <LiveSessionClockContext.Provider value={NOW_MS}>
    <LiveSessionContext.Provider value={context(cmd)}>
      <MobileGameplayShell participantId="p-1">
        <MarhalaPhonePanel runtime={runtime} />
      </MobileGameplayShell>
    </LiveSessionContext.Provider>
  </LiveSessionClockContext.Provider>
);

const renderPhone = (
  modeState = shared(),
  actions?: string[],
  cmd = vi.fn(),
) => {
  const view = render(tree(runtimeOf(modeState, actions), cmd));
  return { ...view, cmd };
};

describe("the difficulty controller", () => {
  it("offers the three levels with their dice and the stations each could reach", () => {
    renderPhone();
    // From station 5: easy 1–2 reaches 6 (a ladder) and 7; medium 2–4 reaches
    // 7, 8, 9; hard 4–6 reaches 9, 10 (a ladder) and 11.
    for (const [band, dice, stations] of [
      ["easy", "لو صح، تتقدمون 1 أو 2", ["6", "7"]],
      ["medium", "لو صح، تتقدمون 2 إلى 4", ["7", "8", "9"]],
      ["hard", "لو صح، تتقدمون 4 إلى 6", ["9", "10", "11"]],
    ] as const) {
      const button = screen.getByTestId(`marhala-difficulty-${band}`);
      expect(button).toHaveTextContent(dice);
      expect(
        [...button.querySelectorAll("[data-kind]")].map(
          (chip) => chip.textContent,
        ),
      ).toEqual(stations);
      expect(button).toBeEnabled();
    }
    expect(
      screen
        .getByTestId("marhala-difficulty-easy")
        .querySelector("[data-kind=up]"),
    ).toHaveTextContent("6");
  });

  it("chooses with the mechanic's exact command, with one tap", () => {
    const { cmd } = renderPhone();
    fireEvent.click(screen.getByTestId("marhala-difficulty-hard"));
    expect(cmd).toHaveBeenCalledTimes(1);
    expect(cmd).toHaveBeenCalledWith("gameplay-command", {
      roundId: "round-1",
      commandType: "choose-marhala-difficulty",
      payload: { difficulty: "hard" },
    });
  });

  it("cannot choose twice for one turn", () => {
    const { cmd } = renderPhone();
    fireEvent.click(screen.getByTestId("marhala-difficulty-hard"));
    fireEvent.click(screen.getByTestId("marhala-difficulty-easy"));
    expect(cmd).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("marhala-difficulty-easy")).toBeDisabled();
  });

  it("offers no choice without the server's action", () => {
    const { cmd } = renderPhone(shared(), ["mode:submit-marhala-answer"]);
    expect(screen.getByTestId("marhala-difficulty-hard")).toBeDisabled();
    fireEvent.click(screen.getByTestId("marhala-difficulty-hard"));
    expect(cmd).not.toHaveBeenCalled();
  });

  it("gives the opposing team no choice controls at all", () => {
    renderPhone(shared({ actorTeamId: "team-beta", isActiveTeam: false }), []);
    expect(screen.queryByTestId("marhala-phone-level")).toBeNull();
    expect(screen.queryByTestId("marhala-difficulty-hard")).toBeNull();
    expect(screen.getByTestId("marhala-phone-waiting")).toHaveTextContent(
      "الدور على أسود الشمال",
    );
  });

  it("names only this team's own station, and how far it has left", () => {
    const { unmount } = renderPhone();
    expect(document.body).toHaveTextContent("أنتم على 5");
    expect(document.body).toHaveTextContent("باقي 16 للنهاية");
    expect(document.body).not.toHaveTextContent("أنتم على 1");
    unmount();

    // The other team's phone names its own station, not the active team's.
    renderPhone(shared({ actorTeamId: "team-beta", isActiveTeam: false }), []);
    const own = screen.getByTestId("marhala-phone-position");
    expect(own).toHaveTextContent("أنتم على 1");
    expect(own).toHaveTextContent("باقي 20 للنهاية");
  });

  it("holds the level choice behind the count before the race's first choice", () => {
    renderPhone(
      shared({
        turnNumber: 1,
        visibleFrom: new Date(NOW_MS + 1_000).toISOString(),
      }),
    );
    expect(screen.getByTestId("marhala-phone-count")).toBeInTheDocument();
    expect(screen.queryByTestId("marhala-difficulty-easy")).toBeNull();
  });
});

describe("nothing about the movement is decided here", () => {
  it("never renders the board, its routes or its pawns", () => {
    renderPhone();
    expect(screen.queryByTestId("marhala-board")).toBeNull();
    expect(document.querySelector("[data-route]")).toBeNull();
    expect(document.querySelector("[data-station]")).toBeNull();
  });

  it("never replays a finished turn that carries no resolution time", () => {
    renderPhone(
      shared({
        phase: "difficulty-choice",
        lastTurnJson: JSON.stringify({
          turnNumber: 2,
          teamId: "team-alpha",
          difficulty: "medium",
          correct: true,
          resolvedBy: "answer",
          movement: 1,
          baseLanding: 6,
          tile: "boost",
          finalLanding: 11,
        }),
      }),
    );
    expect(screen.getByTestId("marhala-phone-level")).toBeInTheDocument();
    expect(screen.queryByTestId("marhala-phone-throw")).toBeNull();
    expect(screen.queryByTestId("marhala-board")).toBeNull();
  });

  it("cannot compute a movement or a landing at all", () => {
    // Stronger than a DOM assertion: the controller may not even hold the tools.
    // A roll, a landing and a tile effect are the server's, and a phone that
    // could derive one could disagree with the board the room is watching.
    const source = readFileSync(
      resolve(
        process.cwd(),
        "src/features/live-game-session/components/marhala-phone-panel.tsx",
      ),
      "utf8",
    );
    expect(source).not.toContain("Math.random");
    expect(source).not.toContain("marhalaTurnFrames");
    expect(source).not.toContain("marhalaBandValues");
    expect(source).not.toContain("marhalaTileDestination");
  });

  it("never carries a seed or a precomputed movement value", () => {
    renderPhone(
      shared({
        rollSeed: "runtime-1:3:team-alpha:hard",
        nextMovement: 6,
        nextLanding: 12,
      }),
    );
    const dom = document.body.innerHTML;
    expect(dom).not.toContain("runtime-1:3:team-alpha:hard");
    // From station 5 no level reaches 12, so 12 can only come from the seed.
    expect(document.body.textContent).not.toContain("12");
  });
});

describe("the prepared question stays inert until the server activates it", () => {
  it("shows only a preparing state, with no question and no input", () => {
    renderPhone(
      shared({
        phase: "question-pending",
        selectedDifficulty: "hard",
        questionPrompt: JSON.stringify({ ar: PROMPT }),
      }),
    );
    expect(screen.getByTestId("marhala-phone-pending")).toHaveTextContent(
      "نجهّز السؤال",
    );
    expect(screen.queryByTestId("marhala-answer-form")).toBeNull();
    expect(document.body.textContent).not.toContain(PROMPT);
  });

  it("shows no countdown while the question is only prepared", () => {
    renderPhone(
      shared({
        phase: "question-pending",
        selectedDifficulty: "hard",
        deadlineAt: "2026-01-01T00:00:40.000Z",
      }),
    );
    expect(screen.queryByTestId("ring-timer")).toBeNull();
  });
});

describe("the answer controller", () => {
  it("appears only once the server has activated the question", () => {
    renderPhone(questionState());
    expect(screen.getByTestId("marhala-answer-form")).toBeInTheDocument();
    expect(screen.getByTestId("marhala-phone-prompt")).toHaveTextContent(
      PROMPT,
    );
    expect(document.body).toHaveTextContent("سؤال متوسط");
  });

  it("takes its countdown from the server's deadline", () => {
    // Deliberately not the mechanic's nominal 60 seconds: a phone that started
    // its own clock on activation would say 60 here. The runtime published 17
    // seconds left, so 17 is what the player must see.
    renderPhone(questionState());
    const clock = screen.getByTestId("ring-timer");
    expect(clock).toHaveTextContent("17");
    expect(clock).not.toHaveTextContent("60");
    expect(screen.getAllByTestId("ring-timer")).toHaveLength(1);
  });

  it("submits with the mechanic's exact command", () => {
    const { cmd } = renderPhone(questionState());
    fireEvent.change(screen.getByLabelText("الإجابة"), {
      target: { value: "  CJ  " },
    });
    fireEvent.click(screen.getByTestId("marhala-answer-submit"));
    expect(cmd).toHaveBeenCalledWith("gameplay-command", {
      roundId: "round-1",
      commandType: "submit-marhala-answer",
      payload: { answer: "CJ" },
    });
  });

  it("cannot submit twice, and settles into a deliberate submitted state", () => {
    const { cmd } = renderPhone(questionState());
    fireEvent.change(screen.getByLabelText("الإجابة"), {
      target: { value: "CJ" },
    });
    const form = screen.getByTestId("marhala-answer-form");
    fireEvent.click(screen.getByTestId("marhala-answer-submit"));
    // The form is replaced by the submitted state; submitting the detached node
    // is exactly what a fast second tap would do.
    fireEvent.submit(form);
    expect(cmd).toHaveBeenCalledTimes(1);
    const done = screen.getByTestId("marhala-phone-submitted");
    expect(done).toHaveTextContent("وصلت إجابتكم");
    expect(done).toHaveTextContent("عيونكم على الشاشة");
    expect(done).toHaveTextContent("أنتم على 5");
    expect(screen.queryByTestId("marhala-answer-form")).toBeNull();
  });

  it("keeps the media, because for an image question the picture is the question", () => {
    renderPhone(
      questionState({
        questionPrompt: JSON.stringify({ ar: "من هذه الشخصية؟" }),
        questionMediaJson: JSON.stringify({
          type: "image",
          url: "https://media.akwaan.com/images/tracer.webp",
          altText: "صورة ترايسر",
        }),
      }),
    );
    expect(screen.getByTestId("marhala-question-image")).toBeInTheDocument();
  });

  it("gives the opposing team no answer form", () => {
    renderPhone(
      questionState({ actorTeamId: "team-beta", isActiveTeam: false }),
      [],
    );
    expect(screen.queryByTestId("marhala-answer-form")).toBeNull();
    expect(screen.queryByLabelText("الإجابة")).toBeNull();
    expect(document.body.textContent).not.toContain(PROMPT);
    expect(screen.getByTestId("marhala-phone-waiting")).toHaveTextContent(
      "الدور على أسود الشمال",
    );
  });
});

describe("three recurring questions on one mounted phone", () => {
  it("re-arms the controller each turn without remounting", () => {
    const cmd = vi.fn();
    const { rerender } = renderPhone(shared(), undefined, cmd);
    const shellNode = screen.getByTestId("mobile-shell-main");

    for (const turn of [3, 4, 5]) {
      // Choose → prepared → activated → answered, then the next turn opens.
      rerender(tree(runtimeOf(shared({ turnNumber: turn })), cmd));
      expect(screen.getByTestId("marhala-phone-level")).toBeInTheDocument();

      rerender(
        tree(
          runtimeOf(
            shared({ turnNumber: turn, phase: "question-pending" }),
          ),
          cmd,
        ),
      );
      expect(screen.getByTestId("marhala-phone-pending")).toBeInTheDocument();
      expect(screen.queryByTestId("marhala-answer-form")).toBeNull();

      rerender(tree(runtimeOf(questionState({ turnNumber: turn })), cmd));
      expect(screen.getByTestId("marhala-answer-form")).toBeInTheDocument();
      // No answer text survives from the previous question.
      expect(screen.getByLabelText("الإجابة")).toHaveValue("");
      fireEvent.change(screen.getByLabelText("الإجابة"), {
        target: { value: `جواب ${turn}` },
      });
      // The same DOM node throughout: nothing under the shell unmounted, so no
      // presentation readiness could have been re-run by a turn change.
      expect(screen.getByTestId("mobile-shell-main")).toBe(shellNode);
    }
  });

  it("clears a pending submission when the next turn opens", () => {
    const cmd = vi.fn();
    const { rerender } = renderPhone(questionState(), undefined, cmd);
    fireEvent.change(screen.getByLabelText("الإجابة"), {
      target: { value: "CJ" },
    });
    fireEvent.click(screen.getByTestId("marhala-answer-submit"));
    expect(screen.getByTestId("marhala-phone-submitted")).toBeInTheDocument();
    rerender(tree(runtimeOf(shared({ turnNumber: 4 })), cmd));
    expect(screen.getByTestId("marhala-phone-level")).toBeInTheDocument();
    expect(screen.getByTestId("marhala-difficulty-easy")).toBeEnabled();
    expect(screen.queryByTestId("marhala-phone-submitted")).toBeNull();
  });
});

describe("reconnect adopts server truth", () => {
  it("comes back to the authoritative tile, band, question and deadline", () => {
    // A fresh mount, as a reconnect produces: nothing is restored locally.
    renderPhone(
      questionState({
        positionsJson: JSON.stringify({ "team-alpha": 11, "team-beta": 6 }),
        selectedDifficulty: "hard",
      }),
    );
    expect(document.body).toHaveTextContent("سؤال صعب");
    expect(screen.getByTestId("marhala-phone-prompt")).toHaveTextContent(
      PROMPT,
    );
    expect(screen.getByTestId("ring-timer")).toHaveTextContent("17");
    expect(screen.getByLabelText("الإجابة")).toHaveValue("");
  });

  it("does not reveal a prepared question after a reconnect", () => {
    renderPhone(
      shared({
        phase: "question-pending",
        questionPrompt: JSON.stringify({ ar: PROMPT }),
      }),
    );
    expect(document.body.textContent).not.toContain(PROMPT);
  });
});
