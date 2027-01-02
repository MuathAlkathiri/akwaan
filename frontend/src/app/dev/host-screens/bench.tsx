"use client";

import { useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";
import { LiveSessionContext } from "@/features/live-game-session/hooks/live-session-context";
import { LiveSessionClockContext } from "@/features/live-game-session/hooks/live-session-clock-context";
import { MatchHostScreen } from "@/features/live-game-session/match/components/match-host-screen";
import { ParticipantMatchView } from "@/features/live-game-session/match/views";
import type {
  LiveSessionMatchSnapshot,
  MatchSlotKey,
  UnifiedBoardPosition,
} from "@/features/live-game-session/match/types/match";
import type {
  GameplayRuntimeSnapshot,
  LiveSessionSnapshot,
} from "@/features/live-game-session/model";
import {
  InviteCodeContext,
  InviteFriendsProvider,
} from "@/features/live-game-session/components/invite-friends";
import { CopyStage } from "@/features/live-game-session/far/far-screen";
import {
  JoinCodeScreen,
  JoinNameStep,
  JoinTeamStep,
} from "@/features/live-game-session/components/join-screens";
import { PhoneOffline } from "@/features/live-game-session/match/components/lobby-phone";
import { MobileGameplayShell } from "@/features/live-game-session/match/components/mobile-gameplay-shell";
import { ScopeOrbit } from "@/features/worlds/components/scope-orbit";
import { playerCatalogKeys } from "@/features/worlds/hooks/use-player-catalog";
import type { PlayableScope, PlayableWorld } from "@/features/worlds/types";
import { BENCH_MECHANICS } from "./fixtures";
import { benchDrawing } from "./fixtures/eraser";
import { finishedBoard, matchEndBench } from "./fixtures/match-end";
import { MatchTitlesCatalogue } from "@/features/live-game-session/match/components/match-titles-catalogue";
import type { MechanicBenchFixture } from "./fixtures/types";

/**
 * A layout bench for the host's Match screens, not a game.
 *
 * It feeds the real `MatchHostScreen` — shell, HUD, `FitStage`, router and
 * every mechanic's own screen — a hand-written snapshot, so each host screen
 * can be looked at on any screen size without a server. Values are
 * illustrative placeholders for layout only, not verified content.
 *
 * `?screen=waiting|board|preflight|complete`
 * `?screen=challenge&mechanic=<key>[&variant=<name>]`
 * `?screen=result&mechanic=<key>[&variant=<name>]`
 * `?screen=board&variant=first|played` — the first turn, and a board with every
 * state on it: won by each side, drawn, spent, locked, and long Scope names
 * `?screen=board&turn=b` — the same board on the other team's turn
 * `?screen=orbit` — the Scope ring alone, for checking its drag under zoom
 * `?screen=challenge&mechanic=<key>&surface=phone&variant=<name>` — one
 *   player's phone in that state (mechanics with `phone` fixtures)
 * `&long=20` — both teams with twenty-character names
 * `?screen=result|board|preflight&picker=p-b1|p-a2|none[&surface=phone&as=<id>]`
 *   — the next challenge picked from a phone: the server names `picker`
 *   (`none` = nobody connected); `as` is whose phone is drawn. The picker's
 *   own phone gets the pick (or, at a preflight, the start) action.
 * `&surface=copy` — any of these as a far friend's copy of the TV draws it
 * `&live=1` — the clock runs on from the variant's instant, so a staged reveal
 *   plays through (a script serves its sounds)
 * A `count` or `beat` variant stops this page's clock at the bench's instant,
 *   so the moment stays for a screenshot.
 * `?screen=waiting[&room=empty|one|four|full][&long=20]` — the room on the TV
 *   (batch 3): nobody, one player, two a side (default), six a side
 * `&moved=<id>` — the host moved this player to the other team
 * `&captain=none|<id>` — no captains, or another player as the first team's
 * `?screen=waiting&surface=phone&as=p-a2[&room=…]` — that player's phone in
 *   the room (JoinWait); `&offline=1` — the same phone with its connection gone
 * `?screen=join&step=name|taken|team|full|code` — the phone's way in
 * `?screen=preflight&mechanic=<key>[&lobby=wait|wait-both][&world=0…6][&long=1]`
 *   — a preflight with one team (or both) still short of players, on another
 *   World, with a long team name. Each World's planet is requested from
 *   `https://bench-media.test/<world-id>.webp`, which a screenshot script
 *   serves; in a plain browser the planet is simply missing.
 */

const NOW = "2026-12-15T18:00:00.000Z";
const SLOTS: MatchSlotKey[] = ["slot_1", "slot_2", "slot_3", "slot_4"];
const WORLDS = [
  { id: "world-football", name: "كرة القدم" },
  { id: "world-anime", name: "الأنمي" },
  { id: "world-games", name: "ألعاب الفيديو" },
];
const LONG_TEAM_NAME = "فريق الأبطال الخارقين من الرياض";
/** Twenty characters each, the longest a team name is expected to run. */
const TWENTY_A = "الصقور الذهبية للشرق";
const TWENTY_B = "فريق النجوم الساطعة!";

/**
 * Worlds a preflight can be in (`?world=`), each with its own planet. The
 * slugs are the real ones, so the lobby's rays take each World's colour
 * (`lobby-world-rays.ts`); football's (`test`) has none and gets the default.
 */
const PREFLIGHT_WORLDS = [
  { id: "world-games", slug: "world-1785784447249", name: "ألعاب الفيديو" },
  { id: "world-music", slug: "music", name: "الموسيقى" },
  { id: "world-puzzles", slug: "world-1786388973542", name: "الألغاز" },
  { id: "world-movies", slug: "world-1787503885931", name: "الأفلام" },
  { id: "world-anime", slug: "world-1785615381449", name: "الأنمي" },
  { id: "world-animals", slug: "animals", name: "الحيوانات" },
  { id: "world-football", slug: "test", name: "كرة القدم" },
];

/** The bench's Worlds as the player catalog returns them, planets included. */
const BENCH_CATALOG = PREFLIGHT_WORLDS.map(
  (world, index) =>
    ({
      id: world.id,
      name: world.name,
      slug: world.slug,
      banner: { url: `https://bench-media.test/${world.id}.webp` },
      sortOrder: index,
      scopeCount: 4,
      challengeConfigurationCount: 4,
    }) as unknown as PlayableWorld,
);

interface PreflightOptions {
  /** Which teams are short of players. */
  lobby: "ready" | "wait" | "wait-both";
  world: number;
  longName: boolean;
  /** Both teams at twenty characters. */
  twenty?: boolean;
  /** The phone state to project instead of the host's runtime. */
  phoneRuntime?: MechanicBenchFixture["challenge"][string];
  /** Whose turn it is on the board. */
  turn?: "team-a" | "team-b";
  /** Who picks from their phone; `null` = nobody connected. */
  picker?: string | null;
  /** Whose phone is drawn, for the participant's own actions. */
  as?: string;
  /** Players in the room, for the waiting screen. */
  roomSize?: number;
  /** The player the host moved to the other team. */
  moved?: string;
  /** The first team's captain; `null` = neither team has one. */
  captain?: string | null;
  /** No TV, and one player a side («ضد خويك»). */
  alone?: boolean;
}

const SCOPES = [
  ["الدوري السعودي", "كأس العالم", "دوري أبطال أوروبا", "أساطير الكرة"],
  ["ون بيس", "ناروتو", "هجوم العمالقة", "كونان"],
  ["ماينكرافت", "جي تي أيه", "ريزدنت إيفل", "فالورانت"],
];

/** Each World's Scopes in the catalog: football has more to swap in. */
const catalogScopes = (occurrenceIndex: number): PlayableScope[] =>
  [
    ...SCOPES[occurrenceIndex]!,
    ...[
      ["منتخبات", "ملاعب", "انتقالات", "حراس مرمى", "مدربين"],
      ["دراغون بول", "بليتش"],
      [],
    ][occurrenceIndex]!,
  ].map((name, index) => ({
    id: `scope-${occurrenceIndex}-${index}`,
    worldId: WORLDS[occurrenceIndex]!.id,
    name,
    slug: `scope-${occurrenceIndex}-${index}`,
    sortOrder: index,
    readyContentItemCount: 30,
    usableSlots: [
      {
        slotKey: "slot_1",
        challengeTypeSlug: "bomb",
        family: "shared",
        displayName: "القنبلة",
        sortOrder: 0,
      },
    ],
  }));

/** The board's named states, laid over the default one. */
function boardVariant(
  board: UnifiedBoardPosition[],
  variant: string | null,
): UnifiedBoardPosition[] {
  if (variant !== "first" && variant !== "played") return board;
  const won = (a: number, b: number): Partial<UnifiedBoardPosition> => ({
    status: "completed",
    completedAt: NOW,
    scoreSummary: [
      { teamId: "team-a", signedTotal: a, displayTotal: a },
      { teamId: "team-b", signedTotal: b, displayTotal: b },
    ],
  });
  const short: Partial<UnifiedBoardPosition> = {
    status: "unavailable",
    unavailableReason: "content_short",
  };
  const played: Record<number, Partial<UnifiedBoardPosition>> = {
    0: won(1, 0),
    2: won(0, 1),
    5: won(1, 1),
    8: { contentSpent: true },
    9: short,
  };
  const types = [
    ["moving-xo", "إكس أو"],
    ["bomb", "القنبلة"],
    ["read-your-opponent", "اقرأ خصمك"],
    ["closest", "مين اقرب"],
    ["marhala", "المرحلة"],
    ["first-note", "من أول نغمة"],
  ];
  return board.map((position, n) => {
    const { completedAt: _at, scoreSummary: _sum, contentSpent: _spent, ...rest } =
      position;
    const [challengeKey, challengeName] = types[n % types.length]!;
    return {
      ...rest,
      challengeKey: challengeKey!,
      challengeName: challengeName!,
      status: "available" as const,
      ...(variant === "played" ? played[n] : {}),
    };
  });
}

const PEOPLE = [
  ["p-a1", "محمد", "team-a", "astronaut"],
  ["p-a2", "سارة", "team-a", "star"],
  ["p-b1", "خالد", "team-b", "rocket"],
  ["p-b2", "نورة", "team-b", "moon"],
  ["p-a3", "عبدالرحمن", "team-a", "alien"],
  ["p-b3", "ريم", "team-b", "robot"],
  ["p-a4", "فهد", "team-a", "planet"],
  ["p-b4", "لمى", "team-b", "ufo"],
  ["p-a5", "يوسف", "team-a", "comet"],
  ["p-b5", "جود", "team-b", "sun"],
  ["p-a6", "تركي", "team-a", "satellite"],
  ["p-b6", "هيا", "team-b", "nebula"],
] as const;

/** How many are in the room, by `?room=`. */
const ROOM_SIZE: Record<string, number> = { empty: 0, one: 1, four: 4, six: 6, full: 12 };

const PARTICIPANTS = PEOPLE.map(([id, displayName, teamId, avatarKey]) => ({
  id: id!,
  displayName: displayName!,
  role: "team-player" as const,
  teamId: teamId!,
  ready: true,
  joinedAt: NOW,
  connected: true,
  connectedDeviceCount: 1,
  lastSeenAt: NOW,
  presence: "connected" as const,
  avatarKey: avatarKey!,
}));

function fixtureFor(key: string | null): MechanicBenchFixture {
  return (key ? BENCH_MECHANICS[key] : undefined) ??
    Object.values(BENCH_MECHANICS)[0]!;
}

function positions(active?: MechanicBenchFixture): UnifiedBoardPosition[] {
  const mechanics = Object.values(BENCH_MECHANICS);
  return WORLDS.flatMap((world, occurrenceIndex) =>
    SLOTS.map((slotKey, index) => {
      const n = occurrenceIndex * 4 + index;
      const mechanic =
        n === 0 && active ? active : mechanics[n % mechanics.length]!;
      return {
        positionKey: `${occurrenceIndex}#${slotKey}`,
        occurrenceIndex,
        worldId: world.id,
        worldName: world.name,
        slotKey,
        challengeTypeId: `type-${mechanic.challengeKey}`,
        challengeKey: mechanic.challengeKey,
        challengeName: mechanic.challengeName,
        requiresPhones: mechanic.requiresPhones,
        launchability: "launchable" as const,
        // A board mid-Match: some done, one spent, the rest open.
        status:
          n === 0 && active
            ? ("in_progress" as const)
            : n === 3 || n === 6
              ? ("completed" as const)
              : ("available" as const),
        ...(n === 9 ? { contentSpent: true as const } : {}),
        ...(n === 3 || n === 6
          ? {
              completedAt: NOW,
              scoreSummary: [
                { teamId: "team-a", signedTotal: n === 3 ? 1 : 0, displayTotal: n === 3 ? 1 : 0 },
                { teamId: "team-b", signedTotal: n === 6 ? 1 : 0, displayTotal: n === 6 ? 1 : 0 },
              ],
            }
          : {}),
      };
    }),
  );
}

function buildSnapshot(
  screen: string,
  mechanic: MechanicBenchFixture,
  variant: string | null,
  options: PreflightOptions = { lobby: "ready", world: 0, longName: false },
): LiveSessionSnapshot {
  const pickerTeam = options.picker
    ? PARTICIPANTS.find((person) => person.id === options.picker)?.teamId
    : undefined;
  const teamAName = options.twenty
    ? TWENTY_A
    : options.longName
      ? LONG_TEAM_NAME
      : "أسود الشمال";
  const teamBName = options.twenty ? TWENTY_B : "صقور الرياض";
  const preflightWorld = PREFLIGHT_WORLDS[options.world] ?? PREFLIGHT_WORLDS[0]!;
  const short = (teamId: string) =>
    (options.lobby === "wait" && teamId === "team-b") ||
    options.lobby === "wait-both";
  // The end of the Match (batch 7): its own board, totals and titles.
  const end = screen === "complete" ? matchEndBench(variant, teamBName) : undefined;
  const totals = [
    { teamId: "team-a", signedTotal: end?.totals.a ?? 4, displayTotal: end?.totals.a ?? 4 },
    { teamId: "team-b", signedTotal: end?.totals.b ?? 3, displayTotal: end?.totals.b ?? 3 },
  ];
  const stageKey =
    screen === "challenge"
      ? "challenge"
      : screen === "result"
        ? "challenge_result"
        : screen === "preflight"
          ? "preflight"
          : screen === "complete"
            ? "match_complete"
            : "board";
  const result =
    (variant && mechanic.resultVariants?.[variant]) || mechanic.result;
  const active =
    screen === "challenge" || screen === "result" || screen === "preflight"
      ? mechanic
      : undefined;
  const board = end
    ? finishedBoard(positions(), end.winners, NOW)
    : boardVariant(positions(active), active ? null : variant);
  const longScopes = screen === "board" && variant === "played";
  const first = board[0]!;
  const scopes = SCOPES[0]!.map((name, index) => ({
    scopeId: `scope-0-${index}`,
    name,
  }));

  const match = {
    id: "match-bench",
    revision: 40,
    status: screen === "complete" ? "completed" : "active",
    stage: {
      key: stageKey,
      enteredAt: end
        ? new Date(Date.parse(NOW) - end.endedAgoMs).toISOString()
        : NOW,
      minimumDisplayDurationMs: 0,
      audioCue: null,
      animationCue: null,
    },
    unified: {
      occurrences: WORLDS.map((world, occurrenceIndex) => ({
        occurrenceIndex,
        worldId: world.id,
        worldName: world.name,
        selectedScopeIds: SCOPES[occurrenceIndex]!.map(
          (_, index) => `scope-${occurrenceIndex}-${index}`,
        ),
        selectedScopes: SCOPES[occurrenceIndex]!.map((name, index) => ({
          scopeId: `scope-${occurrenceIndex}-${index}`,
          name:
            longScopes && occurrenceIndex === 1 && index === 3
              ? "مسلسلات وأفلام الأنمي الكلاسيكية القديمة"
              : name,
        })),
        subtotals: [],
      })),
      board: {
        positions: board,
        totalPositionCount: 12,
        completedPositionCount: board.filter(
          (position) => position.status === "completed",
        ).length,
      },
      selectingTeamId: pickerTeam ?? options.turn ?? "team-a",
      ...(options.picker !== undefined && screen !== "challenge"
        ? {
            pickingTeamId: pickerTeam ?? options.turn ?? "team-a",
            picker: options.picker
              ? {
                  participantId: options.picker,
                  teamId: pickerTeam,
                  isCaptain: options.picker === "p-a1" || options.picker === "p-b1",
                }
              : null,
          }
        : {}),
      ...(screen === "preflight"
        ? {
            preflight: {
              positionKey: first.positionKey,
              occurrenceIndex: 0,
              slotKey: first.slotKey,
              worldId: preflightWorld.id,
              worldName: preflightWorld.name,
              challengeTypeId: first.challengeTypeId,
              challengeKey: mechanic.challengeKey,
              challengeName: mechanic.challengeName,
              requiresPhones: mechanic.requiresPhones,
              selectedScopes: scopes,
              ...(mechanic.requiresPhones
                ? {
                    join: {
                      joinCode: "KX42QZ",
                      joinPath: "/join/live-session/KX42QZ",
                    },
                    requirement: {
                      minParticipantsPerTeam: 1,
                      requiresBothTeams: true,
                    },
                  }
                : {}),
              teams: [
                ["team-a", teamAName],
                ["team-b", teamBName],
              ].map(([teamId, teamName]) => ({
                teamId: teamId!,
                teamName: teamName!,
                // A short team has nobody on a phone yet.
                connectedCount: short(teamId!) ? 0 : 2,
                minimum: 1,
                ready: !short(teamId!),
                participants: short(teamId!)
                  ? []
                  : PARTICIPANTS.filter(
                      (person) => person.teamId === teamId,
                    ).map((person) => ({
                      participantId: person.id,
                      displayName: person.displayName,
                      connected: true,
                    })),
              })),
              allTeamsReady: options.lobby === "ready",
              readyToLaunch: options.lobby === "ready",
              blockingReasons: [
                ["team-a", teamAName],
                ["team-b", teamBName],
              ]
                .filter(([teamId]) => short(teamId!))
                .map(([teamId, teamName]) => ({
                  code: "TEAM_NEEDS_MORE_PLAYERS",
                  teamId,
                  teamName,
                  connectedCount: 0,
                  required: 1,
                })),
              selectingTeamId: "team-a",
              preparedAt: NOW,
            },
          }
        : {}),
    },
    ...(screen === "challenge"
      ? {
          currentChallenge: {
            occurrenceIndex: 0,
            slotKey: first.slotKey,
            challengeKey: mechanic.challengeKey,
            runtimeId: "runtime-bench",
            startedAt: NOW,
          },
        }
      : {}),
    doubles: [
      { teamId: "team-a", status: "available" },
      { teamId: "team-b", status: "consumed" },
    ],
    scoring: { matchTotals: totals, worldSubtotals: [] },
    standings: [
      { ...totals[0]!, name: teamAName },
      { ...totals[1]!, name: teamBName },
    ],
    ...(screen === "result"
      ? {
          challengeResult: {
            id: "result-bench",
            positionKey: first.positionKey,
            occurrenceIndex: 0,
            slotKey: first.slotKey,
            worldId: first.worldId,
            worldName: first.worldName,
            challengeTypeId: first.challengeTypeId,
            challengeKey: mechanic.challengeKey,
            challengeName: mechanic.challengeName,
            selectedScopeIds: scopes.map((scope) => scope.scopeId),
            winnerTeamId: result.winnerTeamId,
            tie: result.tie ?? false,
            matchPoints: [
              {
                teamId: "team-a",
                points: result.winnerTeamId === "team-a" ? 1 : 0,
              },
              {
                teamId: "team-b",
                points: result.winnerTeamId === "team-b" ? 1 : 0,
              },
            ],
            details: result.details,
            startedAt: NOW,
            completedAt: NOW,
          },
        }
      : {}),
    ...(screen === "complete"
      ? {
          titles: end?.titles ?? null,
          result: {
            teams: totals,
            winnerTeamId:
              totals[0]!.displayTotal === totals[1]!.displayTotal
                ? null
                : totals[0]!.displayTotal > totals[1]!.displayTotal
                  ? "team-a"
                  : "team-b",
            tie: totals[0]!.displayTotal === totals[1]!.displayTotal,
            worlds: WORLDS.map((world, occurrenceIndex) => ({
              occurrenceIndex,
              worldId: world.id,
              subtotals: [
                { teamId: "team-a", signedTotal: 2 - (occurrenceIndex % 2), displayTotal: 2 - (occurrenceIndex % 2) },
                { teamId: "team-b", signedTotal: 1 + (occurrenceIndex % 2), displayTotal: 1 + (occurrenceIndex % 2) },
              ],
              completedAt: NOW,
            })),
          },
        }
      : {}),
    availableActions: options.as
      ? options.as === options.picker
        ? screen === "preflight"
          ? options.lobby === "ready"
            ? ["match:start-challenge"]
            : []
          : ["match:pick-challenge"]
        : []
      : [
      "match:launch-challenge",
      "match:cancel",
      "match:continue",
      "match:adjust-score",
      "match:switch-turn",
      ...(screen === "board" || screen === "result" ? ["match:move-player"] : []),
      ...(screen === "waiting" ? ["match:change-scopes"] : []),
      ],
  } as unknown as LiveSessionMatchSnapshot;

  const variants = mechanic.challenge;
  const alone = Boolean(options.alone);
  const chosen =
    options.phoneRuntime ??
    (variant ? variants[variant] : undefined) ??
    Object.values(variants)[0]!;
  const { bench: extras, ...chosenRuntime } = chosen;
  const gameplay =
    screen === "challenge"
      ? ({
          runtimeId: "runtime-bench",
          sessionId: "session-bench",
          revision: 7,
          mode: { key: mechanic.modeKey, version: 1, stateSchemaVersion: 1 },
          availableActions: [],
          ...chosenRuntime,
        } as unknown as GameplayRuntimeSnapshot)
      : undefined;
  const clocks = extras?.clocks ?? { a: 32, b: 38, running: "team-a" as const };
  const teamClock = (id: "team-a" | "team-b", seconds: number) => {
    const running = (clocks.running ?? null) === id;
    return {
      allocatedMs: 45000,
      consumedMs: 45000 - seconds * 1000,
      remainingMs: seconds * 1000,
      ...(running ? { startedAt: NOW } : {}),
      running,
      expired: seconds <= 0,
    };
  };

  const captainOf = (usual: string) =>
    options.captain === null
      ? {}
      : {
          captainParticipantId:
            usual === "p-a1" ? (options.captain ?? usual) : usual,
        };

  return {
    sessionId: "session-bench",
    mode: { key: "unified-match", version: 1 },
    status: screen === "waiting" ? "waiting" : "active",
    revision: 40,
    serverTimestamp: NOW,
    activeTeamId: "team-a",
    round: { number: 1 },
    teams: [
      // The bomb draws from the team clocks: one running, one waiting.
      { id: "team-a", name: teamAName, active: true, colorId: "gold", ...captainOf("p-a1"), clock: teamClock("team-a", clocks.a) },
      { id: "team-b", name: teamBName, active: true, colorId: "mint", ...captainOf("p-b1"), clock: teamClock("team-b", clocks.b) },
    ],
    ...(extras?.bombResult ? { bombResult: extras.bombResult } : {}),
    ...(alone ? { screens: "phones" } : {}),
    participants: PARTICIPANTS.slice(0, options.roomSize ?? 4).map((person) =>
      person.id === options.moved
        ? { ...person, teamId: person.teamId === "team-a" ? "team-b" : "team-a" }
        : person,
    ),
    readiness: {
      canMarkSessionReady: true,
      readyPlayers: 4,
      totalPlayers: 4,
      readyTeamIds: ["team-a", "team-b"],
    },
    ...(gameplay ? { gameplay } : {}),
    match,
    // The room's own start, so its button is drawn ready.
    availableActions: [screen === "waiting" ? "begin" : "session:start"],
    createdAt: NOW,
    startedAt: NOW,
    lastTransitionAt: NOW,
    expiresAt: "2026-12-16T18:00:00.000Z",
  } as unknown as LiveSessionSnapshot;
}

const noop = () => undefined;

/** Eight Scopes: a full ring, every capsule visible, centred on the World. */
const ORBIT_SCOPES = SCOPES.flat()
  .slice(0, 8)
  .map(
    (name, index) =>
      ({
        id: `scope-${index}`,
        worldId: "world-football",
        name,
        slug: `scope-${index}`,
        sortOrder: index,
        readyContentItemCount: 40,
        usableSlots: [],
      }) as unknown as PlayableScope,
  );

function OrbitBench() {
  return (
    <div className="mx-auto w-full max-w-3xl p-6">
      <ScopeOrbit
        scopes={ORBIT_SCOPES}
        selectedScopeIds={[]}
        complete={false}
        onToggle={noop}
        animateOpen={false}
      />
    </div>
  );
}

export function HostScreensBench() {
  const params = useSearchParams();
  const screen = params.get("screen") ?? "board";
  if (screen === "orbit") return <OrbitBench />;
  if (screen === "join") return <JoinBench step={params.get("step")} />;
  if (screen === "complete" && params.get("variant") === "titles-all") {
    return <MatchTitlesCatalogue />;
  }
  return <MatchBench screen={screen} />;
}

/** The phone's way into a room, one step at a time (batch 3). */
function JoinBench({ step }: { step: string | null }) {
  const [name, setName] = useState("سارة");
  const [character, setCharacter] = useState<string | undefined>(
    step === "taken" ? "alien" : "robot",
  );
  if (step === "code") return <JoinCodeScreen onCode={noop} />;
  if (step === "team" || step === "full") {
    return (
      <JoinTeamStep
        name={name}
        character={character}
        busy={false}
        teams={[
          {
            id: "team-a",
            name: TWENTY_A,
            slot: "1",
            avatarKeys:
              step === "full"
                ? ["astronaut", "star", "alien", "planet", "comet", "satellite"]
                : ["astronaut", "star"],
            short: false,
            full: step === "full",
          },
          {
            id: "team-b",
            name: "صقور الرياض",
            slot: "2",
            avatarKeys: ["rocket"],
            short: true,
            full: false,
          },
        ]}
        onTeam={noop}
        onBack={noop}
      />
    );
  }
  return (
    <JoinNameStep
      name={name}
      onName={setName}
      character={character}
      taken={["astronaut", "star", "rocket", "moon", "planet"]}
      onCharacter={setCharacter}
      characterLost={step === "taken" || step === "linked-taken"}
      {...(step === "linked-taken"
        ? { notice: "ما قدرنا ندخلك. جرّب مرة ثانية" }
        : {})}
      {...(step?.startsWith("linked") && step !== "linked-full"
        ? {
            team:
              step === "linked-second"
                ? { name: "صقور الرياض", slot: "2" as const }
                : { name: TWENTY_A, slot: "1" as const },
            onChangeTeam: noop,
            nextLabel: "ادخل",
          }
        : {})}
      {...(step === "linked-full"
        ? { notice: `${TWENTY_A} مليان، تقدر تدخل مع صقور الرياض` }
        : {})}
      busy={false}
      onNext={noop}
    />
  );
}

function MatchBench({ screen }: { screen: string }) {
  const params = useSearchParams();
  const mechanic = fixtureFor(params.get("mechanic"));
  const variant = params.get("variant");
  const lobbyParam = params.get("lobby");
  const lobby =
    lobbyParam === "wait" || lobbyParam === "wait-both" ? lobbyParam : "ready";
  const world = Number(params.get("world") ?? 0) || 0;
  const longName = params.get("long") === "1";
  const twenty = params.get("long") === "20";
  const turn = params.get("turn") === "b" ? "team-b" : "team-a";
  const pickerParam = params.get("picker");
  const picker =
    pickerParam === null ? undefined : pickerParam === "none" ? null : pickerParam;
  const asParam =
    params.get("surface") === "phone" ? (params.get("as") ?? undefined) : undefined;
  const roomSize = ROOM_SIZE[params.get("room") ?? "four"] ?? 4;
  const captainParam = params.get("captain");
  const moved = params.get("moved") ?? undefined;
  const offline = params.get("offline") === "1";
  // `&phones=1`: the same moment with no TV, one player a side.
  const alone = params.get("phones") === "1";
  // `&refuse=<CODE>`: every gameplay command is refused with that code, so a
  // phone's refusal copy can be looked at without a server.
  const refuse = params.get("refuse");
  const phoneState =
    params.get("surface") === "phone" && mechanic.phone
      ? ((variant && mechanic.phone[variant]) ??
        Object.values(mechanic.phone)[0]!)
      : undefined;
  // A count is drawn from the clock; on the bench the clock stands still.
  // In the browser only: on the server this would stop the server's own clock.
  useState(() => {
    if (typeof window !== "undefined" && /^(count|beat)|sound-wait$/.test(variant ?? "")) {
      const frozen = Date.parse(NOW);
      Date.now = () => frozen;
    }
    return null;
  });
  // The preflight reads its World's planet from the player catalog; the bench
  // has no server, so the catalog is laid in by hand and never refetched.
  const queryClient = useQueryClient();
  useState(() => {
    queryClient.setQueryDefaults(playerCatalogKeys.worlds, {
      staleTime: Number.POSITIVE_INFINITY,
    });
    queryClient.setQueryData(playerCatalogKeys.worlds, BENCH_CATALOG);
    WORLDS.forEach(({ id }, index) =>
      queryClient.setQueryData(playerCatalogKeys.scopes(id), catalogScopes(index)),
    );
    // The room's door, so the waiting room draws its QR and code.
    queryClient.setQueryData(["live-game-session", "session-bench", "join-access"], {
      joinCode: "AKW4N7Q",
      assignmentPolicy: "explicit",
      maximumParticipantCount: 12,
      teamCapacity: 6,
      createdAt: NOW,
      // Read against the real clock: a code that has run out draws no QR.
      expiresAt: "2099-12-16T18:00:00.000Z",
      enabled: true,
    });
    return null;
  });
  const snapshot = useMemo(
    () =>
      buildSnapshot(screen, mechanic, variant, {
        lobby,
        world,
        longName,
        twenty,
        turn,
        ...(picker !== undefined ? { picker } : {}),
        ...(captainParam
          ? { captain: captainParam === "none" ? null : captainParam }
          : {}),
        ...(asParam ? { as: asParam } : {}),
        ...(phoneState ? { phoneRuntime: phoneState.runtime } : {}),
        roomSize,
        ...(moved ? { moved } : {}),
        alone,
      }),
    [screen, mechanic, variant, lobby, world, longName, twenty, turn, phoneState, picker, asParam, roomSize, captainParam, moved, alone],
  );
  // The bench's clock stands still at the snapshot's own instant, so a
  // countdown reads the same in every screenshot.
  const receivedAt = useMemo(() => Date.parse(NOW), []);
  const live = params.get("live") === "1";
  const [clock, setClock] = useState(receivedAt);
  useEffect(() => {
    if (!live) return;
    const from = Date.now();
    const timer = setInterval(
      () => setClock(receivedAt + Date.now() - from),
      250,
    );
    return () => clearInterval(timer);
  }, [live, receivedAt]);
  const [drawing] = useState(benchDrawing);
  const copy = params.get("surface") === "copy";
  const value = {
    // The server tells a copy of no action; `&actions=1` leaves them in.
    snapshot:
      copy && params.get("actions") !== "1" && snapshot.match
        ? {
            ...snapshot,
            availableActions: [],
            match: { ...snapshot.match, availableActions: [] },
          }
        : snapshot,
    ...(copy ? { watchOnly: true } : {}),
    connection: "connected",
    snapshotReceivedAtMs: receivedAt,
    command: noop,
    drawing,
    gameplayCommand: refuse
      ? (
          _action: string,
          _payload: unknown,
          delivery?: {
            onOutcome?: (outcome: { status: "rejected"; code: string }) => void;
          },
        ) => delivery?.onOutcome?.({ status: "rejected", code: refuse })
      : noop,
    resync: noop,
    // So a phone offers «عجبني السؤال» / «فيه غلط؟» as it would in play.
    recordContentSignal: async () => undefined,
    // A phone's pick and start, answered by nobody: the bench has no server.
    pickNextChallenge: async () => undefined,
    startPickedChallenge: async () => undefined,
    chooseOwnTeam: async () => undefined,
  } as never;
  return (
    <LiveSessionContext.Provider value={value}>
      <LiveSessionClockContext.Provider value={clock}>
        {offline && asParam ? (
          <MobileGameplayShell participantId={asParam}>
            <PhoneOffline />
          </MobileGameplayShell>
        ) : phoneState || asParam ? (
          <InviteFriendsProvider joinCode="AKW4N7Q">
            <ParticipantMatchView
              participantId={asParam ?? (phoneState ? phoneState.participantId : undefined)}
            />
          </InviteFriendsProvider>
        ) : copy ? (
          <InviteCodeContext.Provider value="AKW4N7Q">
            <CopyStage />
          </InviteCodeContext.Provider>
        ) : (
          <MatchHostScreen />
        )}
      </LiveSessionClockContext.Provider>
    </LiveSessionContext.Provider>
  );
}
