import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { LiveSessionContext } from "@/features/live-game-session/hooks/live-session-context";
import { LiveSessionClockContext } from "@/features/live-game-session/hooks/live-session-clock-context";
import { Top5Panel } from "@/features/live-game-session/components/top5-panel";
import { MobileGameplayShell } from "@/features/live-game-session/match/components/mobile-gameplay-shell";
import type { GameplayRuntimeSnapshot } from "@/features/live-game-session/model";

/**
 * أفضل 5 on a player's phone.
 *
 * Top-5 is keep-or-give, not a ranking exercise (§23.3). The whole design rests
 * on the player *not* knowing whether the name in front of them is really in the
 * top five — so the sharpest assertions here are about what must never appear.
 */

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/join/live-session/ABC123",
}));

const TEAMS = [
  { id: "team-alpha", name: "أسود الشمال", active: true },
  { id: "team-beta", name: "صقور الرياض", active: true },
];

/** Everything the roadmap says stays hidden metadata before the reveal. */
const FORBIDDEN = ["260 هدف", "#1", "المركز الأول", "الهداف التاريخي", "2024"];

const runtimeWith = (
  round: Record<string, unknown> = {},
  actions: string[] = ["mode:decide-card"],
  deadlineAt?: string,
) =>
  ({
    runtimeId: "runtime-1",
    sessionId: "session-1",
    mode: { key: "top-5", version: 1 },
    status: "round-active",
    revision: 4,
    availableActions: actions,
    modeState: {
      title: "أكثر 5 لاعبين تسجيلًا للأهداف في تاريخ البريميرليغ",
      ...(deadlineAt ? { deadlineAt } : {}),
      ownershipJson: JSON.stringify([
        {
          turn: 1,
          entryId: "e-9",
          label: "واين روني",
          actingTeamId: "team-alpha",
          ownerTeamId: "team-beta",
          action: "give",
          resolutionReason: "submitted",
        },
      ]),
    },
    activeRound: {
      id: "round-1",
      sequence: 1,
      status: "active",
      modeState: {
        phase: "deciding",
        cardNumber: 3,
        cardCount: 10,
        activeTeamId: "team-alpha",
        activeParticipantId: "p-1",
        assignmentSequence: 4,
        currentCardJson: JSON.stringify({
          id: "e-1",
          label: "ألان شيرر",
        }),
        ...round,
      },
    },
  }) as unknown as GameplayRuntimeSnapshot;

/** The snapshot's own instant; the clock stands still there. */
const RECEIVED_AT = Date.parse("2026-01-01T00:00:10.000Z");

const context = (gameplayCommand = vi.fn()) =>
  ({
    snapshot: {
      sessionId: "session-1",
      revision: 4,
      serverTimestamp: "2026-01-01T00:00:10.000Z",
      teams: TEAMS,
      participants: [
        { id: "p-1", displayName: "مُعاذ", teamId: "team-alpha", role: "player" },
        { id: "p-2", displayName: "سالم", teamId: "team-beta", role: "player" },
        { id: "p-3", displayName: "ريم", teamId: "team-alpha", role: "player" },
      ],
      availableActions: [],
    },
    connection: "connected",
    snapshotReceivedAtMs: RECEIVED_AT,
    gameplayCommand,
    resync: vi.fn(),
  }) as never;

const renderPhone = (runtime = runtimeWith(), gameplayCommand = vi.fn()) => {
  render(
    <LiveSessionContext.Provider value={context(gameplayCommand)}>
      <LiveSessionClockContext.Provider value={RECEIVED_AT}>
      <MobileGameplayShell participantId="p-1">
        <Top5Panel runtime={runtime} />
      </MobileGameplayShell>
    </LiveSessionClockContext.Provider>
    </LiveSessionContext.Provider>,
  );
  return { gameplayCommand };
};

