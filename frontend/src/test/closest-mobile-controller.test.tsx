import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { LiveSessionContext } from "@/features/live-game-session/hooks/live-session-context";
import { ClosestGameplayPanel } from "@/features/live-game-session/components/closest-gameplay-panel";
import { MobileGameplayShell } from "@/features/live-game-session/match/components/mobile-gameplay-shell";
import { MobileActionArea } from "@/features/live-game-session/match/components/mobile-action-area";
import type { GameplayRuntimeSnapshot } from "@/features/live-game-session/model";

/**
 * مين أقرب on a player's phone.
 *
 * Redesign batch 2: the phone answers with the pointer «المؤشر» (− and +,
 * then the gold lock button); there is no free-text box any more.
 *
 * The mechanic did not change: the same command, the same authoritative
 * submission status, the same deadline. What changed is which surface renders
 * what — so these assertions are mostly about what the phone *refuses* to show,
 * and about the host being left exactly as it was.
 */

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/join/live-session/ABC123",
}));

const TEAMS = [
  { id: "team-alpha", name: "أسود الشمال", active: true },
  { id: "team-beta", name: "صقور الرياض", active: true },
];

const runtimeWith = (
  state: Record<string, unknown> = {},
  actions: string[] = ["mode:submit-estimate"],
) =>
  ({
    runtimeId: "runtime-1",
    sessionId: "session-1",
    mode: { key: "closest", version: 1 },
    status: "round-active",
    revision: 4,
    availableActions: actions,
    activeRound: { id: "round-1", sequence: 1, status: "active" },
    modeState: {
      phase: "collecting",
      currentItemIndex: 0,
      currentItemJson: JSON.stringify({
        id: "item-1",
        prompt: { ar: "كم طول برج المملكة بالمتر؟" },
        media: { type: "image", url: "https://cdn.test/tower.jpg" },
        slider: { mode: "numeric-range", min: 0, max: 600, step: 1 },
      }),
      teamIdsJson: JSON.stringify(["team-alpha", "team-beta"]),
      submissionStatusJson: JSON.stringify({
        "team-alpha": false,
        "team-beta": false,
      }),
      assignedParticipantIdsJson: JSON.stringify({
        "team-alpha": "p-1",
        "team-beta": "p-2",
      }),
      actorTeamId: "team-alpha",
      isAssignedActor: true,
      deadlineAt: "2026-01-01T00:00:40.000Z",
      ...state,
    },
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
          displayName: "مُعاذ",
          teamId: "team-alpha",
          role: "player",
        },
        { id: "p-2", displayName: "سالم", teamId: "team-beta", role: "player" },
      ],
      availableActions: [],
    },
    connection: "connected",
    gameplayCommand,
    resync: vi.fn(),
  }) as never;

/** On a phone: inside the shell that only the participant view mounts. */
const renderPhone = (runtime = runtimeWith(), gameplayCommand = vi.fn()) => {
  const view = render(
    <LiveSessionContext.Provider value={context(gameplayCommand)}>
      <MobileGameplayShell participantId="p-1">
        <ClosestGameplayPanel runtime={runtime} />
      </MobileGameplayShell>
    </LiveSessionContext.Provider>,
  );
  return { ...view, gameplayCommand };
};

/** On the host/shared screen: no phone shell, exactly as the router renders it. */
const renderHost = (runtime = runtimeWith(), gameplayCommand = vi.fn()) => {
  const view = render(
    <LiveSessionContext.Provider value={context(gameplayCommand)}>
      <ClosestGameplayPanel runtime={runtime} />
    </LiveSessionContext.Provider>,
  );
  return { ...view, gameplayCommand };
};

