"use client";

import { useSearchParams } from "next/navigation";
import { QassaAtharGameplayPanel } from "@/features/live-game-session/components/qassa-athar-gameplay-panel";
import { LiveSessionContext } from "@/features/live-game-session/hooks/live-session-context";
import { CountdownSurfaceProvider } from "@/features/live-game-session/match/components/countdown-presentation";
import { MobileGameplayShell } from "@/features/live-game-session/match/components/mobile-gameplay-shell";
import type {
  QassaAtharCellView,
  QassaAtharRowView,
  QassaAtharVerdict,
} from "@/features/live-game-session/match/qassa-athar.presentation";
import type { GameplayRuntimeSnapshot } from "@/features/live-game-session/model";

/**
 * A layout bench for «قصّ الأثر», not a game.
 *
 * It feeds the real panel a hand-written state so the table can be looked at
 * with any number of rows, on the television and on a phone, without a server.
 * The animals and their values are the design mock's illustrative ones: they
 * are placeholders for layout and are not verified content.
 *
 * `?surface=tv|captain|teammate|waiting` · `?rows=0..8` · `?phase=live|won|exhausted|completed`
 */

const A = "team-1";
const B = "team-2";
const NOW = "2026-12-11T18:00:00.000Z";

const cell = (
  column: QassaAtharCellView["column"],
  labelAr: string,
  verdict: QassaAtharVerdict,
): QassaAtharCellView => ({ column, value: labelAr, labelAr, verdict });

const row = (
  guessNumber: number,
  nameAr: string,
  values: Array<[string, QassaAtharVerdict]>,
  correct = false,
): QassaAtharRowView => ({
  kind: "guess",
  guessNumber,
  teamId: guessNumber % 2 ? A : B,
  animalId: `a-${guessNumber}`,
  nameAr,
  correct,
  cells: (
    ["class", "diet", "habitat", "weightKg", "legs", "lengthCm"] as const
  ).map((column, index) => cell(column, values[index][0], values[index][1])),
});

const ROWS: QassaAtharRowView[] = [
  row(1, "الأسد", [
    ["ثدييات", "match"],
    ["لاحم", "mismatch"],
    ["سافانا", "mismatch"],
    ["190 كجم", "higher"],
    ["4", "match"],
    ["2.85 م", "higher"],
  ]),
  row(2, "النسر", [
    ["طيور", "mismatch"],
    ["لاحم", "mismatch"],
    ["جبال", "mismatch"],
    ["5 كجم", "higher"],
    ["2", "higher"],
    ["90 سم", "higher"],
  ]),
  row(3, "الحصان", [
    ["ثدييات", "match"],
    ["عاشب", "match"],
    ["سهول", "mismatch"],
    ["500 كجم", "higher"],
    ["4", "match"],
    ["2.4 م", "higher"],
  ]),
  { kind: "timeout", guessNumber: 4, teamId: B },
  row(5, "الفيل", [
    ["ثدييات", "match"],
    ["عاشب", "match"],
    ["سافانا", "mismatch"],
    ["5.4 طن", "lower"],
    ["4", "match"],
    ["6 م", "lower"],
  ]),
  row(6, "وحيد القرن", [
    ["ثدييات", "match"],
    ["عاشب", "match"],
    ["سافانا", "mismatch"],
    ["2.3 طن", "lower"],
    ["4", "match"],
    ["3.8 م", "lower"],
  ]),
  row(7, "الأخطبوط", [
    ["رخويات", "mismatch"],
    ["لاحم", "mismatch"],
    ["بحر", "mismatch"],
    ["5 كجم", "higher"],
    ["8", "lower"],
    ["60 سم", "higher"],
  ]),
  row(
    8,
    "الجمل",
    [
      ["ثدييات", "match"],
      ["عاشب", "match"],
      ["صحراء", "match"],
      ["600 كجم", "match"],
      ["4", "match"],
      ["3 م", "match"],
    ],
    true,
  ),
];

