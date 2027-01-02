import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
  type MockInstance,
} from "vitest";
import type { GameplayRuntimeSnapshot } from "@/features/live-game-session/model";

const mocks = vi.hoisted(() => ({
  gameplayCommand: vi.fn(),
  phone: false,
  fetchClip: vi.fn(),
  playSound: vi.fn(),
}));

/** The server's clock when the snapshot was taken, and the device's then. */
const SERVER_START = Date.parse("2026-12-30T18:00:00.000Z");
const DEVICE_START = 1_000_000;

vi.mock("@/features/live-game-session/hooks/live-session-context", () => ({
  useLiveSession: () => ({
    connection: "connected",
    gameplayCommand: mocks.gameplayCommand,
    resync: vi.fn(),
    snapshotReceivedAtMs: 1_000_000,
    snapshot: {
      sessionId: "session-1",
      serverTimestamp: "2026-12-30T18:00:00.000Z",
      teams: [
        { id: "team-1", name: "الصقور", active: true },
        { id: "team-2", name: "النجوم", active: true },
      ],
      participants: [
        { id: "player-1", displayName: "معاذ", role: "team-player", teamId: "team-1" },
        { id: "player-2", displayName: "سارة", role: "team-player", teamId: "team-2" },
      ],
    },
  }),
}));
vi.mock(
  "@/features/live-game-session/match/components/mobile-gameplay-shell",
  async (original) => ({
    ...(await original<
      typeof import("@/features/live-game-session/match/components/mobile-gameplay-shell")
    >()),
    useMobileSurface: () => mocks.phone,
  }),
);
vi.mock("@/features/live-game-session/api/live-session-api", async (original) => ({
  ...(await original<
    typeof import("@/features/live-game-session/api/live-session-api")
  >()),
  fetchVoiceMimicClipBlobUrl: mocks.fetchClip,
  resolveLiveSessionAuthToken: () => "token",
}));
vi.mock("@/features/live-game-session/match/components/stage/play-sound", () => ({
  usePlaySound: () => mocks.playSound,
}));

import { LiveSessionClockContext } from "@/features/live-game-session/hooks/live-session-clock-context";
import { voiceStandHeight } from "@/features/live-game-session/components/closest-tv-screen";
import { ClosestGameplayPanel } from "@/features/live-game-session/components/closest-gameplay-panel";

const COMMENT_1 = "النبرة مضبوطة!";
const COMMENT_2 = "يبيلها حماس زيادة";
const WINNER = "النجوم أقرب للمقطع!";
const REFERENCE = "https://cdn.example/goal.mp3";

const result = {
  itemIndex: 1,
  correctValue: 100,
  sliderMode: "voice-mimic",
  answers: { "team-1": 71, "team-2": 84 } as Record<string, number | null>,
  distances: { "team-1": 29, "team-2": 16 },
  winnerTeamId: "team-2" as string | null,
  tie: false,
  resolvedAt: "2026-12-30T18:00:00.000Z",
  voiceClips: { "team-1": "clip-1", "team-2": "clip-2" } as Record<string, string | null>,
  voiceComments: { "team-1": COMMENT_1, "team-2": COMMENT_2 } as Record<string, string | null>,
};
const iso = (second: number) => new Date(SERVER_START + second * 1000).toISOString();
/** original 0, take 1 at 5, score 1 at 8, take 2 at 13, score 2 at 17, winner 22. */
const steps = [
  { stage: "original", at: iso(0) },
  { stage: "take", teamId: "team-1", at: iso(5) },
  { stage: "score", teamId: "team-1", at: iso(8) },
  { stage: "take", teamId: "team-2", at: iso(13) },
  { stage: "score", teamId: "team-2", at: iso(17) },
  { stage: "winner", at: iso(22) },
];

