import type { BenchExtras, BenchRuntime, MechanicBenchFixture } from "./types";

/** Served by the dev server itself, so `getMediaUrl` leaves it alone. */
const MEDIA = "http://localhost:3477/tutorial-media/bomb";

const holders = (startedAt?: string) =>
  JSON.stringify({
    teams: [
      { teamId: "team-a", captainParticipantId: "p-a1", holderParticipantId: "p-a2", autoAssigned: false },
      { teamId: "team-b", captainParticipantId: "p-b1", holderParticipantId: "p-b1", autoAssigned: false },
    ],
    ...(startedAt ? { startedAt } : {}),
  });

/** Team one's captain has not chosen yet; the other team is ready. */
const choosing = JSON.stringify({
  teams: [
    { teamId: "team-a", captainParticipantId: "p-a1", holderParticipantId: null, autoAssigned: false },
    { teamId: "team-b", captainParticipantId: null, holderParticipantId: "p-b1", autoAssigned: true },
  ],
});
const settingUp = (holderSetupJson: string) => ({
  status: "round-active" as const,
  modeState: {
    awaitingPresentation: true,
    phase: "holder-setup",
    holderSetupJson,
  },
});

/** The bench's instant, as `bench.tsx` sets it. */
const NOW_MS = Date.parse("2026-12-15T18:00:00.000Z");
const at = (offsetMs: number) => new Date(NOW_MS + offsetMs).toISOString();

const STADIUM = "وش اسم هذا الملعب اللي يلعب عليه ليفربول مبارياته على أرضه؟";

/** A round with the bomb on `team-a`'s holder. */
function presenting(
  prompt: string,
  itemIndex: number,
  imageUrl = "",
  altText = "",
) {
  return {
    status: "round-active" as const,
    scope: { name: "أساطير الكرة" },
    modeState: {
      phase: "ready",
      questionIndex: itemIndex,
      questionCount: 12,
      holderSetupJson: holders("2026-12-15T17:59:00.000Z"),
    },
    activeTeamId: "team-a",
    prompt,
    currentItem: {
      id: `bomb-item-${itemIndex}`,
      index: itemIndex,
      totalItems: 12,
      media: imageUrl
        ? { type: "image" as const, url: imageUrl, altText }
        : { type: "none" as const },
    },
    activeRound: {
      id: "round-bomb",
      sequence: 1,
      status: "active" as const,
      activeTeamId: "team-a",
      activeParticipantId: "p-a2",
      transitionRevision: 1,
      createdAt: "2026-12-15T17:59:00.000Z",
      modeState: {
        phase: "presenting",
        questionId: `bomb-q-${itemIndex}`,
        prompt,
        itemIndex,
        itemCount: 12,
        mediaType: imageUrl ? "image" : "none",
        imageUrl,
        altText,
      },
    },
  };
}

const image = () =>
  presenting(STADIUM, 4, `${MEDIA}/football/anfield.jpg`, "ملعب كرة قدم");

/** The image round, with runtime and round state laid over it. */
function withState(
  extra: {
    runtime?: Record<string, unknown>;
    round?: Record<string, unknown>;
    activeTeamId?: string;
    activeParticipantId?: string;
    availableActions?: string[];
    bench?: BenchExtras;
  },
): BenchRuntime {
  const base = image();
  const activeTeamId = extra.activeTeamId ?? base.activeTeamId;
  return {
    ...base,
    activeTeamId,
    ...(extra.availableActions ? { availableActions: extra.availableActions } : {}),
    modeState: { ...base.modeState, ...extra.runtime },
    activeRound: {
      ...base.activeRound,
      activeTeamId,
      activeParticipantId: extra.activeParticipantId ?? base.activeRound.activeParticipantId,
      modeState: { ...base.activeRound.modeState, ...extra.round },
    },
    ...(extra.bench ? { bench: extra.bench } : {}),
  } as BenchRuntime;
}

/** A sound question on `team-a`; `waiting` while the clock waits for it. */
function sound(waiting = false): BenchRuntime {
  const base = presenting("الشارة من أي كرتون؟", 5);
  const audioUrl = "http://localhost:3477/tutorial-media/first-note/ala-baly-intro-15s.m4a";
  return {
    ...base,
    scope: { name: "سبيستون" },
    modeState: {
      ...base.modeState,
      ...(waiting ? { clipHold: true, itemVisibleFrom: at(5_000) } : {}),
    },
    currentItem: { ...base.currentItem, media: { type: "audio", url: audioUrl } },
    activeRound: {
      ...base.activeRound,
      modeState: { ...base.activeRound.modeState, mediaType: "audio", audioUrl },
    },
    bench: { clocks: { a: 32, b: 38, running: waiting ? null : "team-a" } },
  } as BenchRuntime;
}

