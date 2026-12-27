import type { DrawingChannel } from "@/features/live-game-session/eraser/eraser-client";
import { BENCH_DRAWING, BENCH_ERASING } from "./eraser-drawing";
import type { BenchRuntime, MechanicBenchFixture } from "./types";

type ModeState = Record<string, unknown>;

/** Illustrative only — layout review, not verified content. */
const NOW_MS = Date.parse("2026-12-15T18:00:00.000Z");
const at = (offsetMs: number) => new Date(NOW_MS + offsetMs).toISOString();

const state = (
  modeState: ModeState,
  extra: Partial<BenchRuntime> = {},
): BenchRuntime =>
  ({
    status: "round-active",
    runtimeId: "runtime-bench",
    scope: { name: "طيران" },
    activeRound: {
      id: "round-bench-er",
      sequence: 1,
      status: "active",
      createdAt: at(-60_000),
      updatedAt: at(-1_000),
    },
    navigator: { teamId: "team-b", participantId: "p-b2", isCaptain: false },
    modeState,
    ...extra,
  }) as BenchRuntime;

const base = (over: ModeState = {}): ModeState => ({
  phase: "drawing",
  form: "player",
  roundIndex: 1,
  roundCount: 4,
  attempt: 0,
  restarted: false,
  teamIdsJson: JSON.stringify(["team-a", "team-b"]),
  drawTeamId: "team-a",
  eraseTeamId: "team-b",
  drawerId: "p-a1",
  eraserId: "p-b2",
  visibleFrom: null,
  choosingUntil: null,
  endsAt: at(58_000),
  roundSeconds: 80,
  lettersJson: "[]",
  guessesJson: JSON.stringify([
    { by: "p-a2", text: "عصفور" },
    { by: "p-a2", text: "صاروخ فضائي كبير" },
    { by: "p-a2", text: "سمكة" },
  ]),
  totalsJson: JSON.stringify({ "team-a": 3, "team-b": 1 }),
  resultsJson: "[]",
  ...over,
});
const LATE = {
  endsAt: at(9_000),
  lettersJson: JSON.stringify(["ط", null, null, "ر", null]),
};
const LONG = {
  endsAt: at(12_000),
  lettersJson: JSON.stringify([
    ..."نافذة".split("").map((letter, index) => (index ? null : letter)),
    " ",
    ..."الطيارة"
      .split("")
      .map((letter, index) => (index === 4 ? letter : null)),
  ]),
};
const choosing = (over: ModeState = {}) =>
  base({
    phase: "choosing",
    choosingUntil: at(9_000),
    endsAt: null,
    guessesJson: "[]",
    ...over,
  });
const revealed = (over: ModeState = {}, result: ModeState = {}) =>
  base({
    phase: "revealed",
    endsAt: at(8_000),
    revealJson: JSON.stringify({
      roundIndex: 1,
      form: "player",
      drawTeamId: "team-a",
      eraseTeamId: "team-b",
      drawerId: "p-a1",
      eraserId: "p-b2",
      contentItemId: "word-bench",
      word: "طيارة",
      guessedBy: "p-a2",
      elapsedMs: 24_000,
      points: { "team-a": 3 },
      resolvedAt: at(-2_000),
      ...result,
    }),
    ...over,
  });
const MISSED = {
  word: "نافذة الطيارة",
  guessedBy: null,
  elapsedMs: null,
  points: { "team-b": 1 },
};
const NEXT = { availableActions: ["mode:advance-eraser"] };
const phone = (
  participantId: string,
  modeState: ModeState,
  extra: Partial<BenchRuntime> = {},
) => ({ participantId, runtime: state(modeState, extra) });
const drawer = (over: ModeState = {}) =>
  phone(
    "p-a1",
    base({
      actorTeamId: "team-a",
      role: "drawer",
      holdsGuard: true,
      word: "طيارة",
      acceptedJson: JSON.stringify(["طيارة", "طائرة"]),
      ...over,
    }),
  );
const guesser = (over: ModeState = {}) =>
  phone(
    "p-a2",
    base({
      actorTeamId: "team-a",
      role: "guesser",
      holdsGuard: false,
      ...over,
    }),
  );
const rival = (over: ModeState = {}) =>
  phone(
    "p-b2",
    base({ actorTeamId: "team-b", role: "eraser", word: "طيارة", ...over }),
  );

export const eraser: MechanicBenchFixture = {
  modeKey: "eraser",
  challengeKey: "eraser",
  challengeName: "رسمسح",
  requiresPhones: true,
  challenge: {
    play: state(base()),
    late: state(base(LATE)),
    long: state(base(LONG)),
    ready: state(choosing()),
    restarted: state(choosing({ restarted: true, attempt: 1 })),
    character: state(base({ form: "character", drawerId: null })),
    reveal: state(revealed(), NEXT),
    "reveal-missed": state(revealed({}, MISSED), NEXT),
    awaited: state(
      base({ phase: "gathering", endsAt: null, drawTeamId: null }),
    ),
  },
  phone: {
    drawer: drawer(),
    "drawer-attacked": drawer({ endsAt: at(56_000) }),
    guesser: guesser(),
    "guesser-late": guesser(LONG),
    "guesser-alone": guesser({
      form: "character",
      drawerId: null,
      holdsGuard: true,
    }),
    rival: rival(),
    watcher: phone(
      "p-b1",
      base({ actorTeamId: "team-b", role: "watcher", holdsGuard: false }),
    ),
    choose: phone(
      "p-a1",
      choosing({
        actorTeamId: "team-a",
        role: "drawer",
        holdsGuard: true,
        offerJson: JSON.stringify(["طيارة", "نافذة الطيارة"]),
      }),
    ),
    "choose-rival": phone(
      "p-b2",
      choosing({ actorTeamId: "team-b", role: "eraser" }),
    ),
    "choose-guesser": phone(
      "p-a2",
      choosing({ actorTeamId: "team-a", role: "guesser", holdsGuard: false }),
    ),
    reveal: phone("p-a2", revealed({ actorTeamId: "team-a" })),
    "reveal-next": phone(
      "p-b2",
      revealed({ actorTeamId: "team-b" }, MISSED),
      NEXT,
    ),
  },
  result: {
    winnerTeamId: "team-a",
    details: {
      mechanicTotals: { "team-a": 5, "team-b": 2 },
      rounds: [
        { word: "طيارة", points: { "team-a": 3 } },
        { word: "ثلاجة", points: { "team-b": 2 } },
        { word: "نافذة الطيارة", points: { "team-a": 2 } },
        { word: null, points: {}, noPoints: "interrupted" },
      ],
    },
  },
};

/** The bench's server: one drawing, one swipe, and nothing it is sent matters. */
export function benchDrawing(): DrawingChannel {
  let say: ((event: string, args: unknown[]) => void) | undefined;
  return {
    listen: (listener) => {
      say = listener;
      return () => {
        say = undefined;
      };
    },
    send: (event) => {
      if (event !== "draw:join") return true;
      const attacked = /attacked/.test(window.location.search);
      window.setTimeout(() => {
        say?.("draw:replay", [
          {
            room: "runtime-bench:1:0:bench",
            after: 0,
            ops: [...BENCH_DRAWING, ...BENCH_ERASING],
            state: {
              left: 14,
              guardUsed: false,
              swipe: 0,
              guardUntil: attacked ? 30_000 : 10_000,
              restUntil: 11_000,
            },
          },
        ]);
        const play = !/surface=phone/.test(window.location.search);
        if (play || attacked) say?.("draw:at", [13 * 32 + 16]);
      }, 50);
      return true;
    },
  };
}
