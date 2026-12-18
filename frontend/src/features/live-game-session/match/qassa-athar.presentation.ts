export const QASSA_ATHAR_MODE_KEY = "qassa-athar";
export const QASSA_ATHAR_CHALLENGE_NAME = "خمّن المخفي";

/**
 * «خمّن المخفي» as the server projects it.
 *
 * Nothing here knows the hidden animal. A row arrives already judged — each
 * cell carries the guessed animal's own value and a verdict — and the animal's
 * name only appears once the round has ended and the server releases it. So no
 * client can work the answer out early by reading its own state.
 */

/**
 * One column of the clue table, as the server declares it.
 *
 * The columns are data: the animal list says which exist and in what order,
 * and no screen names one. `categorical` cells are a match or not; `ordinal`
 * and `numeric` cells can also point up or down.
 */
export interface QassaAtharColumnView {
  key: string;
  labelAr: string;
  kind: "categorical" | "ordinal" | "numeric";
}

/** `higher` / `lower` describe the hidden animal relative to the guess. */
export type QassaAtharVerdict = "match" | "mismatch" | "higher" | "lower";

export interface QassaAtharCellView {
  column: string;
  value: string | number;
  labelAr: string;
  verdict: QassaAtharVerdict;
}

export type QassaAtharRowView =
  | {
      kind: "guess";
      guessNumber: number;
      teamId: string;
      animalId: string;
      nameAr: string;
      cells: QassaAtharCellView[];
      /** True only on the guess that found the animal. */
      correct: boolean;
    }
  | { kind: "timeout"; guessNumber: number; teamId: string };

export type QassaAtharClueView =
  | {
      column: string;
      kind: "confirmed" | "excluded";
      value: string | number;
      labelAr: string;
    }
  | {
      column: string;
      kind: "above" | "below";
      value: string | number;
      labelAr: string;
      animalId: string;
      animalNameAr: string;
    };

export interface QassaAtharRoundResultView {
  roundIndex: number;
  outcome: "won" | "exhausted";
  animalId: string;
  nameAr: string;
  winnerTeamId: string | null;
  points: number;
  /** Guess slots the round used, timeouts included. */
  guessesUsed: number;
  /**
   * The hidden animal's own row. Sent only when nobody found it: a won round
   * already has that row on the table, as the winning guess.
   */
  answerCells?: QassaAtharCellView[];
}

/** An animal as the search list knows it: its name and other names for it. */
export interface QassaAtharAnimalView {
  id: string;
  nameAr: string;
  aliasesAr?: string[];
}

export interface QassaAtharView {
  phase:
    | "preparing"
    | "awaiting_guess"
    | "revealing"
    | "won"
    | "exhausted"
    | "completed";
  roundIndex: number;
  roundNumber: number;
  roundCount: number;
  guessNumber: number;
  maxGuesses: number;
  /** What finding the animal on the current guess is worth. */
  pointsNow: number;
  maxPoints: number;
  activeTeamId?: string;
  deadlineAt?: string;
  teamIds: string[];
  /** The table's columns, in the order it draws them. */
  columns: QassaAtharColumnView[];
  rows: QassaAtharRowView[];
  clues: QassaAtharClueView[];
  /** The whole searchable list. Names only — no attributes travel with it. */
  animals: QassaAtharAnimalView[];
  /** Public on purpose: a team needs to know who to argue with. */
  assignedParticipantId?: string;
  ownAssignmentSequence?: number;
  /** The challenge's own standing. Never a Match score. */
  totals: Record<string, number>;
  reveal?: QassaAtharRoundResultView;
  result?: {
    winnerTeamId: string | null;
    tie: boolean;
    totals: Record<string, number>;
  };
  actorTeamId?: string;
  isActiveTeam: boolean;
  isAssignedActor: boolean;
}

const json = <T>(value: unknown, fallback: T): T => {
  if (typeof value !== "string") return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
};

