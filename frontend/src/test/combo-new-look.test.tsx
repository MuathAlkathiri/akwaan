import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ComboGameplayPanel } from "@/features/live-game-session/components/combo-gameplay-panel";
import { ComboPhoneAnswer } from "@/features/live-game-session/components/combo-phone-screen";
import { LiveSessionClockContext } from "@/features/live-game-session/hooks/live-session-clock-context";
import { LiveSessionContext } from "@/features/live-game-session/hooks/live-session-context";
import { MobileGameplayShell } from "@/features/live-game-session/match/components/mobile-gameplay-shell";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/join/live-session/ABC123",
}));

/**
 * «الكومبو» in the new look: the run is a tower with a floor for every point,
 * and the coin the character holds is the coin on every phone. The safe tells
 * the choice, and tells nothing of a trick before it is revealed.
 */

const NOW = Date.parse("2026-01-01T00:00:10.000Z");
const at = (ms: number) => new Date(NOW + ms).toISOString();
const A = "team-alpha";
const B = "team-beta";

const reveal = (correct: boolean, resolvedMs = -3_600_000) =>
  JSON.stringify({
    questionIndex: 2,
    teamId: A,
    submittedAnswer: "س",
    correctAnswer: "ص",
    correct,
    resolvedBy: "answer",
    earned: correct ? 1 : 0,
    resolvedAt: at(resolvedMs),
  });
const question = (over: Record<string, unknown> = {}) => ({
  phase: "question",
  runIndex: 0,
  questionIndex: 2,
  questionNumber: 3,
  questionsPerRun: 4,
  activeTeamId: A,
  assignedParticipantId: "p-a",
  unbankedPoints: 2,
  forcedQuestion: false,
  teamIdsJson: JSON.stringify([A, B]),
  chargesJson: JSON.stringify({ [A]: "available", [B]: "available" }),
  runResultsJson: "[]",
  deadlineAt: at(42_000),
  questionPrompt: JSON.stringify({ ar: "وش اسمه؟" }),
  ...over,
});
const decision = (over: Record<string, unknown> = {}) =>
  question({
    phase: "decision",
    unbankedPoints: 3,
    deadlineAt: at(14_000),
    lastQuestionRevealJson: reveal(true),
    ...over,
  });
const trap = (over: Record<string, unknown> = {}) =>
  decision({
    phase: "break-reveal",
    comboBreakRevealedByTeamId: B,
    chargesJson: JSON.stringify({ [A]: "available", [B]: "spent" }),
    ...over,
  });
const ended = (run: Record<string, unknown>) =>
  question({
    phase: "run-complete",
    runIndex: 1,
    questionNumber: 1,
    activeTeamId: B,
    assignedParticipantId: "p-b",
    unbankedPoints: 0,
    deadlineAt: at(18_000),
    runResultsJson: JSON.stringify([
      { teamId: A, runIndex: 0, endedAt: at(-2_000), brokenByTeamId: null, ...run },
    ]),
  });
const fell = ended({ bankedPoints: 0, questionsAnswered: 3, endedBy: "combo-break" });
const banked = ended({ bankedPoints: 3, questionsAnswered: 3, endedBy: "cash-out" });

/** A phone of the playing team, or of the other one. */
const playing = {
  isActiveTeam: true,
  isAssignedActor: true,
  actorTeamId: A,
};
const watching = { isActiveTeam: false, actorTeamId: B };

const tree = (modeState: Record<string, unknown>, participantId?: string) => {
  const panel = (
    <ComboGameplayPanel
      runtime={
        {
          runtimeId: "r",
          sessionId: "s",
          mode: { key: "combo", version: 1 },
          status: "round-active",
          revision: 1,
          availableActions: [
            "mode:submit-combo-answer",
            "mode:cash-out-combo",
            "mode:continue-combo",
            "mode:arm-combo-break",
          ],
          activeRound: { id: "round", sequence: 1, status: "active" },
          modeState,
        } as never
      }
    />
  );
  return (
    <LiveSessionContext.Provider
      value={
        {
          snapshot: {
            sessionId: "s",
            revision: 1,
            serverTimestamp: new Date(NOW).toISOString(),
            teams: [
              { id: A, name: "ألفا", active: true },
              { id: B, name: "بيتا", active: true },
            ],
            participants: [
              { id: "p-a", displayName: "محمد", teamId: A },
              { id: "p-b", displayName: "خالد", teamId: B },
            ],
            availableActions: [],
          },
          snapshotReceivedAtMs: NOW,
          connection: "connected",
          gameplayCommand: vi.fn(),
          resync: vi.fn(),
        } as never
      }
    >
      <LiveSessionClockContext.Provider value={NOW}>
        {participantId ? (
          <MobileGameplayShell participantId={participantId}>
            {panel}
          </MobileGameplayShell>
        ) : (
          panel
        )}
      </LiveSessionClockContext.Provider>
    </LiveSessionContext.Provider>
  );
};

const coin = () => screen.getByTestId("combo-coin");
const floors = () => [
  ...document.querySelectorAll<HTMLElement>("[data-floor]"),
];
const safe = () => screen.getByTestId("combo-safe").dataset.state;

