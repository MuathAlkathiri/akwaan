import type { BenchRuntime, MechanicBenchFixture } from "./types";

type ModeState = Record<string, unknown>;

/** Illustrative only — layout review, not verified content. */
const NOW_MS = Date.parse("2026-12-15T18:00:00.000Z");
const at = (offsetMs: number) => new Date(NOW_MS + offsetMs).toISOString();

const CLUES = [
  "أنا في مدينة ميناء طلعت منها أشهر فرقة",
  "قدامي كراسي حمراء والجمهور يغني",
  "أهل المدينة يحبون محمد صلاح",
];
const LONG_CLUES = [
  "وصلت مدينة على البحر كانت من أكبر موانئ العالم، وطلعت منها فرقة سمعها أبوك وجدك",
  "كل الكراسي قدامي حمراء، والجمهور يغني قبل المباراة أغنية تقول إنك ما راح تمشي لحالك أبد",
  "هنا لعب محمد صلاح سنين وسجّل أهداف كثيرة، والناس كلها تعرفه وتحبه",
];
const ANFIELD = { lat: 53.4308, lng: -2.9608 };

const state = (
  modeState: ModeState,
  extra: Partial<BenchRuntime> = {},
): BenchRuntime =>
  ({
    status: "round-active",
    scope: { name: "غرب أوروبا" },
    activeRound: {
      id: "round-bench-tc",
      sequence: 1,
      status: "active",
      createdAt: at(-60_000),
      updatedAt: at(-1_000),
    },
    navigator: { teamId: "team-b", participantId: "p-b2", isCaptain: false },
    modeState,
    ...extra,
  }) as BenchRuntime;

/** Three seconds into message `clueIndex` + 1. */
const playing = (clueIndex: number, over: ModeState = {}, clues = CLUES) => ({
  phase: "playing",
  form: "character",
  roundIndex: 1,
  roundCount: 3,
  mapKey: "western-europe",
  teamIdsJson: JSON.stringify(["team-a", "team-b"]),
  visibleFrom: null,
  endsAt: at((36 - clueIndex * 12 - 3) * 1000),
  clueIndex,
  clueCount: 3,
  cluesJson: JSON.stringify(clues.slice(0, clueIndex + 1)),
  rolesJson: JSON.stringify({
    "team-a": { travellerId: null, holderId: "p-a1" },
    "team-b": { travellerId: null, holderId: "p-b2" },
  }),
  teamStatusJson: JSON.stringify({
    "team-a": { locked: clueIndex > 0 },
    "team-b": { locked: false },
  }),
  totalsJson: JSON.stringify({ "team-a": 3, "team-b": 1 }),
  resultsJson: "[]",
  ...over,
});

const team = (
  teamId: string,
  pin: { lat: number; lng: number } | null,
  km: number | null,
  points: number,
  lockedAtClue: number | null,
) => ({
  teamId,
  travellerId: null,
  holderId: teamId === "team-a" ? "p-a1" : "p-b2",
  pin,
  km,
  basePoints: points,
  penalty: 0,
  points,
  lockedAtClue,
  messages: [],
  lastBlocked: null,
});
type Team = ReturnType<typeof team>;

const result = (a: Team, b: Team, place: ModeState = {}) => ({
  roundIndex: 1,
  form: "character",
  contentItemId: "place-bench",
  placeName: "ملعب أنفيلد",
  country: "إنجلترا",
  mapKey: "western-europe",
  ...ANFIELD,
  teams: [a, b],
  resolvedAt: at(-2_000),
  media: {
    type: "image",
    url: "https://bench-media.test/travel-call.webp",
    altText: "",
  },
  ...place,
});
const revealed = (
  a: Team,
  b: Team,
  over: ModeState = {},
  place: ModeState = {},
) =>
  playing(2, {
    phase: "revealed",
    endsAt: null,
    teamStatusJson: JSON.stringify({
      "team-a": { locked: true },
      "team-b": { locked: true },
    }),
    revealJson: JSON.stringify(result(a, b, place)),
    ...over,
  });

const NEAR = team("team-a", { lat: 53.15, lng: -1.95 }, 74, 3, 0);
const FAR = team("team-b", { lat: 51.5, lng: -0.12 }, 288, 1, 2);
const ATHENS = team("team-b", { lat: 37.98, lng: 23.73 }, 2_737, 0, 1);
const NO_PIN = team("team-b", null, null, 0, null);
const BOTH_CLOSE = [
  team("team-a", { lat: 53.5, lng: -2.6 }, 25, 3, 0),
  team("team-b", { lat: 53.35, lng: -2.7 }, 20, 2, 1),
] as const;