/** The starting column set; illustrative values below, for layout only. */
const COLUMNS = [
  { key: "class", labelAr: "الفئة", kind: "categorical" },
  { key: "diet", labelAr: "الأكل", kind: "categorical" },
  { key: "habitat", labelAr: "البيئة", kind: "categorical" },
  { key: "weightKg", labelAr: "الوزن", kind: "numeric" },
  { key: "legs", labelAr: "الأرجل", kind: "numeric" },
  { key: "lengthCm", labelAr: "الطول", kind: "numeric" },
];

const ANIMALS = [
  "الأسد",
  "النسر",
  "الحصان",
  "الحمار",
  "الحمامة",
  "الحوت",
  "الفيل",
  "وحيد القرن",
  "الأخطبوط",
  "الجمل",
  "الزرافة",
  "الصقر",
  "القرش",
  "النمر",
].map((nameAr, index) => ({ id: `a-${index + 1}`, nameAr }));

const pointsFor = (guess: number) => (guess <= 3 ? 3 : guess <= 6 ? 2 : 1);

function stateFor(surface: string, rowCount: number, phase: string) {
  const ended = phase !== "live";
  const rows = ROWS.slice(0, rowCount).map((entry, index, all) =>
    entry.kind === "guess"
      ? { ...entry, correct: phase === "won" && index === all.length - 1 }
      : entry,
  );
  const guessNumber = Math.min(8, rows.length + (ended ? 0 : 1));
  const activeTeamId = guessNumber % 2 ? A : B;
  const last = rows[rows.length - 1];
  const reveal = {
    roundIndex: 0,
    outcome: phase === "won" ? "won" : "exhausted",
    animalId: "a-8",
    nameAr: "الجمل",
    winnerTeamId: phase === "won" && last ? last.teamId : null,
    points: phase === "won" ? pointsFor(rows.length) : 0,
    guessesUsed: rows.length,
    ...(phase === "exhausted"
      ? {
          answerCells: [
            cell("class", "ثدييات", "match"),
            cell("diet", "عاشب", "match"),
            cell("habitat", "صحراء", "match"),
            cell("weightKg", "600 كجم", "match"),
            cell("legs", "4", "match"),
            cell("lengthCm", "3 م", "match"),
          ],
        }
      : {}),
  };
  const actorTeamId =
    surface === "tv"
      ? undefined
      : surface === "waiting"
        ? activeTeamId === A
          ? B
          : A
        : activeTeamId;
  return {
    phase: phase === "live" ? "awaiting_guess" : phase,
    roundIndex: 0,
    roundCount: 3,
    guessNumber,
    maxGuesses: 8,
    pointsNow: pointsFor(guessNumber),
    maxPoints: 3,
    activeTeamId,
    deadlineAt: ended ? null : "2026-12-11T18:00:38.000Z",
    teamIdsJson: JSON.stringify([A, B]),
    columnsJson: JSON.stringify(COLUMNS),
    rowsJson: JSON.stringify(rows),
    cluesJson: JSON.stringify(
      rows.length >= 3
        ? [
            {
              column: "class",
              kind: "confirmed",
              value: "mammal",
              labelAr: "ثدييات",
            },
            {
              column: "diet",
              kind: "confirmed",
              value: "herbivore",
              labelAr: "عاشب",
            },
            { column: "legs", kind: "confirmed", value: 4, labelAr: "4" },
            {
              column: "habitat",
              kind: "excluded",
              value: "savanna",
              labelAr: "سافانا",
            },
            {
              column: "habitat",
              kind: "excluded",
              value: "mountains",
              labelAr: "جبال",
            },
            {
              column: "habitat",
              kind: "excluded",
              value: "plains",
              labelAr: "سهول",
            },
            {
              column: "weightKg",
              kind: "above",
              value: 500,
              labelAr: "500 كجم",
              animalId: "a-3",
              animalNameAr: "الحصان",
            },
          ]
        : [],
    ),
    animalsJson: JSON.stringify(ANIMALS),
    assignedParticipantId: activeTeamId === A ? "p-1" : "p-3",
    totalsJson: JSON.stringify({
      [A]: 0,
      [B]: phase === "won" ? reveal.points : 0,
    }),
    ...(ended && phase !== "completed"
      ? { revealJson: JSON.stringify(reveal) }
      : {}),
    ...(phase === "completed"
      ? {
          resultJson: JSON.stringify({
            winnerTeamId: B,
            tie: false,
            totals: { [A]: 2, [B]: 5 },
          }),
        }
      : {}),
    ...(actorTeamId ? { actorTeamId } : {}),
    isAssignedActor: surface === "captain",
    ...(surface === "captain" ? { ownAssignmentSequence: 4 } : {}),
  };
}

