import type { BenchRuntime, MechanicBenchFixture } from "./types";

/** Illustrative only — layout review, not verified content. */
const PROMPT =
  "كم عدد المتفرجين الذين حضروا المباراة الافتتاحية لكأس العالم 2022 في استاد البيت بالخور بين قطر والإكوادور؟";

const ITEM = {
  id: "closest-item-2",
  prompt: PROMPT,
  slider: { mode: "numeric-range", min: 40000, max: 80000, step: 100, unit: "متفرج" },
};

const VOICE_ITEM = {
  id: "closest-item-3",
  prompt: "قلّد صوت المعلّق وهو يصرخ بعد هدف الفوز في الدقيقة الأخيرة",
  slider: {
    mode: "voice-mimic",
    min: 0,
    max: 100,
    clipKind: "speech",
    maxRecordSeconds: 8,
    targetTranscript: "يا سلااام يا سلااام… هدف قاتل في الدقيقة التسعين!",
  },
};

const base = {
  teamIdsJson: JSON.stringify(["team-a", "team-b"]),
  assignedParticipantIdsJson: JSON.stringify({ "team-a": "p-a1", "team-b": "p-b2" }),
  currentItemIndex: 1,
};

const round = {
  id: "round-closest",
  sequence: 1,
  status: "active" as const,
  modeState: {},
  transitionRevision: 1,
  createdAt: "2026-12-15T17:59:40.000Z",
};

const items = [
  {
    itemIndex: 0,
    correctValue: 1987,
    answers: { "team-a": 1990, "team-b": 1979 },
    distances: { "team-a": 3, "team-b": 8 },
    winnerTeamId: "team-a",
    tie: false,
  },
  {
    itemIndex: 1,
    correctValue: 67372,
    answers: { "team-a": 61500, "team-b": 68800 },
    distances: { "team-a": 5872, "team-b": 1428 },
    winnerTeamId: "team-b",
    tie: false,
  },
  {
    itemIndex: 2,
    correctValue: 100,
    sliderMode: "voice-mimic",
    answers: { "team-a": 78, "team-b": 64 },
    distances: { "team-a": 22, "team-b": 36 },
    winnerTeamId: "team-a",
    tie: false,
    voiceComments: {
      "team-a": "النبرة قريبة جداً والحماس واضح، بس المدّ في «سلااام» كان أقصر من الأصل.",
      "team-b": "الكلمات صحيحة لكن الصوت هادئ أكثر من اللازم، المعلّق كان يصرخ بأعلى صوته.",
    },
  },
];

const NOW_MS = Date.parse("2026-12-15T18:00:00.000Z");
const at = (offsetMs: number) => new Date(NOW_MS + offsetMs).toISOString();

