import { createHash } from 'crypto';
import { normalizeAnswer } from '../../../common/utils/answer-normalization.util';
import {
  isLaTahriqhaStapleKey,
  validateLaTahriqhaPayload,
} from '../../world-content/domain/la-tahriqha-content.policy';
import {
  LA_TAHRIQHA_CORRECT_COUNT,
  LA_TAHRIQHA_DISTRACTOR_COUNT,
} from '../../world-content/domain/world-content.constants';
import type { LaTahriqhaPayload } from '../../world-content/domain/world-content.types';
import { COMPOSED_ENTITY_PREFIX } from './content-identity.policy';
import { pinnedMediaOf, type PinnedMedia } from './candidate-media-intent';
import type {
  ClaimVerificationResult,
  FactVerificationResult,
  RetrievedFactEvidence,
} from './fact-verification.types';

/**
 * «لا تحرقها» (Food Signature, roadmap §16.10), composed from a dish record the
 * owner approved.
 *
 * Every card's `correct` flag IS the answer, and a model asked for a dish from
 * memory mixes "always in it" with "sometimes added" (D-006) — which is the one
 * mistake that burns a team unfairly. So, like توب ٥, the model writes
 * nothing: a Data-owned record names the dish, the ingredients people know it
 * by, the ingredients of neighbouring dishes that are clearly not in it, and
 * the "sometimes added" ones that may never become a card at all. The engine
 * picks five and three from it, deterministically, and the fact check re-reads
 * the item against the same record.
 *
 * Owner, 2026-12-10: the ingredients are the commonly known ones («برقر: خس،
 * خيار، طماطم»), not an exact recipe, and his review of the dish list is the
 * approval. So a record is drawn from once it is `status: "approved"`; sources
 * are optional. A record verified under the earlier three-source rule
 * (`confidence: "verified"`, no `status`) stays approved.
 *
 * One ContentItem is one dish. The runtime draws three of them per challenge
 * (`LA_TAHRIQHA_DISH_COUNT`), so the engine generates single dishes and never a
 * three-dish bundle.
 *
 * Everything here is pure: records in, items and findings out.
 */

/** The one family key every Food Scope declares for لا تحرقها. */
export const LA_TAHRIQHA_DISH_FAMILY = 'dish-ingredients';

export type LaTahriqhaDishFamily = typeof LA_TAHRIQHA_DISH_FAMILY;

export const isLaTahriqhaDishFamily = (
  familyKey: string | null | undefined,
): familyKey is LaTahriqhaDishFamily => familyKey === LA_TAHRIQHA_DISH_FAMILY;

/** Where a Scope's dish records live, relative to the repository root. */
export const dishRecordsPath = (scopeKey: string): string =>
  `content-sources/food/${scopeKey}/dishes.json`;

/** The fixed question every dish is asked under (the Admin form's wording). */
export const LA_TAHRIQHA_PROMPT_AR = 'وش مكوّنات هذا الطبق؟';

/** The optional dish picture, shown at the reveal only (see media-requirements). */
export const LA_TAHRIQHA_DISH_IMAGE_SLOT = 'dish-image';

/** A reference a dish record was checked against. Optional since 2026-12-10. */
export interface DishSource {
  /** Short stable id the cards may refer to, e.g. `wiki-en`. */
  id: string;
  name: string;
  url: string;
  retrieved?: string;
  /** The brand's own published ingredient list (a chain meal, a بقالة product). */
  official?: boolean;
}

export interface DishCanonicalCard {
  ar: string;
  en?: string;
  /** Other spellings of the same ingredient, for duplicate detection. */
  aliases?: string[];
  /** Optional: the sources that list it (records sourced before 2026-12-10). */
  sourceIds?: string[];
}

export interface DishDistractorCard {
  ar: string;
  en?: string;
  aliases?: string[];
  /** The neighbouring dish it belongs to, which is why it is plausible. */
  sisterDish: string;
  /** Why it is not in this dish. */
  whyWrong: string;
  /** Optional: the sources it was checked absent from. */
  absentFromSourceIds?: string[];
}

/** The owner's review. Only `approved` is drawn from. */
export type DishStatus = 'approved' | 'pending';

/** Where the cards come from. */
export type DishBasis = 'common-knowledge' | 'sourced';

/** Before 2026-12-10: `verified` meant three agreeing sources. */
export type DishConfidence = 'verified' | 'pending';

export interface DishRecord {
  /** Lower-case latin slug, unique in the Scope: `chicken-kabsa`. */
  dishKey: string;
  dishName: { ar: string; en: string };
  /** The named version, when the dish has several («النسخة الأصلية»). */
  dishNote?: { ar: string };
  /** The Families angle this dish was proposed under (informational). */
  angle?: string;
  /** At least five: the ingredients people know the dish by. */
  canonical: DishCanonicalCard[];
  /** At least three: plausible, from a neighbouring dish, clearly not in it. */
  distractors: DishDistractorCard[];
  /** "Sometimes added": never a card, correct or not. */
  neverCard?: string[];
  /**
   * What to search a picture for when the dish's English name finds the wrong
   * thing ("Jareesh" finds raw cracked wheat). Optional.
   */
  imageSubject?: string;
  /**
   * The picture the owner chose for the dish. When set the engine attaches
   * this file and searches for nothing (owner, 2026-12-10: the search by name
   * brought the wrong dish too often).
   */
  image?: PinnedMedia;
  /** The owner's review of the dish list. `pending` is kept and never drawn. */
  status?: DishStatus;
  basis?: DishBasis;
  /** Who approved it and when (set by `ai/scripts/approve_dish_records.py`). */
  approvedBy?: string;
  approvedAt?: string;
  /** Optional references. */
  sources?: DishSource[];
  /** Legacy: a record without `status` is approved when this is `verified`. */
  confidence?: DishConfidence;
  verifiedBy?: string;
  verifiedAt?: string;
  notes?: string;
  /**
   * Typed «لا تحرقها» (2026-12-18). The dish has one agreed recipe (recipes
   * differing only in the protein still count as one, spec §10.1).
   */
  singleRecipe?: boolean;
  /**
   * Every true core ingredient of the typed dish as pantry keys (answer-library
   * canonical keys): at least five, no upper limit (spec §10.2).
   */
  typedKeys?: string[];
  /** Pantry keys already named in the dish title; a pick of one is refused. */
  nameKeys?: string[];
  /** The independent re-check of `typedKeys`: same keys, at least two sources. */
  coreCheck?: { keys: string[]; sourceIds: string[] };
}