const runtimeOf = (
  over: Partial<typeof result> & { noScoreReason?: string } = {},
  state: Record<string, unknown> = {},
  actions: string[] = [],
) =>
  ({
    runtimeId: "runtime-1",
    sessionId: "session-1",
    status: "round-active",
    revision: 1,
    mode: { key: "closest", version: 1, stateSchemaVersion: 1 },
    modeState: {
      currentItemJson: JSON.stringify({
        id: "voice-1",
        prompt: "قلّدوا صوت المعلّق",
        media: { type: "audio", url: REFERENCE },
        slider: { mode: "voice-mimic", min: 0, max: 100, targetTranscript: "جووول!" },
      }),
      teamIdsJson: JSON.stringify(["team-1", "team-2"]),
      submissionStatusJson: JSON.stringify({ "team-1": true, "team-2": true }),
      assignedParticipantIdsJson: "{}",
      currentItemIndex: 1,
      phase: "revealed",
      deadlineAt: null,
      actorTeamId: mocks.phone ? "team-1" : null,
      revealedResultJson: JSON.stringify({ ...result, ...over }),
      voiceRevealJson: JSON.stringify(steps),
      ...state,
    },
    activeRound: {
      id: "round-1",
      sequence: 1,
      status: "active",
      modeState: {},
      transitionRevision: 1,
      createdAt: iso(0),
    },
    completedRounds: [],
    transitions: [],
    availableActions: actions,
    serverTimestamp: iso(0),
  }) as unknown as GameplayRuntimeSnapshot;

const at = (second: number, runtime: GameplayRuntimeSnapshot) => (
  <LiveSessionClockContext.Provider value={DEVICE_START + second * 1000}>
    <ClosestGameplayPanel runtime={runtime} />
  </LiveSessionClockContext.Provider>
);
async function open(second: number, runtime = runtimeOf()) {
  let view!: ReturnType<typeof render>;
  await act(async () => {
    view = render(at(second, runtime));
  });
  return {
    ...view,
    go: (next: number) => act(async () => view.rerender(at(next, runtime))),
    audio: () => view.container.querySelector("audio")!,
  };
}
const text = () => document.body.textContent!.replace(/\s+/g, " ");
/** What the room can read at this moment. */
const seen = () => ({
  one: text().includes("71%") && text().includes(COMMENT_1),
  two: text().includes("84%") && text().includes(COMMENT_2),
  winner: text().includes(WINNER) && text().includes("+1"),
});
const NOTHING = { one: false, two: false, winner: false };

