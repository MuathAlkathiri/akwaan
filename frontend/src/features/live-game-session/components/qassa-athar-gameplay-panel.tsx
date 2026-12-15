"use client";

import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Check, Search, X } from "lucide-react";
import { BidiText } from "@/components/akwaan/bidi-text";
import { cn } from "@/lib/utils";
import { teamIdentityOf } from "@/lib/team-identity";
import { ChallengeCountdown } from "../match/components/challenge-countdown";
import {
  ChallengeContextStrip,
  TeamDot,
  useChallengeContext,
} from "../match/components/challenge-context-strip";
import { ChallengeFrame } from "../match/components/challenge-frame";
import { MobileActionArea } from "../match/components/mobile-action-area";
import { useMobileSurface } from "../match/components/mobile-gameplay-shell";
import { useInteractionDeadline } from "../hooks/use-interaction-deadline";
import { useLiveSession } from "../hooks/live-session-context";
import type { GameplayRuntimeSnapshot } from "../model";
import {
  QASSA_ATHAR_CHALLENGE_NAME,
  qassaAtharClueText,
  qassaAtharGuessCountLabel,
  qassaAtharPointsLabel,
  qassaAtharTableDensity,
  qassaAtharVerdictText,
  readQassaAtharView,
  searchQassaAtharAnimals,
  type QassaAtharCellView,
  type QassaAtharColumnView,
  type QassaAtharClueView,
  type QassaAtharRowView,
  type QassaAtharView,
} from "../match/qassa-athar.presentation";

/**
 * «خمّن المخفي» — a hidden animal and the table of guesses that closes in on it.
 *
 * One component for the three surfaces, because the server already decided
 * what each may know and none of them is told the animal. The shared screen is
 * the table: every guess, judged, for both teams to read. The deciding phone
 * is the search list and one button. A teammate's phone and the waiting team's
 * phone are the same summary with nothing to press.
 *
 * Green and red here only ever mean «يطابق» and «ما يطابق», always as a fill
 * under navy text and a navy border, and always with a glyph and words beside
 * the colour.
 */

const NAVY = "border-[3px] border-[hsl(var(--brand-navy))]";
const GOLD_ACTION =
  "inline-flex min-h-[56px] items-center justify-center gap-2 rounded-full border-[3px] border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-gold))] px-7 font-display text-h3 font-extrabold text-[hsl(var(--brand-navy))] shadow-[4px_5px_0_hsl(var(--brand-navy))] disabled:shadow-none";
const SUBMIT_COMMAND = "submit-qassa-athar-guess";
const ADVANCE_COMMAND = "advance-qassa-athar";

type Density = ReturnType<typeof qassaAtharTableDensity>;

function VerdictDisc({
  cell,
  size,
  columns,
}: {
  cell: QassaAtharCellView;
  size: number;
  columns: readonly QassaAtharColumnView[];
}) {
  const Icon =
    cell.verdict === "match"
      ? Check
      : cell.verdict === "mismatch"
        ? X
        : cell.verdict === "higher"
          ? ArrowUp
          : ArrowDown;
  return (
    <span
      style={{ width: size, height: size }}
      className={cn(
        "relative inline-flex flex-none items-center justify-center rounded-full border-2 border-[hsl(var(--brand-navy))]",
        cell.verdict === "match" ? "bg-brand-mint" : "bg-brand-coral",
      )}
    >
      <Icon
        aria-hidden
        strokeWidth={3}
        style={{ width: size * 0.58, height: size * 0.58 }}
      />
      <span className="sr-only">{qassaAtharVerdictText(cell, columns)}</span>
    </span>
  );
}

function Legend() {
  const item = (tone: "mint" | "coral", Icon: typeof Check, text: string) => (
    <span className="inline-flex items-center gap-2 text-small font-semibold">
      <span
        aria-hidden
        className={cn(
          "inline-flex size-[22px] items-center justify-center rounded-full border-2 border-[hsl(var(--brand-navy))]",
          tone === "mint" ? "bg-brand-mint" : "bg-brand-coral",
        )}
      >
        <Icon className="size-3" strokeWidth={3.5} />
      </span>
      {text}
    </span>
  );
  return (
    <div
      className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1"
      data-testid="qassa-athar-legend"
    >
      {item("mint", Check, "يطابق الحيوان المخفي")}
      {item("coral", X, "ما يطابق")}
      {item("coral", ArrowUp, "السهم: الحيوان المخفي أكبر أو أكثر")}
      {item("coral", ArrowDown, "السهم لتحت: أصغر أو أقل")}
    </div>
  );
}