export interface DishRecordFile {
  version: 1;
  scopeKey: string;
  dishes: DishRecord[];
}

export interface DishProblem {
  code: string;
  message: string;
}

const problem = (code: string, message: string): DishProblem => ({
  code,
  message,
});

/**
 * Ingredient names folded for comparison: Arabic normalized, the article
 * dropped from every word, not only the first.
 */
export const ingredientTokens = (label: string): string[] =>
  normalizeAnswer(label)
    .split(' ')
    .map((token) =>
      token.length > 3 && token.startsWith('ال') ? token.slice(2) : token,
    )
    .filter(Boolean);

export const ingredientKey = (label: string): string =>
  ingredientTokens(label).join(' ');

/**
 * Two names for one thing. A card and its synonym on one dish is either a free
 * card (both correct) or an unfair one (one of each). Kept short on purpose:
 * a record lists its own spellings in `aliases`, and this only catches the
 * pairs that keep coming back across Scopes.
 */
const INGREDIENT_EQUIVALENTS: readonly (readonly string[])[] = [
  ['طحينة', 'طحينه', 'سمسم مطحون', 'راشي'],
  ['طماطم', 'بندورة', 'طماطة'],
  ['معكرونة', 'مكرونة', 'باستا'],
  ['لومي', 'ليمون أسود', 'ليمون مجفف', 'لومي أسود'],
  ['هيل', 'حبهان'],
  ['كزبرة', 'كسبرة'],
  ['كابوريا', 'سلطعون', 'كراب'],
  ['فول سوداني', 'فستق عبيد'],
  ['كاتشب', 'كتشب', 'صلصة طماطم حلوة'],
  ['مسطردة', 'خردل', 'مستردة'],
  ['جبن', 'جبنة'],
  ['شطة', 'صوص حار', 'فلفل حار مطحون'],
  ['كشمش أسود', 'زبيب أسود'],
];

const EQUIVALENCE_CLASS = new Map<string, number>();
INGREDIENT_EQUIVALENTS.forEach((names, index) =>
  names.forEach((name) => EQUIVALENCE_CLASS.set(ingredientKey(name), index)),
);

/** Never a card: not food a team chooses (water, salt). */
const TRIVIAL_CARDS = new Set(
  ['ماء', 'مويه', 'موية', 'مياه', 'ملح'].map(ingredientKey),
);

/** Never a card, never a subject (World safety: no pork, no alcohol). */
const FORBIDDEN_TOKENS = new Set(
  [
    'خنزير',
    'بيكون',
    'لحم مقدد',
    'هام',
    'سلامي خنزير',
    'خمر',
    'نبيذ',
    'كحول',
    'بيرة',
    'روم',
    'فودكا',
    'براندي',
    'كونياك',
    'ليكيور',
    'شمبانيا',
    // Marsala wine. Not «ماسالا»: «جرام ماسالا» is a spice mix (owner, 2026-12-19).
    'مارسالا',
  ].map(ingredientKey),
);

/** Words of a dish name that do not give an ingredient away. */
const DISH_NAME_STOPWORDS = new Set(
  ['مع', 'على', 'في', 'من', 'طريقة', 'الطريقة', 'بال', 'و'].map(ingredientKey),
);

export interface DishCardInput {
  label: string;
  correct: boolean;
  aliases?: readonly string[];
}

/** `a` contains `b` as a run of whole words. */
const containsRun = (a: string[], b: string[]): boolean => {
  if (!b.length || b.length > a.length) return false;
  for (let start = 0; start + b.length <= a.length; start += 1) {
    if (b.every((token, offset) => a[start + offset] === token)) return true;
  }
  return false;
};

const namesOf = (card: DishCardInput): string[] =>
  [card.label, ...(card.aliases ?? [])].map(ingredientKey).filter(Boolean);

/**
 * The deterministic card checks, run before any judge.
 *
 * Applied to a whole record (every canonical card and every distractor at
 * once, so that any eight drawn from it are clean) and again to the eight a
 * candidate actually carries, which is what the screen sees.
 */