const NUMBER_ITEM = {
  id: "closest-num",
  prompt: "كم فيلم في «ملحمة اللانهاية» من أفلام MCU؟",
  slider: { mode: "numeric-range", min: 10, max: 40, step: 1, unit: "فيلم" },
};
/** A number question that comes with its own picture. */
const NUMBER_PICTURE_ITEM = {
  ...NUMBER_ITEM,
  id: "closest-num-pic",
  prompt: "كم مقعد في هالملعب؟",
  media: { type: "image", url: "http://localhost:3477/tutorial-media/bomb/football/anfield.jpg", altText: "صورة" },
  slider: { mode: "numeric-range", min: 20000, max: 80000, step: 500, unit: "مقعد" },
};
/** A picture shown for a moment, then taken away until the reveal. */
const CROWD_ITEM = {
  ...NUMBER_PICTURE_ITEM,
  id: "closest-crowd",
  prompt: "كم واحد في الصورة؟",
  slider: { mode: "numeric-range", min: 0, max: 60, step: 1, unit: "شخصية", pictureSeconds: 6 },
};
/** A card without its rating, and whole at the reveal. Serve the two to see it. */
const CARD_ITEM = {
  ...NUMBER_ITEM,
  id: "closest-card",
  prompt: "كم ريت هالبطاقة؟",
  media: { type: "image", url: "https://bench-media.test/card-asked.webp" },
  revealMedia: { type: "image", url: "https://bench-media.test/card-whole.webp" },
  slider: { mode: "numeric-range", min: 75, max: 99, step: 1 },
};
const cardResult = JSON.stringify({
  correctValue: 94,
  answers: { "team-a": 92, "team-b": 87 },
  distances: { "team-a": 2, "team-b": 7 },
  winnerTeamId: "team-a",
  tie: false,
});
/** How long a sound lasts: no clock until it can no longer be a stopwatch. */
const SCREAM_ITEM = {
  id: "closest-scream",
  prompt: "كم ثانية طوّلت ثالث صرخة لـ Goku SSJ3؟",
  media: { type: "audio", url: "http://localhost:3477/tutorial-media/bomb/music/missing.mp3" },
  slider: { mode: "numeric-range", min: 1, max: 30, step: 1, unit: "ثانية", unitPlural: "ثواني" },
};
/** A number between two named references at the ends of the range. */
const NUMBER_REFS_ITEM = {
  id: "closest-num-refs",
  prompt: "قدّر ضرر السلاح الثالث",
  slider: { mode: "numeric-range", min: 20, max: 80, step: 1, unit: "ضرر", leftAnchor: "المسدس", rightAnchor: "القناصة" },
};
const HUE_ITEM = {
  id: "closest-hue",
  prompt: "وش كان لون المظلة؟",
  media: { type: "image", url: "http://localhost:3477/tutorial-media/bomb/football/anfield.jpg", altText: "صورة" },
  slider: { mode: "colour-hue", min: 0, max: 359, step: 1 },
};
/** The same, with the asked part ready to paint. The bench has no server: serve the two layers to see it. */
const HUE_PAINT_ITEM = {
  ...HUE_ITEM,
  colourPart: {
    picture: "/colour-parts/bench/v1/picture.webp",
    cover: "/colour-parts/bench/v1/cover.webp",
  },
};
const LINE_ITEM = {
  id: "closest-line",
  prompt: "وين يوم التأسيس في السنة؟",
  slider: { mode: "between-anchors", min: 0, max: 100, step: 1, leftAnchor: "1 يناير", rightAnchor: "31 ديسمبر" },
};

/** One «مين أقرب» state on the bench. */
function state(
  item: object,
  extra: Record<string, unknown>,
  options: { availableActions?: string[]; navigator?: unknown; itemIndex?: number } = {},
): BenchRuntime {
  return {
    status: "round-active",
    scope: { name: "أبطال خارقين" },
    modeState: {
      ...base,
      currentItemIndex: options.itemIndex ?? 1,
      currentItemJson: JSON.stringify(item),
      submissionStatusJson: JSON.stringify({ "team-a": false, "team-b": false }),
      phase: "answering",
      deadlineAt: at(25_000),
      ...extra,
    },
    activeRound: round,
    ...(options.availableActions ? { availableActions: options.availableActions } : {}),
    ...(options.navigator !== undefined ? { navigator: options.navigator } : {}),
  } as BenchRuntime;
}

const NAVIGATOR = { teamId: "team-a", participantId: "p-a1", isCaptain: true };
const NAV_PLAYER = { teamId: "team-a", participantId: "p-a2", isCaptain: false };

const numberReveal = (tie: boolean) =>
  JSON.stringify({
    correctValue: 23,
    answers: { "team-a": 21, "team-b": tie ? 25 : 28 },
    distances: { "team-a": 2, "team-b": tie ? 2 : 5 },
    winnerTeamId: "team-a",
    tie: false,
    ...(tie ? { decidedBy: "first-answer" } : {}),
  });

const revealed = (item: object, resultJson: string, navigator: unknown = NAVIGATOR) =>
  state(
    item,
    {
      phase: "revealed",
      deadlineAt: null,
      advanceAt: at(14_000),
      submissionStatusJson: JSON.stringify({ "team-a": true, "team-b": true }),
      revealedResultJson: resultJson,
    },
    { navigator },
  );

const hueResult = JSON.stringify({
  correctValue: 210,
  sliderMode: "colour-hue",
  answers: { "team-a": 200, "team-b": 120 },
  distances: { "team-a": 10, "team-b": 90 },
  winnerTeamId: "team-a",
  tie: false,
});
const lineResult = (label: boolean) =>
  JSON.stringify({
    correctValue: 14,
    answers: { "team-a": 30, "team-b": 12 },
    distances: { "team-a": 16, "team-b": 2 },
    winnerTeamId: "team-b",
    tie: false,
    ...(label ? { answerLabel: "22 فبراير" } : {}),
  });

