import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { LiveSessionContext } from "@/features/live-game-session/hooks/live-session-context";
import { ComboGameplayPanel } from "@/features/live-game-session/components/combo-gameplay-panel";
import { MobileGameplayShell } from "@/features/live-game-session/match/components/mobile-gameplay-shell";
import type { GameplayRuntimeSnapshot } from "@/features/live-game-session/model";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/join/live-session/ABC123",
}));

const TEAMS = [
  { id: "team-alpha", name: "ألفا", active: true },
  { id: "team-beta", name: "بيتا", active: true },
];

const stateWith = (overrides: Record<string, unknown> = {}) => ({
  phase: "question",
  runIndex: 0,
  questionIndex: 0,
  questionNumber: 1,
  questionsPerRun: 4,
  activeTeamId: "team-alpha",
  actorTeamId: "team-alpha",
  isActiveTeam: true,
  canArmComboBreak: false,
  unbankedPoints: 0,
  forcedQuestion: false,
  teamIdsJson: JSON.stringify(["team-alpha", "team-beta"]),
  chargesJson: JSON.stringify({
    "team-alpha": "available",
    "team-beta": "available",
  }),
  runResultsJson: JSON.stringify([]),
  deadlineAt: "2099-01-01T00:00:30.000Z",
  questionPrompt: JSON.stringify({ ar: "من هو الهوكاجي السابع؟" }),
  questionStage: 1,
  ...overrides,
});

const ALL_ACTIONS = [
  "mode:submit-combo-answer",
  "mode:cash-out-combo",
  "mode:continue-combo",
  "mode:arm-combo-break",
];

const runtimeWith = (
  state: Record<string, unknown> = stateWith(),
  availableActions = ALL_ACTIONS,
) =>
  ({
    runtimeId: "runtime-1",
    sessionId: "session-1",
    mode: { key: "combo", version: 1 },
    status: "in-round",
    revision: 4,
    availableActions,
    activeRound: { id: "round-1", sequence: 1, status: "active" },
    modeState: state,
  }) as unknown as GameplayRuntimeSnapshot;

const context = (gameplayCommand = vi.fn()) =>
  ({
    snapshot: {
      sessionId: "session-1",
      revision: 4,
      serverTimestamp: "2026-01-01T00:00:10.000Z",
      teams: TEAMS,
      participants: [
        {
          id: "p-1",
          displayName: "لاعب ألفا",
          teamId: "team-alpha",
          role: "player",
        },
        {
          id: "p-2",
          displayName: "لاعب بيتا",
          teamId: "team-beta",
          role: "player",
        },
      ],
      availableActions: [],
    },
    connection: "connected",
    gameplayCommand,
    resync: vi.fn(),
  }) as never;

const renderPhone = (runtime = runtimeWith(), gameplayCommand = vi.fn()) => {
  const view = render(
    <LiveSessionContext.Provider value={context(gameplayCommand)}>
      <MobileGameplayShell participantId="p-1">
        <ComboGameplayPanel runtime={runtime} />
      </MobileGameplayShell>
    </LiveSessionContext.Provider>,
  );
  return { ...view, gameplayCommand };
};