describe("the phone's counter equals the big screen's", () => {
  it.each([
    ["a question", question(), playing, "p-a"],
    ["a question, on the other team's phone", question(), watching, "p-b"],
    ["the choice", decision(), playing, "p-a"],
    ["the forced question", question({ forcedQuestion: true, unbankedPoints: 3 }), playing, "p-a"],
    ["nothing yet", question({ questionNumber: 1, unbankedPoints: 0 }), playing, "p-a"],
  ])("%s", (_name, state, actor, participantId) => {
    const room = render(tree(state));
    const said = coin().textContent;
    expect(said).toBe(String(state.unbankedPoints));
    expect(floors()).toHaveLength(state.unbankedPoints as number);
    room.unmount();
    render(tree({ ...state, ...actor }, participantId));
    expect(coin().textContent).toBe(said);
  });
});

describe("a reload in the middle lands on the current step", () => {
  it("stands the whole tower at once, and drops a floor only when one is won", () => {
    const first = render(tree(decision()));
    expect(floors()).toHaveLength(3);
    expect(floors().filter((floor) => floor.dataset.fresh === "true")).toEqual([]);
    first.unmount();

    const view = render(tree(question()));
    view.rerender(tree(decision()));
    expect(
      floors().filter((floor) => floor.dataset.fresh === "true"),
    ).toHaveLength(1);
  });

  it("finds a fallen run already on the ground", () => {
    render(tree(fell));
    const tower = screen.getByTestId("combo-ladder");
    expect(tower.dataset.fallen).toBe("true");
    expect(tower.dataset.falling).toBe("false");
    expect(floors()).toHaveLength(2);
  });

  it("brings the tower down in front of a room that saw it standing", () => {
    const view = render(tree(question()));
    view.rerender(tree(fell));
    expect(screen.getByTestId("combo-ladder").dataset.falling).toBe("true");
  });
});

describe("a tower taller than its questions", () => {
  it("keeps every floor the room saw until it falls", () => {
    // Two questions taken, one of them forced: three points.
    const view = render(tree(question({ unbankedPoints: 3 })));
    expect(floors()).toHaveLength(3);
    view.rerender(tree({ ...fell, lastQuestionRevealJson: reveal(false, 0) }));
    expect(floors()).toHaveLength(3);
    view.rerender(tree(fell));
    expect(screen.getByTestId("combo-ladder").dataset.falling).toBe("true");
    expect(floors()).toHaveLength(3);
  });
});

describe("a phone while a name is typed", () => {
  const answer = (typing: boolean) => (
    <ComboPhoneAnswer
      timer={{ seconds: 40, fraction: 0.7 }}
      stake={2}
      prompt="وش اسمه؟"
      picture={{ src: "/p.jpg", alt: "ملعب" }}
      forced={false}
      picker={<input aria-label="الجواب" />}
      ready={false}
      sending={false}
      onSubmit={vi.fn()}
      typing={typing}
    />
  );
  it("keeps the question, its picture and the clock over the names", () => {
    const view = render(answer(false));
    const ring = screen.getByTestId("ring-timer");
    view.rerender(answer(true));
    expect(screen.getByTestId("ring-timer")).toBe(ring);
    expect(screen.getByTestId("combo-prompt")).toBeInTheDocument();
    expect(screen.getByAltText("ملعب")).toBeInTheDocument();
    // The send waits: the names take its room.
    expect(screen.queryByTestId("combo-answer-submit")).toBeNull();
  });
});

describe("the safe", () => {
  it("is open for the choice, chained by the trick, shut on what was kept", () => {
    const view = render(tree(question()));
    expect(safe()).toBe("open");
    view.rerender(tree(decision()));
    expect(safe()).toBe("open");
    view.rerender(tree(trap()));
    expect(safe()).toBe("chained");
    view.rerender(tree(question({ forcedQuestion: true })));
    expect(safe()).toBe("chained");
    view.rerender(tree(banked));
    expect(safe()).toBe("shut");
    expect(
      within(screen.getByTestId("combo-streak")).getByTestId(
        "combo-streak-points",
      ),
    ).toHaveTextContent("3");
  });

  it("gives nothing away while a trick waits unrevealed", () => {
    const plain = render(tree(question()));
    const before = screen.getByTestId("combo-stage").outerHTML;
    plain.unmount();
    render(tree(question({ armedBreakByTeamId: B, ownComboBreakArmed: true })));
    expect(screen.getByTestId("combo-stage").outerHTML).toBe(before);
  });
});

describe("the page it stands on", () => {
  it.each([
    ["a question", question()],
    ["the choice", decision()],
    ["the trick", trap()],
    ["the fall", fell],
    ["what was kept", banked],
    ["the answer beat", decision({ lastQuestionRevealJson: reveal(true, 0) })],
  ])("is the charcoal one: %s", (_name, state) => {
    render(tree(state));
    expect(screen.getByTestId("combo-stage")).toHaveAttribute(
      "data-look-stage",
    );
  });
});