describe("«قلّد الصوت»: the staged reveal", () => {
  let play: MockInstance<[], Promise<void>>;
  let pause: MockInstance<[], void>;
  /** The source of every start, in order. */
  let started: string[];

  beforeEach(() => {
    mocks.phone = false;
    started = [];
    mocks.gameplayCommand.mockClear();
    mocks.playSound.mockClear();
    mocks.fetchClip.mockImplementation(async (_s: string, id: string) => `blob:${id}`);
    play = vi
      .spyOn(HTMLMediaElement.prototype, "play")
      .mockImplementation(async function (this: HTMLMediaElement) {
        started.push(this.src);
      });
    pause = vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
    vi.stubGlobal("URL", Object.assign(URL, { revokeObjectURL: vi.fn() }));
  });
  afterEach(() => {
    cleanup();
    play.mockRestore();
    pause.mockRestore();
    vi.unstubAllGlobals();
  });

  describe("on the room's screen", () => {
    it("goes through the stages in order, each with its own sound", async () => {
      const view = await open(0.2);
      expect(started).toEqual([REFERENCE]);
      expect(seen()).toEqual(NOTHING);
      expect(screen.getByTestId("closest-voice-original").textContent).toContain("جووول!");

      await view.go(5.1);
      expect(started).toEqual([REFERENCE, "blob:clip-1"]);
      expect(seen()).toEqual(NOTHING);
      expect(screen.queryByTestId("closest-voice-original")).toBeNull();

      await view.go(8.1);
      expect(seen()).toEqual({ ...NOTHING, one: true });

      await view.go(13.1);
      expect(started).toEqual([REFERENCE, "blob:clip-1", "blob:clip-2"]);
      expect(seen()).toEqual({ ...NOTHING, one: true });

      await view.go(17.1);
      expect(seen()).toEqual({ one: true, two: true, winner: false });
      expect(screen.getByTestId("closest-voice-take-team-2")).toHaveAttribute("data-winner", "false");

      await view.go(22.1);
      expect(seen()).toEqual({ one: true, two: true, winner: true });
      // One player for all of it, so two sounds can never overlap.
      expect(view.container.querySelectorAll("audio")).toHaveLength(1);
      expect(started).toHaveLength(3);
    });

    it("keeps a score for its own stage, though its take ended early", async () => {
      const view = await open(0.2);
      await view.go(5.1);
      await act(async () => void fireEvent.ended(view.audio()));
      await view.go(7.9);
      expect(seen()).toEqual(NOTHING);
      await view.go(8.1);
      expect(seen()).toEqual({ ...NOTHING, one: true });
    });

    describe("when a take is not heard", () => {
      let warn: MockInstance;
      beforeEach(() => {
        warn = vi.spyOn(console, "warn").mockImplementation(() => {});
      });
      afterEach(() => warn.mockRestore());

      it.each([
        ["was lost", "fetch 404", () => mocks.fetchClip.mockImplementation(async (_s: string, id: string) => {
          if (id === "clip-1") throw { response: { status: 404 } };
          return `blob:${id}`;
        })],
        ["is blocked by the browser", "NotAllowedError", () =>
          play.mockRejectedValue(Object.assign(new Error("no"), { name: "NotAllowedError" }))],
        ["breaks while loading", "media error", () => {}],
      ])("holds its score for its stage and says why: it %s", async (_what, reason, breakIt) => {
        breakIt();
        const view = await open(0.2);
        await view.go(5.1);
        if (reason === "media error") {
          await act(async () => void fireEvent.error(view.audio()));
        }
        await view.go(7.9);
        expect(seen()).toEqual(NOTHING);
        await view.go(8.1);
        expect(seen()).toEqual({ ...NOTHING, one: true });
        await view.go(16.9);
        expect(seen()).toEqual({ ...NOTHING, one: true });
        await view.go(22.1);
        expect(seen()).toEqual({ one: true, two: true, winner: true });

        const said = warn.mock.calls.flat().join("\n");
        expect(said).toContain(`[voice-reveal] take not played: ${reason}`);
        // Nobody's name, clip or address.
        expect(said).not.toMatch(/clip-|blob:|team-|player-|session-|معاذ|سارة|الصقور|النجوم/);
      });

      it("asks again for a take the network dropped", async () => {
        vi.useFakeTimers();
        try {
          let asked = 0;
          mocks.fetchClip.mockImplementation(async (_s: string, id: string) => {
            if (id === "clip-1" && (asked += 1) < 3) throw new Error("network");
            return `blob:${id}`;
          });
          const view = await open(0.2);
          await act(async () => void (await vi.advanceTimersByTimeAsync(2_100)));
          await view.go(5.1);
          expect(asked).toBe(3);
          expect(started).toEqual([REFERENCE, "blob:clip-1"]);
          expect(warn).not.toHaveBeenCalled();
        } finally {
          vi.useRealTimers();
        }
      });

      it("starts the take at the first touch after the browser blocked it", async () => {
        play.mockRejectedValueOnce(Object.assign(new Error("no"), { name: "NotAllowedError" }));
        await open(5.1);
        expect(started).toEqual([]);
        await act(async () => void fireEvent.pointerDown(document.body));
        expect(started).toEqual(["blob:clip-1"]);
        // Once: the next touch is the room's own.
        await act(async () => void fireEvent.pointerDown(document.body));
        expect(started).toHaveLength(1);
      });
    });

    describe("the stands", () => {
      const heightOf = (team: string) =>
        parseInt(screen.getByTestId(`closest-voice-play-${team}`).style.height, 10);

      it("start low and level, and rise each to its own score at its own stage", async () => {
        const view = await open(0.2);
        const low = heightOf("team-1");
        expect(heightOf("team-2")).toBe(low);
        await view.go(5.1);
        expect(heightOf("team-1")).toBe(low);
        await view.go(8.1);
        expect(heightOf("team-1")).toBe(voiceStandHeight(71));
        expect(heightOf("team-2")).toBe(low);
        await view.go(17.1);
        expect(heightOf("team-2")).toBe(voiceStandHeight(84));
        // The winner changes its colour, not its height.
        await view.go(22.1);
        expect(heightOf("team-2")).toBe(voiceStandHeight(84));
      });

      it("are in proportion, and hold every score", () => {
        const low = voiceStandHeight(0);
        expect(voiceStandHeight(null)).toBe(low);
        expect(voiceStandHeight(40) - low).toBe((voiceStandHeight(100) - low) * 0.4);
        expect(voiceStandHeight(140)).toBe(voiceStandHeight(100));
        expect(voiceStandHeight(-5)).toBe(low);
      });

      it("count up with the number where motion is welcome, and land on it", async () => {
        vi.stubGlobal("matchMedia", () => ({ matches: true }));
        const view = await open(0.2);
        await view.go(8.1);
        expect(heightOf("team-1")).toBeLessThan(voiceStandHeight(71));
        expect(text()).not.toContain("71%");
        await waitFor(
          () => expect(heightOf("team-1")).toBe(voiceStandHeight(71)),
          { timeout: 3_000 },
        );
        expect(text()).toContain("71%");
      });

      it("are already up on a page opened after their moment", async () => {
        vi.stubGlobal("matchMedia", () => ({ matches: true }));
        await open(12);
        expect(text()).toContain("71%");
        expect(heightOf("team-1")).toBe(voiceStandHeight(71));
      });
    });

    it("never waits for a take that stalls or never arrives", async () => {
      mocks.fetchClip.mockImplementation((_s: string, id: string) =>
        id === "clip-1" ? new Promise(() => {}) : Promise.resolve(`blob:${id}`),
      );
      const view = await open(0.2);
      await view.go(5.1);
      expect(seen()).toEqual(NOTHING);
      await view.go(8.1);
      expect(seen()).toEqual({ ...NOTHING, one: true });
      // The other take arrived by itself and still plays.
      await view.go(13.1);
      expect(started).toEqual([REFERENCE, "blob:clip-2"]);
    });

    it("joins the take where it is after a reload", async () => {
      const view = await open(7);
      // Two seconds in, less the second the server allows for loading.
      expect(started).toEqual(["blob:clip-1"]);
      expect(view.audio().currentTime).toBeCloseTo(1);
      expect(seen()).toEqual(NOTHING);
    });

    it("shows everything, silently, after a reload at the end", async () => {
      await open(25);
      expect(started).toEqual([]);
      expect(seen()).toEqual({ one: true, two: true, winner: true });
    });

    it("keeps the verdict's sound for the winner", async () => {
      const collecting = runtimeOf({}, {
        phase: "collecting",
        revealedResultJson: null,
        voiceRevealJson: null,
        voiceTurnTeamId: "team-2",
        recordOpensAt: iso(-5),
        deadlineAt: iso(10),
      });
      const view = await open(0, collecting);
      const revealed = runtimeOf();
      for (const second of [0.2, 5.1, 8.1, 13.1, 17.1]) {
        await act(async () => view.rerender(at(second, revealed)));
      }
      expect(mocks.playSound).not.toHaveBeenCalledWith("right", undefined);
      await act(async () => view.rerender(at(22.1, revealed)));
      expect(mocks.playSound).toHaveBeenCalledWith("right", undefined);
    });

    it("lets the stands replay a take only once the winner is out", async () => {
      const view = await open(0.2);
      await view.go(13.1);
      expect(screen.getByTestId("closest-voice-play-team-1")).toBeDisabled();
      await view.go(22.1);
      fireEvent.click(screen.getByTestId("closest-voice-play-team-1"));
      expect(started.at(-1)).toBe("blob:clip-1");
    });

    it("offers no way on before the winner", async () => {
      const view = await open(0.2, runtimeOf({}, {}, ["mode:advance-closest-item"]));
      for (const second of [0.3, 5.1, 8.1, 13.1, 17.1, 21.9]) {
        await view.go(second);
        expect(screen.queryByTestId("navigator-cta")).toBeNull();
      }
      await view.go(22.1);
      fireEvent.click(screen.getByRole("button", { name: /السؤال 3/ }));
      expect(mocks.gameplayCommand).toHaveBeenCalledWith(
        "gameplay-command",
        expect.objectContaining({ commandType: "advance-closest-item" }),
      );
    });

    it("gives the button back when the server never moves", async () => {
      const view = await open(0.2, runtimeOf({}, {}, ["mode:advance-closest-item"]));
      await view.go(22.1);
      vi.useFakeTimers();
      try {
        const next = () => screen.getByTestId("navigator-next");
        fireEvent.click(next());
        expect(next()).toBeDisabled();
        await act(async () => void (await vi.advanceTimersByTimeAsync(4_100)));
        expect(next()).toBeEnabled();
      } finally {
        vi.useRealTimers();
      }
    });

    it("says nobody was scored only at the end, after both takes", async () => {
      const none = { "team-1": null, "team-2": null };
      const view = await open(
        0.2,
        runtimeOf({
          answers: none,
          voiceComments: none,
          winnerTeamId: null,
          noScoreReason: "voice-unjudged",
        }),
      );
      await view.go(5.1);
      await view.go(13.1);
      expect(started).toEqual([REFERENCE, "blob:clip-1", "blob:clip-2"]);
      expect(text()).not.toContain("ما قدرنا نحكم");
      await view.go(22.1);
      expect(text()).toContain("ما قدرنا نحكم هالمرة، ولا نقطة لأحد");
    });

    it("gives a tie no winner at the end", async () => {
      const view = await open(
        0.2,
        runtimeOf({ answers: { "team-1": 84, "team-2": 84 }, winnerTeamId: null, tie: true }),
      );
      await view.go(22.1);
      expect(text()).not.toContain("أقرب للمقطع!");
      expect(text()).not.toContain("+1");
      expect(text().match(/84%/g)).toHaveLength(2);
    });

    it("shows it all at once for a server that sends no stages", async () => {
      await open(0.2, runtimeOf({}, { voiceRevealJson: undefined }));
      expect(seen()).toEqual({ one: true, two: true, winner: true });
      expect(started).toEqual([]);
    });
  });

  describe("on a phone", () => {
    beforeEach(() => {
      mocks.phone = true;
    });

    it("tells nothing until the room has seen the winner", async () => {
      const view = await open(0.2);
      for (const second of [0.3, 5.1, 8.1, 13.1, 17.1, 22.1]) {
        await view.go(second);
        expect(text()).toContain("عيونكم على الشاشة");
        expect(text()).not.toMatch(/71|84|أقرب للمقطع|النبرة/);
      }
      await view.go(22.6);
      expect(text()).toContain(WINNER);
      expect(text()).toContain(COMMENT_1);
      expect(started).toEqual([]);
    });

    it("gives the navigator no button before the winner", async () => {
      const view = await open(0.2, runtimeOf({}, {}, ["mode:advance-closest-item"]));
      for (const second of [0.3, 5.1, 8.1, 13.1, 17.1, 22.1]) {
        await view.go(second);
        expect(screen.queryByTestId("ryo-phone-next")).toBeNull();
      }
      await view.go(22.6);
      fireEvent.click(screen.getByTestId("ryo-phone-next"));
      expect(mocks.gameplayCommand).toHaveBeenCalled();
    });
  });
});

