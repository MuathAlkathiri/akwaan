import { searchQassaAtharAnimals } from "./qassa-athar.presentation";

export const LA_TAHRIQHA_MODE_KEY = "la-tahriqha";
export const LA_TAHRIQHA_CHALLENGE_NAME = "لا تحرقها";

export const LA_TAHRIQHA_SELECT_COMMAND = "select-la-tahriqha-ingredient";
export const LA_TAHRIQHA_DESELECT_COMMAND = "deselect-la-tahriqha-ingredient";
export const LA_TAHRIQHA_LOCK_COMMAND = "lock-la-tahriqha-dish";
export const LA_TAHRIQHA_ADVANCE_COMMAND = "advance-la-tahriqha";

/** The server holds a resolved dish this long before moving on by itself. */
export const LA_TAHRIQHA_HOLD_MS = 20_000;
/** The reveal turns the slots over one by one, this far apart. */
export const LA_TAHRIQHA_FLIP_STAGGER_MS = 300;
/** After the slots, the picks outside the dish turn over in red. */
export const LA_TAHRIQHA_OUTSIDE_GAP_MS = 500;

/** The question under every typed dish's name, as the reference says it. */
export const LA_TAHRIQHA_QUESTION = "وش أهم 5 مكونات في هذا الطبق؟";

/**
 * The question for a typed dish. Any five of its true ingredients make the full
 * dish, however many it has, so the room is never told to look for «the five»
 * nor for all twenty.
 */
export const LA_TAHRIQHA_TYPED_QUESTION = "اكتبوا من 3 إلى 5 مكونات في الطبق";

/** What a typed team can fill: the slots drawn on the room's screen. */
export const LA_TAHRIQHA_TYPED_SLOTS = 5;

/** Above this many true ingredients, the reveal uses chips, not fixed boxes. */
export const LA_TAHRIQHA_REVEAL_BOXES = 10;

/** The whole reveal of a long dish turns over in about this long. */
const LA_TAHRIQHA_REVEAL_SPREAD_MS = 2400;

/** The pause between two slots turning over, shorter for a long dish. */
export const laTahriqhaFlipStagger = (count: number): number =>
  Math.min(
    LA_TAHRIQHA_FLIP_STAGGER_MS,
    Math.round(LA_TAHRIQHA_REVEAL_SPREAD_MS / Math.max(1, count)),
  );

/** The server's refusal copy, for a refusal that arrives without its message. */
export const LA_TAHRIQHA_REFUSALS: Record<string, string> = {
  LA_TAHRIQHA_INGREDIENT_STAPLE: "هذا يدخل في أطباق كثيرة، اختر غيره",
  LA_TAHRIQHA_INGREDIENT_NEAR_SAME: "اخترتوا مثله، اختر غيره",
  LA_TAHRIQHA_INGREDIENT_IN_DISH_NAME: "مذكور في اسم الطبق، اختر غيره",
  LA_TAHRIQHA_INGREDIENT_NOT_ESSENTIAL: "هذا مو أساسي في الطبق، اختر غيره",
};

/** 3 right pays 3, 4 pays 4, and all 5 pays 7. */
export function laTahriqhaDishPoints(count: number): number {
  return count >= 5 ? 7 : count;
}

/** «نقطة», «نقطتين», «3 نقاط» — never «2 نقاط». */
export function laTahriqhaPointsLabel(count: number): string {
  if (count === 1) return "نقطة";
  if (count === 2) return "نقطتين";
  if (count >= 3 && count <= 10) return `${count} نقاط`;
  return `${count} نقطة`;
}

const ORDINALS = ["الأول", "الثاني", "الثالث", "الرابع", "الخامس"];

/** «ضيف الخامس»: the button that opens the input for the next pick. */
export function laTahriqhaAddLabel(count: number): string {
  return `ضيف ${ORDINALS[Math.min(count, ORDINALS.length - 1)]}`;
}

/** One entry of the Food pantry, as the typed projection carries it. */
export interface LaTahriqhaPantryEntry {
  key: string;
  label: string;
  forms: string[];
}

/** Pantry suggestions for what the captain has typed, best match first. */
export function searchLaTahriqhaPantry(
  pantry: readonly LaTahriqhaPantryEntry[],
  query: string,
  exclude: ReadonlySet<string> = new Set(),
): LaTahriqhaPantryEntry[] {
  if (!query.trim()) return [];
  return searchQassaAtharAnimals(
    pantry
      .filter((entry) => !exclude.has(entry.key))
      .map((entry) => ({ ...entry, nameAr: entry.label, aliasesAr: entry.forms })),
    query,
  ).map(({ key, label, forms }) => ({ key, label, forms }));
}