/**
 * Row height by density. Fixed rather than flexible on purpose: the Match
 * zooms the whole stage to fit the room's screen (`FitStage`), and a table
 * that could squeeze would be squeezed to its minimum before anything zoomed.
 * Four rows are the approved 58px; eight tight rows come to the same table
 * height as six snug ones, so the card stops growing after the sixth guess.
 */
const QASSA_ATHAR_ROW_HEIGHT = { roomy: 58, snug: 48, tight: 38 } as const;

/** The clue table: every guess of the round, judged, one row each. */
function ClueTable({
  view,
  teamName,
  dotOf,
}: {
  view: QassaAtharView;
  teamName: (teamId: string) => string;
  dotOf: (teamId: string) => string;
}) {
  const choosing = view.phase === "awaiting_guess" && view.activeTeamId;
  // Nobody found it: the animal's own row closes the table, so the room sees
  // what the answer's values were.
  const answer =
    view.phase === "exhausted" && view.reveal?.answerCells?.length
      ? { nameAr: view.reveal.nameAr, cells: view.reveal.answerCells }
      : undefined;
  const rowCount = view.rows.length + (choosing ? 1 : 0) + (answer ? 1 : 0);
  // Eight spent guesses plus the answer row is the fullest the table gets;
  // it draws at the same overall height as eight rows.
  const packed = rowCount > 8;
  const density: Density = qassaAtharTableDensity(rowCount);
  const tight = density === "tight";
  const roomy = density === "roomy";
  const cellBase = cn(
    "box-border flex min-h-0 items-center overflow-hidden",
    tight ? "rounded-[10px]" : "rounded-[14px]",
  );
  const disc = roomy ? 28 : tight ? 20 : 24;

  const guessCell = (row: QassaAtharRowView) => (
    <div
      key={`g-${row.guessNumber}`}
      role="rowheader"
      data-testid={`qassa-athar-row-${row.guessNumber}`}
      data-kind={row.kind}
      {...(row.kind === "guess" && row.correct
        ? { "data-correct": "true" }
        : {})}
      className={cn(
        cellBase,
        "gap-2.5 px-3.5",
        row.kind === "guess"
          ? cn(
              NAVY,
              "shadow-[3px_4px_0_hsl(var(--brand-navy))]",
              row.correct ? "bg-[hsl(var(--brand-gold))]" : "bg-white",
            )
          : "border-[3px] border-dashed border-brand-dash bg-white",
      )}
    >
      <TeamDot className={dotOf(row.teamId)} />
      {row.kind === "guess" ? (
        <div
          className={cn(
            "flex min-w-0",
            roomy ? "flex-col" : "flex-1 items-baseline justify-between gap-2",
          )}
        >
          <span
            className={cn(
              "truncate font-display font-extrabold leading-heading",
              roomy ? "text-[20px]" : tight ? "text-[16px]" : "text-[18px]",
            )}
          >
            {row.nameAr}
          </span>
          <span
            className={cn(
              "shrink-0 text-caption font-semibold",
              row.correct
                ? "text-[hsl(var(--brand-navy))]"
                : "text-brand-slate",
            )}
          >
            {roomy ? `${teamName(row.teamId)} · ` : ""}تخمين{" "}
            <span className="akwaan-numeral">{row.guessNumber}</span>
          </span>
        </div>
      ) : (
        <span className="truncate text-body font-bold text-brand-plum">
          انتهى الوقت
        </span>
      )}
    </div>
  );

  const valueCell = (cell: QassaAtharCellView, rowKey: string) => (
    <div
      key={`c-${rowKey}-${cell.column}`}
      role="cell"
      data-testid={`qassa-athar-cell-${rowKey}-${cell.column}`}
      data-verdict={cell.verdict}
      className={cn(
        cellBase,
        NAVY,
        "justify-between gap-1.5 px-3",
        cell.verdict === "match" ? "bg-brand-mint-tint" : "bg-brand-coral-tint",
      )}
    >
      {/* Wraps rather than truncates: on a narrow stage «190 كجم» used to
          come out as «19…», which is no clue at all. Two lines fit every
          row height; a word longer than the cell breaks rather than hides. */}
      <span
        data-testid="qassa-athar-cell-label"
        className={cn(
          "line-clamp-2 min-w-0 font-display font-bold leading-[1.1] [overflow-wrap:anywhere]",
          /^[\d.]+$/.test(cell.labelAr) && "akwaan-numeral",
          roomy ? "text-[17px]" : tight ? "text-[14px]" : "text-[16px]",
        )}
      >
        {cell.labelAr}
      </span>
      <VerdictDisc cell={cell} size={disc} columns={view.columns} />
    </div>
  );

  const blank = (key: string) => (
    <div
      key={key}
      role="cell"
      className={cn(
        cellBase,
        "border-2 border-dashed border-brand-dash bg-white",
      )}
    />
  );

  return (
    <div
      role="table"
      aria-label="جدول الأدلة"
      data-testid="qassa-athar-table"
      data-density={density}
      data-rows={rowCount}
      className="grid shrink-0"
      style={{
        // A value column is never narrower than its widest value: a squeezed
        // column used to cut «190 كجم» to «19…» without anything overflowing,
        // so FitStage kept the stage large. Too narrow now overflows instead,
        // and the whole stage is zoomed down until every value shows.
        gridTemplateColumns: `220px repeat(${Math.max(view.columns.length, 1)}, minmax(max-content, 1fr))`,
        gap: packed ? 4 : tight ? 5 : 8,
        gridTemplateRows: `${tight ? 32 : 38}px repeat(${Math.max(rowCount, 1)}, ${packed ? 34 : QASSA_ATHAR_ROW_HEIGHT[density]}px)`,
      }}
    >
      {["التخمين", ...view.columns.map((column) => column.labelAr)].map(
        (label) => (
          <div
            key={label}
            role="columnheader"
            className="box-border flex items-center justify-center rounded-full border-2 border-[hsl(var(--brand-navy))] bg-brand-lavender text-[15px] font-bold"
          >
            {label}
          </div>
        ),
      )}
      {view.rows.map((row) => [
        guessCell(row),
        ...(row.kind === "guess"
          ? row.cells.map((cell) => valueCell(cell, String(row.guessNumber)))
          : view.columns.map((column) =>
              blank(`t-${row.guessNumber}-${column.key}`),
            )),
      ])}
      {answer && (
        <>
          <div
            role="rowheader"
            data-testid="qassa-athar-answer-row"
            className={cn(
              cellBase,
              NAVY,
              "justify-between gap-2 bg-[hsl(var(--brand-gold))] px-3.5 shadow-[3px_4px_0_hsl(var(--brand-navy))]",
            )}
          >
            <span className="truncate font-display text-[16px] font-extrabold">
              {answer.nameAr}
            </span>
            <span className="flex-none text-[12px] font-bold">الجواب</span>
          </div>
          {answer.cells.map((cell) => valueCell(cell, "answer"))}
        </>
      )}
      {choosing && view.activeTeamId && (
        <>
          <div
            role="rowheader"
            data-testid="qassa-athar-turn-row"
            className={cn(
              cellBase,
              "gap-2.5 border-[3px] border-dashed border-brand-dash bg-white px-3.5",
            )}
          >
            <TeamDot className={dotOf(view.activeTeamId)} />
            {/* A long team name wraps under the dot rather than losing «يختارون». */}
            <span className="line-clamp-2 min-w-0 text-[15px] font-bold leading-[1.15] text-brand-plum">
              {teamName(view.activeTeamId)} يختارون…
            </span>
          </div>
          {view.columns.map((column) => blank(`turn-${column.key}`))}
        </>
      )}
    </div>
  );
}