export function dishCardProblems(
  dishName: string,
  cards: readonly DishCardInput[],
): DishProblem[] {
  const problems: DishProblem[] = [];
  const dishTokens = ingredientTokens(dishName).filter(
    (token) => token.length > 1 && !DISH_NAME_STOPWORDS.has(token),
  );
  cards.forEach((card) => {
    const label = card.label?.trim() ?? '';
    const tokens = ingredientTokens(label);
    if (!tokens.length) {
      problems.push(
        problem(
          'LA_TAHRIQHA_CARD_LABEL_REQUIRED',
          'a card has no Arabic label',
        ),
      );
      return;
    }
    if (tokens.length > 3) {
      problems.push(
        problem(
          'LA_TAHRIQHA_CARD_LABEL_TOO_LONG',
          `«${label}» is more than three words; a card is one ingredient`,
        ),
      );
    }
    if (TRIVIAL_CARDS.has(tokens.join(' '))) {
      problems.push(
        problem(
          'LA_TAHRIQHA_CARD_TRIVIAL',
          `«${label}» is never a card (water and salt are in everything)`,
        ),
      );
    }
    const forbidden = namesOf(card).some((name) =>
      [...FORBIDDEN_TOKENS].some((bad) =>
        containsRun(name.split(' '), bad.split(' ')),
      ),
    );
    if (forbidden) {
      problems.push(
        problem(
          'LA_TAHRIQHA_CARD_FORBIDDEN',
          `«${label}» is pork or alcohol, which the Food World never shows`,
        ),
      );
    }
    const given = tokens.find((token) => dishTokens.includes(token));
    if (given) {
      problems.push(
        problem(
          'LA_TAHRIQHA_CARD_GIVEN_BY_DISH_NAME',
          `«${label}» repeats «${given}» from the dish name «${dishName}», so the name hands the card out`,
        ),
      );
    }
  });

  for (let i = 0; i < cards.length; i += 1) {
    for (let j = i + 1; j < cards.length; j += 1) {
      const a = cards[i];
      const b = cards[j];
      const aNames = namesOf(a);
      const bNames = namesOf(b);
      const same = aNames.some(
        (name) =>
          bNames.includes(name) ||
          (EQUIVALENCE_CLASS.has(name) &&
            bNames.some(
              (other) =>
                EQUIVALENCE_CLASS.get(other) === EQUIVALENCE_CLASS.get(name),
            )),
      );
      if (same) {
        problems.push(
          problem(
            a.correct === b.correct
              ? 'LA_TAHRIQHA_CARDS_DUPLICATE'
              : 'LA_TAHRIQHA_DISTRACTOR_IS_SYNONYM_OF_CORRECT',
            `«${a.label}» and «${b.label}» name the same ingredient`,
          ),
        );
        continue;
      }
      const nested = aNames.some((x) =>
        bNames.some(
          (y) =>
            containsRun(x.split(' '), y.split(' ')) ||
            containsRun(y.split(' '), x.split(' ')),
        ),
      );
      if (nested) {
        problems.push(
          problem(
            a.correct === b.correct
              ? 'LA_TAHRIQHA_CARDS_NEAR_DUPLICATE'
              : 'LA_TAHRIQHA_DISTRACTOR_IS_SUBTYPE_OF_CORRECT',
            `«${a.label}» and «${b.label}» are one ingredient and a kind of it`,
          ),
        );
      }
    }
  }
  return problems;
}

const nonEmpty = (value: unknown): value is string =>
  typeof value === 'string' && Boolean(value.trim());

const DISH_KEY_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * Whether a record is well formed, whatever its confidence. A record with a
 * problem here is never drawn from, and the problem says what to fix.
 */
export function dishRecordProblems(record: DishRecord): DishProblem[] {
  const problems: DishProblem[] = [];
  if (!nonEmpty(record?.dishKey) || !DISH_KEY_PATTERN.test(record.dishKey)) {
    problems.push(
      problem(
        'DISH_KEY_INVALID',
        'dishKey must be a lower-case latin slug such as "chicken-kabsa"',
      ),
    );
  }
  if (!nonEmpty(record?.dishName?.ar) || !nonEmpty(record?.dishName?.en)) {
    problems.push(
      problem(
        'DISH_NAME_REQUIRED',
        'dishName needs an Arabic name (shown to players) and a latin one (to find its picture)',
      ),
    );
  }
  const canonical = Array.isArray(record?.canonical) ? record.canonical : [];
  const distractors = Array.isArray(record?.distractors)
    ? record.distractors
    : [];
  if (canonical.length < LA_TAHRIQHA_CORRECT_COUNT) {
    problems.push(
      problem(
        'DISH_CANONICAL_TOO_FEW',
        `a dish needs at least ${LA_TAHRIQHA_CORRECT_COUNT} always-present ingredients (has ${canonical.length})`,
      ),
    );
  }
  if (distractors.length < LA_TAHRIQHA_DISTRACTOR_COUNT) {
    problems.push(
      problem(
        'DISH_DISTRACTORS_TOO_FEW',
        `a dish needs at least ${LA_TAHRIQHA_DISTRACTOR_COUNT} distractors (has ${distractors.length})`,
      ),
    );
  }
  distractors.forEach((card) => {
    if (!nonEmpty(card?.sisterDish) || !nonEmpty(card?.whyWrong)) {
      problems.push(
        problem(
          'DISH_DISTRACTOR_RATIONALE_REQUIRED',
          `distractor «${card?.ar ?? ''}» needs its sister dish and why it is absent`,
        ),
      );
    }
  });
  if (record?.image !== undefined && !pinnedMediaOf(record.image)) {
    problems.push(
      problem(
        'DISH_IMAGE_INCOMPLETE',
        'a pinned picture needs an https url, the https page that states its licence, and the licence',
      ),
    );
  }
  const never = (record?.neverCard ?? []).map(ingredientKey).filter(Boolean);
  [...canonical, ...distractors].forEach((card) => {
    const names = [card?.ar ?? '', ...(card?.aliases ?? [])]
      .map(ingredientKey)
      .filter(Boolean);
    if (names.some((name) => never.includes(name))) {
      problems.push(
        problem(
          'DISH_SOMETIMES_ADDED_AS_CARD',
          `«${card?.ar ?? ''}» is listed as sometimes added, so it can never be a card`,
        ),
      );
    }
  });
  problems.push(
    ...dishCardProblems(record?.dishName?.ar ?? '', [
      ...canonical.map((card) => ({
        label: card?.ar ?? '',
        correct: true,
        aliases: card?.aliases,
      })),
      ...distractors.map((card) => ({
        label: card?.ar ?? '',
        correct: false,
        aliases: card?.aliases,
      })),
    ]),
  );
  return problems;
}

