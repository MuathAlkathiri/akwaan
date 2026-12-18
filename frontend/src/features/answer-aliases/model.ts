/**
 * A World's answer aliases: spellings of one answer that the game grades as
 * the same answer when a player types it («ميسي», «messi», «ليونيل ميسي»).
 *
 * The server is the judge; this file mirrors its rules only so the form can say
 * what is wrong before a round trip.
 */

export const MAX_FORMS = 12;

/**
 * What a name names. Answer autocomplete only suggests names of one kind, so a
 * question about a character never offers a place. Mirrors the server's list.
 */
export const ALIAS_KINDS = [
  "character",
  "place",
  "ability",
  "item",
  "ingredient",
  "player",
  "team",
  "other",
] as const;
export type AliasKind = (typeof ALIAS_KINDS)[number];
export const ALIAS_KIND_LABELS: Record<AliasKind, string> = {
  character: "شخصية",
  place: "مكان",
  ability: "قدرة",
  item: "غرض",
  ingredient: "مكوّن",
  player: "لاعب",
  team: "فريق",
  other: "أخرى",
};
export const aliasKindLabel = (kind: string | undefined) =>
  kind && kind in ALIAS_KIND_LABELS ? ALIAS_KIND_LABELS[kind as AliasKind] : undefined;

export interface AnswerAlias {
  _id: string;
  worldId: string;
  canonicalKey: string;
  forms: string[];
  note?: string;
  reviewedEquivalences?: unknown[];
  /** Empty or absent: the name applies to the whole World. */
  scopeIds?: string[];
  kind?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface AliasInput {
  canonicalKey: string;
  forms: string[];
  note?: string;
  scopeIds?: string[];
  /** Empty clears a saved kind. */
  kind?: string;
}

export interface AliasDraft {
  /** One spelling per line; the first is the main one. */
  forms: string;
  note: string;
  /** "" for no kind. Absent on drafts from before kinds existed. */
  kind?: string;
  /** Empty: the whole World. */
  scopeIds?: string[];
}

export const EMPTY_ALIAS_DRAFT: AliasDraft = { forms: "", note: "", kind: "", scopeIds: [] };

/** The list's filters; empty strings mean "all". */
export interface AliasFilter {
  scopeId: string;
  kind: string;
}

const DIGIT_FOLD: Record<string, string> = Object.fromEntries(
  [..."\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669", ..."\u06F0\u06F1\u06F2\u06F3\u06F4\u06F5\u06F6\u06F7\u06F8\u06F9"].map((digit, index) => [digit, String(index % 10)]),
);

/** The server's answer normalisation, so «أحمد» and «احمد» count as one. */
export function normalizeAnswer(value: string): string {
  return value
    .replace(/[\u0660-\u0669\u06F0-\u06F9]/g, (digit) => DIGIT_FOLD[digit] ?? digit)
    .normalize("NFKD")
    .replace(/[̀-ًͯ-ٰٟـ]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/[\p{P}\p{S}]/gu, " ")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ")
    .replace(/^the\s+/i, "")
    .replace(/^ال(?=[؀-ۿ])/u, "")
    .trim();
}

export const draftForms = (draft: AliasDraft) =>
  draft.forms
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

/** What is wrong with the draft, in Arabic, or an empty list. */
export function draftProblems(draft: AliasDraft): string[] {
  const forms = draftForms(draft);
  const problems: string[] = [];
  // A name kept for answer suggestions may have one spelling; a plain alias
  // exists to add a second one.
  if (forms.length < (draft.kind ? 1 : 2))
    problems.push(
      draft.kind ? "اكتب الاسم." : "اكتب الإجابة وطريقة ثانية على الأقل لكتابتها.",
    );
  if (forms.length > MAX_FORMS) problems.push(`الحد ${MAX_FORMS} طرق كتابة للإجابة الوحدة.`);
  if (forms.some((form) => !normalizeAnswer(form)))
    problems.push("فيه سطر ما فيه حروف ولا أرقام.");
  const seen = new Map<string, string>();
  for (const form of forms) {
    const key = normalizeAnswer(form);
    if (!key) continue;
    const earlier = seen.get(key);
    if (earlier) {
      problems.push(`«${form}» و«${earlier}» نفس الشي عند اللعبة — احذف واحد منهم.`);
      break;
    }
    seen.set(key, form);
  }
  return problems;
}

export function toAliasInput(draft: AliasDraft): AliasInput {
  const forms = draftForms(draft);
  const note = draft.note.trim();
  return {
    canonicalKey: forms[0] ?? "",
    forms,
    ...(note ? { note } : {}),
    ...(draft.kind !== undefined ? { kind: draft.kind } : {}),
    ...(draft.scopeIds !== undefined ? { scopeIds: draft.scopeIds } : {}),
  };
}

/** The main spelling first, as it was saved. */
export function aliasToDraft(alias: AnswerAlias): AliasDraft {
  const main = alias.forms.find((form) => normalizeAnswer(form) === alias.canonicalKey);
  const forms = main ? [main, ...alias.forms.filter((form) => form !== main)] : alias.forms;
  return {
    forms: forms.join("\n"),
    note: alias.note ?? "",
    kind: alias.kind ?? "",
    scopeIds: alias.scopeIds ?? [],
  };
}

export const isDraftDirty = (draft: AliasDraft, base: AliasDraft) =>
  draft.forms.trim() !== base.forms.trim() ||
  draft.note.trim() !== base.note.trim() ||
  (draft.kind ?? "") !== (base.kind ?? "") ||
  [...(draft.scopeIds ?? [])].sort().join() !== [...(base.scopeIds ?? [])].sort().join();

export function filterAliases(aliases: AnswerAlias[], query: string): AnswerAlias[] {
  const needle = normalizeAnswer(query);
  if (!needle) return aliases;
  return aliases.filter(
    (alias) =>
      alias.forms.some((form) => normalizeAnswer(form).includes(needle)) ||
      (alias.note ?? "").includes(query.trim()),
  );
}

/** One Arabic sentence for a failed save; the raw reason stays technical. */
export function aliasSaveError(status: number | undefined, code: string | undefined): string {
  if (status === 409) return "فيه مجموعة ثانية في هذا العالم إجابتها الأساسية نفس هذي — عدّل تلك بدل ما تسوي جديدة.";
  if (code === "INVALID_ANSWER_ALIAS") return "طرق الكتابة فيها مشكلة — تأكد إن ما فيه سطر فاضي أو مكرر.";
  if (status === 404) return "المجموعة أو العالم ما عاد موجود — حدّث الصفحة.";
  return "ما قدرنا نحفظ. جرّب مرة ثانية.";
}
