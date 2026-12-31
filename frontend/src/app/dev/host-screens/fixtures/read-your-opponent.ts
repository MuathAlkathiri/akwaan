import type { GameplayRuntimeSnapshot } from "@/features/live-game-session/model";
import type { MechanicBenchFixture, PhoneBenchState } from "./types";

type ActiveRound = NonNullable<GameplayRuntimeSnapshot["activeRound"]>;

/** The bench's frozen instant (see `../bench.tsx`). */
const NOW = Date.parse("2026-12-15T18:00:00.000Z");
const at = (offsetMs: number) => new Date(NOW + offsetMs).toISOString();

/** Illustrative only — layout review, not verified content. */
const TEXT_ITEM = {
  id: "ryo-item-1",
  prompt: "مين سجّل هدف الفوز في نهائي كأس العالم 2010؟",
  answerMode: "multiple_choice",
  options: [
    { id: "o1", label: "إنييستا" },
    { id: "o2", label: "تشافي" },
    { id: "o3", label: "فيا" },
    { id: "o4", label: "توريس" },
  ],
};

const LONG_ITEM = {
  id: "ryo-item-2",
  prompt:
    "في نهائي كأس العالم 2022 بين الأرجنتين وفرنسا، كم هدفاً سجّل كيليان مبابي خلال الوقت الأصلي والإضافي معاً قبل ركلات الترجيح؟",
  answerMode: "multiple_choice",
  options: [
    { id: "o1", label: "هدف واحد" },
    { id: "o2", label: "هدفان" },
    { id: "o3", label: "ثلاثة أهداف" },
    { id: "o4", label: "أربعة أهداف" },
  ],
};

/** A drawn stand-in picture, so the bench needs no media server. */
const PICTURE = `data:image/svg+xml;utf8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 640 400"><rect width="640" height="400" fill="#DAF1FF"/><circle cx="470" cy="120" r="60" fill="#FFD27A"/><path d="M0 330 L170 170 L300 290 L420 200 L640 360 L640 400 L0 400 Z" fill="#5FD6A0"/><text x="40" y="70" font-size="40" font-family="sans-serif" fill="#1B173B">bench picture</text></svg>',
)}`;

const IMAGE_ITEM = {
  id: "ryo-item-img",
  prompt: "وين التُقطت هذي الصورة؟",
  answerMode: "multiple_choice",
  media: { type: "image", url: PICTURE, altText: "صورة السؤال" },
  options: [
    { id: "o1", label: "سويسرا" },
    { id: "o2", label: "النرويج" },
    { id: "o3", label: "كندا" },
    { id: "o4", label: "نيوزيلندا" },
  ],
};

const AUDIO_ITEM = {
  id: "ryo-item-audio",
  prompt: "مين صاحب هذا الصوت؟",
  answerMode: "multiple_choice",
  media: { type: "audio", url: "https://bench-media.test/clip.mp3" },
  options: [
    { id: "o1", label: "محمد عبده" },
    { id: "o2", label: "عبادي الجوهر" },
    { id: "o3", label: "راشد الماجد" },
    { id: "o4", label: "ماجد المهندس" },
  ],
};

/** A question that opens with an 8-second clip. */
const VIDEO_ITEM = {
  id: "ryo-item-video",
  prompt: "وش اسم هذا الترند؟",
  answerMode: "multiple_choice",
  media: {
    type: "video",
    url: "https://bench-media.test/clip.mp4",
    durationMs: 8_000,
  },
  options: [
    { id: "o1", label: "تحدي الثلج" },
    { id: "o2", label: "تحدي المانيكان" },
    { id: "o3", label: "رقصة الكرسي" },
    { id: "o4", label: "قلب القارورة" },
  ],
};
/** 3 s into the clip: 8 s of it and the server's 0.8 s after it, less 3. */
const MID_CLIP = { visibleFrom: at(5_800), secondsLeft: 65.8 };

/** Long mixed Arabic/English options, the kind that once got cut short. */
const LONG_OPTIONS_AUDIO = {
  ...AUDIO_ITEM,
  id: "ryo-item-audio-long",
  prompt: "وش السلاح اللي تسمع صوته؟",
  options: [
    { id: "o1", label: "فأس ليفياثان (Leviathan Axe)" },
    { id: "o2", label: "شفرات الفوضى (Blades of Chaos)" },
    { id: "o3", label: "رمح دراوبنير (Draupnir Spear)" },
    { id: "o4", label: "درع الحارس (Guardian Shield)" },
  ],
};

