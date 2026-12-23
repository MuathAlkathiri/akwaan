import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import type {
  GameplayRuntimeSnapshot,
  LiveSessionSnapshot,
} from "@/features/live-game-session/model";

/**
 * The RYO phone's own fair-start surface.
 *
 * The shared router already routes a multi-surface mechanic on to the socket
 * channel, but the *phone panel* also acknowledges, because it is the surface
 * the server binds to. Two things are load-bearing here: while the first item
 * awaits every surface the phone shows only a preparing loader — no question,
 * no target, no Trust/Steal controls — and it sends exactly one socket
 * acknowledgement per awaited runtime revision, re-acknowledging a fresh
 * revision while still awaiting and never acknowledging an activated runtime.
 */

const mocks = vi.hoisted(() => ({
  snapshot: {
    sessionId: "session-1",
    revision: 4,
    serverTimestamp: "2026-01-01T00:00:10.000Z",
    teams: [
      { id: "team-a", name: "أسود الشمال" },
      { id: "team-b", name: "صقور الرياض" },
    ],
    participants: [],
    availableActions: [],
  } as unknown as LiveSessionSnapshot,
  gameplayCommand: vi.fn(),
  connection: "connected" as string,
  presentationReadySocket: vi.fn(),
}));

vi.mock(
  "@/features/live-game-session/hooks/live-session-clock-context",
  () => ({
    useLiveSessionClock: () => Date.parse("2026-01-01T00:00:10.000Z"),
  }),
);

vi.mock("@/features/live-game-session/hooks/live-session-context", () => ({
  useLiveSession: () => ({
    snapshot: mocks.snapshot,
    snapshotReceivedAtMs: Date.parse("2026-01-01T00:00:10.000Z"),
    gameplayCommand: mocks.gameplayCommand,
    connection: mocks.connection,
    presentationReadySocket: mocks.presentationReadySocket,
  }),
}));

import { RyoGameplayPanel } from "@/features/live-game-session/components/ryo-gameplay-panel";

const awaitingRuntime = {
  runtimeId: "runtime-1",
  sessionId: "session-1",
  status: "round-active",
  revision: 7,
  mode: { key: "read-your-opponent", version: 1, stateSchemaVersion: 1 },
  modeState: { awaitingPresentation: true },
  // The shell projection this phone receives while the barrier is up.
  presentationSurface: { running: true, capability: "decision" },
  availableActions: [],
  completedRounds: [],
  transitions: [],
  serverTimestamp: "2026-01-01T00:00:10.000Z",
} as unknown as GameplayRuntimeSnapshot;

const ITEM_JSON = JSON.stringify({
  id: "item-1",
  prompt: { ar: "من رفع كأس العالم 2022؟" },
  answerMode: "multiple_choice",
  options: [
    { id: "team-a", label: { ar: "الأرجنتين" } },
    { id: "team-b", label: { ar: "البرازيل" } },
  ],
});

/** The deciding phone's view after activation: an open, live item. */
const activatedRuntime = {
  ...awaitingRuntime,
  modeState: { currentItemIndex: 0 },
  presentationSurface: undefined,
  activeRound: {
    id: "round-1",
    sequence: 1,
    status: "active",
    modeState: { answeringTeamId: "team-a", opposingTeamId: "team-b" },
    transitionRevision: 1,
    createdAt: "2026-01-01T00:00:10.000Z",
    startedAt: "2026-01-01T00:00:10.000Z",
    interaction: {
      id: "interaction-1",
      revision: 3,
      status: "open",
      prompt: {
        id: "p-1",
        type: "ryo.item",
        schemaVersion: 1,
        payload: {
          itemJson: ITEM_JSON,
          actorRole: "opposing",
          isAssignedActor: true,
          answererParticipantId: "p-answerer",
          deciderParticipantId: "p-decider",
        },
        visibleFrom: "2026-01-01T00:00:10.000Z",
        deadlineAt: "2026-01-01T00:00:35.000Z",
        metadata: {},
      },
      submissions: [],
    },
  },
  availableActions: ["submission:create"],
} as unknown as GameplayRuntimeSnapshot;

beforeEach(() => {
  mocks.gameplayCommand.mockReset();
  mocks.presentationReadySocket.mockReset();
  mocks.connection = "connected";
  mocks.snapshot.revision = 4;
});

