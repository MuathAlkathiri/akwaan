import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { RyoGameplayPanel } from "@/features/live-game-session/components/ryo-gameplay-panel";
import { MobileGameplayShell } from "@/features/live-game-session/match/components/mobile-gameplay-shell";
import type { GameplayRuntimeSnapshot } from "@/features/live-game-session/model";

/**
 * The most important screen in the game.
 *
 * Read Your Opponent's payoff matrix is mathematically symmetric — Steal and Trust
 * each win a point in one branch and concede one in the other. The screen therefore
 * has to present them as *equally weighted*. Any visual bias toward one option is not
 * a styling preference: it tells players which choice the designer prefers, they take
 * it, and the bluffing layer the whole mechanic rests on stops existing.
 *
 * These assertions are the ones that failed on the shipped build:
 *   - Steal was `destructive` red ("danger, don't") and Trust was filled navy
 *     ("safe default").
 *   - The clock was a small grey chip in the header, in a ten-second blind window.
 *   - Locking in had no per-team indicator, so nobody could see the opponent commit.
 *
 * The choices live on the phone; the room's screen shows each team's drawn
 * phone locking in, and nothing of what it chose.
 */
const TEAMS = [
  { id: "team-a", name: "صقور الرياض", active: true },
  { id: "team-b", name: "نجوم جدة", active: true },
];

vi.mock("@/features/live-game-session/hooks/live-session-clock-context", () => ({
  useLiveSessionClock: () => Date.parse("2026-08-07T00:00:00.000Z"),
}));

const mocks = vi.hoisted(() => ({ gameplayCommand: vi.fn() }));

vi.mock("@/features/live-game-session/hooks/live-session-context", () => ({
  useLiveSession: () => ({
    snapshot: {
      sessionId: "session-1",
      serverTimestamp: "2026-08-07T00:00:00.000Z",
      teams: TEAMS,
      participants: [],
    },
    gameplayCommand: mocks.gameplayCommand,
    connection: "connected",
    snapshotReceivedAtMs: Date.parse("2026-08-07T00:00:00.000Z"),
  }),
}));

beforeEach(() => mocks.gameplayCommand.mockReset());

/** The blind window, from the point of view of one of the two acting phones. */
function ryoRuntime(options: {
  role: "answering" | "opposing";
  submissions?: Array<{ kind: string }>;
  secondsLeft?: number;
}): GameplayRuntimeSnapshot {
  const deadline = new Date(
    Date.parse("2026-08-07T00:00:00.000Z") + (options.secondsLeft ?? 10) * 1000,
  ).toISOString();
  return {
    runtimeId: "runtime-1",
    mode: { key: "read-your-opponent", version: 1 },
    status: "active",
    modeState: { currentItemIndex: 0 },
    transitions: [],
    availableActions: ["submission:create"],
    activeRound: {
      id: "round-1",
      number: 1,
      status: "active",
      activeTeamId: "team-a",
      modeState: { answeringTeamId: "team-a", opposingTeamId: "team-b" },
      interaction: {
        interactionId: "interaction-1",
        status: "open",
        prompt: {
          deadlineAt: deadline,
          payload: {
            itemJson: JSON.stringify({
              id: "item-1",
              prompt: { ar: "في أي سنة تأسس النادي؟" },
              answerMode: "multiple_choice",
              options: [
                { id: "option-1", label: { ar: "1957" } },
                { id: "option-2", label: { ar: "1976" } },
              ],
            }),
            actorRole: options.role,
            answeringTeamId: "team-a",
            opposingTeamId: "team-b",
            isAssignedActor: true,
          },
        },
        // The server projects that a submission exists and its kind, never the
        // choice inside it.
        submissions: (options.submissions ?? []).map((submission, index) => ({
          id: `submission-${index}`,
          status: "pending-adjudication",
          payload: { kind: submission.kind },
          receivedAt: "2026-08-07T00:00:05.000Z",
        })),
      },
    },
  } as unknown as GameplayRuntimeSnapshot;
}


/** The acting phone. */
function renderPhone(runtime: GameplayRuntimeSnapshot) {
  const tree = (next: GameplayRuntimeSnapshot) => (
    <MobileGameplayShell turnAlert={false}>
      <RyoGameplayPanel runtime={next} />
    </MobileGameplayShell>
  );
  const view = render(tree(runtime));
  return {
    ...view,
    rerender: (next: GameplayRuntimeSnapshot) => view.rerender(tree(next)),
  };
}