interface RoundOptions {
  item?: Record<string, unknown>;
  phase?: string;
  /** Seconds left on the answer window. */
  secondsLeft?: number;
  /** When the question opened, if not 60 s before its deadline. */
  visibleFrom?: string;
  submissions?: Array<"answer" | "decision">;
  outcome?: Record<string, unknown>;
  /** Who is asking: the prompt is projected per actor. */
  actor?: {
    role: "answering" | "opposing" | "spectator";
    assigned: boolean;
  };
  itemIndex?: number;
}

function round({
  item = TEXT_ITEM,
  phase = "collecting",
  secondsLeft = 18,
  visibleFrom,
  submissions = [],
  outcome,
  actor = { role: "spectator", assigned: false },
  itemIndex = 1,
}: RoundOptions): ActiveRound {
  const deadline = NOW + secondsLeft * 1000;
  return {
    id: "round-ryo",
    sequence: 1,
    status: "active",
    modeState: {
      phase: outcome ? "resolved" : phase,
      itemIndex,
      answeringTeamId: "team-a",
      opposingTeamId: "team-b",
    },
    transitionRevision: 3,
    createdAt: at(-60_000),
    startedAt: at(-60_000),
    interaction: {
      id: `interaction-ryo-${itemIndex}`,
      revision: 3,
      status: outcome ? "resolved" : "open",
      prompt: {
        id: `prompt-ryo-${itemIndex}`,
        type: "ryo.item",
        schemaVersion: 1,
        payload: {
          itemJson: JSON.stringify(item),
          actorRole: actor.role,
          isAssignedActor: actor.assigned,
          answererParticipantId: "p-a2",
          deciderParticipantId: "p-b1",
        },
        visibleFrom: visibleFrom ?? new Date(deadline - 60_000).toISOString(),
        deadlineAt: new Date(deadline).toISOString(),
        metadata: {},
      },
      submissions: submissions.map((kind, index) => ({
        id: `s-${index}`,
        status: "accepted",
        payload: { kind },
        receivedAt: at(-4_000),
      })),
      ...(outcome
        ? {
            outcome: {
              type: "ryo.outcome",
              schemaVersion: 1,
              payload: outcome,
              completionReason: "all-submitted",
            },
          }
        : {}),
    },
  } as unknown as ActiveRound;
}

/** Item 2 resolved: a guess, wrong, and the reader caught it: +1 to B. */
const OUTCOME_WRONG = {
  correct: false,
  selectedAnswer: "هدفان",
  correctAnswer: "ثلاثة أهداف",
  decision: "trust",
  secret: "guess",
  resolvedAt: at(-6_000),
  answererParticipantId: "p-a2",
  deciderParticipantId: "p-b1",
  answerSubmitted: true,
  decisionSubmitted: true,
  readMatchedOutcome: true,
  itemIndex: 1,
  answeringTeamId: "team-a",
  opposingTeamId: "team-b",
  answeringTeamPoints: 0,
  opposingTeamPoints: 1,
  pointsByTeamJson: JSON.stringify({ "team-a": 0, "team-b": 1 }),
};

/** «الدخيل»: what each clip was, sent with the result. */
const COVERS_ITEM = {
  ...AUDIO_ITEM,
  prompt: "أي أغنية أصلها لفنان ثاني؟",
  options: ["الأول", "الثاني", "الثالث", "الرابع"].map((place, index) => ({
    id: `o${index + 1}`,
    label: `المقطع ${place}`,
  })),
};
const OUTCOME_COVERS = {
  ...OUTCOME_WRONG,
  selectedAnswer: "المقطع الأول",
  correctAnswer: "المقطع الثالث",
  revealNotesJson: JSON.stringify([
    "المقطع الأول: أبرك الساعات — رابح صقر",
    "المقطع الثاني: خلاص — رابح صقر",
    "المقطع الثالث: انتحل شخصيتك — عبدالمجيد عبدالله",
    "المقطع الرابع: فاقد شعور — رابح صقر",
  ]),
};

