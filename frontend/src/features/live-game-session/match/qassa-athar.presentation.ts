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