const decisionControls = () => screen.getByTestId("ryo-phone-decision-controls");

describe("the Steal / Trust decision", () => {
  it("weights the two options identically, differing only by label", () => {
    renderPhone(ryoRuntime({ role: "opposing" }));

    const buttons = Array.from(decisionControls().querySelectorAll("button"));
    expect(buttons).toHaveLength(2);

    // Same class list means same border weight, fill, size and padding — the whole
    // acceptance criterion, checked mechanically rather than by eye.
    expect(buttons[0].className).toBe(buttons[1].className);
    expect(new Set(buttons.map((button) => button.dataset.decision))).toEqual(
      new Set(["trust", "steal"]),
    );
  });

  it("gives neither option a semantic colour or a filled emphasis", () => {
    renderPhone(ryoRuntime({ role: "opposing" }));

    for (const button of decisionControls().querySelectorAll("button")) {
      // Nothing on this screen is correct or wrong yet, so nothing may be green,
      // red, or a filled dark "safe default".
      for (const banned of [
        "sem-success",
        "sem-error",
        "destructive",
        "bg-success",
        "bg-primary",
      ]) {
        expect(button.className).not.toContain(banned);
      }
    }
  });

  it("addresses the team in the plural", () => {
    renderPhone(ryoRuntime({ role: "opposing" }));
    // A team is plural: "أثق بإجابته" spoke to one player about one player.
    expect(document.body.textContent).not.toContain("أثق بإجابته");
  });
});

describe("the read-your-opponent choice terminology", () => {
  it("names the choices by the psychological read, not trust/steal", () => {
    renderPhone(ryoRuntime({ role: "opposing" }));
    const controls = decisionControls();
    expect(within(controls).getByText("شاكك فيهم")).toBeTruthy();
    expect(within(controls).getByText("متأكد منهم")).toBeTruthy();
    // The retired labels are gone from the active choice surface.
    expect(controls.textContent).not.toContain("ثق فيهم");
    expect(controls.textContent).not.toContain("اسرق النقاط");
    expect(controls.textContent).not.toContain("نثق بإجابتكم");
    expect(controls.textContent).not.toContain("نسرق النقاط");
  });

  it("says under each choice what it wins and what it costs", () => {
    renderPhone(ryoRuntime({ role: "opposing" }));
    const controls = decisionControls();
    const trustButton = controls.querySelector('[data-decision="trust"]');
    const stealButton = controls.querySelector('[data-decision="steal"]');
    expect(trustButton?.textContent).toContain("شاكك فيهم");
    expect(trustButton?.textContent).toContain("غلطوا +1 لكم، عرفوا −1");
    expect(stealButton?.textContent).toContain("متأكد منهم");
    expect(stealButton?.textContent).toContain("عرفوا +1 لكم، غلطوا −1");
  });

  it("submits the canonical trust value when «شاكك فيهم» is tapped", () => {
    renderPhone(ryoRuntime({ role: "opposing" }));
    fireEvent.click(
      decisionControls().querySelector('[data-decision="trust"]') as HTMLElement,
    );
    expect(mocks.gameplayCommand).toHaveBeenCalledWith("interaction-submit", {
      roundId: "round-1",
      payload: { kind: "decision", decision: "trust" },
    });
  });

  it("submits the canonical steal value when «متأكد منهم» is tapped", () => {
    renderPhone(ryoRuntime({ role: "opposing" }));
    fireEvent.click(
      decisionControls().querySelector('[data-decision="steal"]') as HTMLElement,
    );
    expect(mocks.gameplayCommand).toHaveBeenCalledWith("interaction-submit", {
      roundId: "round-1",
      payload: { kind: "decision", decision: "steal" },
    });
  });

  it("never renders the raw canonical values on the choice surface", () => {
    renderPhone(ryoRuntime({ role: "opposing" }));
    const controls = decisionControls();
    // The words are only ever the data-attribute, never visible text.
    expect(controls.textContent).not.toContain("trust");
    expect(controls.textContent).not.toContain("steal");
  });

  it("echoes the label back after this phone locks its choice in", () => {
    const { rerender } = renderPhone(ryoRuntime({ role: "opposing" }));
    fireEvent.click(
      decisionControls().querySelector('[data-decision="steal"]') as HTMLElement,
    );
    // The same instance re-renders with the server now reporting this side's
    // decision as locked; the local choice it just made is echoed back.
    rerender(
      ryoRuntime({ role: "opposing", submissions: [{ kind: "decision" }] }),
    );
    const pick = screen.getByTestId("ryo-phone-locked-pick");
    expect(pick.textContent).toContain("متأكد منهم");
    expect(screen.getByTestId("ryo-phone-locked").textContent).not.toContain(
      "steal",
    );
  });
});