const counting = (over: ModeState = {}) =>
  playing(0, {
    phase: "gathering",
    roundIndex: 0,
    endsAt: null,
    cluesJson: "[]",
    visibleFrom: at(1_700),
    ...over,
  });

const PLAY = {
  availableActions: ["mode:place-travel-call-pin", "mode:lock-travel-call-pin"],
};
const NEXT = { availableActions: ["mode:advance-travel-call"] };
const PIN = JSON.stringify({ lat: 55.2, lng: -3.6 });
const holder = (clueIndex: number, over: ModeState = {}, clues = CLUES) =>
  state(
    playing(
      clueIndex,
      { actorTeamId: "team-b", isMapHolder: true, ownPinJson: PIN, ...over },
      clues,
    ),
    PLAY,
  );
/** One pin near the middle of each region, for looking at every map. */
const onMap = (mapKey: string, lat: number, lng: number) => ({
  participantId: "p-b2",
  runtime: holder(1, { mapKey, ownPinJson: JSON.stringify({ lat, lng }) }),
});

export const travelCall: MechanicBenchFixture = {
  modeKey: "travel-call",
  challengeKey: "travel-call",
  challengeName: "رسالة من المسافر",
  requiresPhones: true,
  challenge: {
    play: state(playing(1)),
    first: state(playing(0)),
    long: state(playing(2, {}, LONG_CLUES)),
    count: state(counting()),
    reveal: state(revealed(NEAR, FAR), NEXT),
    "reveal-close": state(revealed(...BOTH_CLOSE), NEXT),
    "reveal-far": state(revealed(NEAR, ATHENS), NEXT),
    "reveal-no-pin": state(
      revealed(
        NEAR,
        NO_PIN,
        {},
        {
          placeName: "ميدان الطرف الأغر وعمود نيلسون",
        },
      ),
      NEXT,
    ),
  },
  phone: {
    count: {
      participantId: "p-b2",
      runtime: state(counting({ actorTeamId: "team-b", isMapHolder: true })),
    },
    // One player, the second message up, the pin placed.
    play: { participantId: "p-b2", runtime: holder(1) },
    empty: {
      participantId: "p-b2",
      runtime: holder(0, { ownPinJson: "null" }),
    },
    long: { participantId: "p-b2", runtime: holder(2, {}, LONG_CLUES) },
    locked: {
      participantId: "p-a1",
      runtime: state(
        playing(1, {
          actorTeamId: "team-a",
          isMapHolder: true,
          ownPinJson: PIN,
        }),
      ),
    },
    mate: {
      participantId: "p-b1",
      runtime: state(
        playing(1, {
          actorTeamId: "team-b",
          isMapHolder: false,
          ownPinJson: PIN,
        }),
      ),
    },
    reveal: {
      participantId: "p-a1",
      runtime: state(revealed(NEAR, FAR, { actorTeamId: "team-a" })),
    },
    "reveal-navigator": {
      participantId: "p-b2",
      runtime: state(revealed(NEAR, FAR, { actorTeamId: "team-b" }), NEXT),
    },
    "reveal-no-pin": {
      participantId: "p-b1",
      runtime: state(revealed(NEAR, NO_PIN, { actorTeamId: "team-b" })),
    },
    "map-arab": onMap("arab-countries", 24.7, 46.7),
    "map-east-europe": onMap("eastern-europe", 50.4, 30.5),
    "map-east-asia": onMap("east-asia", 35.7, 139.7),
    "map-south-asia": onMap("central-south-asia", 28.6, 77.2),
    "map-africa": onMap("africa", -1.3, 36.8),
    "map-north-america": onMap("north-america", 40.7, -74),
    "map-south-america": onMap("south-america", -22.9, -43.2),
  },
  result: {
    winnerTeamId: "team-a",
    details: {
      mechanicTotals: { "team-a": 6, "team-b": 4 },
      rounds: [
        result(
          team("team-a", ANFIELD, 40, 3, 0),
          team("team-b", ANFIELD, 90, 1, 2),
          { placeName: "برج إيفل", country: "فرنسا" },
        ),
        result(NEAR, FAR),
        result(
          team("team-a", null, null, 0, null),
          team("team-b", ANFIELD, 120, 2, 1),
          { placeName: "ميدان الطرف الأغر وعمود نيلسون", country: "إنجلترا" },
        ),
      ],
    },
  },
  resultVariants: {
    tie: {
      winnerTeamId: null,
      tie: true,
      details: {
        mechanicTotals: { "team-a": 3, "team-b": 3 },
        rounds: [result(NEAR, team("team-b", ANFIELD, 60, 3, 0))],
      },
    },
  },
};