function RoundDashes({ view, width }: { view: QassaAtharView; width: number }) {
  return (
    <div
      role="img"
      aria-label={`الجولة ${view.roundNumber} من ${view.roundCount}`}
      className="flex gap-1.5"
    >
      {Array.from({ length: view.roundCount }, (_, index) => (
        <span
          key={index}
          style={{ width }}
          className={cn(
            "box-border h-2.5 rounded-full border-2 border-[hsl(var(--brand-navy))]",
            index <= view.roundIndex
              ? "bg-[hsl(var(--brand-gold))]"
              : "bg-brand-mist",
          )}
        />
      ))}
    </div>
  );
}

/** «لو عرفتوه الحين تاخذون …» and the three-step ladder it is falling down. */
function PointsCard({ view }: { view: QassaAtharView }) {
  return (
    <div
      className={cn(
        "flex w-full flex-col items-center gap-1.5 rounded-[18px] bg-brand-paper px-4 py-3",
        NAVY,
      )}
      data-testid="qassa-athar-points"
    >
      <span className="text-small font-semibold text-brand-slate">
        لو عرفتوه الحين تاخذون
      </span>
      <span className="font-display text-[26px] font-extrabold leading-heading">
        {qassaAtharPointsLabel(view.pointsNow)}
      </span>
      <div
        role="img"
        aria-label={`باقي ${qassaAtharPointsLabel(view.pointsNow)} من ${view.maxPoints}`}
        className="flex gap-1.5"
      >
        {Array.from({ length: view.maxPoints }, (_, index) => (
          <span
            key={index}
            className={cn(
              "box-border h-2.5 w-[52px] rounded-full border-2 border-[hsl(var(--brand-navy))]",
              index < view.pointsNow
                ? "bg-[hsl(var(--brand-gold))]"
                : "bg-brand-mist",
            )}
          />
        ))}
      </div>
      <span className="text-center text-small font-semibold text-brand-slate">
        التخمين <span className="akwaan-numeral">{view.guessNumber}</span> من{" "}
        <span className="akwaan-numeral">{view.maxGuesses}</span> · كل تخمين
        ينقّص النقاط
      </span>
    </div>
  );
}