/**
 * Whether the owner approved the record. `status` decides when present; a
 * record without one is approved only if it was verified under the earlier
 * three-source rule (`confidence: "verified"`).
 */
export const isDishApproved = (record: DishRecord): boolean =>
  record?.status !== undefined
    ? record.status === 'approved'
    : record?.confidence === 'verified';

/**
 * What stands between a well-formed record and the engine drawing from it.
 * Empty means approved. Sources are not required (owner, 2026-12-10).
 */
export function dishRecordApprovalGaps(record: DishRecord): DishProblem[] {
  if (isDishApproved(record)) return [];
  return [
    problem(
      'DISH_NOT_APPROVED',
      record?.status === 'pending' || record?.confidence === 'pending'
        ? 'waiting for the owner\'s review of the dish list (status "pending")'
        : 'the owner has not approved this dish (set status "approved")',
    ),
  ];
}

/** A file as read from disk; anything malformed yields no dishes. */
export function readDishRecordFile(raw: unknown): DishRecord[] {
  const value = raw as Partial<DishRecordFile> | null;
  if (!value || typeof value !== 'object' || !Array.isArray(value.dishes)) {
    return [];
  }
  return value.dishes.filter(
    (dish): dish is DishRecord => Boolean(dish) && typeof dish === 'object',
  );
}

/** The records the engine may draw from: well formed and approved. */
export const usableDishRecords = (
  records: readonly DishRecord[],
): DishRecord[] => {
  const seen = new Set<string>();
  return records.filter((record) => {
    if (dishRecordProblems(record).length) return false;
    if (dishRecordApprovalGaps(record).length) return false;
    if (seen.has(record.dishKey)) return false;
    seen.add(record.dishKey);
    return true;
  });
};

/** How an item composed from a dish record is marked. One dish, one identity. */
export const dishEntityId = (
  scopeKey: string,
  dishKey: string,
  mode: 'cards' | 'typed' = 'cards',
): string =>
  `${COMPOSED_ENTITY_PREFIX}dish:${scopeKey}:${dishKey}${mode === 'typed' ? ':typed' : ''}`;

const rankOf = (seed: string, value: string): string =>
  createHash('sha256').update(`${seed}:${value}`).digest('hex');

const seededOrder = <T>(
  items: readonly T[],
  seed: string,
  key: (item: T) => string,
): T[] =>
  [...items].sort((a, b) =>
    rankOf(seed, key(a)) < rankOf(seed, key(b)) ? -1 : 1,
  );

/**
 * Whether a dish already in the library may come back with another card set.
 *
 * The owner's rule (Gate 1, 2026-12-10): the same dish is a new question when
 * at least three of its eight cards differ. A record with no spare card can
 * only ever give the same eight, so it never comes back; one with three or
 * more spare cards may, and the duplicate screen (`content-identity.policy`,
 * LA_TAHRIQHA_MIN_CHANGED_CARDS) still refuses a draw that changed too few.
 */
export const dishCanReturn = (record: DishRecord): boolean =>
  record.canonical.length -
    LA_TAHRIQHA_CORRECT_COUNT +
    (record.distractors.length - LA_TAHRIQHA_DISTRACTOR_COUNT) >=
  3;

/** The dishes a batch may draw, in the order it draws them. */
export function dishDrawOrder(
  records: readonly DishRecord[],
  seed: string,
  scopeKey: string,
  usedEntityIds: readonly string[] = [],
): DishRecord[] {
  const used = new Set(usedEntityIds);
  const isUsed = (record: DishRecord) =>
    used.has(dishEntityId(scopeKey, record.dishKey));
  const ordered = seededOrder(records, seed, (record) => record.dishKey);
  return [
    ...ordered.filter((record) => !isUsed(record)),
    ...ordered.filter((record) => isUsed(record) && dishCanReturn(record)),
  ];
}

/**
 * The dish for one slot of a batch.
 *
 * Walked from one place per batch, as the composed pools are: every slot gets
 * a different dish until the records run out, and then the slot gets nothing
 * rather than a repeat. Dishes the library does not hold come first; one it
 * holds comes back only if its record can change three cards.
 */
export function pickDishRecord(
  records: readonly DishRecord[],
  place: { seed: string; ordinal: number },
  scopeKey: string,
  usedEntityIds: readonly string[] = [],
): DishRecord | null {
  return (
    dishDrawOrder(records, place.seed, scopeKey, usedEntityIds)[
      place.ordinal
    ] ?? null
  );
}

/** `sourced` only when the record says so, or carries the earlier sources. */
export const dishBasis = (record: DishRecord): DishBasis =>
  record.basis ??
  (record.status === undefined && record.confidence === 'verified'
    ? 'sourced'
    : 'common-knowledge');