describe("the phone is a controller", () => {
  it("renders numeric-range and anchor sliders without sending during drag", () => {
    const gameplayCommand = vi.fn();
    const sliderRuntime = runtimeWith({
      currentItemJson: JSON.stringify({
        id: "slider",
        prompt: { ar: "قدّر" },
        slider: {
          mode: "numeric-range",
          min: 1950,
          max: 2026,
          step: 1,
          unit: "سنة",
        },
      }),
    });
    const view = renderPhone(sliderRuntime, gameplayCommand);
    const slider = screen.getByTestId("closest-estimate-slider");
    expect(slider).toHaveAttribute("min", "1950");
    // Nothing has been chosen yet, so nothing claims to be this team's estimate.
    expect(screen.getByTestId("closest-value")).toHaveTextContent("؟");
    fireEvent.change(slider, { target: { value: "1950" } });
    fireEvent.change(slider, { target: { value: "2000" } });
    // Not authored as a year, so it is grouped like any quantity.
    expect(screen.getByTestId("closest-value")).toHaveTextContent("2,000");
    expect(screen.getByTestId("closest-phone-pointer")).toHaveTextContent("سنة");
    expect(gameplayCommand).not.toHaveBeenCalled();
    fireEvent.click(screen.getByTestId("closest-submit"));
    expect(gameplayCommand).toHaveBeenCalledTimes(1);
    expect(gameplayCommand).toHaveBeenCalledWith(
      "gameplay-command",
      expect.objectContaining({ payload: { value: 2000 } }),
    );
    view.unmount();
    renderPhone(
      runtimeWith({
        currentItemJson: JSON.stringify({
          id: "anchors",
          prompt: { ar: "قدّر" },
          slider: {
            mode: "between-anchors",
            min: 0,
            max: 1,
            step: 0.01,
            leftAnchor: "خفيف",
            rightAnchor: "ثقيل",
          },
        }),
      }),
    );
    expect(screen.getByText("خفيف")).toBeInTheDocument();
    expect(screen.getByText("ثقيل")).toBeInTheDocument();
  });
  it("shows the names and values of two numeric references", () => {
    renderPhone(
      runtimeWith({
        currentItemJson: JSON.stringify({
          id: "references",
          prompt: { ar: "قدّر ضرر السلاح الثالث" },
          slider: {
            mode: "numeric-range",
            min: 20,
            max: 80,
            step: 1,
            unit: "ضرر",
            leftAnchor: "السلاح الأول",
            rightAnchor: "السلاح الثاني",
          },
        }),
      }),
    );
    const pointer = screen.getByTestId("closest-phone-pointer");
    expect(pointer).toHaveTextContent("السلاح الأول: 20 ضرر");
    expect(pointer).toHaveTextContent("السلاح الثاني: 80 ضرر");
  });

  it("shows the same two references on the room's screen", () => {
    renderHost(
      runtimeWith({
        currentItemJson: JSON.stringify({
          id: "references",
          prompt: { ar: "قدّر ضرر السلاح الثالث" },
          slider: {
            mode: "numeric-range",
            min: 20,
            max: 80,
            step: 1,
            unit: "ضرر",
            leftAnchor: "السلاح الأول",
            rightAnchor: "السلاح الثاني",
          },
        }),
      }),
    );
    const question = screen.getByTestId("closest-tv-question");
    expect(question).toHaveTextContent("السلاح الأول: 20 ضرر");
    expect(question).toHaveTextContent("السلاح الثاني: 80 ضرر");
  });
  it("makes the pointer the one control: no text box", () => {
    renderPhone();
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.queryByRole("spinbutton")).toBeNull();
    expect(screen.getAllByRole("slider")).toHaveLength(1);
    // − and + beside the pointer, and the one button that locks it in.
    expect(screen.getByTestId("closest-step-down")).toBeInTheDocument();
    expect(screen.getByTestId("closest-step-up")).toBeInTheDocument();
    expect(screen.getByTestId("closest-submit")).toBeInTheDocument();
  });

  it("counts a step with − or + as the choice", () => {
    renderPhone();
    expect(screen.getByTestId("closest-submit")).toBeDisabled();
    fireEvent.click(screen.getByTestId("closest-step-up"));
    expect(screen.getByTestId("closest-submit")).toBeEnabled();
    expect(screen.getByTestId("closest-value")).not.toHaveTextContent("؟");
  });

  it("submits the exact command the mechanic already used", () => {
    const { gameplayCommand } = renderPhone();
    fireEvent.change(screen.getByTestId("closest-estimate-slider"), {
      target: { value: "302" },
    });
    fireEvent.click(screen.getByTestId("closest-submit"));
    expect(gameplayCommand).toHaveBeenCalledTimes(1);
    expect(gameplayCommand).toHaveBeenCalledWith("gameplay-command", {
      roundId: "round-1",
      commandType: "submit-estimate",
      payload: { value: 302 },
    });
  });

  it("gives the button back when the answer never landed", () => {
    vi.useFakeTimers();
    try {
      const { gameplayCommand } = renderPhone();
      fireEvent.click(screen.getByTestId("closest-step-up"));
      fireEvent.click(screen.getByTestId("closest-submit"));
      expect(screen.getByTestId("closest-submit")).toBeDisabled();
      act(() => void vi.advanceTimersByTime(5_000));
      expect(screen.getByTestId("closest-submit")).toBeEnabled();
      fireEvent.click(screen.getByTestId("closest-submit"));
      expect(gameplayCommand).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it("cannot be made to send twice", () => {
    const { gameplayCommand } = renderPhone();
    fireEvent.change(screen.getByTestId("closest-estimate-slider"), {
      target: { value: "302" },
    });
    const send = screen.getByTestId("closest-submit");
    fireEvent.click(send);
    fireEvent.click(send);
    fireEvent.click(send);
    expect(gameplayCommand).toHaveBeenCalledTimes(1);
    expect(send).toBeDisabled();
  });

  it("shows a deliberate submitted state from the server's own status", () => {
    renderPhone(
      runtimeWith({
        submissionStatusJson: JSON.stringify({
          "team-alpha": true,
          "team-beta": false,
        }),
      }),
    );
    const locked = screen.getByTestId("closest-phone-locked");
    // What the other team is doing, by name.
    expect(locked).toHaveTextContent("صقور الرياض");
    // The pointer is gone: there is nothing left to submit.
    expect(screen.queryByTestId("closest-estimate-slider")).toBeNull();
    expect(screen.queryByTestId("closest-submit")).toBeNull();
  });

  it("adds no second countdown", () => {
    renderPhone();
    expect(screen.queryAllByRole("timer").length).toBeLessThanOrEqual(1);
    expect(screen.queryByTestId("challenge-countdown")).toBeNull();
  });

  it("draws its own phone screen, not the old challenge frame", () => {
    renderPhone();
    expect(screen.queryByTestId("challenge-frame")).toBeNull();
    expect(screen.getByTestId("closest-phone-pointer")).toBeInTheDocument();
  });
});

describe("the phone does not restate the shared screen", () => {
  it("shows no question media", () => {
    renderPhone();
    expect(document.querySelector("img")).toBeNull();
    expect(document.querySelector("audio")).toBeNull();
  });

  it("carries no per-team submission scoreboard", () => {
    renderPhone();
    expect(screen.queryByTestId("closest-submission-status")).toBeNull();
    expect(screen.getByTestId("closest-phone-pointer")).not.toHaveTextContent(
      "صقور الرياض",
    );
  });

  it("keeps the question on the phone, at phone scale", () => {
    renderPhone();
    // Present, but not the shared screen's hero treatment.
    const heading = screen.getByRole("heading", { level: 1 });
    expect(heading).toHaveTextContent("كم طول برج المملكة بالمتر؟");
    expect(heading.closest("[data-testid=question-stage]")).not.toBeNull();
  });

  it("reduces the reveal to the one fact, not the host recap", () => {
    renderPhone(
      runtimeWith({
        phase: "revealed",
        revealedResultJson: JSON.stringify({
          correctValue: 302,
          answers: { "team-alpha": 300, "team-beta": 250 },
          distances: { "team-alpha": 2, "team-beta": 52 },
          winnerTeamId: "team-alpha",
          tie: false,
        }),
      }),
    );
    const after = screen.getByTestId("ryo-phone-after");
    expect(after).toHaveTextContent("302");
    // Neither team's own number: the room's reveal is on the TV only.
    expect(after).not.toHaveTextContent("300");
    expect(after).not.toHaveTextContent("250");
    expect(screen.queryByTestId("closest-tv-reveal")).toBeNull();
  });
});

describe("privacy is unchanged: the phone gains nothing", () => {
  it("never carries the correct value before the server reveals it", () => {
    renderPhone();
    // `revealedResultJson` is absent while collecting; nothing may reconstruct it.
    expect(document.body.textContent).not.toContain("302");
  });

  it("never carries the opposing team's answer before the reveal", () => {
    renderPhone(
      runtimeWith({
        submissionStatusJson: JSON.stringify({
          "team-alpha": false,
          "team-beta": true,
        }),
      }),
    );
    expect(document.body.textContent).not.toContain("250");
  });

  it("shows no answer value the projection did not send", () => {
    // The server's submission status is a boolean; the phone must not claim to
    // know the number this team typed after the fact.
    renderPhone(
      runtimeWith({
        submissionStatusJson: JSON.stringify({
          "team-alpha": true,
          "team-beta": false,
        }),
      }),
    );
    // The seconds left are on the screen too; no other number may be.
    const locked = screen.getByTestId("closest-phone-locked");
    locked.querySelector("[role=timer]")?.remove();
    expect(locked.textContent).not.toMatch(/\d/);
  });
});

describe("the room's screen", () => {
  it("keeps the full prompt, the media and both teams", () => {
    renderHost();
    expect(screen.getByTestId("closest-tv-question")).toHaveTextContent(
      "كم طول برج المملكة بالمتر؟",
    );
    expect(document.querySelector("img")?.getAttribute("src")).toBe(
      "https://cdn.test/tower.jpg",
    );
    expect(screen.getAllByTestId(/^play-field-team-/)).toHaveLength(2);
  });

  it("has no pointer of its own", () => {
    renderHost();
    expect(screen.queryByTestId("closest-estimate-slider")).toBeNull();
    expect(screen.queryByTestId("closest-submit")).toBeNull();
  });

  it("keeps the full reveal", () => {
    renderHost(
      runtimeWith({
        phase: "revealed",
        revealedResultJson: JSON.stringify({
          correctValue: 302,
          answers: { "team-alpha": 300, "team-beta": 250 },
          distances: { "team-alpha": 2, "team-beta": 52 },
          winnerTeamId: "team-alpha",
          tie: false,
        }),
      }),
    );
    const reveal = screen.getByTestId("closest-tv-reveal");
    expect(screen.getByTestId("closest-answer")).toHaveTextContent("302");
    expect(reveal).toHaveTextContent("300");
    expect(reveal).toHaveTextContent("250");
    expect(screen.queryByTestId("ryo-phone-after")).toBeNull();
  });

  it("renders no phone action area", () => {
    renderHost();
    expect(screen.queryByTestId("mobile-action-area")).toBeNull();
  });
});

describe("the action area is a place, not a behaviour", () => {
  it("sits at the bottom of the space it is given, in normal flow", () => {
    render(
      <MobileActionArea>
        <button type="button">إرسال</button>
      </MobileActionArea>,
    );
    const area = screen.getByTestId("mobile-action-area");
    expect(area.className).toContain("mt-auto");
    // Never fixed: a fixed bar is what the software keyboard covers.
    expect(area.className).not.toContain("fixed");
    expect(area.className).not.toContain("sticky");
  });

  it("renders whatever it is handed and nothing of its own", () => {
    render(
      <MobileActionArea>
        <button type="button">إرسال</button>
      </MobileActionArea>,
    );
    const area = screen.getByTestId("mobile-action-area");
    expect(area.children).toHaveLength(1);
    expect(area).toHaveTextContent("إرسال");
  });
});