describe("اقرأ خصمك — the phone's fair-start surface", () => {
  it("holds the phone on the preparing loader and acknowledges over the socket exactly once per awaited revision", async () => {
    mocks.presentationReadySocket.mockResolvedValue(undefined);
    render(<RyoGameplayPanel runtime={awaitingRuntime} />);

    // The barrier: no question, no options, no lock indicators — only the
    // loader, so a surface that is still cold-starting leaks nothing.
    expect(screen.getByTestId("ryo-preparing")).toBeTruthy();
    expect(screen.queryByTestId("ryo-answer-controls")).toBeNull();
    expect(screen.queryByTestId("ryo-decision-controls")).toBeNull();
    expect(screen.queryByTestId("ryo-lock-indicators")).toBeNull();
    expect(screen.queryByText("من رفع كأس العالم 2022؟")).toBeNull();

    await waitFor(() =>
      expect(mocks.presentationReadySocket).toHaveBeenCalledTimes(1),
    );
    expect(mocks.presentationReadySocket).toHaveBeenCalledWith({
      expectedSessionRevision: 4,
      expectedRuntimeRevision: 7,
      // Since M3.1 an acknowledgement states what it is. A phone with no clip
      // to wait on is ready the moment it mounts, exactly as before.
      presentationOutcome: "ready",
    });
  });

  it("acknowledges once per awaited runtime revision, even while still awaiting", async () => {
    mocks.presentationReadySocket.mockResolvedValue(undefined);
    const { rerender } = render(<RyoGameplayPanel runtime={awaitingRuntime} />);
    await waitFor(() =>
      expect(mocks.presentationReadySocket).toHaveBeenCalledTimes(1),
    );

    // A revision bump while still awaiting (e.g. another surface's ack, or a
    // withdrawal) must be acknowledged against the new on-screen revision.
    rerender(
      <RyoGameplayPanel runtime={{ ...awaitingRuntime, revision: 8 }} />,
    );
    await waitFor(() =>
      expect(mocks.presentationReadySocket).toHaveBeenCalledTimes(2),
    );
    expect(mocks.presentationReadySocket).toHaveBeenLastCalledWith({
      expectedSessionRevision: 4,
      expectedRuntimeRevision: 8,
      presentationOutcome: "ready",
    });

    // Re-rendering the same awaited revision never re-sends.
    rerender(
      <RyoGameplayPanel runtime={{ ...awaitingRuntime, revision: 8 }} />,
    );
    await waitFor(() =>
      expect(mocks.presentationReadySocket).toHaveBeenCalledTimes(2),
    );
  });

  it("accepts a rejected socket attempt without pinning it, and does not re-send once accepted", async () => {
    mocks.presentationReadySocket
      .mockRejectedValueOnce(new Error("no live connection"))
      .mockResolvedValue(undefined);
    const { rerender } = render(<RyoGameplayPanel runtime={awaitingRuntime} />);
    await waitFor(() =>
      expect(mocks.presentationReadySocket).toHaveBeenCalledTimes(1),
    );

    rerender(<RyoGameplayPanel runtime={{ ...awaitingRuntime }} />);
    await waitFor(() =>
      expect(mocks.presentationReadySocket).toHaveBeenCalledTimes(2),
    );
    rerender(<RyoGameplayPanel runtime={{ ...awaitingRuntime }} />);
    await waitFor(() =>
      expect(mocks.presentationReadySocket).toHaveBeenCalledTimes(2),
    );
  });

  it("does not acknowledge once activation lands (the compile check its redaction exists for), and shows the live item instead", async () => {
    mocks.presentationReadySocket.mockResolvedValue(undefined);
    const { rerender } = render(<RyoGameplayPanel runtime={awaitingRuntime} />);
    await waitFor(() =>
      expect(mocks.presentationReadySocket).toHaveBeenCalledTimes(1),
    );

    rerender(<RyoGameplayPanel runtime={activatedRuntime} />);
    expect(screen.queryByTestId("ryo-preparing")).toBeNull();
    // The real question appears on the room's screen, with both teams on the
    // stage below it — and no controls: the screen plays nothing.
    expect(screen.getByTestId("ryo-tv-question")).toBeTruthy();
    expect(screen.getByTestId("ryo-tv-prompt").textContent).toBe(
      "من رفع كأس العالم 2022؟",
    );
    expect(screen.getByTestId("teams-stage-team-1")).toHaveTextContent(
      "لحظة أفكر...",
    );
    expect(screen.getByTestId("teams-stage-team-2")).toHaveTextContent(
      "عيني عليك...",
    );
    expect(screen.queryByRole("button", { name: /إيه/ })).toBeNull();

    await waitFor(() =>
      expect(mocks.presentationReadySocket).toHaveBeenCalledTimes(1),
    );
  });

  it("echoes the projected recurring generation on the phone acknowledgement", async () => {
    mocks.presentationReadySocket.mockResolvedValue(undefined);
    const recurring = {
      ...awaitingRuntime,
      presentationSurface: {
        running: true,
        capability: "decision",
        generation: 2,
      },
    } as unknown as GameplayRuntimeSnapshot;
    render(<RyoGameplayPanel runtime={recurring} />);
    await waitFor(() =>
      expect(mocks.presentationReadySocket).toHaveBeenCalledTimes(1),
    );
    expect(mocks.presentationReadySocket).toHaveBeenCalledWith({
      expectedSessionRevision: 4,
      expectedRuntimeRevision: 7,
      presentationGeneration: 2,
      presentationOutcome: "ready",
    });
  });

  it("acknowledges a new generation even when the runtime revision is unchanged", async () => {
    mocks.presentationReadySocket.mockResolvedValue(undefined);
    const gen2 = {
      ...awaitingRuntime,
      presentationSurface: {
        running: true,
        capability: "decision",
        generation: 2,
      },
    } as unknown as GameplayRuntimeSnapshot;
    const { rerender } = render(<RyoGameplayPanel runtime={gen2} />);
    await waitFor(() =>
      expect(mocks.presentationReadySocket).toHaveBeenCalledTimes(1),
    );
    const gen3 = {
      ...awaitingRuntime,
      presentationSurface: {
        running: true,
        capability: "decision",
        generation: 3,
      },
    } as unknown as GameplayRuntimeSnapshot;
    rerender(<RyoGameplayPanel runtime={gen3} />);
    await waitFor(() =>
      expect(mocks.presentationReadySocket).toHaveBeenCalledTimes(2),
    );
    expect(mocks.presentationReadySocket).toHaveBeenLastCalledWith({
      expectedSessionRevision: 4,
      expectedRuntimeRevision: 7,
      presentationGeneration: 3,
      presentationOutcome: "ready",
    });
  });
});
describe("اقرأ خصمك after a question, on the room's screen", () => {
  /** Item 1 resolved and held: the outcome stays on the resolved interaction. */
  const heldRuntime = (
    availableActions: string[],
    extra: Record<string, unknown> = {},
    outcome: Record<string, unknown> = {},
  ) =>
    ({
      ...activatedRuntime,
      modeState: {
        currentItemIndex: 1,
        phase: "between_items",
        revealEndsAt: "2026-01-01T00:00:16.000Z",
        resultsJson: JSON.stringify([
          {
            itemIndex: 0,
            scoreEventJson: JSON.stringify({
              teamId: "team-b",
              delta: 1,
              createdAt: "2026-01-01T00:00:05.000Z",
            }),
          },
        ]),
      },
      activeRound: {
        ...activatedRuntime.activeRound!,
        modeState: {
          phase: "resolved",
          itemIndex: 0,
          answeringTeamId: "team-a",
          opposingTeamId: "team-b",
        },
        interaction: {
          ...activatedRuntime.activeRound!.interaction!,
          status: "resolved",
          outcome: {
            payload: {
              correct: false,
              selectedAnswer: "البرازيل",
              correctAnswer: "الأرجنتين",
              decision: "trust",
              readMatchedOutcome: true,
              itemIndex: 0,
              answeringTeamId: "team-a",
              opposingTeamId: "team-b",
              ...outcome,
            },
          },
        },
      },
      availableActions,
      ...extra,
    }) as unknown as GameplayRuntimeSnapshot;

  it("shows the read, the answer and the point, and lets the host move on once", () => {
    render(
      <RyoGameplayPanel
        runtime={heldRuntime(["mode:advance-ryo-item"], {
          ryoNavigator: {
            teamId: "team-a",
            participantId: "p-answerer",
            isCaptain: true,
          },
        })}
      />,
    );
    expect(screen.getByTestId("ryo-tv-card-call")).toHaveTextContent(
      "مالك فيها",
    );
    expect(screen.getByTestId("ryo-tv-answer")).toHaveTextContent("البرازيل");
    expect(screen.getByTestId("ryo-tv-correct")).toHaveTextContent("الأرجنتين");
    // Points from the record's own score events (a record before
    // `pointsByTeamJson`): the reading team +1, the answering team nothing.
    const chips = screen.getAllByTestId("point-chip");
    expect(chips.map((chip) => chip.getAttribute("data-delta"))).toEqual(["1"]);
    expect(screen.getByTestId("ryo-tv-navigator")).toHaveTextContent(
      "الانتقال عند كابتن أسود الشمال",
    );
    const next = screen.getByTestId("ryo-tv-next");
    expect(next.tagName).toBe("BUTTON");
    expect(next).toHaveTextContent("السؤال 2");
    next.click();
    next.click();
    expect(mocks.gameplayCommand).toHaveBeenCalledTimes(1);
    expect(mocks.gameplayCommand).toHaveBeenCalledWith("gameplay-command", {
      roundId: "round-1",
      commandType: "advance-ryo-item",
      payload: {},
    });
  });

  it("reads the per-team points the server published, and names a non-captain navigator", () => {
    render(
      <RyoGameplayPanel
        runtime={heldRuntime(
          [],
          {
            ryoNavigator: {
              teamId: "team-a",
              participantId: "p-answerer",
              isCaptain: false,
            },
          },
          {
            correct: true,
            selectedAnswer: "الأرجنتين",
            decision: "trust",
            pointsByTeamJson: JSON.stringify({ "team-a": 1, "team-b": -1 }),
          },
        )}
      />,
    );
    const chips = screen.getAllByTestId("point-chip");
    expect(chips.map((chip) => chip.getAttribute("data-delta"))).toEqual([
      "-1",
      "1",
    ]);
    // The reader's side is drawn first; an old −1 shows as it was saved.
    expect(chips[0]).toHaveTextContent("−1");
    // Not a button: this screen may not move the room on.
    expect(screen.getByTestId("ryo-tv-next").tagName).not.toBe("BUTTON");
  });

  it("says what is missing when nobody answered or read", () => {
    render(
      <RyoGameplayPanel
        runtime={heldRuntime([], {}, {
          selectedAnswer: null,
          answerSubmitted: false,
          decision: null,
          decisionSubmitted: false,
          secret: null,
        })}
      />,
    );
    expect(screen.getByTestId("ryo-tv-card-call")).toHaveTextContent("ولا كلمة");
    expect(screen.getByTestId("ryo-tv-answer")).toHaveTextContent("ما فيه جواب");
    expect(screen.getByTestId("ryo-tv-card-secret")).toHaveTextContent(
      "بدون اعتراف!",
    );
    expect(screen.getByTestId("ryo-tv-ending")).toHaveTextContent("طار الوقت!");
  });

  it("tells it in order: the word, the answer, the secret, the last line", () => {
    const beats = (msAgo: number) => {
      const view = render(
        <RyoGameplayPanel
          runtime={heldRuntime(["mode:advance-ryo-item"], {}, {
            secret: "guess",
            resolvedAt: new Date(
              Date.parse("2026-01-01T00:00:10.000Z") - msAgo,
            ).toISOString(),
          })}
        />,
      );
      const text = document.body.textContent ?? "";
      const seen = {
        shown: ["call", "answer", "secret"].filter(
          (card) =>
            screen.getByTestId(`ryo-tv-card-${card}`).dataset.shown === "true",
        ),
        answer: text.includes("البرازيل"),
        secret: text.includes("بهبد"),
        ending: text.includes("انصادت الهبدة!"),
        next: screen.queryByTestId("ryo-tv-next") !== null,
      };
      view.unmount();
      return seen;
    };
    expect(beats(100)).toEqual({
      shown: [],
      answer: false,
      secret: false,
      ending: false,
      next: false,
    });
    expect(beats(1_000).shown).toEqual(["call"]);
    expect(beats(2_500)).toMatchObject({
      shown: ["call", "answer"],
      answer: true,
      secret: false,
    });
    expect(beats(4_100)).toMatchObject({ secret: true, ending: false });
    expect(beats(4_900)).toMatchObject({ ending: true, next: true });
  });

  it("offers «شوفوا النتيجة» after the third question", () => {
    render(
      <RyoGameplayPanel
        runtime={heldRuntime(["mode:advance-ryo-item"], {}, { itemIndex: 2 })}
      />,
    );
    expect(screen.getByTestId("ryo-tv-next")).toHaveTextContent(
      "شوفوا النتيجة",
    );
  });
});