/** What the composer records about the item, for the fact check and review. */
export interface LaTahriqhaDishStamp {
  dataset: string;
  scopeKey: string;
  dishKey: string;
  correct: string[];
  distractors: string[];
  /** `common-knowledge` unless the record was sourced. */
  basis: DishBasis;
  sources: DishSource[];
  /** `typed` for a typed dish: `correct` then holds every pantry key (≥ 5). */
  inputMode?: 'cards' | 'typed';
}

export interface ComposedDishItem {
  entityId: string;
  concept: string;
  payload: LaTahriqhaPayload;
  factualClaim: string;
  stamp: LaTahriqhaDishStamp;
  mediaIntent: {
    slotKey: string;
    subject: string;
    subjectAr: string;
    kind: 'object';
    mustNotShow: string[];
    altText: string;
    pinned?: PinnedMedia;
  };
}

/**
 * One dish item from one record: five always-present ingredients and three
 * distractors, chosen and shuffled by the seed, under the stable ids the Admin
 * form uses. Declines (null) rather than patches when the eight it drew fail a
 * card check or the runtime contract — the record is then what needs fixing.
 */
export function composeDishItem(
  record: DishRecord,
  seed: string,
  scopeKey: string,
): ComposedDishItem | null {
  if (dishRecordProblems(record).length) return null;
  const correct = seededOrder(record.canonical, `${seed}:c`, (card) =>
    ingredientKey(card.ar),
  ).slice(0, LA_TAHRIQHA_CORRECT_COUNT);
  const traps = seededOrder(record.distractors, `${seed}:t`, (card) =>
    ingredientKey(card.ar),
  ).slice(0, LA_TAHRIQHA_DISTRACTOR_COUNT);
  const cards = seededOrder(
    [
      ...correct.map((card) => ({ card, correct: true })),
      ...traps.map((card) => ({ card, correct: false })),
    ],
    `${seed}:order`,
    (entry) => ingredientKey(entry.card.ar),
  );
  const payload: LaTahriqhaPayload = {
    variant: 'la-tahriqha',
    dishName: { ar: record.dishName.ar.trim() },
    ...(record.dishNote?.ar?.trim()
      ? { dishNote: { ar: record.dishNote.ar.trim() } }
      : {}),
    ingredients: cards.map((entry, index) => ({
      localId: `ingredient-${index + 1}`,
      label: { ar: entry.card.ar.trim() },
      correct: entry.correct,
    })),
  };
  if (validateLaTahriqhaPayload(payload).length) return null;
  if (
    dishCardProblems(
      payload.dishName.ar,
      cards.map((entry) => ({
        label: entry.card.ar,
        correct: entry.correct,
        aliases: entry.card.aliases,
      })),
    ).length
  ) {
    return null;
  }
  const named = `${record.dishName.ar}${record.dishNote?.ar ? ` (${record.dishNote.ar})` : ''}`;
  return {
    entityId: dishEntityId(scopeKey, record.dishKey),
    concept: `dish:${scopeKey}:${record.dishKey}`,
    payload,
    factualClaim: `${named}: فيه دائمًا ${correct
      .map((card) => card.ar)
      .join('، ')}؛ وما فيه ${traps
      .map((card) => `${card.ar} (من ${card.sisterDish})`)
      .join('، ')}.`,
    stamp: {
      dataset: dishRecordsPath(scopeKey),
      scopeKey,
      dishKey: record.dishKey,
      correct: correct.map((card) => card.ar),
      distractors: traps.map((card) => card.ar),
      basis: dishBasis(record),
      sources: Array.isArray(record.sources) ? record.sources : [],
    },
    mediaIntent: {
      slotKey: LA_TAHRIQHA_DISH_IMAGE_SLOT,
      subject: (record.imageSubject?.trim() || record.dishName.en).trim(),
      subjectAr: record.dishName.ar.trim(),
      kind: 'object',
      // Shown at the reveal, after every card is out: the name written on
      // the picture gives nothing away there.
      mustNotShow: [],
      altText: `صورة ${record.dishName.ar.trim()}`,
      ...(pinnedMediaOf(record.image)
        ? { pinned: pinnedMediaOf(record.image) }
        : {}),
    },
  };
}

const normalizedKeys = (keys: unknown): string[] =>
  (Array.isArray(keys) ? keys : []).map((key) =>
    typeof key === 'string' ? normalizeAnswer(key) : '',
  );

/**
 * What keeps a record from being drawn as a typed dish (empty means it may).
 *
 * A typed dish is only fair when its keys are every true core ingredient: one
 * agreed recipe (`singleRecipe`), at least five distinct pantry keys, none a
 * kitchen staple and none named in the dish title, every name key itself a
 * pantry key, and an independent core check (`coreCheck`) that agrees on
 * exactly those keys with at least two of the record's own sources.
 * Keys compare after `normalizeAnswer`.
 *
 * This is the whole typed gate: the typed path does not go through
 * `usableDishRecords`/`dishRecordProblems`, so it checks the typed base itself
 * (dish key, names, owner approval) and does NOT require the card data
 * (canonical ingredients, distractors) — a typed-only record may carry none.
 */