export function readQassaAtharView(
  state: Record<string, string | number | boolean | null>,
): QassaAtharView {
  const roundIndex = Number(state.roundIndex ?? 0);
  const actorTeamId =
    typeof state.actorTeamId === "string" ? state.actorTeamId : undefined;
  const activeTeamId =
    typeof state.activeTeamId === "string" ? state.activeTeamId : undefined;
  const reveal = json<QassaAtharRoundResultView | undefined>(
    state.revealJson,
    undefined,
  );
  const result = json<QassaAtharView["result"]>(state.resultJson, undefined);
  return {
    phase: String(state.phase ?? "preparing") as QassaAtharView["phase"],
    roundIndex,
    roundNumber: roundIndex + 1,
    roundCount: Number(state.roundCount ?? 3),
    guessNumber: Number(state.guessNumber ?? 1),
    maxGuesses: Number(state.maxGuesses ?? 8),
    pointsNow: Number(state.pointsNow ?? 0),
    maxPoints: Number(state.maxPoints ?? 3),
    ...(activeTeamId ? { activeTeamId } : {}),
    ...(typeof state.deadlineAt === "string"
      ? { deadlineAt: state.deadlineAt }
      : {}),
    teamIds: json<string[]>(state.teamIdsJson, []),
    columns: json<QassaAtharColumnView[]>(state.columnsJson, []),
    rows: json<QassaAtharRowView[]>(state.rowsJson, []),
    clues: json<QassaAtharClueView[]>(state.cluesJson, []),
    animals: json<QassaAtharAnimalView[]>(state.animalsJson, []),
    ...(typeof state.assignedParticipantId === "string" &&
    state.assignedParticipantId
      ? { assignedParticipantId: state.assignedParticipantId }
      : {}),
    ...(typeof state.ownAssignmentSequence === "number"
      ? { ownAssignmentSequence: state.ownAssignmentSequence }
      : {}),
    totals: json<Record<string, number>>(state.totalsJson, {}),
    ...(reveal ? { reveal } : {}),
    ...(result ? { result } : {}),
    ...(actorTeamId ? { actorTeamId } : {}),
    isActiveTeam: Boolean(actorTeamId && actorTeamId === activeTeamId),
    isAssignedActor: state.isAssignedActor === true,
  };
}

/** «نقطة», «نقطتين», «3 نقاط» — never «2 نقاط». */
export function qassaAtharPointsLabel(points: number): string {
  if (points === 1) return "نقطة";
  if (points === 2) return "نقطتين";
  return `${points} نقاط`;
}

/** «تخمين واحد», «تخمينين», «4 تخمينات». */
export function qassaAtharGuessCountLabel(count: number): string {
  if (count === 1) return "تخمين واحد";
  if (count === 2) return "تخمينين";
  return `${count} تخمينات`;
}

const columnOf = (
  columns: readonly QassaAtharColumnView[],
  key: string,
): QassaAtharColumnView | undefined =>
  columns.find((column) => column.key === key);

/**
 * One chip of «اللي عرفناه لين الحين», in words.
 *
 * The chip states its verdict in text — «ما ياكل لحم», «الوزن أكثر من الحصان» —
 * because its colour may never be the only thing carrying it. A number is
 * named by its column, since «4» alone says nothing; a bound is named by the
 * guess that set it, which a team remembers better than a figure.
 */
export function qassaAtharClueText(
  clue: QassaAtharClueView,
  columns: readonly QassaAtharColumnView[],
): string {
  const column = columnOf(columns, clue.column);
  const header = column?.labelAr ?? "";
  if (clue.kind === "confirmed") {
    return column?.kind === "numeric" && header
      ? `${header}: ${clue.labelAr}`
      : clue.labelAr;
  }
  if (!("animalNameAr" in clue)) {
    // «بدون عظم» ruled out is an animal with bones: «له عظم», never the
    // double negative «مو بدون عظم».
    if (clue.column === "class" && clue.value === "invertebrate") {
      return "له عظم";
    }
    // «ما ياكل لحم» — a diet label is a verb phrase, and Arabic negates a verb
    // with «ما»; «مو» is for the noun labels («مو طيور», «مو سهول أفريقيا»).
    return clue.column === "diet"
      ? `ما ${clue.labelAr}`
      : `مو ${clue.labelAr}`;
  }
  const direction = clue.kind === "above" ? "أكثر" : "أقل";
  return `${header} ${direction} من ${clue.animalNameAr}`.trim();
}

/** What a screen reader says for one cell's disc. */
export function qassaAtharVerdictText(
  cell: QassaAtharCellView,
  columns: readonly QassaAtharColumnView[],
): string {
  if (cell.verdict === "match") return "يطابق";
  if (cell.verdict === "mismatch") return "ما يطابق";
  const header = columnOf(columns, cell.column)?.labelAr ?? "";
  return `${header} المخفي ${cell.verdict === "higher" ? "أكثر" : "أقل"}`.trim();
}

/**
 * Arabic text as a player types it, folded to what they meant.
 *
 * Diacritics and tatweel are dropped, the alef forms collapse to a bare alef,
 * the final yeh forms to one yeh and taa marbuta to heh — the spellings a
 * phone keyboard produces for the same word.
 */
