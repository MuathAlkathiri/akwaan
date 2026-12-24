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
  answer: "landmark",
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
  answer: "landmark",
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
// ── The traveller form ─────────────────────────────────────────────────────
const WORDS = ["أنفيلد", "ليفربول", "إنجلترا", "بريطانيا"];
const LONG_WORDS = [
  "الطرف الأغر",
  "عمود نيلسون",
  "المملكة المتحدة",
  "المتحف الوطني",
  "لندن",
];
const SENT = ["ملعب كراسيه كلها حمراء", "صلاح لعب هنا سنين"];
const FULL = [
  "ملعب كبير كراسيه حمراء والناس تغني فيه قبل كل مباراة أغنية ط",
  "هنا لعب محمد صلاح سنين وسجّل أهداف كثيرة والناس كلها تحبه مر",
  "المدينة على البحر وكانت ميناء كبير وطلعت منها فرقة موسيقى مش",
  "الشعار حقهم طير أحمر واقف والفريق الثاني بالمدينة لونه أزرق",
  "الجو أغلب السنة غيم ومطر والعلم فيه صليب أحمر على أبيض كبير",
];
const travelling = (over: ModeState = {}) =>
  playing(0, {
    form: "traveller",
    endsAt: at(31_000),
    cluesJson: "[]",
    rolesJson: JSON.stringify({
      "team-a": { travellerId: "p-a2", holderId: "p-a1" },
      "team-b": { travellerId: "p-b1", holderId: "p-b2" },
    }),
    teamStatusJson: JSON.stringify({
      "team-a": { locked: false },
      "team-b": { locked: false },
    }),
    messageCountsJson: JSON.stringify({ "team-a": 3, "team-b": 1 }),
    ...over,
  });
const WRITE = {
  availableActions: [
    "mode:send-travel-call-message",
    "mode:ready-travel-call-photo",
  ],
};
const writer = (
  messages: string[],
  {
    forbidden = WORDS,
    blocked = null,
    ...over
  }: ModeState & { forbidden?: string[]; blocked?: ModeState | null } = {},
) => ({
  participantId: "p-b1",
  runtime: state(
    travelling({
      actorTeamId: "team-b",
      isMapHolder: false,
      isTraveller: true,
      ownPinJson: "null",
      messagesJson: JSON.stringify(messages),
      travellerJson: JSON.stringify({
        media: {
          type: "image",
          url: "https://bench-media.test/travel-call.webp",
          altText: "",
        },
        forbidden,
        messagesLeft: 5 - messages.length,
        blocked,
      }),
      ...over,
    }),
    WRITE,
  ),
});
const reader = (messages: string[], isMapHolder: boolean) => ({
  participantId: isMapHolder ? "p-b2" : "p-b1",
  runtime: state(
    travelling({
      // Seen from a teammate's phone, the writer is somebody else.
      rolesJson: JSON.stringify({
        "team-a": { travellerId: "p-a2", holderId: "p-a1" },
        "team-b": {
          travellerId: isMapHolder ? "p-b1" : "p-b3",
          holderId: "p-b2",
        },
      }),
      actorTeamId: "team-b",
      isMapHolder,
      isTraveller: false,
      ownPinJson: PIN,
      messagesJson: JSON.stringify(messages),
    }),
    isMapHolder ? PLAY : { availableActions: [] },
  ),
});
const story = (base: Team, over: ModeState) =>
  ({
    ...base,
    travellerId: base.teamId === "team-a" ? "p-a2" : "p-b1",
    lockedAtClue: null,
    ...over,
  }) as unknown as Team;
const travelled = (
  a: Team,
  b: Team,
  over: ModeState = {},
  place: ModeState = {},
) =>
  revealed(
    a,
    b,
    { form: "traveller", ...over },
    { form: "traveller", ...place },
  );