export function typedDishProblems(
  record: DishRecord,
  pantryKeys: ReadonlySet<string>,
): DishProblem[] {
  const problems: DishProblem[] = [];
  // Typed base: identity, names and the owner's approval. The card data
  // (canonical/distractors, spec §5.2) is NOT required: a typed-only record
  // may carry none.
  if (!nonEmpty(record?.dishKey) || !DISH_KEY_PATTERN.test(record.dishKey)) {
    problems.push(
      problem('DISH_KEY_INVALID', 'dishKey must be a lower-case latin slug'),
    );
  }
  if (!nonEmpty(record?.dishName?.ar) || !nonEmpty(record?.dishName?.en)) {
    problems.push(
      problem(
        'DISH_NAME_REQUIRED',
        'dishName needs an Arabic and a latin name',
      ),
    );
  }
  problems.push(...dishRecordApprovalGaps(record));
  if (record?.singleRecipe !== true) {
    problems.push(
      problem(
        'TYPED_NOT_SINGLE_RECIPE',
        'a typed dish needs singleRecipe: true (one agreed recipe)',
      ),
    );
  }
  const keys = normalizedKeys(record?.typedKeys);
  if (
    keys.length < LA_TAHRIQHA_CORRECT_COUNT ||
    keys.some((key) => !key) ||
    new Set(keys).size !== keys.length
  ) {
    problems.push(
      problem(
        'TYPED_KEY_COUNT',
        `a typed dish needs at least ${LA_TAHRIQHA_CORRECT_COUNT} distinct non-empty typedKeys`,
      ),
    );
  }
  const nameKeys = normalizedKeys(record?.nameKeys);
  keys.forEach((key) => {
    if (!key) return;
    if (!pantryKeys.has(key)) {
      problems.push(
        problem(
          'TYPED_KEY_NOT_IN_PANTRY',
          `«${key}» is not in the Food pantry`,
        ),
      );
    }
    if (isLaTahriqhaStapleKey(key)) {
      problems.push(
        problem('TYPED_KEY_IS_STAPLE', `«${key}» is a kitchen staple`),
      );
    }
    if (nameKeys.includes(key)) {
      problems.push(
        problem(
          'TYPED_KEY_IN_DISH_NAME',
          `«${key}» is named in the dish title`,
        ),
      );
    }
  });
  // A name key must be a pantry key too, or a misspelling («دجاجة» for the
  // pantry's «دجاج») would let the title ingredient burn instead of being
  // refused with «مذكور في اسم الطبق».
  nameKeys.forEach((key) => {
    if (key && !pantryKeys.has(key)) {
      problems.push(
        problem(
          'TYPED_NAME_KEY_NOT_IN_PANTRY',
          `name key «${key}» is not in the Food pantry`,
        ),
      );
    }
  });
  const core = record?.coreCheck;
  const coreKeys = normalizedKeys(core?.keys);
  if (
    !core ||
    coreKeys.length !== keys.length ||
    new Set(coreKeys).size !== coreKeys.length ||
    coreKeys.some((key) => !keys.includes(key))
  ) {
    problems.push(
      problem(
        'TYPED_CORE_CHECK_MISMATCH',
        'coreCheck.keys must be exactly the typedKeys, as a set',
      ),
    );
  }
  const sourceIds = Array.isArray(core?.sourceIds) ? core.sourceIds : [];
  if (new Set(sourceIds).size < 2) {
    problems.push(
      problem(
        'TYPED_CORE_SOURCES_TOO_FEW',
        'coreCheck needs at least two distinct sourceIds',
      ),
    );
  }
  const known = new Set(
    (Array.isArray(record?.sources) ? record.sources : []).map((s) => s?.id),
  );
  if (sourceIds.some((id) => !known.has(id))) {
    problems.push(
      problem(
        'TYPED_CORE_SOURCE_UNKNOWN',
        "every coreCheck sourceId must be one of the record's sources",
      ),
    );
  }
  return problems;
}

/** The typed dishes a batch may draw, in the order it draws them. */
export function typedDishDrawOrder(
  records: readonly DishRecord[],
  seed: string,
  scopeKey: string,
  pantryKeys: ReadonlySet<string>,
  usedEntityIds: readonly string[] = [],
): DishRecord[] {
  const used = new Set(usedEntityIds);
  const seen = new Set<string>();
  return seededOrder(
    records.filter((record) => {
      if (typedDishProblems(record, pantryKeys).length) return false;
      if (seen.has(record.dishKey)) return false;
      seen.add(record.dishKey);
      return true;
    }),
    seed,
    (record) => record.dishKey,
  ).filter(
    (record) => !used.has(dishEntityId(scopeKey, record.dishKey, 'typed')),
  );
}

/**
 * One typed dish item: every pantry key of the record, and the keys named
 * in the title. `ingredients` stays `[]` (the payload type still requires it).
 * Declines (null) rather than patches when the record is not typed-usable or
 * the payload fails the runtime contract.
 */
export function composeTypedDishItem(
  record: DishRecord,
  _seed: string,
  scopeKey: string,
  pantryKeys: ReadonlySet<string>,
): ComposedDishItem | null {
  if (typedDishProblems(record, pantryKeys).length) return null;
  const keys = normalizedKeys(record.typedKeys);
  const payload: LaTahriqhaPayload = {
    variant: 'la-tahriqha',
    inputMode: 'typed',
    dishName: { ar: record.dishName.ar.trim() },
    ...(record.dishNote?.ar?.trim()
      ? { dishNote: { ar: record.dishNote.ar.trim() } }
      : {}),
    ingredients: [],
    ingredientKeys: keys,
    nameKeys: normalizedKeys(record.nameKeys),
  };
  if (validateLaTahriqhaPayload(payload, pantryKeys).length) return null;
  const named = `${record.dishName.ar}${record.dishNote?.ar ? ` (${record.dishNote.ar})` : ''}`;
  return {
    entityId: dishEntityId(scopeKey, record.dishKey, 'typed'),
    concept: `dish:${scopeKey}:${record.dishKey}:typed`,
    payload,
    factualClaim: `${named}: فيه دائمًا ${keys.join('، ')}.`,
    stamp: {
      dataset: dishRecordsPath(scopeKey),
      scopeKey,
      dishKey: record.dishKey,
      correct: keys,
      distractors: [],
      basis: dishBasis(record),
      sources: Array.isArray(record.sources) ? record.sources : [],
      inputMode: 'typed',
    },
    mediaIntent: {
      slotKey: LA_TAHRIQHA_DISH_IMAGE_SLOT,
      subject: (record.imageSubject?.trim() || record.dishName.en).trim(),
      subjectAr: record.dishName.ar.trim(),
      kind: 'object',
      mustNotShow: [],
      altText: `صورة ${record.dishName.ar.trim()}`,
      ...(pinnedMediaOf(record.image)
        ? { pinned: pinnedMediaOf(record.image) }
        : {}),
    },
  };
}