export function QassaAtharPreview() {
  const params = useSearchParams();
  const surface = params.get("surface") ?? "tv";
  const phase = params.get("phase") ?? "live";
  const rowCount = Math.max(0, Math.min(8, Number(params.get("rows") ?? 3)));
  const modeState = stateFor(surface, rowCount, phase);
  const runtime = {
    runtimeId: "preview",
    sessionId: "preview",
    mode: { key: "qassa-athar", version: 1 },
    status: "round-active",
    revision: 1,
    availableActions:
      surface === "tv"
        ? ["mode:advance-qassa-athar"]
        : ["mode:submit-qassa-athar-guess"],
    activeRound: { id: "round-1", sequence: 1, status: "active" },
    modeState,
  } as unknown as GameplayRuntimeSnapshot;
  const value = {
    snapshot: {
      sessionId: "preview",
      revision: 1,
      serverTimestamp: NOW,
      teams: [
        { id: A, name: "الفريق الأول", active: true },
        { id: B, name: "الفريق الثاني", active: true },
      ],
      participants: [
        { id: "p-1", displayName: "محمد", teamId: A, role: "player" },
        { id: "p-2", displayName: "سارة", teamId: A, role: "player" },
        { id: "p-3", displayName: "خالد", teamId: B, role: "player" },
      ],
      availableActions: [],
    },
    connection: "connected",
    // Frozen at the snapshot's own instant, so the clock reads 38 and stays.
    snapshotReceivedAtMs: Date.now(),
    gameplayCommand: () => undefined,
    resync: () => undefined,
  } as never;

  if (surface !== "tv") {
    return (
      <LiveSessionContext.Provider value={value}>
        <div className="fixed inset-0 z-[9999] overflow-y-auto bg-white">
          <MobileGameplayShell
            participantId={
              surface === "waiting"
                ? "p-3"
                : surface === "captain"
                  ? "p-1"
                  : "p-2"
            }
          >
            <QassaAtharGameplayPanel runtime={runtime} />
          </MobileGameplayShell>
        </div>
      </LiveSessionContext.Provider>
    );
  }

  return (
    <LiveSessionContext.Provider value={value}>
      <CountdownSurfaceProvider surface="stage">
        {/* The approved 1600×900 frame, with the Match header and the footer
            button stood in for by blocks of the mock's own heights. */}
        <div
          dir="rtl"
          data-testid="qassa-athar-bench"
          className="fixed left-0 top-0 z-[9999] box-border flex h-[900px] w-[1600px] flex-col gap-[18px] overflow-hidden bg-white px-[60px] pb-[26px] pt-[22px]"
        >
          <div className="flex h-[60px] shrink-0 items-center justify-center rounded-full border-2 border-dashed border-brand-dash text-small text-brand-slate">
            هيدر الماتش (الشعار · النتيجة · الكابتن)
          </div>
          <div
            data-testid="qassa-athar-bench-stage"
            className="flex min-h-0 flex-1 flex-col"
          >
            <QassaAtharGameplayPanel runtime={runtime} />
          </div>
          <div className="flex h-[46px] shrink-0 items-center justify-end">
            <span className="inline-flex min-h-[46px] items-center rounded-full border-[3px] border-[hsl(var(--brand-navy))] bg-white px-5 text-body font-bold">
              العودة إلى اللوحة
            </span>
          </div>
        </div>
      </CountdownSurfaceProvider>
    </LiveSessionContext.Provider>
  );
}
