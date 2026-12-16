import type { MechanicBenchFixture } from "./types";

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

export const bomb: MechanicBenchFixture = {
  modeKey: "bomb",
  challengeKey: "bomb",
  challengeName: "القنبلة",
  requiresPhones: true,
  challenge: {
    image: presenting(
      "وش اسم هذا الملعب اللي يلعب عليه ليفربول مبارياته على أرضه؟",
      4,
      `${MEDIA}/football/anfield.jpg`,
      "ملعب كرة قدم",
    ),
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
  },
  result: {
    winnerTeamId: "team-a",
    details: {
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
};