const renderHost = (runtime = runtimeWith(), gameplayCommand = vi.fn()) => {
  render(
    <LiveSessionContext.Provider value={context(gameplayCommand)}>
      <LiveSessionClockContext.Provider value={RECEIVED_AT}>
      <Top5Panel runtime={runtime} />
    </LiveSessionClockContext.Provider>
    </LiveSessionContext.Provider>,
  );
  return { gameplayCommand };
};

describe("Top-5 is still a reachable mechanic", () => {
  it("is registered as a launcher the Match can start", () => {
    const wiring = readFileSync(
      resolve(process.cwd(), "../backend/src/modules/match/match.module.ts"),
      "utf8",
    );
    expect(wiring).toContain("Top5ChallengeLauncher");
  });
});

describe("the phone is a decision controller", () => {
  it("makes the candidate the focal point", () => {
    renderPhone();
    const card = screen.getByTestId("top5-current-card");
    expect(card).toHaveTextContent("ألان شيرر");
    expect(card.closest("[data-testid=question-stage]")).not.toBeNull();
  });

  it("offers exactly two peer decisions in the thumb area", () => {
    renderPhone();
    const area = screen.getByTestId("top5-decider-controls");
    expect(within(area).getByTestId("top5-keep")).toBeInTheDocument();
    expect(within(area).getByTestId("top5-give")).toBeInTheDocument();
    expect(screen.getAllByRole("button")).toHaveLength(2);
  });

  it("dresses neither decision as the dangerous one", () => {
    renderPhone();
    const keep = screen.getByTestId("top5-keep");
    const give = screen.getByTestId("top5-give");
    // Both are legitimate plays: same size, same sticker, and neither is red.
    // Keep wears the gold because it is the move a team makes for itself.
    for (const button of [keep, give]) {
      expect(button.className).not.toMatch(/destructive|coral|sem-error/);
      expect(button).toHaveAttribute("data-size", "tall");
    }
  });

  it("sends the mechanic's exact command for احتفظ", () => {
    const { gameplayCommand } = renderPhone();
    fireEvent.click(screen.getByTestId("top5-keep"));
    expect(gameplayCommand).toHaveBeenCalledWith("gameplay-command", {
      roundId: "round-1",
      commandType: "decide-card",
      payload: { action: "keep", assignmentSequence: 4 },
    });
  });

  it("sends the mechanic's exact command for دسّها", () => {
    const { gameplayCommand } = renderPhone();
    fireEvent.click(screen.getByTestId("top5-give"));
    expect(gameplayCommand).toHaveBeenCalledWith("gameplay-command", {
      roundId: "round-1",
      commandType: "decide-card",
      payload: { action: "give", assignmentSequence: 4 },
    });
  });

  it("gives both decisions back when the one sent never landed", () => {
    vi.useFakeTimers();
    try {
      const { gameplayCommand } = renderPhone();
      fireEvent.click(screen.getByTestId("top5-keep"));
      expect(screen.getByTestId("top5-keep")).toBeDisabled();
      act(() => void vi.advanceTimersByTime(5_000));
      expect(screen.getByTestId("top5-give")).toBeEnabled();
      fireEvent.click(screen.getByTestId("top5-keep"));
      expect(gameplayCommand).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it("cannot send both decisions for one card", () => {
    const { gameplayCommand } = renderPhone();
    fireEvent.click(screen.getByTestId("top5-keep"));
    fireEvent.click(screen.getByTestId("top5-give"));
    fireEvent.click(screen.getByTestId("top5-keep"));
    expect(gameplayCommand).toHaveBeenCalledTimes(1);
    expect(gameplayCommand).toHaveBeenCalledWith(
      "gameplay-command",
      expect.objectContaining({
        payload: expect.objectContaining({ action: "keep" }),
      }),
    );
  });

  it("shows a pending state and disables both decisions while sending", () => {
    renderPhone();
    fireEvent.click(screen.getByTestId("top5-give"));
    expect(screen.getByTestId("top5-keep")).toBeDisabled();
    expect(screen.getByTestId("top5-give")).toBeDisabled();
    expect(screen.getByTestId("top5-decider-controls").parentElement)
      .toHaveTextContent("نرسل قراركم…");
  });

  it("shows a teammate the card and who decides, without the buttons", () => {
    // p-3 is on the deciding team, but the server named p-1.
    render(
      <LiveSessionContext.Provider value={context()}>
      <LiveSessionClockContext.Provider value={RECEIVED_AT}>
        <MobileGameplayShell participantId="p-3">
          <Top5Panel runtime={runtimeWith({}, [])} />
        </MobileGameplayShell>
      </LiveSessionClockContext.Provider>
    </LiveSessionContext.Provider>,
    );
    expect(screen.queryByTestId("top5-keep")).toBeNull();
    expect(screen.queryByTestId("top5-give")).toBeNull();
    expect(screen.getByTestId("top5-current-card")).toHaveTextContent(
      "ألان شيرر",
    );
    expect(screen.getByTestId("top5-decider-name")).toHaveTextContent(
      "القرار عند مُعاذ",
    );
  });

  it("shows the other team who decides and the cards it holds, slipped ones marked", () => {
    render(
      <LiveSessionContext.Provider value={context()}>
      <LiveSessionClockContext.Provider value={RECEIVED_AT}>
        <MobileGameplayShell participantId="p-2">
          <Top5Panel runtime={runtimeWith({}, [])} />
        </MobileGameplayShell>
      </LiveSessionClockContext.Provider>
    </LiveSessionContext.Provider>,
    );
    const waiting = screen.getByTestId("top5-waiting");
    expect(waiting).toHaveTextContent("أسود الشمال يقررون");
    expect(waiting).toHaveTextContent("ممكن يدسّونها عليكم!");
    // The card in play is not theirs to see on the phone.
    expect(screen.queryByTestId("top5-current-card")).toBeNull();
    const own = screen.getByTestId("top5-own-cards");
    expect(own).toHaveTextContent("واين روني");
    expect(within(own).getByTestId("top5-slipped-tag")).toHaveTextContent(
      "مدسوسة",
    );
  });

  it("runs the card's clock from the server's deadline", () => {
    renderPhone(runtimeWith({}, ["mode:decide-card"], "2026-01-01T00:00:32.000Z"));
    expect(screen.getByTestId("ring-timer")).toHaveAttribute(
      "aria-label",
      "باقي 22 ثانية",
    );
  });
});

describe("the keep-or-give contract holds: entity name only", () => {
  it("renders the candidate name and nothing attached to it", () => {
    renderPhone();
    expect(screen.getByTestId("top5-current-card").textContent?.trim()).toBe(
      "ألان شيرر",
    );
  });

  it.each(FORBIDDEN)("never shows hidden metadata like %s", (secret) => {
    // Injected into the runtime the way a careless projection change would.
    renderPhone(
      runtimeWith({
        currentCardJson: JSON.stringify({ id: "e-1", label: "ألان شيرر" }),
        hiddenRank: 1,
        hiddenMetric: secret,
        cutoffDate: secret,
        evidence: secret,
      }),
    );
    expect(document.body.textContent).not.toContain(secret);
  });

  it("never shows a future candidate", () => {
    renderPhone(
      runtimeWith({
        deckJson: JSON.stringify(["e-1", "e-2"]),
        nextCardLabel: "تييري هنري",
      }),
    );
    expect(document.body.textContent).not.toContain("تييري هنري");
  });

  it("never says whether the candidate really belongs in the five", () => {
    renderPhone(runtimeWith({ isRealTop5: true, inclusionTruth: "real" }));
    expect(document.body.textContent).not.toContain("real");
    expect(screen.queryByTestId("top5-current-card")?.textContent).toBe(
      "ألان شيرر",
    );
  });
});

describe("the room's screen is display only", () => {
  it("puts the topic in the top row, the card in the middle and each team's cards at its side", () => {
    renderHost();
    expect(screen.getByTestId("top5-panel")).toHaveTextContent("أفضل 5");
    expect(screen.getByTestId("top5-current-card").className).toContain(
      "text-[50px]",
    );
    expect(screen.getAllByTestId("top5-team-cards")).toHaveLength(2);
    // Who holds a slipped card is public, and the card says so.
    expect(screen.getByLabelText("بطاقات صقور الرياض")).toHaveTextContent(
      "واين روني",
    );
  });

  it("names the decider and asks the room the question", () => {
    renderHost();
    expect(screen.getByTestId("top5-panel")).toHaveTextContent(
      "القرار عند مُعاذ",
    );
    expect(screen.getByTestId("top5-panel")).toHaveTextContent(
      "يحتفظون فيها، ولا يدسّونها؟",
    );
  });

  it("offers no decision, even to a host who could send one", () => {
    renderHost();
    expect(screen.queryByTestId("top5-keep")).toBeNull();
    expect(screen.queryByTestId("top5-give")).toBeNull();
    expect(screen.queryByTestId("mobile-action-area")).toBeNull();
  });

  it("shows «دسّوها عليهم!» right after a give", () => {
    // The previous card (turn 1) was given; this card's clock started a
    // second ago.
    renderHost(
      runtimeWith(
        { cardNumber: 3 },
        [],
        "2026-01-01T00:00:39.000Z",
      ),
    );
    expect(screen.getByTestId("top5-slip")).toHaveTextContent(
      "دسّوها عليهم!",
    );
    expect(screen.getByTestId("top5-slip-card")).toHaveTextContent(
      "واين روني",
    );
    expect(screen.getByTestId("top5-panel")).toHaveTextContent("جتهم بطاقة");
  });

  it("keeps the host's completed hand-off to the shared result", () => {
    renderHost(runtimeWith({ phase: "completed" }));
    expect(screen.getByTestId("top5-awaiting-result")).toBeInTheDocument();
  });
});

describe("the phone hands the reveal back to the shared screen", () => {
  it("shows only a hand-off once the cards are done", () => {
    renderPhone(runtimeWith({ phase: "completed" }));
    expect(screen.getByTestId("top5-awaiting-result")).toBeInTheDocument();
    // No ranking, no per-entry breakdown: that is the room's screen, and then
    // the universal Challenge Complete state.
    expect(screen.queryByTestId("top5-current-card")).toBeNull();
    expect(screen.queryByTestId("top5-keep")).toBeNull();
  });
});

describe("the 3-2-1 count before the first card", () => {
  /** The first card, opening two seconds after the snapshot. */
  const counting = (actions: string[] = ["mode:decide-card"]) => {
    const runtime = runtimeWith(
      { cardNumber: 1, turnIndex: 0 },
      actions,
      "2026-01-01T00:00:42.000Z",
    );
    return {
      ...runtime,
      modeState: {
        ...runtime.modeState,
        ownershipJson: "[]",
        visibleFrom: "2026-01-01T00:00:12.000Z",
      },
    } as typeof runtime;
  };

  it("counts on the room's screen instead of showing the card", () => {
    renderHost(counting([]));
    expect(screen.getByTestId("top5-tv-count")).toHaveTextContent("أفضل 5");
    expect(screen.queryByTestId("top5-current-card")).toBeNull();
  });

  it("counts on the decider's phone, with no decision to make yet", () => {
    renderPhone(counting());
    expect(screen.getByTestId("top5-phone-count")).toHaveTextContent(
      "جهزوا نفسكم",
    );
    expect(screen.queryByTestId("top5-keep")).toBeNull();
    expect(screen.queryByTestId("top5-give")).toBeNull();
  });

  it("shows the card once it opens", () => {
    const runtime = counting();
    renderPhone({
      ...runtime,
      modeState: {
        ...runtime.modeState,
        visibleFrom: "2026-01-01T00:00:09.000Z",
      },
    } as typeof runtime);
    expect(screen.queryByTestId("top5-phone-count")).toBeNull();
    expect(screen.getByTestId("top5-keep")).toBeTruthy();
  });
});