/**
 * One ingredient card, as the server projects it.
 *
 * A card arrives as an id and a label and nothing else. Whether it belongs in
 * the dish is never projected while the dish is live — not to the shared screen,
 * not to a phone, not to the host — so no client can know the answer before the
 * reveal releases it.
 */
export interface LaTahriqhaCardView {
  localId: string;
  label: string;
}

export interface LaTahriqhaDishView {
  id: string;
  dishName: string;
  dishNote?: string;
  /**
   * Cards: the eight cards from the first second. Typed: every true core
   * ingredient as `{ key, label }`, released only with the reveal.
   */
  ingredients: LaTahriqhaCardView[];
}

/**
 * What one team is showing the room right now.
 *
 * `committedCount` is deliberately null until that team commits: before then the
 * other side may know somebody is still choosing and nothing more. Afterwards
 * the count — three, four or five — is the whole of the pressure, and still
 * names no ingredient.
 */
export interface LaTahriqhaTeamStatus {
  locked: boolean;
  committedCount: number | null;
}

export interface LaTahriqhaTeamDishResult {
  teamId: string;
  selected: string[];
  correctIds: string[];
  wrongIds: string[];
  points: number;
  burned: boolean;
  perfect: boolean;
  understaffed: boolean;
  lockReason: "manual" | "deadline" | "none";
  captainParticipantId: string;
  /** Typed: the pantry label of every key this team picked. */
  selectedLabels?: Record<string, string>;
}

export interface LaTahriqhaRevealView {
  dishIndex: number;
  contentItemId: string;
  dishName: string;
  correctIngredientIds: string[];
  /** Typed: which teams wrote each of them, or its near-same word. */
  correctTeamIds?: Record<string, string[]>;
  /** Typed: the label of every correct key. */
  correctLabels?: Record<string, string>;
  teams: LaTahriqhaTeamDishResult[];
  totalsAfter: Record<string, number>;
  resolutionReason: "both-locked" | "deadline";
  resolvedAt: string;
}

export interface LaTahriqhaView {
  /** Cards (the eight-card mode) unless the server says typed. */
  inputMode: "cards" | "typed";
  phase: "preparing" | "selecting" | "revealed" | "completed";
  dishIndex: number;
  dishCount: number;
  dishNumber: number;
  minSelection: number;
  maxSelection: number;
  dishSeconds: number;
  dish?: LaTahriqhaDishView;
  deadlineAt?: string;
  /** The first dish opens behind the count, at this instant. */
  visibleFrom?: string;
  /** Typed: the whole Food pantry, the same for every dish. */
  pantry: LaTahriqhaPantryEntry[];
  /** Typed: staples and common spices (refused by the server with its own copy). */
  stapleKeys: string[];
  teamIds: string[];
  teamStatus: Record<string, LaTahriqhaTeamStatus>;
  /** Public on purpose: a team needs to know who to argue with. */
  captainParticipantIds: Record<string, string>;
  /** Internal Signature totals through the dishes already revealed. */
  totals: Record<string, number>;
  /** This actor's own team, and only their own team's live choices. */
  actorTeamId?: string;
  isDishCaptain: boolean;
  ownSelected: string[];
  reveal?: LaTahriqhaRevealView;
  result?: {
    winnerTeamId: string | null;
    tie: boolean;
    totals: Record<string, number>;
  };
}

const json = <T>(value: unknown, fallback: T): T => {
  if (typeof value !== "string") return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
};