/** `ContentMetadataDto.source` holds at most this many characters. */
const CONTENT_SOURCE_MAX = 200;

/**
 * The dish's sources as one content-item `source` line: whole URLs only, as
 * many as fit. A record with four sources ran to 234 characters and the item
 * could not be approved (staging job 6b1b1ab783296ae0aca82f42, فتوش). Every
 * source stays on the candidate's stamp; this line is only the short form.
 */
export function dishSourceLine(
  sources: ReadonlyArray<{ url?: string }> | undefined,
): string {
  let line = '';
  for (const source of sources ?? []) {
    const url = source?.url?.trim();
    if (!url) continue;
    const next = line ? `${line} | ${url}` : url;
    if (next.length > CONTENT_SOURCE_MAX) continue;
    line = next;
  }
  return line;
}

/**
 * The fact check for a composed dish: the record is the evidence.
 *
 * Each card is held to the record it was drawn from: a correct card must be
 * one of the ingredients the record says it is known by, a distractor one of
 * the record's distractors, and neither may be a "sometimes added" one. Any
 * card that fails makes the dish CONTRADICTED with the card named, so it is
 * blocked, never repaired. A record that is gone or no longer approved leaves
 * the dish UNSUPPORTED. The evidence is the approved record itself, plus its
 * sources when it has any.
 * `null` when the candidate is not a composed dish at all.
 */
export function verifyDishAgainstRecord(input: {
  stamp: LaTahriqhaDishStamp | null | undefined;
  mechanicPayload: unknown;
  records: readonly DishRecord[];
}): FactVerificationResult | null {
  const { stamp } = input;
  if (!stamp?.dishKey || !stamp.dataset) return null;
  const payload = input.mechanicPayload as Partial<LaTahriqhaPayload> | null;
  const cards = Array.isArray(payload?.ingredients) ? payload.ingredients : [];
  const record = input.records.find((row) => row.dishKey === stamp.dishKey);
  const usable =
    record &&
    !dishRecordProblems(record).length &&
    !dishRecordApprovalGaps(record).length;
  const dishName = payload?.dishName?.ar ?? stamp.dishKey;
  if (!record || !usable) {
    return {
      state: 'UNSUPPORTED',
      claims: [
        {
          claim: `${dishName}: مكوّنات الطبق من سجل ${stamp.dataset}`,
          state: 'UNSUPPORTED',
          evidence: [],
          attempts: 0,
          reason: record
            ? 'LA_TAHRIQHA_RECORD_NOT_APPROVED'
            : 'LA_TAHRIQHA_RECORD_MISSING',
        },
      ],
      automaticAdvance: false,
    };
  }
  const keysOf = (card: { ar: string; aliases?: string[] }) =>
    [card.ar, ...(card.aliases ?? [])].map(ingredientKey);
  const canonical = new Set(record.canonical.flatMap(keysOf));
  const absent = new Set(record.distractors.flatMap(keysOf));
  const never = new Set((record.neverCard ?? []).map(ingredientKey));
  const sources = (Array.isArray(record.sources) ? record.sources : []).filter(
    (source) => nonEmpty(source?.url),
  );
  const evidenceFor = (
    relation: RetrievedFactEvidence['relation'],
    excerpt: string,
  ): RetrievedFactEvidence[] => [
    {
      sourceId: `dataset:${stamp.dataset}#${record.dishKey}`,
      sourceName: `Approved dish list (${dishBasis(record)})`,
      url: '',
      excerpt,
      retrievedAt: record.approvedAt ?? record.verifiedAt ?? '',
      relation,
    },
    ...sources.map((source) => ({
      sourceId: `dataset:${source.url}`,
      sourceName: source.name,
      url: source.url,
      excerpt,
      retrievedAt: source.retrieved ?? record.verifiedAt ?? '',
      relation,
    })),
  ];

  const claims: ClaimVerificationResult[] = cards.map((card) => {
    const label = String(card?.label?.ar ?? '').trim();
    const key = ingredientKey(label);
    const isCorrect = card?.correct === true;
    const reason = never.has(key)
      ? 'LA_TAHRIQHA_CARD_IS_SOMETIMES_ADDED'
      : isCorrect
        ? canonical.has(key)
          ? 'LA_TAHRIQHA_CORRECT_CARD_IN_RECORD'
          : 'LA_TAHRIQHA_CORRECT_CARD_NOT_IN_RECORD'
        : absent.has(key)
          ? 'LA_TAHRIQHA_DISTRACTOR_IN_RECORD'
          : canonical.has(key)
            ? 'LA_TAHRIQHA_DISTRACTOR_IS_IN_THE_DISH'
            : 'LA_TAHRIQHA_DISTRACTOR_NOT_IN_RECORD';
    const holds =
      reason === 'LA_TAHRIQHA_CORRECT_CARD_IN_RECORD' ||
      reason === 'LA_TAHRIQHA_DISTRACTOR_IN_RECORD';
    const claim = isCorrect
      ? `«${label}» موجود دائمًا في ${dishName}`
      : `«${label}» غير موجود في ${dishName}`;
    return {
      claim,
      state: holds ? 'SUPPORTED' : 'CONTRADICTED',
      evidence: evidenceFor(
        holds ? 'supports' : 'contradicts',
        `${claim} — approved record ${record.dishKey} of ${stamp.dataset}.`,
      ),
      attempts: 0,
      reason,
    };
  });
  const broken = claims.some((claim) => claim.state === 'CONTRADICTED');
  const shapeOk = validateLaTahriqhaPayload(payload ?? undefined).length === 0;
  if (!shapeOk) {
    claims.push({
      claim: `${dishName}: ثماني بطاقات، خمس صحيحة وثلاث مشتتة`,
      state: 'CONTRADICTED',
      evidence: [],
      attempts: 0,
      reason: 'LA_TAHRIQHA_PAYLOAD_INVALID',
    });
  }
  const state = broken || !shapeOk ? 'CONTRADICTED' : 'SUPPORTED';
  return { state, claims, automaticAdvance: state === 'SUPPORTED' };
}