/** Right and known, while the reader said «لا»: +1 to A, nothing to B. */
const OUTCOME_RIGHT = {
  correct: true,
  selectedAnswer: "إنييستا",
  correctAnswer: "إنييستا",
  decision: "trust",
  secret: "know",
  resolvedAt: at(-6_000),
  answererParticipantId: "p-a2",
  deciderParticipantId: "p-b1",
  answerSubmitted: true,
  decisionSubmitted: true,
  readMatchedOutcome: false,
  itemIndex: 1,
  answeringTeamId: "team-a",
  opposingTeamId: "team-b",
  answeringTeamPoints: 1,
  opposingTeamPoints: 0,
  pointsByTeamJson: JSON.stringify({ "team-a": 1, "team-b": 0 }),
};

/** The server's record of who took a question's one point. */
const paid = (side: "answerer" | "reader") => ({
  readMatchedOutcome: side === "reader",
  answeringTeamPoints: side === "answerer" ? 1 : 0,
  opposingTeamPoints: side === "reader" ? 1 : 0,
  pointsByTeamJson: JSON.stringify({
    "team-a": side === "answerer" ? 1 : 0,
    "team-b": side === "reader" ? 1 : 0,
  }),
});

/** Wrong, and the reader said «إيه»: the point is the answering team's. */
const OUTCOME_FOOLED = {
  ...OUTCOME_WRONG,
  decision: "steal",
  ...paid("answerer"),
};

/** Right, and the reader said «إيه»: the point is the reader's alone. */
const OUTCOME_RIGHT_READ = {
  ...OUTCOME_RIGHT,
  decision: "steal",
  ...paid("reader"),
};

/** Time ran out on the answer; the reader had said «إيه». */
const OUTCOME_NO_ANSWER = {
  ...OUTCOME_WRONG,
  selectedAnswer: null,
  secret: null,
  decision: "steal",
  answerSubmitted: false,
  ...paid("reader"),
};

/** A wrong answer nobody read in time. */
const OUTCOME_NO_READ = {
  ...OUTCOME_WRONG,
  decision: null,
  decisionSubmitted: false,
  ...paid("answerer"),
};

/** A match finished under the old rule: no secret, no instant, and a −1. */
const OUTCOME_OLD = {
  ...OUTCOME_RIGHT,
  secret: undefined,
  resolvedAt: undefined,
  opposingTeamPoints: -1,
  pointsByTeamJson: JSON.stringify({ "team-a": 1, "team-b": -1 }),
};

/** Long labels, each on its own line even on the shortest phone. */
const LONG_TEXT_ITEM = {
  ...LONG_ITEM,
  id: "ryo-item-long-text",
  options: LONG_OPTIONS_AUDIO.options,
};

const NAVIGATOR = { teamId: "team-a", participantId: "p-a1", isCaptain: true };

const held = (
  outcome: Record<string, unknown>,
  item: Record<string, unknown>,
  extra: Partial<GameplayRuntimeSnapshot> = {},
  actor?: RoundOptions["actor"],
) => ({
  status: "round-active" as const,
  scope: { name: "كأس العالم" },
  modeState: {
    phase: "between_items",
    currentItemIndex: Number(outcome.itemIndex ?? 1) + 1,
    revealEndsAt: at(14_000),
  },
  ryoNavigator: NAVIGATOR,
  currentContentItemId: "bench-item",
  availableActions: ["mode:advance-ryo-item"],
  activeRound: round({
    item,
    outcome,
    itemIndex: Number(outcome.itemIndex ?? 1),
    ...(actor ? { actor } : {}),
  }),
  ...extra,
});

const live = (options: RoundOptions, extra: Partial<GameplayRuntimeSnapshot> = {}) => ({
  status: "round-active" as const,
  scope: { name: "كأس العالم" },
  modeState: {
    phase: "collecting",
    currentItemIndex: options.itemIndex ?? 1,
  },
  activeRound: round(options),
  ...extra,
});