/** The count: `step` 0..3 is «3».. «يلا», `before` the empty disc. */
const counting = (step: number | "before") =>
  withState({
    runtime: {
      visibleFrom: at(step === "before" ? 2_650 + 600 : 2_650 - (step * 650 + 300)),
    },
    bench: { clocks: { a: 45, b: 45, running: null } },
  });

/**
 * The answer beat: `team-b` has just closed the stadium question, whose answer
 * is in the box, and `next` is the question the runtime is already on. The
 * page's clock is stopped inside it (`bench.tsx`), so it stays.
 */
function inBeat(
  closed: ReturnType<typeof presenting>,
  outcome: "correct" | "skipped",
  correctAnswer: string,
  next: ReturnType<typeof presenting> = presenting(LONG_PROMPT, 5),
): BenchRuntime {
  const receiver = outcome === "correct" ? "team-a" : "team-b";
  const participant = receiver === "team-a" ? "p-a2" : "p-b1";
  const until = at(700);
  const { media } = closed.currentItem;
  return {
    ...next,
    activeTeamId: receiver,
    activeRound: {
      ...next.activeRound,
      activeTeamId: receiver,
      activeParticipantId: participant,
    },
    modeState: {
      ...next.modeState,
      lastOutcomeJson: JSON.stringify({
        itemIndex: closed.currentItem.index,
        teamId: "team-b",
        outcome,
        correctAnswer,
        resolvedAt: at(0),
      }),
      beatJson: JSON.stringify({
        until,
        itemIndex: closed.currentItem.index,
        teamId: "team-b",
        prompt: closed.prompt,
        mediaType: media.type,
        mediaUrl: media.type === "image" ? media.url : "",
        altText: media.type === "image" ? media.altText : "",
      }),
      itemVisibleFrom: until,
    },
    bench: { clocks: { a: 32, b: 21, running: null } },
  } as BenchRuntime;
}