const voiceTurn = (listening: boolean) =>
  state(
    { ...VOICE_ITEM, media: { type: "audio", url: "http://localhost:3477/tutorial-media/bomb/music/missing.mp3" } },
    {
      voiceTurnTeamId: "team-a",
      ...(listening
        ? { recordOpensAt: at(5_000) }
        : { recordOpensAt: at(-2_000), deadlineAt: at(14_000) }),
    },
    { itemIndex: 2 },
  );

/** Both turns are over and the judge has not finished. */
const voiceJudging = (actor: Record<string, unknown> = {}) =>
  state(
    VOICE_ITEM,
    {
      voiceTurnTeamId: null,
      voiceVerdictPending: true,
      voiceJudgingTeamId: "team-b",
      recordOpensAt: null,
      deadlineAt: null,
      submissionStatusJson: JSON.stringify({ "team-a": true, "team-b": true }),
      ...actor,
    },
    { itemIndex: 2 },
  );

const voiceRevealed = (result: object, actor: Record<string, unknown> = {}) => {
  const runtime = revealed(VOICE_ITEM, JSON.stringify(result));
  return {
    ...runtime,
    modeState: { ...runtime.modeState, currentItemIndex: 2, ...actor },
  };
};

/** A take the judge could not score: nobody's item. */
const VOICE_UNJUDGED = {
  itemIndex: 2,
  correctValue: 100,
  sliderMode: "voice-mimic",
  answers: { "team-a": null, "team-b": null },
  distances: { "team-a": null, "team-b": null },
  winnerTeamId: null,
  tie: false,
  noScoreReason: "voice-unjudged",
  voiceClips: { "team-a": "clip-a", "team-b": "clip-b" },
  voiceComments: { "team-a": null, "team-b": null },
};

/** The staged reveal's plan, in seconds after it opened. */
const VOICE_STAGES = [
  { stage: "original", from: 0 },
  { stage: "take", teamId: "team-a", from: 5 },
  { stage: "score", teamId: "team-a", from: 9 },
  { stage: "take", teamId: "team-b", from: 14 },
  { stage: "score", teamId: "team-b", from: 18 },
  { stage: "winner", from: 23 },
];
/** «تقليد الصوت» as it stands half a second into one of its stages (0–5). */
const voiceStage = (
  index: number,
  result: object = {
    ...items[2],
    voiceClips: { "team-a": "clip-a", "team-b": "clip-b" },
  },
  actor: Record<string, unknown> = {},
) => {
  const runtime = voiceRevealed(result, actor);
  const now = VOICE_STAGES[index]!.from + 0.6;
  return {
    ...runtime,
    modeState: {
      ...runtime.modeState,
      currentItemJson: JSON.stringify({
        ...VOICE_ITEM,
        media: { type: "audio", url: "http://localhost:3477/voice/original.wav" },
      }),
      voiceRevealJson: JSON.stringify(
        VOICE_STAGES.map(({ from, ...step }) => ({
          ...step,
          at: at((from - now) * 1000),
        })),
      ),
    },
  } as BenchRuntime;
};
const VOICE_STAGE_NAMES = ["original", "take-1", "score-1", "take-2", "score-2", "winner"];