/** The animal, released: who found it, on which guess, for how much. */
function RevealSticker({
  view,
  teamName,
  dotOf,
  compact = false,
}: {
  view: QassaAtharView;
  teamName: (teamId: string) => string;
  dotOf: (teamId: string) => string;
  compact?: boolean;
}) {
  const reveal = view.reveal;
  if (!reveal) return null;
  const chip =
    "inline-flex min-h-[34px] items-center rounded-full border-2 border-[hsl(var(--brand-navy))] bg-white px-3.5 text-body font-bold";
  return (
    <div
      data-testid="qassa-athar-reveal"
      data-outcome={reveal.outcome}
      className={cn(
        "akwaan-rise relative flex w-full flex-col items-center gap-2 rounded-3xl px-[18px] pb-[18px] pt-[22px] text-center",
        NAVY,
        reveal.outcome === "won"
          ? "bg-[hsl(var(--brand-gold))] shadow-[6px_7px_0_hsl(var(--brand-navy))]"
          : "bg-brand-wash",
      )}
    >
      {reveal.outcome === "won" && (
        <span className="absolute -top-[18px] right-[18px] inline-flex min-h-9 -rotate-[4deg] items-center rounded-xl border-[3px] border-[hsl(var(--brand-navy))] bg-brand-mint px-4 font-display text-[18px] font-extrabold">
          عرفوه!
        </span>
      )}
      <span className="text-[15px] font-semibold">الحيوان المخفي كان</span>
      <span
        data-testid="qassa-athar-reveal-name"
        className={cn(
          "font-display font-black leading-heading",
          compact ? "text-[40px]" : "text-[56px]",
        )}
      >
        {reveal.nameAr}
      </span>
      {reveal.winnerTeamId ? (
        <span className="inline-flex items-center gap-2.5 font-display text-[20px] font-extrabold">
          <TeamDot className={dotOf(reveal.winnerTeamId)} />
          {teamName(reveal.winnerTeamId)}
        </span>
      ) : (
        <span className="font-display text-[20px] font-extrabold">
          ما أحد عرفه
        </span>
      )}
      <div className="flex flex-wrap justify-center gap-2">
        {reveal.outcome === "won" ? (
          <>
            <span className={chip}>
              + {qassaAtharPointsLabel(reveal.points)}
            </span>
            <span className={chip}>
              بعد {qassaAtharGuessCountLabel(reveal.guessesUsed)}
            </span>
          </>
        ) : (
          <span className={chip}>بدون نقاط</span>
        )}
      </div>
    </div>
  );
}