describe("the blind window's clock", () => {
  it("renders the seconds in a ring, in tabular numerals", () => {
    renderPhone(ryoRuntime({ role: "opposing", secondsLeft: 25 }));
    const ring = screen.getByTestId("ring-timer");
    expect(ring.getAttribute("role")).toBe("timer");
    // Without tabular numerals the digits change width every tick and the most
    // watched element on the screen visibly jitters.
    expect(ring.querySelector(".akwaan-numeral")?.textContent).toBe("25");
  });

  it("turns urgent for the last ten seconds, on the phone and on the screen", () => {
    const urgentAt = (secondsLeft: number, phone: boolean) => {
      const runtime = ryoRuntime({ role: "opposing", secondsLeft });
      const view = phone
        ? renderPhone(runtime)
        : render(<RyoGameplayPanel runtime={runtime} />);
      const urgent = screen.getByTestId("ring-timer").dataset.urgent;
      view.unmount();
      return urgent;
    };
    for (const phone of [true, false]) {
      expect(urgentAt(30, phone)).toBe("false");
      expect(urgentAt(11, phone)).toBe("false");
      expect(urgentAt(10, phone)).toBe("true");
      expect(urgentAt(3, phone)).toBe("true");
    }
  });
});

describe("the per-team lock indicators on the room's screen", () => {
  const team = (slot: "1" | "2") => screen.getByTestId(`teams-stage-team-${slot}`);
  const phoneOf = (slot: "1" | "2") =>
    screen
      .getAllByTestId("drawn-phone")
      .find((phone) => phone.dataset.teamSlot === slot)!;

  it("shows one per team, both visible to both sides", () => {
    render(<RyoGameplayPanel runtime={ryoRuntime({ role: "opposing" })} />);
    expect(team("1").textContent).toContain("صقور الرياض");
    expect(team("1").textContent).toContain("يختارون...");
    expect(team("2").textContent).toContain("نجوم جدة");
    expect(team("2").textContent).toContain("يقرونهم...");
    expect(phoneOf("1").dataset.phoneState).toBe("answering");
    expect(phoneOf("2").dataset.phoneState).toBe("reading");
  });

  it("flips each side independently, the instant that side submits", () => {
    render(
      <RyoGameplayPanel
        runtime={ryoRuntime({ role: "opposing", submissions: [{ kind: "answer" }] })}
      />,
    );
    // The answering team has committed and the opposing team has not: watching
    // exactly this happen is the mechanic.
    expect(phoneOf("1").dataset.phoneState).toBe("locked");
    expect(team("1").textContent).toContain("اختاروا");
    expect(phoneOf("2").dataset.phoneState).toBe("reading");
  });

  it("never carries the other side's choice, only that it was made", () => {
    render(
      <RyoGameplayPanel
        runtime={ryoRuntime({ role: "answering", submissions: [{ kind: "decision" }] })}
      />,
    );
    expect(phoneOf("2").dataset.phoneState).toBe("locked");
    for (const leak of ["steal", "trust", "سرقة", "ثقة", "متأكد منهم", "شاكك فيهم"]) {
      expect(document.body.textContent?.includes(leak)).toBe(false);
    }
  });

  it("stops offering this phone its controls once it has locked in, not when its opponent does", () => {
    renderPhone(ryoRuntime({ role: "opposing", submissions: [{ kind: "answer" }] }));
    // The opponent's submission is public now, so "already submitted" has to be
    // read off this side's own kind or a phone loses its buttons to the other team.
    expect(screen.queryByTestId("ryo-phone-decision-controls")).not.toBeNull();
  });
});
