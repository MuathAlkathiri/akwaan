import type { LiveSessionSnapshot } from "@/features/live-game-session/model";

const SLOTS = [
  ["slot_1", "bomb", "القنبلة"],
  ["slot_2", "closest", "مين أقرب"],
  ["slot_3", "read-your-opponent", "اقرأ خصمك"],
  ["slot_4", "top-5", "أفضل 5"],
] as const;

const person = (id: string, displayName: string, teamId: string) => ({
  id,
  displayName,
  teamId,
  avatarKey: id === "p1" ? "moon" : "robot",
  role: "team-player" as const,
  ready: false,
  joinedAt: "2026-12-30T18:00:00.000Z",
  connected: true,
  connectedDeviceCount: 1,
  lastSeenAt: "2026-12-30T18:00:00.000Z",
  presence: "connected" as const,
});

const clock = (remainingMs: number) => ({
  remainingMs,
  allocatedMs: 45_000,
  consumedMs: 0,
  running: false,
  startedAt: null,
});

/** A mini match as the server sends it: نورة opened it, فهد is the friend. */
export function miniSnapshot({
  status = "active",
  stage = "board",
  screens = "phones",
  friend = true,
  mates = [],
  match = {},
  ...over
}: {
  status?: LiveSessionSnapshot["status"];
  stage?: string;
  screens?: "tv" | "phones";
  friend?: boolean;
  /** Players past the first two, each on the side given: the sides then have team names. */
  mates?: readonly (readonly ["t1" | "t2", string])[];
  match?: Record<string, unknown>;
  [key: string]: unknown;
} = {}): LiveSessionSnapshot {
  const teams = mates.length > 0;
  const { unified, ...rest } = match as { unified?: object };
  return {
    sessionId: "s1",
    mode: { key: "core-timed-turns", version: 1 },
    status,
    revision: 5,
    serverTimestamp: new Date().toISOString(),
    ...(screens === "phones" ? { screens, hostParticipantId: "p1" } : {}),
    round: { number: 1 },
    teams: [
      {
        id: "t1",
        name: teams ? "الأزرق" : "نورة",
        ...(teams ? { captainParticipantId: "p1" } : {}),
        active: true,
        clock: clock(18_000),
      },
      {
        id: "t2",
        name: teams ? "الوردي" : friend ? "فهد" : "خويك",
        ...(teams ? { captainParticipantId: "p2" } : {}),
        active: true,
        clock: clock(30_000),
      },
    ],
    participants: [
      person("p1", "نورة", "t1"),
      ...(friend ? [person("p2", "فهد", "t2")] : []),
      ...mates.map(([teamId, name], index) => person(`p${index + 3}`, name, teamId)),
    ],
    availableActions: [],
    match: {
      id: "m1",
      revision: 3,
      stage: { key: stage },
      status: "active",
      availableActions: [],
      scoring: {
        matchTotals: [
          { teamId: "t1", signedTotal: 0, displayTotal: 0 },
          { teamId: "t2", signedTotal: 0, displayTotal: 0 },
        ],
      },
      challengeHistory: [],
      unified: {
        occurrences: [
          {
            occurrenceIndex: 0,
            worldId: "w1",
            worldName: "عالم كرة القدم",
            selectedScopeIds: ["s1", "s2", "s3", "s4"],
            selectedScopes: [1, 2, 3, 4].map((n) => ({
              scopeId: `s${n}`,
              name: `نطاق ${n}`,
            })),
          },
        ],
        board: {
          totalPositionCount: 4,
          positions: SLOTS.map(([slotKey, challengeKey, challengeName]) => ({
            positionKey: `0#${slotKey}`,
            occurrenceIndex: 0,
            worldId: "w1",
            worldName: "عالم كرة القدم",
            slotKey,
            challengeKey,
            challengeName,
            launchability: "launchable",
            status: "available",
          })),
        },
        ...unified,
      },
      ...rest,
    },
    ...over,
  } as unknown as LiveSessionSnapshot;
}
