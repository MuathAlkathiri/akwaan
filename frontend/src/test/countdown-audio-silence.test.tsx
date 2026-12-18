import { render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type {
  GameplayRuntimeSnapshot,
  LiveSessionSnapshot,
} from "@/features/live-game-session/model";

/**
 * Timer cues never talk over an audio question or clue (2026-11-16).
 *
 * The review found three panels that could: Bomb's room clock, مين أقرب and
 * القطها. This pins what each one tells the shared countdown — silent for
 * audio, allowed otherwise — and that المرحلة, اقرأ خصمك and من أول نغمة keep
 * their existing silence. The cue logic itself is pinned in
 * countdown-sound-safety.test.tsx.
 */
const spy = vi.hoisted(() => ({
  countdowns: [] as Array<{ sound?: boolean }>,
  cueGates: [] as boolean[],
  // The room's own sounds of the redesigned القنبلة and مين أقرب (batch 2):
  // what each was told about the item on screen.
  bombSounds: [] as Array<{ audioItem: boolean }>,
  closestSounds: [] as Array<{ audioItem: boolean }>,
}));

vi.mock("@/features/live-game-session/components/use-bomb-tv-sounds", () => ({
  useBombTvSounds: (input: { audioItem: boolean }) => {
    spy.bombSounds.push(input);
    return { onCountStep: () => undefined };
  },
}));
vi.mock("@/features/live-game-session/components/use-ryo-tv-sounds", () => ({
  useRyoTvSounds: (input: { audioItem: boolean }) => {
    spy.closestSounds.push(input);
    return { onCountStep: () => undefined };
  },
}));

vi.mock(
  "@/features/live-game-session/match/components/challenge-countdown",
  async (load) => ({
    ...(await load<
      typeof import("@/features/live-game-session/match/components/challenge-countdown")
    >()),
    ChallengeCountdown: (props: { sound?: boolean }) => {
      spy.countdowns.push(props);
      return null;
    },
  }),
);
vi.mock(
  "@/features/live-game-session/match/components/countdown-presentation",
  async (load) => ({
    ...(await load<
      typeof import("@/features/live-game-session/match/components/countdown-presentation")
    >()),
    useCountdownSurface: () => "stage",
    useCountdownCues: (_s: number, _t: unknown, allowed: boolean) => {
      spy.cueGates.push(allowed);
    },
  }),
);
vi.mock(
  "@/features/live-game-session/hooks/live-session-clock-context",
  () => ({
    useLiveSessionClock: () => Date.parse("2026-01-01T00:00:10Z"),
  }),
);
vi.mock("@/features/live-game-session/hooks/use-interaction-deadline", () => ({
  useInteractionDeadline: () => 9_000,
}));
vi.mock("@/features/live-game-session/hooks/use-team-clock-display", () => ({
  useTeamClockDisplay: () => ({
    formatted: "0:20",
    expired: false,
    remainingMs: 20_000,
  }),
}));
vi.mock("@/features/live-game-session/hooks/use-bomb-voice-input", () => ({
  useBombVoiceInput: () => ({
    state: "idle",
    supported: false,
    start: vi.fn(),
    stop: vi.fn(),
  }),
}));
const session = {
  sessionId: "s1",
  status: "active",
  revision: 1,
  activeTeamId: "team-1",
  serverTimestamp: "2026-01-01T00:00:10Z",
  teams: [
    {
      id: "team-1",
      name: "ألفا",
      active: true,
      clock: {
        allocatedMs: 30_000,
        consumedMs: 10_000,
        remainingMs: 20_000,
        running: true,
        expired: false,
      },
    },
    {
      id: "team-2",
      name: "بيتا",
      active: true,
      clock: {
        allocatedMs: 30_000,
        consumedMs: 0,
        remainingMs: 30_000,
        running: false,
        expired: false,
      },
    },
  ],
  participants: [],
  availableActions: [],
} as unknown as LiveSessionSnapshot;
vi.mock("@/features/live-game-session/hooks/live-session-context", () => ({
  useLiveSession: () => ({
    connection: "connected",
    gameplayCommand: vi.fn(),
    snapshot: session,
    snapshotReceivedAtMs: Date.parse("2026-01-01T00:00:10Z"),
  }),
}));

import { ClosestGameplayPanel } from "@/features/live-game-session/components/closest-gameplay-panel";
import { LaqathaGameplayPanel } from "@/features/live-game-session/components/laqatha-gameplay-panel";
import { BombGameplayPanel } from "@/features/live-game-session/components/bomb-gameplay-panel";

beforeAll(() => {
  window.HTMLMediaElement.prototype.load = vi.fn();
  window.HTMLMediaElement.prototype.play = vi.fn().mockResolvedValue(undefined);
  window.HTMLMediaElement.prototype.pause = vi.fn();
});
beforeEach(() => {
  spy.countdowns.length = 0;
  spy.cueGates.length = 0;
});

const round = (modeState: Record<string, unknown>) => ({
  id: "round-1",
  sequence: 1,
  status: "active",
  activeTeamId: "team-1",
  transitionRevision: 1,
  createdAt: "2026-01-01T00:00:00Z",
  modeState,
});
const runtime = (
  key: string,
  modeState: Record<string, unknown>,
  extra: Record<string, unknown> = {},
) =>
  ({
    runtimeId: "r1",
    sessionId: "s1",
    status: "round-active",
    revision: 1,
    mode: { key, version: 1, stateSchemaVersion: 1 },
    modeState,
    activeRound: round(modeState),
    completedRounds: [],
    transitions: [],
    availableActions: [],
    serverTimestamp: "2026-01-01T00:00:10Z",
    ...extra,
  }) as unknown as GameplayRuntimeSnapshot;

describe("مين أقرب", () => {
  const closest = (media?: Record<string, unknown>) =>
    runtime("closest", {
      currentItemJson: JSON.stringify({
        id: "i1",
        prompt: "كم؟",
        ...(media ? { media } : {}),
      }),
      teamIdsJson: JSON.stringify(["team-1", "team-2"]),
      submissionStatusJson: JSON.stringify({
        "team-1": false,
        "team-2": false,
      }),
      currentItemIndex: 0,
      phase: "answering",
      deadlineAt: "2026-01-01T00:00:19Z",
    });

  // The room's ticks come from its own sound hook now; an audio question
  // tells it so, and the hook keeps the ticks off (use-ryo-tv-sounds).
  it("silences the room's ticks for an audio question", () => {
    render(
      <ClosestGameplayPanel
        runtime={closest({ type: "audio", url: "https://cdn/q.mp3" })}
      />,
    );
    expect(spy.closestSounds.at(-1)?.audioItem).toBe(true);
  });

  it("allows them for an ordinary one", () => {
    render(
      <ClosestGameplayPanel
        runtime={closest({ type: "image", url: "https://cdn/q.webp" })}
      />,
    );
    expect(spy.closestSounds.at(-1)?.audioItem).toBe(false);
    render(<ClosestGameplayPanel runtime={closest()} />);
    expect(spy.closestSounds.at(-1)?.audioItem).toBe(false);
  });
});

describe("القطها", () => {
  const laqatha = (clues: unknown[]) =>
    runtime("laqatha", {
      phase: "revealing",
      currentQuestionIndex: 0,
      questionCount: 3,
      revealedClueCount: clues.length,
      currentReward: 4,
      cluesJson: JSON.stringify(clues),
      claimOwnerTeamId: null,
      failedTeamIdsJson: "[]",
      teamIdsJson: JSON.stringify(["team-1", "team-2"]),
      deadlineAt: "2026-01-01T00:00:19Z",
    });
  const text = { order: 1, value: 5, modality: "text", text: { ar: "دليل" } };
  const audio = {
    order: 2,
    value: 4,
    modality: "audio",
    media: { type: "audio", assets: [{ url: "https://cdn/c.mp3" }] },
  };

  it("plays an audio clue with no countdown cue over it", () => {
    render(
      <LaqathaGameplayPanel
        runtime={laqatha([text, audio])}
        actor="shared-screen"
      />,
    );
    expect(screen.getByTestId("laqatha-audio-2")).toBeInTheDocument();
    // The ring is silent; its only cue is the answer window's last ticks,
    // and those are muted while an audio clue is on screen.
    expect(spy.countdowns).toHaveLength(0);
  });

  it("shows a text clue without any audio", () => {
    render(
      <LaqathaGameplayPanel runtime={laqatha([text])} actor="shared-screen" />,
    );
    expect(screen.queryByTestId("laqatha-audio-1")).toBeNull();
  });
});

describe("القنبلة's room clock", () => {
  const bomb = (mediaType: "audio" | "image" | "none") =>
    runtime(
      "bomb",
      {
        phase: "presenting",
        questionId: "q-1",
        prompt: "سؤال",
        itemIndex: 0,
        itemCount: 3,
        mediaType,
        mediaUrl:
          mediaType === "none"
            ? ""
            : `https://cdn/item.${mediaType === "audio" ? "mp3" : "webp"}`,
        imageUrl: mediaType === "image" ? "https://cdn/item.webp" : "",
        altText: "",
      },
      {
        activeTeamId: "team-1",
        currentItem: {
          id: "q-1:0",
          index: 0,
          totalItems: 3,
          media:
            mediaType === "none"
              ? { type: "none" }
              : {
                  type: mediaType,
                  url: `https://cdn/item.${mediaType === "audio" ? "mp3" : "webp"}`,
                },
        },
      },
    );

  it("never ticks over an audio item", () => {
    render(<BombGameplayPanel runtime={bomb("audio")} />);
    expect(spy.bombSounds.length).toBeGreaterThan(0);
    expect(spy.bombSounds.every((input) => input.audioItem === true)).toBe(true);
  });

  it("may tick for a picture or a text item", () => {
    render(<BombGameplayPanel runtime={bomb("image")} />);
    expect(spy.bombSounds.at(-1)?.audioItem).toBe(false);
    render(<BombGameplayPanel runtime={bomb("none")} />);
    expect(spy.bombSounds.at(-1)?.audioItem).toBe(false);
  });
});

describe("unchanged silence elsewhere", () => {
  const source = (file: string) =>
    readFileSync(
      join(process.cwd(), "src/features/live-game-session/components", file),
      "utf8",
    );

  it("keeps المرحلة and اقرأ خصمك silent for audio, and من أول نغمة without a countdown", () => {
    // المرحلة (batch 5) plays no clock ticks at all, so a clip is never
    // talked over by one.
    expect(source("marhala-screen.tsx")).not.toContain("ChallengeCountdown");
    expect(source("marhala-screen.tsx")).not.toContain('"tick"');
    // اقرأ خصمك has its own room sounds now, not the shared countdown's
    // cues; its ticks still keep quiet under a clip.
    expect(source("ryo-gameplay-panel.tsx")).not.toContain(
      "ChallengeCountdown",
    );
    expect(source("use-ryo-tv-sounds.ts")).toContain(
      "if (audioItem || seconds > TICK_FROM_SECONDS) return;",
    );
    // من أول نغمة has no answer clock at all (owner decision 2026-12-15), so
    // there is no countdown left to silence.
    expect(source("first-note-gameplay-panel.tsx")).not.toContain(
      "ChallengeCountdown",
    );
  });
});