export const closest: MechanicBenchFixture = {
  modeKey: "closest",
  challengeKey: "closest",
  challengeName: "مين أقرب",
  requiresPhones: true,
  challenge: {
    number: state(NUMBER_ITEM, {
      submissionStatusJson: JSON.stringify({ "team-a": true, "team-b": false }),
    }),
    "number-picture": state(NUMBER_PICTURE_ITEM, {}),
    "crowd-show": state(CROWD_ITEM, { mediaHiddenAt: at(4_000) }),
    crowd: state(CROWD_ITEM, { mediaHiddenAt: at(-2_000) }),
    "crowd-reveal": revealed(CROWD_ITEM, numberReveal(false)),
    card: state({ ...CARD_ITEM, revealMedia: undefined }, {}),
    "card-reveal": revealed(CARD_ITEM, cardResult),
    "number-refs": state(NUMBER_REFS_ITEM, {}),
    "scream-heard": state(SCREAM_ITEM, { clockShownAt: at(20_000), deadlineAt: at(50_000) }),
    "scream-clock": state(SCREAM_ITEM, { clockShownAt: at(-5_000), deadlineAt: at(25_000) }),
    "number-reveal": revealed(NUMBER_ITEM, numberReveal(false)),
    "number-tie": revealed(NUMBER_ITEM, numberReveal(true)),
    // The colour on screen, then grey once its moment passes.
    "hue-show": state(HUE_ITEM, { mediaGreyAt: at(3_000) }),
    hue: state(HUE_ITEM, {
      mediaGreyAt: at(-3_000),
      submissionStatusJson: JSON.stringify({ "team-a": false, "team-b": true }),
    }),
    "hue-reveal": revealed(HUE_ITEM, hueResult),
    line: state(LINE_ITEM, {}),
    "line-reveal": revealed(LINE_ITEM, lineResult(true), NAV_PLAYER),
    // A place whose author gave no name: nothing under the track.
    "line-reveal-nolabel": revealed(LINE_ITEM, lineResult(false)),
    "voice-hear": voiceTurn(true),
    "voice-turn": voiceTurn(false),
    "voice-judging": voiceJudging(),
    "voice-unjudged": voiceRevealed(VOICE_UNJUDGED),
    // The staged reveal: `voice-stage-original|take-1|score-1|take-2|score-2|winner`.
    ...Object.fromEntries(
      VOICE_STAGE_NAMES.map((name, index) => [
        `voice-stage-${name}`,
        voiceStage(index),
      ]),
    ),
    "voice-stage-unjudged": voiceStage(4, VOICE_UNJUDGED),
    // The ends of the scale, and two equal scores: nobody's stand is gold.
    "voice-stage-ends": voiceStage(5, {
      ...items[2],
      answers: { "team-a": 100, "team-b": 0 },
      voiceClips: { "team-a": "clip-a", "team-b": null },
    }),
    "voice-stage-equal": voiceStage(5, {
      ...items[2],
      answers: { "team-a": 70, "team-b": 70 },
      winnerTeamId: null,
      tie: true,
      voiceClips: { "team-a": "clip-a", "team-b": "clip-b" },
    }),
    "count-before": state(NUMBER_ITEM, { visibleFrom: at(3_250) }, { itemIndex: 0 }),
    count: state(NUMBER_ITEM, { visibleFrom: at(1_700) }, { itemIndex: 0 }),
    // Question 2 with a running clock; one team has locked its estimate.
    question: {
      status: "round-active",
      scope: { name: "كأس العالم" },
      modeState: {
        ...base,
        currentItemJson: JSON.stringify(ITEM),
        submissionStatusJson: JSON.stringify({ "team-a": true, "team-b": false }),
        phase: "answering",
        deadlineAt: "2026-12-15T18:00:25.000Z",
      },
      activeRound: round,
    },
    // The same question revealed: both estimates against the true value.
    reveal: {
      status: "round-active",
      scope: { name: "كأس العالم" },
      modeState: {
        ...base,
        currentItemJson: JSON.stringify(ITEM),
        submissionStatusJson: JSON.stringify({ "team-a": true, "team-b": true }),
        phase: "revealed",
        revealedResultJson: JSON.stringify(items[1]),
      },
      activeRound: round,
    },
    // «تقليد الصوت» revealed, with both judge comments — the longest text.
    "voice-reveal": {
      status: "round-active",
      scope: { name: "كأس العالم" },
      modeState: {
        ...base,
        currentItemIndex: 2,
        currentItemJson: JSON.stringify(VOICE_ITEM),
        submissionStatusJson: JSON.stringify({ "team-a": true, "team-b": true }),
        phase: "revealed",
        revealedResultJson: JSON.stringify(items[2]),
      },
      activeRound: round,
    },
  },
  phone: {
    number: {
      participantId: "p-a1",
      runtime: state(NUMBER_ITEM, { isAssignedActor: true, actorTeamId: "team-a" }, { availableActions: ["mode:submit-estimate"] }),
    },
    hue: {
      participantId: "p-a1",
      runtime: state(HUE_ITEM, { mediaGreyAt: at(-3_000), isAssignedActor: true, actorTeamId: "team-a" }, { availableActions: ["mode:submit-estimate"] }),
    },
    "hue-paint": {
      participantId: "p-a1",
      runtime: state(HUE_PAINT_ITEM, { mediaGreyAt: at(-3_000), isAssignedActor: true, actorTeamId: "team-a" }, { availableActions: ["mode:submit-estimate"] }),
    },
    line: {
      participantId: "p-a1",
      runtime: state(LINE_ITEM, { isAssignedActor: true, actorTeamId: "team-a" }, { availableActions: ["mode:submit-estimate"] }),
    },
    // Sarah watches Mohammed place the pointer.
    watching: {
      participantId: "p-a2",
      runtime: state(NUMBER_ITEM, { isAssignedActor: false, actorTeamId: "team-a" }, { availableActions: ["mode:submit-estimate"] }),
    },
    locked: {
      participantId: "p-a1",
      runtime: state(NUMBER_ITEM, {
        isAssignedActor: true,
        actorTeamId: "team-a",
        ownSubmittedValue: 21,
        submissionStatusJson: JSON.stringify({ "team-a": true, "team-b": false }),
      }),
    },
    voice: {
      participantId: "p-a1",
      runtime: (() => {
        const turn = voiceTurn(false);
        return {
          ...turn,
          availableActions: ["mode:submit-voice-mimic"],
          modeState: { ...turn.modeState, isAssignedActor: true, actorTeamId: "team-a" },
        } as BenchRuntime;
      })(),
    },
    // The clip plays first: the microphone opens after it.
    "voice-hear": {
      participantId: "p-a1",
      runtime: (() => {
        const turn = voiceTurn(true);
        return {
          ...turn,
          availableActions: ["mode:submit-voice-mimic"],
          modeState: { ...turn.modeState, isAssignedActor: true, actorTeamId: "team-a" },
        } as BenchRuntime;
      })(),
    },
    // A phone that only waits: the other team's (next to record), a teammate's.
    "voice-wait": {
      participantId: "p-b2",
      runtime: (() => {
        const turn = voiceTurn(false);
        return {
          ...turn,
          modeState: { ...turn.modeState, isAssignedActor: true, actorTeamId: "team-b" },
        } as BenchRuntime;
      })(),
    },
    "voice-wait-hear": {
      participantId: "p-a2",
      runtime: (() => {
        const turn = voiceTurn(true);
        return {
          ...turn,
          modeState: { ...turn.modeState, isAssignedActor: false, actorTeamId: "team-a" },
        } as BenchRuntime;
      })(),
    },
    // The first team's take is in; the other team records.
    "voice-sent": {
      participantId: "p-a1",
      runtime: (() => {
        const turn = voiceTurn(false);
        return {
          ...turn,
          modeState: {
            ...turn.modeState,
            voiceTurnTeamId: "team-b",
            submissionStatusJson: JSON.stringify({ "team-a": true, "team-b": false }),
            isAssignedActor: true,
            actorTeamId: "team-a",
          },
        } as BenchRuntime;
      })(),
    },
    "voice-judging": {
      participantId: "p-a1",
      runtime: voiceJudging({ isAssignedActor: true, actorTeamId: "team-a" }),
    },
    "voice-unjudged": {
      participantId: "p-a1",
      runtime: voiceRevealed(VOICE_UNJUDGED, { actorTeamId: "team-a" }),
    },
    ...Object.fromEntries(
      VOICE_STAGE_NAMES.flatMap((name, index) => {
        const runtime = voiceStage(index, undefined, { actorTeamId: "team-a" });
        return [
          [`voice-stage-${name}`, { participantId: "p-a2", runtime }],
          [
            `voice-stage-${name}-navigator`,
            {
              participantId: "p-a1",
              runtime: {
                ...runtime,
                availableActions: ["mode:advance-closest-item"],
              } as BenchRuntime,
            },
          ],
        ];
      }),
    ),
    // The navigator's phone: the way on is his to press.
    "card-reveal": {
      participantId: "p-a1",
      runtime: {
        ...revealed(CARD_ITEM, cardResult),
        modeState: {
          ...revealed(CARD_ITEM, cardResult).modeState,
          actorTeamId: "team-a",
          ownSubmittedValue: 92,
        },
      },
    },
    "reveal-navigator": {
      participantId: "p-a1",
      runtime: {
        ...revealed(NUMBER_ITEM, numberReveal(false)),
        availableActions: ["mode:advance-closest-item"],
        modeState: {
          ...revealed(NUMBER_ITEM, numberReveal(false)).modeState,
          actorTeamId: "team-a",
        },
      } as BenchRuntime,
    },
    // Everyone else: «قائد … ينقلنا…».
    "reveal-other": {
      participantId: "p-b1",
      runtime: {
        ...revealed(NUMBER_ITEM, numberReveal(false)),
        modeState: {
          ...revealed(NUMBER_ITEM, numberReveal(false)).modeState,
          actorTeamId: "team-b",
        },
      } as BenchRuntime,
    },
    count: { participantId: "p-a1", runtime: state(NUMBER_ITEM, { visibleFrom: at(1_700) }, { itemIndex: 0 }) },
  },
  result: {
    winnerTeamId: "team-a",
    details: {
      items,
      mechanicTotals: { "team-a": 2, "team-b": 1 },
    },
  },
  resultVariants: {
    tie: {
      winnerTeamId: null,
      tie: true,
      details: {
        items: [
          { itemIndex: 0, correctValue: 2010, answers: { "team-a": 2008, "team-b": 2014 }, distances: { "team-a": 2, "team-b": 4 }, winnerTeamId: "team-a", tie: false },
          { itemIndex: 1, correctValue: 120, answers: { "team-a": 90, "team-b": 118 }, distances: { "team-a": 30, "team-b": 2 }, winnerTeamId: "team-b", tie: false },
          { itemIndex: 2, correctValue: 45, answers: { "team-a": null, "team-b": null }, distances: { "team-a": null, "team-b": null }, winnerTeamId: null, tie: true },
        ],
        mechanicTotals: { "team-a": 1, "team-b": 1 },
      },
    },
    hue: {
      winnerTeamId: "team-b",
      details: {
        items: [
          { itemIndex: 0, sliderMode: "colour-hue", correctValue: 210, answers: { "team-a": 190, "team-b": 208 }, distances: { "team-a": 20, "team-b": 2 }, winnerTeamId: "team-b", tie: false },
          { itemIndex: 1, sliderMode: "colour-hue", correctValue: 20, answers: { "team-a": 24, "team-b": 60 }, distances: { "team-a": 4, "team-b": 40 }, winnerTeamId: "team-a", tie: false },
          { itemIndex: 2, sliderMode: "colour-hue", correctValue: 120, answers: { "team-a": 100, "team-b": 140 }, distances: { "team-a": 20, "team-b": 20 }, winnerTeamId: "team-b", tie: false, decidedBy: "first-answer" },
        ],
        mechanicTotals: { "team-a": 1, "team-b": 2 },
      },
    },
    voice: {
      winnerTeamId: "team-a",
      details: {
        items: [
          { itemIndex: 0, sliderMode: "voice-mimic", correctValue: 100, answers: { "team-a": 84, "team-b": 71 }, distances: { "team-a": 16, "team-b": 29 }, winnerTeamId: "team-a", tie: false, voiceComments: { "team-a": "النبرة قريبة جدًا، بس استعجلتوا في آخر كلمة", "team-b": "الكلمات صحيحة، والنبرة هادية أكثر من المقطع" } },
          { itemIndex: 1, sliderMode: "voice-mimic", correctValue: 100, answers: { "team-a": 62, "team-b": 66 }, distances: { "team-a": 38, "team-b": 34 }, winnerTeamId: "team-b", tie: false, voiceComments: { "team-a": "ضحكتوا في النص وراحت النبرة", "team-b": "حماس زين وسرعة مضبوطة" } },
          { itemIndex: 2, sliderMode: "voice-mimic", correctValue: 100, answers: { "team-a": 90, "team-b": 40 }, distances: { "team-a": 10, "team-b": 60 }, winnerTeamId: "team-a", tie: false, voiceComments: { "team-a": "نسخة طبق الأصل", "team-b": "ما لحقتوا على نص الجملة" } },
        ],
        mechanicTotals: { "team-a": 2, "team-b": 1 },
      },
    },
  },
};