/** The confrontation, 5.4 seconds left of the server's eight. */
const confront = (
  read: "steal" | "trust",
  actor?: RoundOptions["actor"],
  extra: Partial<GameplayRuntimeSnapshot> = {},
) => ({
  ...live({
    submissions: ["answer", "decision"],
    ...(actor ? { actor } : {}),
  }),
  modeState: {
    phase: "confronting",
    currentItemIndex: 1,
    confrontationEndsAt: at(5_400),
    confrontationRead: read,
    confrontationReadChanged: false,
  },
  ...extra,
});

const answering = { role: "answering", assigned: true } as const;
const opposing = { role: "opposing", assigned: true } as const;
const canSubmit = { availableActions: ["submission:create"] };

/** The phones, each as one player sees it. */
const phone: Record<string, PhoneBenchState> = {
  // «3، 2، 1» — 1.35 s into the count.
  count: {
    participantId: "p-a2",
    runtime: live(
      {
        itemIndex: 0,
        visibleFrom: at(1_300),
        secondsLeft: 61.3,
        actor: { role: "answering", assigned: true },
      },
      { availableActions: ["submission:create"] },
    ),
  },
  clip: {
    participantId: "p-a2",
    runtime: live(
      {
        item: { ...VIDEO_ITEM, media: { type: "video", durationMs: 8_000 } },
        ...MID_CLIP,
        actor: { role: "answering", assigned: true },
      },
      { availableActions: ["submission:create"] },
    ),
  },
  "choose-long-options": {
    participantId: "p-a2",
    runtime: live(
      { item: LONG_OPTIONS_AUDIO, actor: { role: "answering", assigned: true } },
      { availableActions: ["submission:create"] },
    ),
  },
  choose: {
    participantId: "p-a2",
    runtime: live(
      { actor: { role: "answering", assigned: true } },
      { availableActions: ["submission:create"] },
    ),
  },
  "choose-long": {
    participantId: "p-a2",
    runtime: live(
      { item: LONG_ITEM, actor: { role: "answering", assigned: true } },
      { availableActions: ["submission:create"] },
    ),
  },
  "choose-long-text": {
    participantId: "p-a2",
    runtime: live({ item: LONG_TEXT_ITEM, actor: answering }, canSubmit),
  },
  "choose-picked": {
    participantId: "p-a2",
    runtime: live(
      { item: LONG_TEXT_ITEM, actor: answering },
      {
        ...canSubmit,
        ryoOwnChoice: { role: "answering", optionId: "o2", answerSent: false },
      },
    ),
  },
  "read-picked": {
    participantId: "p-b1",
    runtime: live(
      { submissions: ["decision"], actor: opposing },
      { ryoOwnChoice: { role: "deciding", decision: "trust" } },
    ),
  },
  "read-audio": {
    participantId: "p-b1",
    runtime: live(
      { item: AUDIO_ITEM, actor: opposing },
      { availableActions: ["submission:create", "mode:replay-ryo-clip"] },
    ),
  },
  "read-teammate": {
    participantId: "p-b2",
    runtime: live({ actor: { role: "opposing", assigned: false } }),
  },
  confront: { participantId: "p-b1", runtime: confront("trust", opposing) },
  "confront-yes": { participantId: "p-b1", runtime: confront("steal", opposing) },
  "confront-teammate": {
    participantId: "p-b2",
    runtime: confront("trust", { role: "opposing", assigned: false }),
  },
  "act-teammate": {
    participantId: "p-a1",
    runtime: confront("trust", { role: "answering", assigned: false }),
  },
  "reveal-wait": {
    participantId: "p-a2",
    runtime: held(
      { ...OUTCOME_RIGHT, resolvedAt: at(-1_000) },
      TEXT_ITEM,
      {},
      answering,
    ),
  },
  "after-answerer": {
    participantId: "p-a2",
    runtime: held(OUTCOME_WRONG, LONG_ITEM, {}, answering),
  },
  read: {
    participantId: "p-b1",
    runtime: live(
      { actor: { role: "opposing", assigned: true } },
      { availableActions: ["submission:create"] },
    ),
  },
  locked: {
    participantId: "p-a2",
    runtime: live(
      { submissions: ["answer"], actor: answering },
      {
        ryoOwnChoice: {
          role: "answering",
          optionId: "o1",
          secret: "know",
          answerSent: true,
        },
      },
    ),
  },
  urgent: {
    participantId: "p-b1",
    runtime: live(
      { secondsLeft: 6, actor: { role: "opposing", assigned: true } },
      { availableActions: ["submission:create"] },
    ),
  },
  teammate: {
    participantId: "p-a1",
    runtime: live(
      { actor: { role: "answering", assigned: false } },
      { availableActions: ["submission:create"] },
    ),
  },
  // The navigator: team A's captain, after a right answer.
  "after-right": {
    participantId: "p-a1",
    runtime: held(OUTCOME_RIGHT, TEXT_ITEM, {}, {
      role: "answering",
      assigned: false,
    }),
  },
  // The answering team, wrong, while the other team called it.
  "after-read-against": {
    participantId: "p-a1",
    runtime: held(OUTCOME_WRONG, TEXT_ITEM, { availableActions: [] }, {
      role: "answering",
      assigned: false,
    }),
  },
  // The reading team, after calling a wrong answer.
  "after-read-right": {
    participantId: "p-b1",
    runtime: held(OUTCOME_WRONG, TEXT_ITEM, { availableActions: [] }, {
      role: "opposing",
      assigned: true,
    }),
  },
  // Each other ending, on the phone that answered and the phone that read.
  ...Object.fromEntries(
    (
      [
        ["fooled", OUTCOME_FOOLED],
        ["right-read", OUTCOME_RIGHT_READ],
        ["no-answer", OUTCOME_NO_ANSWER],
        ["no-read", OUTCOME_NO_READ],
      ] as const
    ).flatMap(([name, outcome]) => [
      [
        `after-${name}-answerer`,
        {
          participantId: "p-a2",
          runtime: held(outcome, TEXT_ITEM, { availableActions: [] }, {
            role: "answering",
            assigned: true,
          }),
        },
      ],
      [
        `after-${name}-reader`,
        {
          participantId: "p-b1",
          runtime: held(outcome, TEXT_ITEM, { availableActions: [] }, {
            role: "opposing",
            assigned: true,
          }),
        },
      ],
    ]),
  ),
  // The reading team, after doubting a team that knew it.
  "after-wrong": {
    participantId: "p-b1",
    runtime: held(OUTCOME_RIGHT, TEXT_ITEM, { availableActions: [] }, {
      role: "opposing",
      assigned: true,
    }),
  },
};