describe("«قلّد الصوت»: who records", () => {
  const turnOf = (
    turn: "team-1" | "team-2",
    hearing: boolean,
    state: Record<string, unknown> = {},
  ) =>
    runtimeOf(
      {},
      {
        phase: "collecting",
        revealedResultJson: null,
        voiceRevealJson: null,
        voiceTurnTeamId: turn,
        submissionStatusJson: JSON.stringify({
          "team-1": turn === "team-2",
          "team-2": false,
        }),
        assignedParticipantIdsJson: JSON.stringify({
          "team-1": "player-1",
          "team-2": "player-2",
        }),
        recordOpensAt: iso(hearing ? 5 : -5),
        deadlineAt: iso(20),
        ...state,
      },
      ["mode:submit-voice-mimic"],
    );
  beforeEach(() => {
    mocks.phone = false;
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("names the player and the next one on the room's screen, from the clip on", async () => {
    for (const hearing of [true, false]) {
      await open(0.2, turnOf("team-1", hearing));
      expect(screen.getByTestId("closest-voice-now")).toHaveTextContent("الحين معاذ");
      expect(screen.getByTestId("closest-voice-next")).toHaveTextContent("بعدهم سارة");
      cleanup();
    }
    await open(0.2, turnOf("team-2", false));
    expect(text()).toContain("دور سارة");
    expect(screen.getByTestId("closest-voice-now")).toHaveTextContent("الحين سارة");
    expect(screen.queryByTestId("closest-voice-next")).toBeNull();
  });

  it("follows the server when the turn is another player's", async () => {
    const view = await open(0.2, turnOf("team-1", false));
    const moved = turnOf("team-1", false, {
      assignedParticipantIdsJson: JSON.stringify({ "team-1": "player-2" }),
    });
    await act(async () => view.rerender(at(0.3, moved)));
    expect(screen.getByTestId("closest-voice-now")).toHaveTextContent("سارة");
  });

  it("falls back to the team when nobody is named", async () => {
    await open(0.2, turnOf("team-1", false, { assignedParticipantIdsJson: "{}" }));
    expect(text()).toContain("دور الصقور يقلّدون!");
    expect(screen.getByTestId("closest-voice-now")).toHaveTextContent("الحين الصقور");
  });

  it("tells the recorder's phone it is theirs before the clip has played", async () => {
    mocks.phone = true;
    await open(0.2, turnOf("team-1", true, { isAssignedActor: true }));
    expect(screen.getByTestId("closest-phone-voice")).toHaveTextContent(
      "دورك، التسجيل عندك!",
    );
  });

  it.each([
    [true, "الدور على معاذ"],
    [false, "التسجيل عند معاذ"],
  ])("names the recorder to a teammate and to the other team (clip playing: %s)", async (hearing, line) => {
    mocks.phone = true;
    for (const actorTeamId of ["team-1", "team-2"]) {
      await open(0.2, turnOf("team-1", hearing, { actorTeamId, isAssignedActor: false }));
      const wait = screen.getByTestId("closest-voice-wait-turn");
      expect(wait).toHaveTextContent(line);
      expect(wait).toHaveTextContent("بعدهم سارة");
      expect(screen.queryByTestId("voice-mimic-recorder")).toBeNull();
      cleanup();
    }
  });

  it("names the second recorder to the team that is done", async () => {
    mocks.phone = true;
    await open(0.2, turnOf("team-2", false, { actorTeamId: "team-1", isAssignedActor: true }));
    expect(screen.getByTestId("closest-phone-locked")).toHaveTextContent("التسجيل عند سارة");
  });
});