export function readLaTahriqhaView(
  state: Record<string, string | number | boolean | null>,
): LaTahriqhaView {
  const dishIndex = Number(state.currentDishIndex ?? 0);
  const dish = json<LaTahriqhaDishView | undefined>(
    state.currentDishJson,
    undefined,
  );
  const rawDish = dish as
    | (Omit<LaTahriqhaDishView, "ingredients"> & {
        ingredients?: Array<{ localId?: string; key?: string; label: string }>;
      })
    | undefined;
  const normalizedDish = rawDish
    ? {
        ...rawDish,
        ingredients: (rawDish.ingredients ?? []).map((item) => ({
          localId: String(item.localId ?? item.key ?? ""),
          label: item.label,
        })),
      }
    : undefined;
  return {
    inputMode: state.inputMode === "typed" ? "typed" : "cards",
    phase: String(state.phase ?? "preparing") as LaTahriqhaView["phase"],
    dishIndex,
    dishCount: Number(state.dishCount ?? 3),
    dishNumber: dishIndex + 1,
    minSelection: Number(state.minSelection ?? 3),
    maxSelection: Number(state.maxSelection ?? 5),
    dishSeconds: Number(state.dishSeconds ?? 30),
    ...(normalizedDish ? { dish: normalizedDish } : {}),
    ...(typeof state.deadlineAt === "string"
      ? { deadlineAt: state.deadlineAt }
      : {}),
    ...(typeof state.visibleFrom === "string" && state.visibleFrom
      ? { visibleFrom: state.visibleFrom }
      : {}),
    pantry: json<LaTahriqhaPantryEntry[]>(state.pantryChoicesJson, []),
    stapleKeys: json<string[]>(state.stapleKeysJson, []),
    teamIds: json<string[]>(state.teamIdsJson, []),
    teamStatus: json<Record<string, LaTahriqhaTeamStatus>>(
      state.teamStatusJson,
      {},
    ),
    captainParticipantIds: json<Record<string, string>>(
      state.captainParticipantIdsJson,
      {},
    ),
    totals: json<Record<string, number>>(state.totalsJson, {}),
    ...(typeof state.actorTeamId === "string"
      ? { actorTeamId: state.actorTeamId }
      : {}),
    isDishCaptain: state.isDishCaptain === true,
    ownSelected: json<string[]>(state.ownSelectedJson, []),
    ...(state.revealJson
      ? {
          reveal: json<LaTahriqhaRevealView | undefined>(
            state.revealJson,
            undefined,
          ),
        }
      : {}),
    ...(state.resultJson
      ? {
          result: json<LaTahriqhaView["result"]>(state.resultJson, undefined),
        }
      : {}),
  };
}

/** One hidden slot of the reveal: a true ingredient and who wrote it. */
export interface LaTahriqhaSlotView {
  key: string;
  label: string;
  teamIds: string[];
}

/** One pick outside the dish, in red after the slots. */
export interface LaTahriqhaOutsideView {
  key: string;
  label: string;
  teamId: string;
}

/**
 * The reveal's slots: every true ingredient of the dish with the teams that
 * wrote it, then every pick outside the dish with the team that wrote it.
 * Read from the dish released at the reveal and the committed result only.
 */
export function laTahriqhaRevealSlots(view: LaTahriqhaView): {
  slots: LaTahriqhaSlotView[];
  outside: LaTahriqhaOutsideView[];
} {
  const reveal = view.reveal;
  if (!reveal) return { slots: [], outside: [] };
  const labelOf = (key: string): string =>
    reveal.correctLabels?.[key] ??
    view.dish?.ingredients.find((item) => item.localId === key)?.label ??
    reveal.teams.find((team) => team.selectedLabels?.[key])?.selectedLabels?.[
      key
    ] ??
    key;
  const orderedTeams = view.teamIds.length
    ? view.teamIds
    : reveal.teams.map((team) => team.teamId);
  const teamsOf = reveal.teams.slice().sort(
    (a, b) => orderedTeams.indexOf(a.teamId) - orderedTeams.indexOf(b.teamId),
  );
  const slots = reveal.correctIngredientIds.map((key) => ({
    key,
    label: labelOf(key),
    teamIds: teamsOf
      .filter((team) =>
        (reveal.correctTeamIds?.[key]?.includes(team.teamId)) ??
        team.selected.includes(key),
      )
      .map((team) => team.teamId),
  }));
  const outside = teamsOf.flatMap((team) =>
    team.wrongIds.map((key) => ({ key, label: labelOf(key), teamId: team.teamId })),
  );
  return { slots, outside };
}

/** The label of a key this team picked, for «"زيتون" مو من مكونات الطبق». */
export function laTahriqhaPickLabel(
  view: LaTahriqhaView,
  team: LaTahriqhaTeamDishResult,
  key: string,
): string {
  return (
    team.selectedLabels?.[key] ??
    view.reveal?.correctLabels?.[key] ??
    view.dish?.ingredients.find((item) => item.localId === key)?.label ??
    view.pantry.find((entry) => entry.key === key)?.label ??
    key
  );
}