describe("اقرأ خصمك's confrontation on the room's screen", () => {
  const confronting = (read: "steal" | "trust") =>
    ({
      ...activatedRuntime,
      modeState: {
        currentItemIndex: 0,
        phase: "confronting",
        confrontationRead: read,
        confrontationReadChanged: false,
        confrontationEndsAt: "2026-01-01T00:00:16.500Z",
      },
    }) as unknown as GameplayRuntimeSnapshot;

  it("calls the reader's word, turns it over at once, and keeps the clock", () => {
    const { rerender } = render(
      <RyoGameplayPanel runtime={confronting("steal")} />,
    );
    // No names in this session's snapshot: the captain stands in for the person.
    expect(screen.getByTestId("ryo-tv-call")).toHaveTextContent(
      "قدها يا كابتن أسود الشمال!",
    );
    expect(screen.getByTestId("ryo-tv-confront")).toHaveTextContent(
      "تثبت ولا تغيّر؟",
    );
    const seconds = () => screen.getByTestId("ring-timer").textContent;
    expect(seconds()).toContain("7");
    rerender(<RyoGameplayPanel runtime={confronting("trust")} />);
    expect(screen.getByTestId("ryo-tv-call")).toHaveTextContent(
      "مالك فيها يا كابتن أسود الشمال!",
    );
    expect(seconds()).toContain("7");
    expect(screen.queryByRole("button")).toBeNull();
  });
});