export function normalizeArabicSearch(value: string): string {
  return value
    .normalize("NFKC")
    .replace(/[ً-ٰٟـ]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/[ىئ]/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ة/g, "ه")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

const withoutArticle = (value: string) => value.replace(/^ال/, "");

/**
 * The animals a search matches, names that *start* with it first. A search
 * also finds an animal by another name it goes by («الزيبرا»).
 *
 * «حص» finds «الحصان» whether or not the player typed the «ال». An empty
 * search returns the whole list in its authored order.
 */
export function searchQassaAtharAnimals<
  T extends { nameAr: string; aliasesAr?: readonly string[] },
>(animals: readonly T[], query: string): T[] {
  const needle = normalizeArabicSearch(query);
  if (!needle) return [...animals];
  const bare = withoutArticle(needle);
  const rank = (text: string): 0 | 1 | 2 => {
    const name = normalizeArabicSearch(text);
    const nameBare = withoutArticle(name);
    if (
      name.startsWith(needle) ||
      nameBare.startsWith(needle) ||
      (bare && nameBare.startsWith(bare))
    ) {
      return 2;
    }
    return name.includes(needle) || (bare && nameBare.includes(bare)) ? 1 : 0;
  };
  // Its own name first, then another name for it, then a match inside either.
  const starts: T[] = [];
  const aliasStarts: T[] = [];
  const contains: T[] = [];
  for (const animal of animals) {
    const own = rank(animal.nameAr);
    const other = Math.max(0, ...(animal.aliasesAr ?? []).map(rank));
    if (own === 2) starts.push(animal);
    else if (other === 2) aliasStarts.push(animal);
    else if (own === 1 || other === 1) contains.push(animal);
  }
  return [...starts, ...aliasStarts, ...contains];
}

/**
 * How tightly the shared screen draws its table.
 *
 * The approved card shows four rows at full height. A round can reach eight,
 * which does not fit at that height, so the rows tighten as they fill rather
 * than the table scrolling on a television nobody can scroll.
 */
export function qassaAtharTableDensity(
  rowCount: number,
): "roomy" | "snug" | "tight" {
  if (rowCount <= 4) return "roomy";
  if (rowCount <= 6) return "snug";
  return "tight";
}

// ── The redesigned table and phone (batch 5) ──────────────────────────────

/** How long one cell's flip takes, and the stagger between two cells. */
export const QASSA_ATHAR_FLIP_MS = 420;
export const QASSA_ATHAR_FLIP_STAGGER_MS = 280;
/** A turn's clock and a finished round's hold, as the server runs them. */
export const QASSA_ATHAR_TURN_MS = 60_000;
export const QASSA_ATHAR_HOLD_MS = 20_000;
export const QASSA_ATHAR_ADVANCE_COMMAND = "advance-qassa-athar";
export const QASSA_ATHAR_GUESS_COMMAND = "submit-qassa-athar-guess";

/** How long a new row takes to turn over, cell by cell. */
export function qassaAtharFlipMs(cellCount: number): number {
  return (
    Math.max(0, cellCount - 1) * QASSA_ATHAR_FLIP_STAGGER_MS +
    QASSA_ATHAR_FLIP_MS
  );
}

/** A weight column reads «أثقل / أخف»; any other number «أكثر / أقل». */
const isWeight = (column: string) => /weight/i.test(column);
/** The legs column carries a count of legs. */
const isLegs = (column: string) => /legs/i.test(column);

/**
 * «4 أرجل», «رجلين», «بدون أرجل» — a bare «4» on a chip or in a sentence says
 * nothing about what was counted.
 */
export function qassaAtharLegsLabel(value: string | number): string {
  const count = Number(value);
  if (!Number.isFinite(count)) return String(value);
  if (count === 0) return "بدون أرجل";
  if (count === 1) return "رجل وحدة";
  if (count === 2) return "رجلين";
  if (count <= 10) return `${count} أرجل`;
  return `${count} رجل`;
}

/** A diet label in a cell drops «ياكل»: the column header already says «الأكل». */
const cellLabel = (cell: { column: string; labelAr: string }) =>
  /diet/i.test(cell.column) ? cell.labelAr.replace(/^ياكل\s+/, "") : cell.labelAr;

/** What a cell is, as the table colours it: green, red, or a gold hint. */
export type QassaAtharCellTone = "match" | "miss" | "hint";

export function qassaAtharCellTone(cell: QassaAtharCellView): QassaAtharCellTone {
  if (cell.verdict === "match") return "match";
  if (cell.verdict === "mismatch") return "miss";
  return "hint";
}

/**
 * The words in one cell. A number that missed says which way the hidden
 * animal lies: «أثقل من 199 كجم», «أخف من 4 طن», «أكثر من 2», «أقل من 6».
 */
export function qassaAtharCellText(cell: QassaAtharCellView): string {
  if (cell.verdict === "higher" || cell.verdict === "lower") {
    const up = cell.verdict === "higher";
    const word = isWeight(cell.column)
      ? up
        ? "أثقل"
        : "أخف"
      : up
        ? "أكثر"
        : "أقل";
    return `${word} من ${cell.labelAr}`;
  }
  return cellLabel(cell);
}

/** The sound index of one cell turning over: kind × 8 + its column. */
export function qassaAtharCellSound(
  cell: QassaAtharCellView,
  columnIndex: number,
): number {
  const tone = qassaAtharCellTone(cell);
  const kind = tone === "match" ? 0 : tone === "miss" ? 1 : 2;
  return kind * 8 + columnIndex;
}

/** One chip of «اللي عرفناه». */
export interface QassaAtharChip {
  key: string;
  tone: QassaAtharCellTone;
  text: string;
}

/**
 * The clues as chips: what matched in green, what was ruled out in red, and a
 * number's bounds in gold. Two bounds on one column merge into one chip:
 * «بين 199 كجم و4 طن».
 */
export function qassaAtharChips(
  clues: readonly QassaAtharClueView[],
): QassaAtharChip[] {
  const chips: QassaAtharChip[] = [];
  const bounds = new Map<
    string,
    { above?: QassaAtharClueView; below?: QassaAtharClueView }
  >();
  for (const clue of clues) {
    if (clue.kind === "confirmed") {
      chips.push({
        key: `c-${clue.column}`,
        tone: "match",
        text: isLegs(clue.column)
          ? qassaAtharLegsLabel(clue.value)
          : clue.labelAr,
      });
    } else if (clue.kind === "excluded") {
      chips.push({
        key: `x-${clue.column}-${clue.value}`,
        tone: "miss",
        text: cellLabel(clue),
      });
    } else {
      const entry = bounds.get(clue.column) ?? {};
      entry[clue.kind] = clue;
      bounds.set(clue.column, entry);
    }
  }
  for (const [column, { above, below }] of bounds) {
    const weight = isWeight(column);
    const legs = isLegs(column);
    let text: string;
    if (above && below) {
      text = `بين ${above.labelAr} و${below.labelAr}`;
    } else if (above) {
      text = `${weight ? "أثقل" : "أكثر"} من ${above.labelAr}`;
    } else {
      text = `${weight ? "أخف" : "أقل"} من ${below!.labelAr}`;
    }
    chips.push({
      key: `b-${column}`,
      tone: "hint",
      text: legs ? `الأرجل ${text}` : text,
    });
  }
  return chips;
}

/**
 * The hidden animal in one line, for a round nobody found:
 * «ثدييات، ياكل نبات، سهول أفريقيا، 2.3 طن، 4 أرجل».
 */
export function qassaAtharAnswerLine(
  cells: readonly QassaAtharCellView[],
): string {
  return cells
    .map((cell) =>
      isLegs(cell.column) ? qassaAtharLegsLabel(cell.value) : cell.labelAr,
    )
    .join("، ");
}

/**
 * What a missed guess says under «خمّنوا الزرافة!»: «قريبين! باقي الوزن» when
 * one or two columns are left, the columns left otherwise.
 */
export function qassaAtharNearLine(
  cells: readonly QassaAtharCellView[],
  columns: readonly QassaAtharColumnView[],
): string {
  const left = cells
    .filter((cell) => cell.verdict !== "match")
    .map((cell) => columnOf(columns, cell.column)?.labelAr ?? "")
    .filter(Boolean);
  if (!left.length) return "";
  const joined =
    left.length === 1
      ? left[0]!
      : `${left.slice(0, -1).join("، ")} و${left[left.length - 1]}`;
  return left.length <= 2 ? `قريبين! باقي ${joined}` : `باقي ${joined}`;
}

/** The three point groups of the eight guesses: 1–3, 4–6, 7–8. */
export const QASSA_ATHAR_POINT_GROUPS = [
  { points: 3, from: 1, to: 3, label: "3 نقاط" },
  { points: 2, from: 4, to: 6, label: "نقطتين" },
  { points: 1, from: 7, to: 8, label: "نقطة" },
] as const;