const TOLD = story(NEAR, { messages: [...SENT, "مدينة فرقة البيتلز"] });
const LOST = story(FAR, {
  basePoints: 2,
  penalty: 1,
  points: 1,
  messages: ["ملعب على مدرجه حروف كبيرة", "فريق لونه أحمر"],
  lastBlocked: { text: "ملعب ليفربول", word: "ليفربول" },
});
const CROWDED = story(FAR, {
  basePoints: 2,
  penalty: 2,
  points: 0,
  messages: FULL,
  lastBlocked: {
    text: "الملعب هذا في مدينة ليفربول اللي على البحر شمال إنجلترا كلها",
    word: "ليفربول",
  },
});

// ── A whole country ────────────────────────────────────────────────────────
/** What the server says of a country at the result: no spot, but its code. */
const land = (
  mapKey: string,
  scope: string,
  name: string,
  countryIso3: string,
  sight: string,
) => ({
  asked: { answer: "country", mapKey },
  scope: { scope: { name: scope } },
  place: {
    answer: "country",
    mapKey,
    placeName: name,
    country: name,
    countryIso3,
    sight,
    lat: undefined,
    lng: undefined,
  },
});
const ALGERIA = land(
  "arab-countries",
  "الدول العربية",
  "الجزائر",
  "DZA",
  "مقام الشهيد",
);
const BAHRAIN = land(
  "arab-countries",
  "الدول العربية",
  "البحرين",
  "BHR",
  "شجرة الحياة",
);
const INDONESIA = land(
  "east-asia",
  "شرق آسيا",
  "إندونيسيا",
  "IDN",
  "معبد بوروبودور",
);
/** At the edge of its map, where the photo usually lies. */
const PORTUGAL = land(
  "western-europe",
  "غرب أوروبا",
  "البرتغال",
  "PRT",
  "برج بيليم",
);
const said = (base: Team, messages: string[]) => story(base, { messages });
const IN_ALGERIA = said(team("team-a", { lat: 28, lng: 2.6 }, 0, 3, null), [
  "أكبر دولة في أفريقيا",
  "منتخبهم أخضر وأبيض",
  "جارة تونس والمغرب",
]);
const IN_NIGER = said(team("team-b", { lat: 17.6, lng: 8.1 }, 314.9, 1, null), [
  "صحراء كبيرة",
  "يتكلمون فرنسي وعربي",
]);
const IN_BAHRAIN = said(team("team-a", { lat: 26.1, lng: 50.5 }, 0, 3, null), [
  "جزيرة صغيرة",
  "نروح لها بجسر",
]);
const IN_KUWAIT = said(team("team-b", { lat: 29.3, lng: 47.8 }, 431, 0, null), [
  "دولة خليجية صغيرة",
]);
const IN_THE_JAVA_SEA = said(
  team("team-a", { lat: -5.2, lng: 111.5 }, 0, 3, null),
  ["جزر كثيرة", "أكثر دولة فيها مسلمين"],
);
const IN_BANGKOK = said(
  team("team-b", { lat: 13.75, lng: 100.5 }, 1003.7, 0, null),
  ["معبد حجر قديم", "الجو حار ورطب"],
);
const IN_LISBON = said(team("team-a", { lat: 38.75, lng: -9.1 }, 0, 3, null), [
  "بلد كريستيانو",
]);
const IN_ATHENS = said(
  team("team-b", { lat: 37.98, lng: 23.73 }, 2576.6, 0, null),
  ["برج أبيض على البحر"],
);
const COUNTRY_CLUES = [
  "هنا جزيرة ما فيها ولا نهر",
  "الجسر طوله 25 كيلو، والسيارات واقفة في آخر الأسبوع",
  "سباق الفورمولا عندهم في الصحراء",
];
const COUNTRY_WORDS = ["البحرين", "المنامة", "شجرة الحياة", "الجسر"];
const shown = (
  { asked, scope, place }: ReturnType<typeof land>,
  a: Team,
  b: Team,
  over: ModeState = {},
  extra: Partial<BenchRuntime> = NEXT,
) =>
  state(travelled(a, b, { ...asked, ...over }, place), { ...scope, ...extra });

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
    traveller: state(travelling()),
    "traveller-locked": state(
      travelling({
        teamStatusJson: JSON.stringify({
          "team-a": { locked: false },
          "team-b": { locked: true },
        }),
      }),
    ),
    briefing: state(travelling({ phase: "briefing", endsAt: null })),
    country: state(travelling(BAHRAIN.asked), BAHRAIN.scope),
    "country-character": state(
      playing(1, BAHRAIN.asked, COUNTRY_CLUES),
      BAHRAIN.scope,
    ),
    "country-reveal": shown(ALGERIA, IN_ALGERIA, IN_NIGER),
    "country-reveal-small": shown(BAHRAIN, IN_BAHRAIN, IN_KUWAIT),
    "country-reveal-islands": shown(INDONESIA, IN_THE_JAVA_SEA, IN_BANGKOK),
    "country-reveal-edge": shown(PORTUGAL, IN_LISBON, IN_ATHENS),
    awaited: state(
      travelling({
        phase: "gathering",
        form: "character",
        endsAt: null,
        rolesJson: "{}",
      }),
    ),
    "traveller-reveal": state(travelled(TOLD, LOST), NEXT),
    "traveller-reveal-long": state(
      travelled(story(NEAR, { messages: FULL }), CROWDED),
      NEXT,
    ),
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
    writer: writer(SENT),
    "writer-first": writer([]),
    "writer-briefing": writer([], { phase: "briefing", endsAt: null }),
    "writer-blocked": writer(SENT.slice(0, 1), {
      blocked: { text: "ملعب ليفربول", word: "ليفربول", costsPoint: true },
    }),
    "writer-long": writer(FULL.slice(0, 4), {
      forbidden: LONG_WORDS,
      blocked: {
        text: FULL[4],
        word: "المملكة المتحدة",
        costsPoint: true,
      },
    }),
    "writer-done": writer(FULL),
    "traveller-holder": reader(SENT, true),
    "traveller-holder-long": reader(FULL, true),
    "traveller-mate": reader(SENT, false),
    "country-writer": writer(["جزيرة صغيرة"], {
      forbidden: COUNTRY_WORDS,
      ...BAHRAIN.asked,
    }),
    "country-briefing": {
      participantId: "p-b2",
      runtime: state(
        travelling({
          ...BAHRAIN.asked,
          phase: "briefing",
          endsAt: null,
          actorTeamId: "team-b",
        }),
        BAHRAIN.scope,
      ),
    },
    "country-holder": {
      participantId: "p-b2",
      runtime: state(
        travelling({
          ...BAHRAIN.asked,
          actorTeamId: "team-b",
          isMapHolder: true,
          ownPinJson: "null",
          messagesJson: JSON.stringify(["جزيرة صغيرة", "نروح لها بجسر"]),
        }),
        { ...BAHRAIN.scope, ...PLAY },
      ),
    },
    "country-character": {
      participantId: "p-b2",
      runtime: holder(
        1,
        {
          ...BAHRAIN.asked,
          ownPinJson: JSON.stringify({ lat: 26, lng: 50.4 }),
        },
        COUNTRY_CLUES,
      ),
    },
    "country-reveal": {
      participantId: "p-b1",
      runtime: shown(ALGERIA, IN_ALGERIA, IN_NIGER, { actorTeamId: "team-b" }),
    },
    "country-reveal-small": {
      participantId: "p-a1",
      runtime: shown(
        BAHRAIN,
        IN_BAHRAIN,
        IN_KUWAIT,
        { actorTeamId: "team-a" },
        {},
      ),
    },
    "country-reveal-islands": {
      participantId: "p-a1",
      runtime: shown(
        INDONESIA,
        IN_THE_JAVA_SEA,
        IN_BANGKOK,
        { actorTeamId: "team-a" },
        {},
      ),
    },
    "traveller-reveal": {
      participantId: "p-b1",
      runtime: state(travelled(TOLD, LOST, { actorTeamId: "team-b" })),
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