/**
 * The fact check for a typed dish: the approved record is the evidence, and
 * the keys on the item must be exactly the record's `typedKeys`, with the
 * record still typed-usable. Anything else is blocked, never repaired.
 */
export function verifyTypedDishAgainstRecord(input: {
  stamp: LaTahriqhaDishStamp;
  mechanicPayload: unknown;
  records: readonly DishRecord[];
  pantryKeys: ReadonlySet<string> | null;
}): FactVerificationResult {
  const { stamp } = input;
  const payload = input.mechanicPayload as Partial<LaTahriqhaPayload> | null;
  const record = input.records.find((row) => row.dishKey === stamp.dishKey);
  const dishName = payload?.dishName?.ar ?? stamp.dishKey;
  const unsupported = (reason: string): FactVerificationResult => ({
    state: 'UNSUPPORTED',
    claims: [
      {
        claim: `${dishName}: مكوّنات الطبق من سجل ${stamp.dataset}`,
        state: 'UNSUPPORTED',
        evidence: [],
        attempts: 0,
        reason,
      },
    ],
    automaticAdvance: false,
  });
  if (!record) return unsupported('LA_TAHRIQHA_RECORD_MISSING');
  if (dishRecordApprovalGaps(record).length) {
    return unsupported('LA_TAHRIQHA_RECORD_NOT_APPROVED');
  }
  if (!input.pantryKeys) return unsupported('LA_TAHRIQHA_PANTRY_MISSING');
  if (typedDishProblems(record, input.pantryKeys).length) {
    return unsupported('LA_TAHRIQHA_RECORD_NOT_TYPED_USABLE');
  }
  const recordKeys = new Set(normalizedKeys(record.typedKeys));
  const itemKeys = normalizedKeys(payload?.ingredientKeys);
  const sources = (Array.isArray(record.sources) ? record.sources : []).filter(
    (source) => nonEmpty(source?.url),
  );
  const claims: ClaimVerificationResult[] = itemKeys.map((key) => {
    const holds = recordKeys.has(key);
    const claim = `«${key}» موجود دائمًا في ${dishName}`;
    const excerpt = `${claim} — approved record ${record.dishKey} of ${stamp.dataset}.`;
    const relation: RetrievedFactEvidence['relation'] = holds
      ? 'supports'
      : 'contradicts';
    return {
      claim,
      state: holds ? 'SUPPORTED' : 'CONTRADICTED',
      evidence: [
        {
          sourceId: `dataset:${stamp.dataset}#${record.dishKey}`,
          sourceName: `Approved dish list (${dishBasis(record)})`,
          url: '',
          excerpt,
          retrievedAt: record.approvedAt ?? record.verifiedAt ?? '',
          relation,
        },
        ...sources.map((source) => ({
          sourceId: `dataset:${source.url}`,
          sourceName: source.name,
          url: source.url,
          excerpt,
          retrievedAt: source.retrieved ?? record.verifiedAt ?? '',
          relation,
        })),
      ],
      attempts: 0,
      reason: holds
        ? 'LA_TAHRIQHA_TYPED_KEY_IN_RECORD'
        : 'LA_TAHRIQHA_TYPED_KEY_NOT_IN_RECORD',
    };
  });
  const complete =
    itemKeys.length === recordKeys.size &&
    new Set(itemKeys).size === itemKeys.length;
  const shapeOk =
    complete &&
    validateLaTahriqhaPayload(payload ?? undefined, input.pantryKeys).length ===
      0;
  if (!shapeOk) {
    claims.push({
      claim: `${dishName}: مكوّنات الطبق كاملة من المكتبة`,
      state: 'CONTRADICTED',
      evidence: [],
      attempts: 0,
      reason: 'LA_TAHRIQHA_PAYLOAD_INVALID',
    });
  }
  const state =
    shapeOk && claims.every((claim) => claim.state === 'SUPPORTED')
      ? 'SUPPORTED'
      : 'CONTRADICTED';
  return { state, claims, automaticAdvance: state === 'SUPPORTED' };
}