describe("الكومبو phone controller", () => {
  it("draws the question on the phone frame: ring, stake, question, field, send", () => {
    renderPhone(runtimeWith(stateWith({ unbankedPoints: 2 })));
    expect(screen.getByTestId("combo-phone-controller")).toBeInTheDocument();
    expect(screen.getByTestId("combo-prompt")).toHaveTextContent(
      "من هو الهوكاجي السابع؟",
    );
    expect(screen.getByTestId("combo-phone-balance")).toHaveTextContent(
      "رصيدكم على المحك",
    );
    expect(screen.getByTestId("combo-phone-balance")).toHaveTextContent("2");
    expect(screen.getByTestId("combo-answer-input")).toBeInTheDocument();
    expect(screen.getByTestId("combo-answer-submit")).toHaveTextContent(
      "أرسلوا الجواب",
    );
    // The room's ladder belongs on the TV.
    expect(screen.queryByTestId("combo-streak")).toBeNull();
  });

  it("keeps the answer command and closes the double-submit window", () => {
    const { gameplayCommand } = renderPhone();
    fireEvent.change(screen.getByTestId("combo-answer-input"), {
      target: { value: "  ناروتو  " },
    });
    const submit = screen.getByTestId("combo-answer-submit");
    fireEvent.click(submit);
    fireEvent.click(submit);
    expect(gameplayCommand).toHaveBeenCalledTimes(1);
    expect(gameplayCommand).toHaveBeenCalledWith("gameplay-command", {
      roundId: "round-1",
      commandType: "submit-combo-answer",
      payload: { answer: "ناروتو" },
    });
    expect(submit).toBeDisabled();
  });

  it("says when the question is forced", () => {
    renderPhone(runtimeWith(stateWith({ forcedQuestion: true })));
    expect(screen.getByTestId("combo-phone-answer")).toHaveAttribute(
      "data-forced",
      "true",
    );
    expect(screen.getByTestId("combo-phone-forced")).toBeInTheDocument();
  });

  it("shows the question's picture on the phone too", () => {
    renderPhone(
      runtimeWith(
        stateWith({
          questionMediaJson: JSON.stringify({
            type: "image",
            url: "https://cdn.example/stadium.jpg",
            altText: "ملعب",
          }),
        }),
      ),
    );
    expect(screen.getByTestId("combo-phone-picture")).toHaveAttribute(
      "src",
      "https://cdn.example/stadium.jpg",
    );
  });

  it("asks «نوقف ولا نكمّل؟» with the run's points and both ways on", () => {
    renderPhone(
      runtimeWith(
        stateWith({
          phase: "decision",
          questionNumber: 3,
          questionIndex: 2,
          unbankedPoints: 3,
        }),
      ),
    );
    const decision = screen.getByTestId("combo-phone-decision");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "نوقف ولا نكمّل؟",
    );
    expect(decision).toHaveTextContent("3");
    expect(screen.getByTestId("combo-phone-cash-out")).toHaveTextContent(
      "ثبّتوا",
    );
    expect(screen.getByTestId("combo-phone-continue")).toHaveTextContent(
      "كمّلوا",
    );
  });

  it("keeps bank and continue commands exact and permits only one decision", () => {
    const command = vi.fn();
    renderPhone(
      runtimeWith(stateWith({ phase: "decision", unbankedPoints: 2 })),
      command,
    );
    fireEvent.click(screen.getByTestId("combo-phone-cash-out"));
    fireEvent.click(screen.getByTestId("combo-phone-continue"));
    expect(command).toHaveBeenCalledTimes(1);
    expect(command).toHaveBeenCalledWith("gameplay-command", {
      roundId: "round-1",
      commandType: "cash-out-combo",
      payload: {},
    });
  });

  it("never invents a decision after the last question", () => {
    renderPhone(
      runtimeWith(
        stateWith({
          phase: "run-complete",
          questionIndex: 3,
          questionNumber: 4,
          runResultsJson: JSON.stringify([
            {
              teamId: "team-alpha",
              runIndex: 0,
              bankedPoints: 4,
              questionsAnswered: 4,
              endedBy: "final-question",
              brokenByTeamId: null,
              endedAt: "2026-01-01T00:01:00.000Z",
            },
          ]),
        }),
      ),
    );
    expect(screen.queryByTestId("combo-phone-decision")).toBeNull();
    expect(screen.getByTestId("ryo-phone-after")).toHaveTextContent(
      "ثبّتوا 4 نقاط!",
    );
  });

  it.each([
    ["combo-break", null, "راح الرصيد كله"],
    ["combo-break", "team-beta", "بيتا ورّطوكم وراح الرصيد"],
    ["timeout", null, "راح الرصيد كله"],
  ])(
    "tells the team whose run fell (%s, broken by %s)",
    (endedBy, brokenByTeamId, line) => {
      renderPhone(
        runtimeWith(
          stateWith({
            phase: "run-complete",
            runIndex: 1,
            activeTeamId: "team-beta",
            isActiveTeam: false,
            runResultsJson: JSON.stringify([
              {
                teamId: "team-alpha",
                runIndex: 0,
                bankedPoints: 0,
                questionsAnswered: 2,
                endedBy,
                brokenByTeamId,
                endedAt: "2026-01-01T00:01:00.000Z",
              },
            ]),
          }),
        ),
      );
      const after = screen.getByTestId("ryo-phone-after");
      expect(after).toHaveTextContent("طاح الكومبو!");
      expect(after).toHaveTextContent(line);
      expect(screen.queryByTestId("combo-answer-input")).toBeNull();
    },
  );

  it("tells the next team its run is coming, and lets its navigator start it", () => {
    const command = vi.fn();
    renderPhone(
      runtimeWith(
        stateWith({
          phase: "run-complete",
          runIndex: 1,
          activeTeamId: "team-alpha",
          runResultsJson: JSON.stringify([
            {
              teamId: "team-beta",
              runIndex: 0,
              bankedPoints: 2,
              questionsAnswered: 2,
              endedBy: "cash-out",
              brokenByTeamId: null,
              endedAt: "2026-01-01T00:01:00.000Z",
            },
          ]),
        }),
        ["mode:advance-combo-run"],
      ),
      command,
    );
    const moment = screen.getByTestId("combo-phone-run-result");
    expect(moment).toHaveTextContent("جاكم الدور!");
    expect(moment).toHaveTextContent("بيتا: ثبّتوا نقطتين!");
    fireEvent.click(screen.getByTestId("combo-advance-run"));
    expect(command).toHaveBeenCalledWith("gameplay-command", {
      roundId: "round-1",
      commandType: "advance-combo-run",
      payload: {},
    });
  });

  it("shows the other team what the running team is deciding, with nothing to press", () => {
    renderPhone(
      runtimeWith(
        stateWith({
          phase: "decision",
          activeTeamId: "team-beta",
          isActiveTeam: false,
        }),
      ),
    );
    const moment = screen.getByTestId("combo-phone-opponent-run");
    expect(moment).toHaveTextContent("بيتا يقررون");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("gives the other team its trick, never an answer field", () => {
    renderPhone(
      runtimeWith(
        stateWith({
          actorTeamId: "team-beta",
          activeTeamId: "team-alpha",
          isActiveTeam: false,
          canArmComboBreak: true,
        }),
      ),
    );
    const trick = screen.getByTestId("combo-phone-opponent-run");
    expect(trick).toHaveAttribute("data-trick", "ready");
    expect(screen.queryByTestId("combo-answer-input")).toBeNull();
    expect(screen.getByTestId("combo-phone-force")).toHaveTextContent(
      "ورّطوهم!",
    );
  });

  it("keeps an unused opponent ability and future answers absent", () => {
    renderPhone(
      runtimeWith(
        stateWith({
          canArmComboBreak: false,
          armedBreakByTeamId: "team-beta",
          questionPlanJson: JSON.stringify([{ acceptedAnswers: ["سر"] }]),
        }),
      ),
    );
    expect(screen.queryByTestId("combo-phone-force")).toBeNull();
    expect(document.body).not.toHaveTextContent("سر");
    expect(document.body).not.toHaveTextContent("ورّطوهم");
  });

  it("keeps the force command exact and prevents duplicate use", () => {
    const command = vi.fn();
    renderPhone(
      runtimeWith(
        stateWith({
          actorTeamId: "team-beta",
          isActiveTeam: false,
          canArmComboBreak: true,
        }),
      ),
      command,
    );
    const force = screen.getByTestId("combo-phone-force");
    fireEvent.click(force);
    fireEvent.click(force);
    expect(command).toHaveBeenCalledTimes(1);
    expect(command).toHaveBeenCalledWith("gameplay-command", {
      roundId: "round-1",
      commandType: "arm-combo-break",
      payload: {},
    });
  });

  it("tells the team that armed it, privately, that it is set", () => {
    renderPhone(
      runtimeWith(
        stateWith({
          actorTeamId: "team-beta",
          isActiveTeam: false,
          canArmComboBreak: false,
          ownComboBreakArmed: true,
        }),
      ),
    );
    expect(screen.getByTestId("combo-phone-opponent-run")).toHaveAttribute(
      "data-trick",
      "armed",
    );
    expect(screen.getByTestId("combo-armed-acknowledgement")).toBeInTheDocument();
  });

  it("names who played it, takes away «ثبّتوا», and opens the forced question", () => {
    const command = vi.fn();
    renderPhone(
      runtimeWith(
        stateWith({
          phase: "break-reveal",
          comboBreakRevealedByTeamId: "team-beta",
          unbankedPoints: 2,
        }),
      ),
      command,
    );
    const reveal = screen.getByTestId("combo-phone-break-reveal");
    expect(reveal).toHaveTextContent("تورّطتوا!");
    expect(reveal).toHaveTextContent("بيتا ورّطوكم");
    expect(screen.queryByTestId("combo-phone-cash-out")).toBeNull();
    fireEvent.click(screen.getByTestId("combo-phone-forced-continue"));
    expect(command).toHaveBeenCalledWith("gameplay-command", {
      roundId: "round-1",
      commandType: "continue-combo",
      payload: {},
    });
  });

  it("shows the team that played it what it did", () => {
    renderPhone(
      runtimeWith(
        stateWith({
          phase: "break-reveal",
          actorTeamId: "team-beta",
          isActiveTeam: false,
          comboBreakRevealedByTeamId: "team-beta",
          unbankedPoints: 2,
        }),
      ),
    );
    const moment = screen.getByTestId("combo-phone-trick-revealed");
    expect(moment).toHaveTextContent("ورّطتوهم!");
    expect(moment).toHaveTextContent("ألفا ما يقدرون يثبّتون");
  });

  it("keeps panel identity across answer, decision, and the next question", () => {
    const command = vi.fn();
    const { rerender } = renderPhone(runtimeWith(), command);
    const panel = screen.getByTestId("combo-phone-controller");
    const again = (state: Record<string, unknown>) =>
      rerender(
        <LiveSessionContext.Provider value={context(command)}>
          <MobileGameplayShell participantId="p-1">
            <ComboGameplayPanel runtime={runtimeWith(stateWith(state))} />
          </MobileGameplayShell>
        </LiveSessionContext.Provider>,
      );
    again({ phase: "decision", unbankedPoints: 1 });
    expect(screen.getByTestId("combo-phone-controller")).toBe(panel);
    again({ questionIndex: 1, questionNumber: 2, unbankedPoints: 1 });
    expect(screen.getByTestId("combo-phone-controller")).toBe(panel);
  });
});

describe("الكومبو on the room's screen", () => {
  it("draws the TV stage, not the phone controller", () => {
    render(
      <LiveSessionContext.Provider value={context()}>
        <ComboGameplayPanel runtime={runtimeWith()} />
      </LiveSessionContext.Provider>,
    );
    expect(screen.getByTestId("combo-stage")).toBeInTheDocument();
    expect(screen.getByTestId("combo-streak")).toBeInTheDocument();
    expect(screen.queryByTestId("combo-phone-controller")).toBeNull();
  });
});

/**
 * الكومبو under the global captain (approved 2026-11-15): the question's
 * holder answers and decides; a teammate sees the same screen, still, with who
 * has the turn; the other team's trick sits with its own holder.
 */
describe("the question holder", () => {
  const holder = {
    isAssignedActor: true,
    assignedParticipantId: "p-1",
    ownAssignmentSequence: 6,
  };
  const teammate = { isAssignedActor: false, assignedParticipantId: "p-9" };

  it("answers with its assignment", () => {
    const { gameplayCommand } = renderPhone(runtimeWith(stateWith(holder)));
    fireEvent.change(screen.getByTestId("combo-answer-input"), {
      target: { value: "ناروتو" },
    });
    fireEvent.click(screen.getByTestId("combo-answer-submit"));
    expect(gameplayCommand).toHaveBeenCalledWith("gameplay-command", {
      roundId: "round-1",
      commandType: "submit-combo-answer",
      payload: { answer: "ناروتو", assignmentSequence: 6 },
    });
  });

  it("owns the decision that follows, with the same assignment", () => {
    const { gameplayCommand } = renderPhone(
      runtimeWith(
        stateWith({ ...holder, phase: "decision", unbankedPoints: 1 }),
      ),
    );
    fireEvent.click(screen.getByTestId("combo-phone-cash-out"));
    expect(gameplayCommand).toHaveBeenCalledWith("gameplay-command", {
      roundId: "round-1",
      commandType: "cash-out-combo",
      payload: { assignmentSequence: 6 },
    });
  });

  it("shows a teammate the same question, still, with no field or button", () => {
    renderPhone(runtimeWith(stateWith(teammate)));
    expect(screen.getByTestId("combo-phone-answer")).toHaveAttribute(
      "data-watch-only",
      "true",
    );
    expect(screen.getByTestId("combo-prompt")).toHaveTextContent(
      "من هو الهوكاجي السابع؟",
    );
    expect(screen.getByTestId("combo-phone-turn-line")).toHaveTextContent(
      "الدور على زميلكم",
    );
    expect(screen.queryByTestId("combo-answer-input")).toBeNull();
    expect(screen.queryByTestId("combo-answer-submit")).toBeNull();
  });

  it("shows a teammate the decision, still, with who decides", () => {
    renderPhone(
      runtimeWith(
        stateWith({ ...teammate, phase: "decision", unbankedPoints: 1 }),
      ),
    );
    expect(screen.getByTestId("combo-phone-decision")).toHaveAttribute(
      "data-watch-only",
      "true",
    );
    expect(screen.getByTestId("combo-phone-turn-line")).toHaveTextContent(
      "القرار عند",
    );
    expect(screen.queryByTestId("combo-phone-cash-out")).toBeNull();
    expect(screen.queryByTestId("combo-phone-continue")).toBeNull();
  });

  it("puts the trick in its holder's hands only", () => {
    renderPhone(
      runtimeWith(
        stateWith({
          actorTeamId: "team-beta",
          isActiveTeam: false,
          isAssignedActor: false,
          canArmComboBreak: true,
          breakHolderParticipantId: "p-2",
          isBreakHolder: false,
        }),
        ["mode:submit-combo-answer"],
      ),
    );
    expect(screen.queryByTestId("combo-phone-force")).toBeNull();
    expect(screen.getByTestId("combo-phone-turn-line")).toHaveTextContent(
      "التوريطة عند لاعب بيتا",
    );
  });

  it("keeps the whole-team rule for a Run started before assignment", () => {
    renderPhone(runtimeWith(stateWith()));
    expect(screen.getByTestId("combo-answer-input")).toBeInTheDocument();
  });
});