function ClueSummary({
  clues,
  columns,
}: {
  clues: QassaAtharClueView[];
  columns: readonly QassaAtharColumnView[];
}) {
  return (
    <section
      aria-label="خلاصة الأدلة"
      data-testid="qassa-athar-summary"
      className="flex shrink-0 flex-col gap-2 rounded-[14px] border-2 border-[hsl(var(--brand-navy))] bg-brand-lavender px-3 py-2.5"
    >
      <span className="font-display text-small font-extrabold">
        اللي عرفناه لين الحين
      </span>
      {clues.length ? (
        <ul className="flex flex-wrap gap-1.5">
          {clues.map((clue) => (
            <li
              key={`${clue.column}-${clue.kind}-${clue.value}`}
              data-kind={clue.kind}
              className={cn(
                "inline-flex min-h-[26px] items-center rounded-full border-2 border-[hsl(var(--brand-navy))] px-2.5 text-small font-bold",
                clue.kind === "confirmed" && "bg-brand-mint",
                clue.kind === "excluded" && "bg-brand-coral",
                (clue.kind === "above" || clue.kind === "below") && "bg-white",
              )}
            >
              {qassaAtharClueText(clue, columns)}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-small font-semibold text-brand-slate">
          لسا ما فيه أدلة. أول تخمين يفتح الجدول.
        </p>
      )}
    </section>
  );
}

export function QassaAtharGameplayPanel({
  runtime,
}: {
  runtime: GameplayRuntimeSnapshot;
}) {
  const { snapshot, gameplayCommand, connection } = useLiveSession();
  const phone = useMobileSurface();
  const context = useChallengeContext();
  const view = useMemo(
    () => readQassaAtharView(runtime.modeState),
    [runtime.modeState],
  );
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string>();
  /**
   * Presentational only: `gameplayCommand` is fire-and-forget, so this closes
   * the window in which a second tap could send a second guess. The server's
   * next snapshot — a new guess number — is what releases it.
   */
  const [pending, setPending] = useState(false);

  const live = connection === "connected";
  const ended =
    view.phase === "won" ||
    view.phase === "exhausted" ||
    view.phase === "completed";
  const remainingMs = useInteractionDeadline(
    view.deadlineAt,
    view.phase !== "awaiting_guess",
  );
  const can = (action: string) =>
    runtime.availableActions.includes(`mode:${action}`);

  const teamName = (teamId: string) =>
    snapshot?.teams.find((team) => team.id === teamId)?.name ?? "الفريق";
  const dotOf = (teamId: string) =>
    teamIdentityOf(teamId, snapshot?.teams ?? []).dot;
  const holderName =
    snapshot?.participants.find(
      (person) => person.id === view.assignedParticipantId,
    )?.displayName ?? "لاعب الفريق";

  const send = (
    commandType: string,
    payload: Record<string, string | number | boolean | null> = {},
  ) =>
    gameplayCommand("gameplay-command", {
      roundId: runtime.activeRound?.id,
      commandType,
      payload,
    });

  // A new guess slot, a new round or a new phase: whatever this phone had
  // typed or picked belonged to the turn that just ended.
  const turnKey = `${view.phase}:${view.roundIndex}:${view.guessNumber}`;
  const [seenTurn, setSeenTurn] = useState(turnKey);
  if (seenTurn !== turnKey) {
    setSeenTurn(turnKey);
    setPending(false);
    setSelectedId(undefined);
    setQuery("");
  }

  const guessedIds = new Set(
    view.rows.flatMap((row) => (row.kind === "guess" ? [row.animalId] : [])),
  );
  const canGuess =
    view.phase === "awaiting_guess" &&
    view.isActiveTeam &&
    view.isAssignedActor &&
    live &&
    can(SUBMIT_COMMAND);
  const selected = view.animals.find((animal) => animal.id === selectedId);

  const submit = () => {
    if (!canGuess || pending || !selected || guessedIds.has(selected.id))
      return;
    setPending(true);
    send(SUBMIT_COMMAND, {
      animalId: selected.id,
      ...(view.ownAssignmentSequence !== undefined
        ? { assignmentSequence: view.ownAssignmentSequence }
        : {}),
    });
  };

  const lastRound = view.roundNumber >= view.roundCount;
  const advance = ended &&
    view.phase !== "completed" &&
    can(ADVANCE_COMMAND) && (
      <button
        type="button"
        onClick={() => send(ADVANCE_COMMAND)}
        disabled={!live}
        className={GOLD_ACTION}
        data-testid="qassa-athar-advance"
      >
        {lastRound ? "نشوف النتيجة" : `كمّلوا للجولة ${view.roundNumber + 1}`}
      </button>
    );

  const recap = view.phase === "completed" && view.result && (
    <section
      className="flex min-h-0 flex-1 flex-col items-center justify-center gap-5"
      data-testid="qassa-athar-recap"
    >
      {view.result.winnerTeamId ? (
        <p
          className="inline-flex items-center gap-2.5 rounded-full border-[3px] border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-gold))] px-6 py-2 font-display text-h3 font-black shadow-[4px_5px_0_hsl(var(--brand-navy))]"
          data-testid="qassa-athar-recap-winner"
        >
          <TeamDot className={dotOf(view.result.winnerTeamId)} />
          فاز {teamName(view.result.winnerTeamId)} بالتحدي
        </p>
      ) : (
        <p
          className="font-display text-h3 font-black"
          data-testid="qassa-athar-tie"
        >
          تعادل! الفريقين خلصوا بنفس المجموع.
        </p>
      )}
      <div className="grid w-full max-w-3xl grid-cols-2 gap-4">
        {view.teamIds.map((teamId) => (
          <div
            key={teamId}
            className={cn(
              "flex min-h-[130px] flex-col items-center justify-center gap-1.5 rounded-3xl p-4 text-center",
              NAVY,
              view.result?.winnerTeamId === teamId
                ? "bg-[hsl(var(--brand-gold))] shadow-[5px_6px_0_hsl(var(--brand-navy))]"
                : "bg-white",
            )}
          >
            <p className="inline-flex items-center gap-2.5 font-display text-h3 font-extrabold">
              <TeamDot className={dotOf(teamId)} />
              {teamName(teamId)}
            </p>
            <p className="akwaan-numeral text-numeral font-bold">
              {view.result?.totals[teamId] ?? 0}
            </p>
          </div>
        ))}
      </div>
    </section>
  );

  const preparing = view.phase === "preparing" && (
    <p
      className="py-8 text-center text-lead font-bold text-brand-slate"
      data-testid="qassa-athar-preparing"
    >
      نخبّي الحيوان…
    </p>
  );

  if (!phone) {
    const guessesOf = (teamId: string) =>
      view.rows.flatMap((row) =>
        row.kind === "guess" && row.teamId === teamId ? [row.nameAr] : [],
      );
    const statusCard = (teamId: string) => {
      const names = guessesOf(teamId);
      const active =
        view.phase === "awaiting_guess" && view.activeTeamId === teamId;
      const won = ended && view.reveal?.winnerTeamId === teamId;
      const label = won
        ? "كسبوا الجولة"
        : active
          ? "الدور عليهم"
          : ended
            ? names.length
              ? `لعبوا ${qassaAtharGuessCountLabel(names.length)}`
              : "ما خمّنوا"
            : "خمّنوا قبل";
      const chip = won
        ? `+ ${qassaAtharPointsLabel(view.reveal?.points ?? 0)}`
        : active
          ? "يختارون…"
          : ended
            ? names.join("، ") || "—"
            : (names[names.length - 1] ?? "لسا ما خمّنوا");
      return (
        <div
          key={teamId}
          data-testid={`qassa-athar-status-${teamId}`}
          className={cn(
            "flex min-w-0 flex-1 items-center justify-between gap-3.5 rounded-[18px] bg-brand-paper px-5 py-2.5",
            NAVY,
          )}
        >
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="text-[15px] font-semibold text-brand-slate">
              {label}
            </span>
            <span className="inline-flex items-center gap-2.5 font-display text-[22px] font-extrabold leading-heading">
              <TeamDot className={dotOf(teamId)} />
              <span className="truncate">{teamName(teamId)}</span>
            </span>
          </div>
          <span
            className={cn(
              "inline-flex min-h-9 min-w-0 items-center truncate rounded-full border-2 border-[hsl(var(--brand-navy))] px-3.5 text-body font-bold",
              won || active ? "bg-[hsl(var(--brand-gold))]" : "bg-white",
            )}
          >
            <span className="truncate">{chip}</span>
          </span>
        </div>
      );
    };

    return (
      <section
        dir="rtl"
        data-testid="qassa-athar-panel"
        data-phase={view.phase}
        className="flex min-h-0 flex-1 flex-col gap-[18px] text-[hsl(var(--brand-navy))]"
      >
        <ChallengeContextStrip
          {...(context.eyebrow ? { eyebrow: context.eyebrow } : {})}
          title={context.title ?? QASSA_ATHAR_CHALLENGE_NAME}
          aside={
            <div className="flex items-center gap-4">
              <span className="text-[20px] font-bold">
                {view.phase === "completed"
                  ? "نتيجة التحدي"
                  : `${ended ? "اكتملت الجولة" : "الجولة"} ${view.roundNumber} من ${view.roundCount}`}
              </span>
              <RoundDashes view={view} width={44} />
            </div>
          }
        />
        {preparing}
        {view.phase !== "preparing" && (
          /* Never clips. A card that hid its overflow shrank on a short
              screen and cut the table's last rows and numbers off, and
              FitStage, which only sees overflow that shows, never zoomed it
              down. Too big now spills, and FitStage shrinks the stage. */
          <main
            className={cn(
              "flex flex-1 flex-col items-stretch gap-5 rounded-[28px] bg-brand-paper px-4 py-4 lg:flex-row lg:gap-9 lg:px-8 lg:py-[22px] shadow-[7px_8px_0_hsl(var(--brand-navy))]",
              NAVY,
            )}
          >
            {view.phase === "completed" && recap ? (
              recap
            ) : (
              <>
                <div className="flex min-w-0 flex-col gap-3.5 lg:min-h-0 lg:flex-1">
                  <div className="flex shrink-0 flex-wrap items-baseline justify-between gap-x-4">
                    <h2 className="font-display text-[24px] font-extrabold leading-heading md:text-[34px]">
                      {ended ? "هذي كانت الأدلة" : "وش هو الحيوان المخفي؟"}
                    </h2>
                    <span className="text-body font-semibold text-brand-slate">
                      {!ended
                        ? view.rows.length
                          ? "اقرأوا الأدلة من تخمينات الخصم قبل ما تخمّنون…"
                          : "كل تخمين ينكشف للفريقين"
                        : view.reveal?.outcome === "won"
                          ? `${qassaAtharGuessCountLabel(view.reveal.guessesUsed)} والحيوان انكشف`
                          : `${qassaAtharGuessCountLabel(view.rows.length)} وما أحد عرفه`}
                    </span>
                  </div>
                  {/* Below a laptop the columns keep a readable width and the
                      table scrolls sideways on its own. */}
                  <div className="max-lg:overflow-x-auto max-lg:pb-1.5 max-lg:ps-1.5 max-lg:[&>[role=table]]:min-w-[34rem]">
                    <ClueTable view={view} teamName={teamName} dotOf={dotOf} />
                  </div>
                  <Legend />
                </div>
                <aside className="flex w-full flex-none flex-col items-center justify-center gap-3 lg:w-[320px]">
                  {ended ? (
                    <>
                      <RevealSticker
                        view={view}
                        teamName={teamName}
                        dotOf={dotOf}
                      />
                      {advance}
                      <span className="text-center text-small font-semibold text-brand-slate">
                        {lastRound
                          ? "خلصت الجولات الثلاث."
                          : "الجولة الجاية بحيوان جديد…"}
                      </span>
                    </>
                  ) : (
                    <>
                      <div className="relative flex size-[118px] items-center justify-center rounded-full border-[3px] border-[hsl(var(--brand-navy))] bg-brand-wash shadow-[5px_6px_0_hsl(var(--brand-navy))]">
                        <span
                          aria-hidden
                          className="font-display text-[72px] font-black leading-none text-brand-plum"
                        >
                          ؟
                        </span>
                      </div>
                      <span className="font-display text-[19px] font-extrabold">
                        الحيوان المخفي
                      </span>
                      {remainingMs !== undefined && (
                        <ChallengeCountdown
                          remainingMs={remainingMs}
                          size="md"
                        />
                      )}
                      <PointsCard view={view} />
                    </>
                  )}
                </aside>
              </>
            )}
          </main>
        )}
        {view.phase !== "preparing" && view.phase !== "completed" && (
          <div className="flex shrink-0 flex-col gap-3 sm:flex-row sm:gap-5">
            {view.teamIds.map(statusCard)}
          </div>
        )}
      </section>
    );
  }

  const results = searchQassaAtharAnimals(view.animals, query);
  const waitingTeamId = view.activeTeamId;
  return (
    <>
      <ChallengeFrame
        progressLabel={
          view.phase === "completed"
            ? "نتيجة التحدي"
            : `الجولة ${view.roundNumber} من ${view.roundCount}`
        }
        progressValue={
          view.phase === "completed"
            ? 100
            : (view.roundNumber / view.roundCount) * 100
        }
        compact
        aside={
          remainingMs !== undefined ? (
            <ChallengeCountdown remainingMs={remainingMs} />
          ) : null
        }
        className="flex min-h-0 flex-1 flex-col"
      >
        <div
          dir="rtl"
          data-testid="qassa-athar-panel"
          data-phase={view.phase}
          className="flex min-h-0 flex-1 flex-col gap-3 text-[hsl(var(--brand-navy))]"
        >
          {preparing}
          {recap}

          {!ended && view.phase !== "preparing" && (
            <p className="shrink-0 text-small font-semibold text-brand-slate">
              التخمين <span className="akwaan-numeral">{view.guessNumber}</span>{" "}
              من <span className="akwaan-numeral">{view.maxGuesses}</span> · لو
              عرفتوه تاخذون {qassaAtharPointsLabel(view.pointsNow)}
            </p>
          )}

          {view.phase !== "preparing" && view.phase !== "completed" && (
            <ClueSummary clues={view.clues} columns={view.columns} />
          )}

          {ended && view.phase !== "completed" && (
            <div className="pt-4">
              <RevealSticker
                view={view}
                teamName={teamName}
                dotOf={dotOf}
                compact
              />
            </div>
          )}

          {canGuess && (
            <>
              <label className="flex min-h-[52px] shrink-0 items-center gap-2.5 rounded-2xl border-[3px] border-[hsl(var(--brand-navy))] bg-white px-3.5">
                <Search
                  className="size-5 flex-none"
                  strokeWidth={2.5}
                  aria-hidden
                />
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  aria-label="ابحث عن حيوان"
                  placeholder="اكتب اسم الحيوان"
                  autoComplete="off"
                  data-testid="qassa-athar-search"
                  className="min-w-0 flex-1 border-0 bg-transparent text-[18px] font-semibold outline-none placeholder:text-brand-slate"
                />
              </label>
              <ul
                className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pb-1 pe-1"
                data-testid="qassa-athar-results"
              >
                {results.map((animal) => {
                  const guessed = guessedIds.has(animal.id);
                  const picked = animal.id === selectedId;
                  return (
                    <li key={animal.id}>
                      <button
                        type="button"
                        disabled={guessed || pending}
                        aria-pressed={picked}
                        onClick={() => setSelectedId(animal.id)}
                        data-testid={`qassa-athar-animal-${animal.id}`}
                        className={cn(
                          "flex min-h-[52px] w-full items-center justify-between rounded-[14px] px-4 text-[17px] font-bold",
                          guessed
                            ? "border-[3px] border-dashed border-brand-dash bg-white text-brand-plum"
                            : cn(
                                NAVY,
                                "shadow-[3px_4px_0_hsl(var(--brand-navy))]",
                                picked
                                  ? "bg-[hsl(var(--brand-gold))]"
                                  : "bg-white",
                              ),
                        )}
                      >
                        <span>{animal.nameAr}</span>
                        {guessed ? (
                          <span className="text-small font-semibold">
                            اتخمّن قبل
                          </span>
                        ) : (
                          picked && (
                            <Check
                              className="size-5"
                              strokeWidth={3}
                              aria-hidden
                            />
                          )
                        )}
                      </button>
                    </li>
                  );
                })}
                {!results.length && (
                  <li className="py-3 text-center text-small font-semibold text-brand-slate">
                    ما لقينا حيوان بهالاسم في القائمة.
                  </li>
                )}
              </ul>
              <MobileActionArea className="pt-1">
                <button
                  type="button"
                  onClick={submit}
                  disabled={!selected || pending}
                  data-testid="qassa-athar-submit"
                  className={cn(
                    GOLD_ACTION,
                    "w-full",
                    !selected && "bg-brand-lavender text-lead",
                  )}
                >
                  {selected
                    ? `خمّنوا: ${selected.nameAr}`
                    : "اختاروا حيوان من القائمة"}
                </button>
              </MobileActionArea>
            </>
          )}

          {view.phase === "awaiting_guess" && !canGuess && (
            <p
              data-testid="qassa-athar-waiting"
              className="rounded-[14px] border-2 border-dashed border-brand-dash bg-brand-lavender px-3.5 py-3 text-center text-body font-bold text-brand-plum"
            >
              {view.isActiveTeam ? (
                <>
                  القرار عند <BidiText>{holderName}</BidiText>
                </>
              ) : (
                waitingTeamId && `${teamName(waitingTeamId)} يختارون…`
              )}
            </p>
          )}
        </div>
      </ChallengeFrame>
      {canGuess && (
        <p className="shrink-0 pt-2 text-center text-small font-semibold text-brand-slate">
          اللي عليه القرار بس هو اللي يرسل التخمين
        </p>
      )}
    </>
  );
}