/** A 4:3 question card with its words drawn on it, the full 424px tall. */
const TEXT_CARD = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 900"><rect width="1200" height="900" fill="#E9E1FB"/><g font-family="sans-serif" font-weight="700" text-anchor="middle" direction="rtl" fill="#1B173B"><text x="600" y="110" font-size="56">كمّل الجملة</text><text x="600" y="440" font-size="88">اللي ما يعرف الصقر</text><text x="600" y="820" font-size="60">وش تكملتها؟</text></g></svg>`,
)}`;

const LONG_PROMPT =
  "مين اللاعب اللي سجّل هدف الفوز في نهائي كأس العالم 2010 بين إسبانيا وهولندا في الوقت الإضافي؟";

/** `team-a`'s clock ran out on the stadium. */
const booming = withState({
  runtime: {
    lastOutcomeJson: JSON.stringify({
      itemIndex: 4,
      teamId: "team-a",
      outcome: "timeout",
      correctAnswer: "أنفيلد",
      resolvedAt: at(-400),
      boom: true,
    }),
  },
  // Contract v5: the server holds the boom on screen before the result.
  round: { phase: "boom", endedBy: "clock-expired", boomUntil: at(3_100) },
  bench: { clocks: { a: 0, b: 38, running: null } },
});

/** A card without its player, and whole once closed. Serve the two to see it. */
const CARD = "https://bench-media.test/card-asked.webp";
const card = () => presenting("مين اللاعب؟", 4, CARD);
const withWhole = (runtime: BenchRuntime): BenchRuntime => {
  const state = runtime.modeState as Record<string, unknown>;
  return {
    ...runtime,
    modeState: {
      ...state,
      lastOutcomeJson: JSON.stringify({
        ...JSON.parse(String(state.lastOutcomeJson)),
        correctAnswer: "غاريث بيل",
        revealUrl: "https://bench-media.test/card-whole.webp",
      }),
    },
  } as BenchRuntime;
};
const cardBeat = withWhole(inBeat(card(), "correct", "غاريث بيل"));

const HOLDER_ACTIONS = ["mode:submit-answer", "mode:skip"];

/** The questions the bomb stopped on, the last one on a clock that ran out. */
function bombItems(count: number, boom = true) {
  const answers = [
    "أنفيلد",
    "أندريس إنييستا",
    "15 مرة",
    "ملعب الملك فهد",
    "زين الدين زيدان",
    "البرازيل",
    "ستاد الجوهرة المشعة",
    "كريستيانو رونالدو",
  ];
  return Array.from({ length: count }, (_unused, index) => {
    const outcome =
      boom && index === count - 1 ? "timeout" : index % 6 === 4 ? "skipped" : "correct";
    const correctAnswer = answers[index % answers.length]!;
    return {
      teamId: index % 2 === 0 ? "team-a" : "team-b",
      prompt: `سؤال ${index + 1}`,
      submittedAnswer: outcome === "correct" ? correctAnswer : null,
      correctAnswer,
      outcome,
    };
  });
}

/** The bomb went off on `team-a` (or `team-b` for an even count). */
const boomResult = (count: number, winnerTeamId: string) => {
  const items = bombItems(count);
  items[count - 1]!.teamId = winnerTeamId === "team-a" ? "team-b" : "team-a";
  return {
    winnerTeamId,
    details: {
      endedBy: "clock-expired",
      remainingMsByTeam: { "team-a": 0, "team-b": 0, [winnerTeamId]: 8_200 },
      items,
    },
  };
};

const ranOut = (
  count: number,
  winnerTeamId: string | null,
  a: number,
  b: number,
) => ({
  winnerTeamId,
  tie: winnerTeamId === null,
  details: {
    endedBy: "items-completed",
    remainingMsByTeam: { "team-a": a, "team-b": b },
    items: bombItems(count, false),
  },
});

export const bomb: MechanicBenchFixture = {
  modeKey: "bomb",
  challengeKey: "bomb",
  challengeName: "القنبلة",
  requiresPhones: true,
  challenge: {
    image: image(),
    // A three-second clip, and the same while the clock waits for it.
    sound: sound(),
    "sound-wait": sound(true),
    // The last ten seconds: the bomb grows, shakes and sends out a wave.
    hurry: withState({ bench: { clocks: { a: 6, b: 38, running: "team-a" } } }),
    beat: inBeat(image(), "correct", "أنفيلد"),
    "beat-skip": inBeat(image(), "skipped", "أنفيلد"),
    "beat-card": inBeat(
      presenting("وش تكملة المثل؟", 4, TEXT_CARD),
      "correct",
      "أنفيلد",
    ),
    "beat-long": inBeat(
      presenting(LONG_PROMPT, 4, TEXT_CARD),
      "correct",
      "أسطورة زيلدا: دموع المملكة (The Legend of Zelda: Tears of the Kingdom)",
    ),
    "beat-text": inBeat(presenting(LONG_PROMPT, 4), "correct", "زين الدين زيدان"),
    card: card(),
    "beat-whole": cardBeat,
    "boom-whole": withWhole({
      ...booming,
      ...card(),
      modeState: booming.modeState,
      activeRound: {
        ...card().activeRound,
        modeState: {
          ...card().activeRound.modeState,
          phase: "boom",
          endedBy: "clock-expired",
          boomUntil: at(3_100),
        },
      },
    } as BenchRuntime),
    boom: booming,
    "count-before": counting("before"),
    count: counting(1),
    // The longest prompt the card is likely to carry, with no picture.
    "text-long": presenting(
      "مين اللاعب اللي سجّل هدف الفوز في نهائي كأس العالم 2010 بين إسبانيا وهولندا في الوقت الإضافي؟",
      9,
    ),
    // Before the start: each captain's holder pick, waiting on the host.
    "holder-setup": {
      status: "round-active",
      modeState: {
        awaitingPresentation: true,
        phase: "holder-setup",
        holderSetupJson: holders(),
      },
    },
    // The same, with one team still choosing.
    "holder-choosing": settingUp(choosing),
  },
  phone: {
    // The captain's own list of teammates.
    "holder-pick": { participantId: "p-a1", runtime: settingUp(choosing) },
    // A question with no picture, and a long one.
    "holder-text": {
      participantId: "p-a2",
      runtime: {
        ...presenting(LONG_PROMPT, 9),
        availableActions: HOLDER_ACTIONS,
      },
    },
    // Sarah holds the bomb for «أسود الشمال».
    holder: {
      participantId: "p-a2",
      runtime: withState({ availableActions: HOLDER_ACTIONS }),
    },
    "holder-sound": {
      participantId: "p-a2",
      runtime: { ...sound(), availableActions: HOLDER_ACTIONS },
    },
    "holder-sound-wait": {
      participantId: "p-a2",
      runtime: { ...sound(true), availableActions: HOLDER_ACTIONS },
    },
    "holder-hurry": {
      participantId: "p-a2",
      runtime: withState({
        availableActions: HOLDER_ACTIONS,
        bench: { clocks: { a: 6, b: 38, running: "team-a" } },
      }),
    },
    // The answer beat on the phone that answered, that skipped, and that waits.
    beat: { participantId: "p-b1", runtime: inBeat(image(), "correct", "أنفيلد") },
    "beat-skip": {
      participantId: "p-b1",
      runtime: {
        ...inBeat(image(), "skipped", "أنفيلد"),
        availableActions: HOLDER_ACTIONS,
      },
    },
    "beat-whole": { participantId: "p-b1", runtime: cardBeat },
    "beat-wait": {
      participantId: "p-a2",
      runtime: {
        ...inBeat(image(), "correct", "أنفيلد"),
        availableActions: HOLDER_ACTIONS,
      },
    },
    // The other team: their clock stands still until the bomb comes.
    wait: { participantId: "p-b1", runtime: image() },
    // Sarah's teammate, watching her answer.
    teammate: { participantId: "p-a1", runtime: image() },
    count: { participantId: "p-a2", runtime: counting(1) },
    "count-before": { participantId: "p-b1", runtime: counting("before") },
    boom: { participantId: "p-b1", runtime: booming },
    // Both holders chosen: the picker's phone has the Start (contract v5).
    "holder-start": {
      participantId: "p-a1",
      runtime: {
        status: "round-active",
        availableActions: ["mode:start-bomb-challenge"],
        navigator: { teamId: "team-a", participantId: "p-a1", isCaptain: true },
        modeState: {
          awaitingPresentation: true,
          phase: "holder-setup",
          holderSetupJson: holders(),
        },
      },
    },
    // The start on a phone that does not choose, and a phone that only waits.
    "holder-ready": {
      participantId: "p-a2",
      runtime: {
        ...settingUp(holders()),
        availableActions: ["mode:start-bomb-challenge"],
        navigator: { teamId: "team-a", participantId: "p-a2", isCaptain: false },
      },
    },
    "holder-watch": { participantId: "p-a2", runtime: settingUp(choosing) },
    // Everyone else: who starts it, by name.
    "holder-wait": {
      participantId: "p-b1",
      runtime: {
        status: "round-active",
        navigator: { teamId: "team-a", participantId: "p-a1", isCaptain: true },
        modeState: {
          awaitingPresentation: true,
          phase: "holder-setup",
          holderSetupJson: holders(),
        },
      },
    },
  },
  result: {
    winnerTeamId: "team-a",
    details: {
      endedBy: "clock-expired",
      remainingMsByTeam: { "team-a": 17_300, "team-b": 0 },
      items: [
        {
          teamId: "team-a",
          prompt: "وش اسم هذا الملعب اللي يلعب عليه ليفربول مبارياته على أرضه؟",
          submittedAnswer: "أنفيلد",
          correctAnswer: "أنفيلد",
          outcome: "correct",
        },
        {
          teamId: "team-b",
          prompt: "مين اللاعب اللي سجّل هدف الفوز في نهائي كأس العالم 2010 بين إسبانيا وهولندا؟",
          submittedAnswer: "تشافي هيرنانديز",
          correctAnswer: "أندريس إنييستا",
          outcome: "skipped",
        },
        {
          teamId: "team-b",
          prompt: "كم مرة فاز ريال مدريد بدوري أبطال أوروبا؟",
          submittedAnswer: null,
          correctAnswer: "15 مرة",
          outcome: "timeout",
        },
      ],
    },
  },
  resultVariants: {
    five: boomResult(5, "team-b"),
    fifteen: boomResult(15, "team-b"),
    twenty: boomResult(20, "team-b"),
    // Every question played: the clocks decide, however close.
    "ran-out": ranOut(30, "team-b", 11_400, 23_900),
    close: ranOut(10, "team-a", 12_640, 12_180),
    tie: ranOut(10, null, 14_000, 14_000),
    // Saved before the time was kept.
    "old-boom": {
      winnerTeamId: "team-b",
      details: { items: bombItems(5) },
    },
    "old-ran-out": {
      winnerTeamId: "team-b",
      details: { endedBy: "items-completed", items: bombItems(5, false) },
    },
  },
};