export const readYourOpponent: MechanicBenchFixture = {
  modeKey: "read-your-opponent",
  challengeKey: "read-your-opponent",
  challengeName: "اقرأ خصمك",
  requiresPhones: true,
  challenge: {
    // Question 2 with a running window; the answering side has locked.
    question: live({ item: LONG_ITEM, submissions: ["answer"] }),
    // A short question, both teams still choosing.
    "question-short": live({}),
    // The first question's count, 1.35 s in.
    count: live({ itemIndex: 0, visibleFrom: at(1_300), secondsLeft: 61.3 }),
    "question-image": live({ item: IMAGE_ITEM, submissions: ["decision"] }),
    "question-audio": live({ item: AUDIO_ITEM }),
    clip: live({ item: VIDEO_ITEM, ...MID_CLIP }),
    "question-video": live(
      { item: VIDEO_ITEM, secondsLeft: 55 },
      { availableActions: ["mode:request-ryo-replay"] },
    ),
    "question-audio-long": live({ item: LONG_OPTIONS_AUDIO }),
    urgent: live({ secondsLeft: 6, submissions: ["answer"] }),
    confront: confront("trust"),
    "confront-yes": confront("steal"),
    "reveal-call": held({ ...OUTCOME_WRONG, resolvedAt: at(-1_500) }, LONG_ITEM),
    "reveal-answer": held({ ...OUTCOME_WRONG, resolvedAt: at(-3_000) }, LONG_ITEM),
    "reveal-secret": held({ ...OUTCOME_WRONG, resolvedAt: at(-4_300) }, LONG_ITEM),
    "after-old": held(OUTCOME_OLD, TEXT_ITEM),
    // The held reveal after question 2: the host may move the room on.
    reveal: held(OUTCOME_WRONG, LONG_ITEM),
    "reveal-covers": held(OUTCOME_COVERS, COVERS_ITEM),
    "reveal-covers-call": held(
      { ...OUTCOME_COVERS, resolvedAt: at(-1_500) },
      COVERS_ITEM,
    ),
    "after-right": held(OUTCOME_RIGHT, TEXT_ITEM, { ryoNavigator: { teamId: "team-a", participantId: "p-a2", isCaptain: false } }),
    "after-fooled": held(OUTCOME_FOOLED, LONG_ITEM),
    "after-right-read": held(OUTCOME_RIGHT_READ, TEXT_ITEM),
    "after-no-answer": held(OUTCOME_NO_ANSWER, LONG_ITEM),
    "after-no-read": held(OUTCOME_NO_READ, LONG_ITEM),
    "after-last": held({ ...OUTCOME_RIGHT, itemIndex: 2 }, TEXT_ITEM),
    "after-silent": held(
      {
        ...OUTCOME_WRONG,
        selectedAnswer: null,
        secret: null,
        decision: null,
        answerSubmitted: false,
        decisionSubmitted: false,
        pointsByTeamJson: JSON.stringify({ "team-a": 0, "team-b": 0 }),
      },
      LONG_ITEM,
    ),
  },
  phone,
  result: {
    winnerTeamId: "team-a",
    details: {
      itemsPlayed: 3,
      mechanicTotals: { "team-a": 2, "team-b": 1 },
      items: [
        {
          itemIndex: 0,
          prompt: "من هو الهدّاف التاريخي لمنتخب الأرجنتين؟",
          answeringTeamId: "team-b",
          answererParticipantId: "p-b2",
          // Wrong, and believed: their point.
          selectedAnswer: "دييغو مارادونا",
          correctAnswer: "ليونيل ميسي",
          correct: false,
          answerSubmitted: true,
          opposingTeamId: "team-a",
          deciderParticipantId: "p-a1",
          decision: "steal",
          decisionSubmitted: true,
          pointsByTeam: { "team-a": 0, "team-b": 1 },
        },
        {
          itemIndex: 1,
          prompt: LONG_ITEM.prompt,
          answeringTeamId: "team-a",
          answererParticipantId: "p-a2",
          // Nobody read it in time: the side that acted has the point.
          selectedAnswer: "ثلاثة أهداف",
          correctAnswer: "ثلاثة أهداف",
          correct: true,
          answerSubmitted: true,
          opposingTeamId: "team-b",
          deciderParticipantId: "p-b1",
          decision: null,
          decisionSubmitted: false,
          pointsByTeam: { "team-a": 1, "team-b": 0 },
        },
        {
          itemIndex: 2,
          prompt: "كم عدد المنتخبات العربية التي تأهلت إلى دور الـ16 في مونديال قطر 2022؟",
          answeringTeamId: "team-b",
          answererParticipantId: "p-b1",
          selectedAnswer: "منتخب واحد",
          correctAnswer: "منتخبين",
          correct: false,
          answerSubmitted: true,
          opposingTeamId: "team-a",
          deciderParticipantId: "p-a2",
          decision: "trust",
          decisionSubmitted: true,
          pointsByTeam: { "team-a": 1, "team-b": 0 },
        },
      ],
    },
  },
  resultVariants: {
    tie: {
      winnerTeamId: null,
      tie: true,
      details: {
        itemsPlayed: 3,
        mechanicTotals: { "team-a": 1, "team-b": 1 },
        // A tie needs a question nobody touched: the third.
        items: [0, 1, 2].map((index) => ({
          itemIndex: index,
          answeringTeamId: index % 2 === 0 ? "team-a" : "team-b",
          opposingTeamId: index % 2 === 0 ? "team-b" : "team-a",
          selectedAnswer: index === 2 ? null : "إنييستا",
          correctAnswer: "إنييستا",
          correct: index !== 2,
          answerSubmitted: index !== 2,
          decision: index === 2 ? "trust" : "steal",
          decisionSubmitted: index !== 2,
          pointsByTeam:
            index === 0
              ? { "team-a": 0, "team-b": 1 }
              : index === 1
                ? { "team-a": 1, "team-b": 0 }
                : { "team-a": 0, "team-b": 0 },
        })),
      },
    },
  },
};