describe("اقرأ خصمك on the room's screen never shows a pick before the reveal", () => {
  it("draws a locked team's phone dark, with no option on it", () => {
    const answered = {
      ...activatedRuntime,
      activeRound: {
        ...activatedRuntime.activeRound!,
        interaction: {
          ...activatedRuntime.activeRound!.interaction!,
          submissions: [{ id: "s-1", status: "accepted", payload: { kind: "answer" } }],
        },
      },
    } as unknown as GameplayRuntimeSnapshot;
    render(<RyoGameplayPanel runtime={answered} />);
    const [answering, reading] = screen.getAllByTestId("drawn-phone");
    expect(answering).toHaveAttribute("data-phone-state", "locked");
    expect(reading).toHaveAttribute("data-phone-state", "reading");
    for (const phone of [answering!, reading!]) {
      expect(phone.textContent).not.toContain("الأرجنتين");
      expect(phone.textContent).not.toContain("البرازيل");
    }
    expect(screen.getByTestId("teams-stage-team-1")).toHaveTextContent(
      "خلاص، جاوبت!",
    );
  });
});

describe("اقرأ خصمك's count before the first question", () => {
  /** The first item, 1.3 s before it opens: the count is 1.35 s in. */
  const counting = {
    ...activatedRuntime,
    activeRound: {
      ...activatedRuntime.activeRound!,
      interaction: {
        ...activatedRuntime.activeRound!.interaction!,
        prompt: {
          ...activatedRuntime.activeRound!.interaction!.prompt!,
          visibleFrom: "2026-01-01T00:00:11.300Z",
          deadlineAt: "2026-01-01T00:01:11.300Z",
        },
      },
    },
  } as unknown as GameplayRuntimeSnapshot;

  it("joins the count where the server's clock is, with no question under it", () => {
    vi.useFakeTimers({ now: Date.parse("2026-01-01T00:00:10.000Z") });
    try {
      render(<RyoGameplayPanel runtime={counting} />);
      expect(screen.getByTestId("ryo-tv-count")).toBeInTheDocument();
      // 1350 ms into «3، 2، 1»: the third face, «1».
      expect(screen.getByTestId("challenge-count")).toHaveAttribute(
        "data-step",
        "2",
      );
      expect(screen.queryByTestId("ryo-tv-prompt")).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it("has no count for a question already open", () => {
    render(<RyoGameplayPanel runtime={activatedRuntime} />);
    expect(screen.queryByTestId("ryo-tv-count")).toBeNull();
  });
});
