import { normalizeAnswer } from '../../../common/utils/answer-normalization.util';
import {
  BOMB_IMAGE_KINDS,
  pinnedMediaOf,
  type BombImageKind,
  type CandidateMediaIntent,
  type PinnedMedia,
} from './candidate-media-intent';
import { seededRandom, shuffled } from './composed-kit';
import { BOMB_PICTURE_ENTITY_PREFIX } from './content-identity.policy';

/**
 * القنبلة from a list of pictured subjects the owner chose.
 *
 * Three batches of «سناكات البقالة» let a model name the product and the
 * media step search for its picture; about four of fifteen came back usable
 * (staging jobs 6b1b1fc6…, 6b1b2329…: wrapper with the name on it, a judge
 * refusal before any search, the same bar twice). Where a Scope holds
 * `bomb-pictures.json`, the engine draws the product itself and attaches the
 * picture the owner picked: the model names nothing and nothing is searched.
 *
 * Any family can use it (2026-12-18, Resident Evil): the file names the
 * families it serves in `families`, and each subject its `family`. A file
 * with no `families` serves `food-photo` only, as the first snack file does.
 * A subject with no `image` yet (the owner has not picked among its
 * `candidates`) is not asked. A family the file serves never falls back to
 * open search: a slot it cannot fill refuses the batch.
 *
 * A Scope without the file is untouched.
 */
export const BOMB_PICTURE_FAMILY = 'food-photo';
export const BOMB_PICTURE_MECHANIC = 'bomb';
/** The most names one item may accept (`COMBO_MAX_ACCEPTED_ANSWERS`). */
const MAX_ACCEPTED = 10;
const DEFAULT_PROMPT = 'وش هذا؟';

export const bombPicturesPath = (worldKey: string, scopeKey: string): string =>
  `content-sources/${worldKey}/${scopeKey}/bomb-pictures.json`;

export const isBombPictureSlot = (
  mechanicKey: string | null | undefined,
  familyKey: string | null | undefined,
  families: readonly string[] = [BOMB_PICTURE_FAMILY],
): boolean =>
  mechanicKey === BOMB_PICTURE_MECHANIC &&
  !!familyKey &&
  families.includes(familyKey);

export interface BombPictureRecord {
  key: string;
  /** The family that asks this subject (`food-photo` when the file names none). */
  familyKey: string;
  /** Which name the item shows as its answer: Arabic (default) or English (D-124). */
  answerFirst: 'ar' | 'en';
  /** What the picture shows, for the media step (`object` by default). */
  kind: BombImageKind;
  nameAr: string;
  nameEn: string;
  /** Other spellings a player may say or type. */
  aliases: string[];
  /** The question this subject is asked with. */
  prompt: string;
  /**
   * The family template the subject belongs to (`which-place`,
   * `signature-dish`…). A slot of that template draws it first, and the item
   * is recorded under it, not under the template the slot was given.
   */
  variant?: string;
  /**
   * The picture the owner picked. Absent for a family the file lists in
   * `searchFamilies`: the media step searches for it.
   */
  image?: PinnedMedia;
  /** The English name of the chain a signature item belongs to (`chain`). */
  chainEn?: string;
  /** The English name of a chain's signature item (`item`). */
  itemEn?: string;
  /**
   * Whom the picture shows, when the answer is something about them and not
   * their name («وش لون شعره؟» on a picture of Naruto).
   */
  pictured?: { nameAr: string; nameEn: string };
  /** What the picture shows, in English: searched for and looked for. */
  shows?: string;
}

/**
 * The families the owner picks no pictures for (`searchFamilies`; owner,
 * 2026-12-21: «ماابغى الصور تنضاف للمحرك ، ابغى المحرك يبحث عن الصوره
 * المناسبه»). Each listed subject of such a family is dealt to a slot as a
 * picked one is, and the media step searches for its picture; any `image`
 * on it is ignored.
 */
export function bombPictureSearchFamilies(raw: unknown): Set<string> {
  const listed = (raw as { searchFamilies?: unknown } | null)?.searchFamilies;
  return new Set(
    Array.isArray(listed) ? listed.map((family) => text(family)) : [],
  );
}

/**
 * The templates whose question is «which place, which dish?»: a picture of
 * them is looked at before it is attached, and must show something
 * distinctive of that place or dish (Food, prod 6b2961cc / 6b29657a,
 * 2026-12-21: a Papa John's banner attached unseen, a plain scoop for
 * Baskin-Robbins, a plain doughnut for Krispy Kreme).
 */
export const DISTINCTIVE_BOMB_PICTURE_VARIANTS: readonly string[] = [
  'which-place',
  'signature-dish',
  'cafe',
];

export interface BombPicturePlan {
  worldKey: string;
  scopeKey: string;
  record: BombPictureRecord;
  entityId: string;
  datasetPath: string;
}

export const bombPictureEntityId = (
  worldKey: string,
  scopeKey: string,
  key: string,
): string => `${BOMB_PICTURE_ENTITY_PREFIX}${worldKey}:${scopeKey}:${key}`;

const text = (value: unknown): string =>
  typeof value === 'string' ? value.trim() : '';

const picturedOf = (
  row: Record<string, unknown> | null,
): { nameAr: string; nameEn: string } | undefined => {
  const who = row?.pictured as Record<string, unknown> | null | undefined;
  const nameAr = text(who?.nameAr);
  const nameEn = text(who?.nameEn);
  return nameAr && nameEn ? { nameAr, nameEn } : undefined;
};

/**
 * The families a file serves: its `families` list when it has one, otherwise
 * `food-photo` as long as it holds a usable record.
 */
export function bombPictureFamilies(raw: unknown): string[] {
  const listed = (raw as { families?: unknown } | null)?.families;
  if (Array.isArray(listed)) {
    return [...new Set(listed.map((family) => text(family)).filter(Boolean))];
  }
  return readBombPictureFile(raw).length ? [BOMB_PICTURE_FAMILY] : [];
}

/**
 * The file's usable records. A record missing a name or a picture is dropped,
 * and so is one whose family the file's `families` list does not name.
 */
export function readBombPictureFile(raw: unknown): BombPictureRecord[] {
  const file = raw as {
    subjects?: unknown;
    families?: unknown;
    answerFirst?: unknown;
  } | null;
  const rows = file?.subjects;
  if (!Array.isArray(rows)) return [];
  const served = Array.isArray(file?.families)
    ? new Set(file.families.map((family) => text(family)))
    : null;
  const fileAnswerFirst = text(file?.answerFirst) === 'en' ? 'en' : 'ar';
  const searchFamilies = bombPictureSearchFamilies(raw);
  const seen = new Set<string>();
  const records: BombPictureRecord[] = [];
  for (const row of rows as Array<Record<string, unknown> | null>) {
    const key = text(row?.key);
    const nameAr = text(row?.nameAr);
    const nameEn = text(row?.nameEn);
    const familyKey = text(row?.family) || BOMB_PICTURE_FAMILY;
    const searchOnly = searchFamilies.has(familyKey);
    const image = searchOnly ? undefined : pinnedMediaOf(row?.image);
    if (!key || !nameAr || !nameEn || seen.has(key)) continue;
    if (!image && !searchOnly) continue;
    if (served && !served.has(familyKey)) continue;
    seen.add(key);
    const answerFirst = text(row?.answerFirst);
    const kind = text(row?.kind);
    const variant = text(row?.variant);
    const chainEn = text((row?.chain as { nameEn?: unknown } | null)?.nameEn);
    const itemEn = text((row?.item as { nameEn?: unknown } | null)?.nameEn);
    const pictured = picturedOf(row);
    const shows = text(row?.shows);
    records.push({
      key,
      familyKey,
      ...(variant ? { variant } : {}),
      ...(chainEn ? { chainEn } : {}),
      ...(itemEn ? { itemEn } : {}),
      ...(pictured ? { pictured } : {}),
      ...(shows ? { shows } : {}),
      answerFirst:
        answerFirst === 'en' || answerFirst === 'ar'
          ? answerFirst
          : fileAnswerFirst,
      kind: (BOMB_IMAGE_KINDS as readonly string[]).includes(kind)
        ? (kind as BombImageKind)
        : 'object',
      nameAr,
      nameEn,
      aliases: (Array.isArray(row?.aliases) ? row.aliases : [])
        .map((alias) => text(alias))
        .filter(Boolean),
      prompt: text(row?.prompt) || DEFAULT_PROMPT,
      ...(image ? { image } : {}),
    });
  }
  return records;
}

/**
 * What the web is asked for a subject with no picked picture, after its own
 * English name: the template's kind of picture, so a café is searched as its
 * interior and its cup, never as its logo (2026-12-21).
 */
export function bombPictureSearchPhrases(
  record: Pick<BombPictureRecord, 'nameEn' | 'variant' | 'chainEn' | 'itemEn'>,
): string[] {
  const name = record.nameEn;
  const phrases =
    record.variant === 'which-place'
      ? [
          ...(record.itemEn ? [`${name} ${record.itemEn}`] : []),
          `${name} restaurant interior`,
          `${name} food`,
        ]
      : record.variant === 'cafe'
        ? [
            `${name} cafe interior`,
            `${name} coffee cup`,
            ...(record.itemEn ? [`${name} ${record.itemEn}`] : []),
          ]
        : record.variant === 'shop'
          ? [
              ...(record.itemEn ? [`${name} ${record.itemEn}`] : []),
              `${name} store interior`,
            ]
          : record.variant === 'signature-dish' && record.chainEn
            ? [`${record.chainEn} ${name}`]
            : [];
  const seen = new Set<string>([name.toLowerCase()]);
  return phrases.filter((phrase) => {
    const key = phrase.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/** The place or dish a distinctive-template picture must be recognised as. */
export function bombPictureDistinctiveOf(
  record: Pick<BombPictureRecord, 'nameEn' | 'nameAr' | 'variant' | 'chainEn'>,
): string | undefined {
  if (!DISTINCTIVE_BOMB_PICTURE_VARIANTS.includes(record.variant ?? ''))
    return undefined;
  return record.variant === 'signature-dish' && record.chainEn
    ? `${record.nameEn} (${record.nameAr}) of ${record.chainEn}`
    : `${record.nameEn} (${record.nameAr})`;
}

/**
 * Every name the item accepts, no two that grade the same: Arabic first, or
 * English first where the record says players know it in English (D-124).
 */
export function bombPictureAnswers(record: BombPictureRecord): string[] {
  const seen = new Set<string>();
  const answers: string[] = [];
  const names =
    record.answerFirst === 'en'
      ? [record.nameEn, record.nameAr, ...record.aliases]
      : [record.nameAr, record.nameEn, ...record.aliases];
  for (const name of names) {
    const folded = normalizeAnswer(name);
    if (!folded || seen.has(folded)) continue;
    seen.add(folded);
    answers.push(name);
    if (answers.length === MAX_ACCEPTED) break;
  }
  return answers;
}

/**
 * The record for one slot. The job deals the list once, in its own order, and
 * each slot takes the next record of its family no earlier slot took and the
 * library does not already hold. `null` when none is left.
 */
export function planBombPicture(input: {
  worldKey: string;
  scopeKey: string;
  records: readonly BombPictureRecord[];
  jobId: string;
  taken: Set<string>;
  used: ReadonlySet<string>;
  /** The slot's family; `food-photo` when not given. */
  familyKey?: string;
  /** The slot's template: a subject of that template is drawn first. */
  variantKey?: string;
}): BombPicturePlan | null {
  const familyKey = input.familyKey ?? BOMB_PICTURE_FAMILY;
  const shuffledDeck = shuffled(
    input.records.filter((record) => record.familyKey === familyKey),
    seededRandom(`bomb-pictures:${input.jobId}`),
  );
  // «وش هالوجبة؟» and «وش هالمطعم؟» are two templates of one family
  // (restaurants, 2026-12-21): a slot asked for one takes that one's
  // subjects before it falls back to any other the list still has.
  const deck = input.variantKey
    ? [
        ...shuffledDeck.filter((record) => record.variant === input.variantKey),
        ...shuffledDeck.filter((record) => record.variant !== input.variantKey),
      ]
    : shuffledDeck;
  for (const record of deck) {
    const entityId = bombPictureEntityId(
      input.worldKey,
      input.scopeKey,
      record.key,
    );
    if (input.taken.has(entityId) || input.used.has(entityId)) continue;
    input.taken.add(entityId);
    return {
      worldKey: input.worldKey,
      scopeKey: input.scopeKey,
      record,
      entityId,
      datasetPath: bombPicturesPath(input.worldKey, input.scopeKey),
    };
  }
  return null;
}

/** What the model is told about a slot whose subject is already drawn. */
export const bombPictureBrief = (plan: BombPicturePlan): string =>
  (plan.record.pictured
    ? `The picture of this item is fixed by the engine: ${plan.record.pictured.nameEn}. Its answer is ${plan.record.nameEn} (${plan.record.nameAr}). `
    : `The subject of this item is fixed by the engine: ${plan.record.nameEn} (${plan.record.nameAr}). `) +
  (plan.record.image
    ? `Its picture is already chosen. `
    : `The engine searches for its picture: describe one that shows ${bombPictureLook(plan.record)}, with no name, logo text, menu or sign in view. `) +
  `Set imageSubject to exactly "${(plan.record.pictured ?? plan.record).nameEn}", ` +
  `the prompt to exactly «${plan.record.prompt}», and accept "${plan.record.nameAr}". Name no other subject.`;

/** What a searched picture of the record's template shows. */
const bombPictureLook = (record: BombPictureRecord): string =>
  record.shows ??
  (record.variant === 'which-place'
    ? `its signature food as it serves it, or its interior`
    : record.variant === 'cafe'
      ? `its interior, its signature drink or its cup design`
      : record.variant === 'shop'
        ? `its signature product as it sells it, or its shop interior`
        : record.variant === 'signature-dish'
          ? `the dish itself, plated or in its own wrapping`
          : `the subject itself, close and clear`);

export interface BombPictureBuilt {
  draft: Record<string, unknown>;
  factualClaims: string[];
  authoring: Record<string, unknown>;
}

/**
 * The candidate for a planned slot. The question, the accepted names and the
 * picture are the record's; from what the model wrote only the description of
 * the picture and what it must not show are kept.
 */
export function buildBombPictureCandidate(input: {
  plan: BombPicturePlan;
  draft?: Record<string, unknown> | null;
  authoring?: Record<string, unknown> | null;
}): BombPictureBuilt {
  const { plan } = input;
  const { record } = plan;
  const written = (input.authoring?.mediaIntent ??
    {}) as Partial<CandidateMediaIntent>;
  const answers = bombPictureAnswers(record);
  const { pictured, shows } = record;
  // A listed picture says what it shows, so only the written answer is barred:
  // «Rasengan» on the list would refuse the Rasengan itself.
  const mustNotShow = shows
    ? [record.nameEn, record.nameAr].map((name) => `the written word "${name}"`)
    : [
        ...new Set([
          ...(Array.isArray(written.mustNotShow) ? written.mustNotShow : []),
          record.nameEn,
          record.nameAr,
          // A Big Mac in a box that says McDonald's names its own answer's chain.
          ...(record.image ? [] : record.chainEn ? [record.chainEn] : []),
        ]),
      ];
  const searchPhrases = record.image ? [] : bombPictureSearchPhrases(record);
  const distinctiveOf = record.image
    ? undefined
    : bombPictureDistinctiveOf(record);
  const mediaIntent: CandidateMediaIntent = {
    slotKey: written.slotKey || 'item-image',
    subject: (pictured ?? record).nameEn,
    subjectAr: (pictured ?? record).nameAr,
    kind: record.kind,
    mustNotShow,
    ...(shows ? { mustShow: shows, webPhrase: shows } : {}),
    ...(pictured ? { answerNotSubject: true } : {}),
    // The model's own words may name the answer; a listed picture needs none.
    ...(written.altText && !shows ? { altText: written.altText } : {}),
    ...(record.image ? { pinned: record.image } : {}),
    ...(searchPhrases.length ? { searchPhrases } : {}),
    ...(distinctiveOf ? { distinctiveOf } : {}),
  };
  const metadata = (input.draft?.metadata ?? {}) as Record<string, unknown>;
  return {
    draft: {
      ...(input.draft ?? {}),
      prompt: { ar: record.prompt },
      answerPayload: { mode: 'match', acceptedAnswers: answers },
      metadata: { ...metadata, entityId: plan.entityId },
    },
    factualClaims: [
      pictured
        ? `${pictured.nameEn} (${pictured.nameAr}): ${record.nameEn} (${record.nameAr}).`
        : `The picture shows ${record.nameEn} (${record.nameAr}).`,
    ],
    authoring: {
      ...(input.authoring ?? {}),
      concept: record.image
        ? `${record.nameEn} — picture chosen by the owner`
        : `${pictured ? `${pictured.nameEn}: ` : ''}${record.nameEn} — listed subject, picture searched by the engine`,
      mediaIntent,
      bombPicture: {
        dataset: plan.datasetPath,
        key: record.key,
        ...(record.image ? { pageUrl: record.image.pageUrl } : {}),
      },
    },
  };
}

/**
 * Every subject the list names, with or without a picked picture: the names
 * the Scope accepts for a subject when a slot falls back to an open search
 * (#641). A subject with no picture is not drawn, but its names are still the
 * owner's ruling on how players say it.
 */
export interface BombPictureSubject {
  key: string;
  familyKey: string;
  variant?: string;
  nameAr: string;
  nameEn: string;
  aliases: string[];
  /**
   * Names a picture of this subject may also carry without being another
   * subject: the chain of a signature item (`chain`), the signature item of
   * a chain (`item`). A Whopper is a picture of Burger King.
   */
  related: string[];
  chainEn?: string;
  itemEn?: string;
  /** Its family is one the owner picks no pictures for (`searchFamilies`). */
  searched?: boolean;
  /** Its answer is about someone else in the picture (`pictured`). */
  answerNotSubject?: boolean;
  shows?: string;
}

const namesOf = (value: unknown): string[] => {
  const row = (value ?? {}) as Record<string, unknown>;
  return [
    text(row.nameAr),
    text(row.nameEn),
    ...(Array.isArray(row.aliases) ? row.aliases.map(text) : []),
  ].filter(Boolean);
};

export function readBombPictureSubjects(raw: unknown): BombPictureSubject[] {
  const file = raw as { subjects?: unknown; families?: unknown } | null;
  const rows = file?.subjects;
  if (!Array.isArray(rows)) return [];
  const served = Array.isArray(file?.families)
    ? new Set(file.families.map((family) => text(family)))
    : null;
  const subjects: BombPictureSubject[] = [];
  const seen = new Set<string>();
  const searchFamilies = bombPictureSearchFamilies(raw);
  for (const row of rows as Array<Record<string, unknown> | null>) {
    const key = text(row?.key);
    const nameAr = text(row?.nameAr);
    const nameEn = text(row?.nameEn);
    const familyKey = text(row?.family) || BOMB_PICTURE_FAMILY;
    if (!key || !nameAr || !nameEn || seen.has(key)) continue;
    if (served && !served.has(familyKey)) continue;
    seen.add(key);
    const variant = text(row?.variant);
    const chainEn = text((row?.chain as { nameEn?: unknown } | null)?.nameEn);
    const itemEn = text((row?.item as { nameEn?: unknown } | null)?.nameEn);
    subjects.push({
      key,
      familyKey,
      ...(variant ? { variant } : {}),
      ...(chainEn ? { chainEn } : {}),
      ...(itemEn ? { itemEn } : {}),
      ...(searchFamilies.has(familyKey) ? { searched: true } : {}),
      ...(picturedOf(row) ? { answerNotSubject: true } : {}),
      ...(text(row?.shows) ? { shows: text(row?.shows) } : {}),
      nameAr,
      nameEn,
      aliases: (Array.isArray(row?.aliases) ? row.aliases : [])
        .map((alias) => text(alias))
        .filter(Boolean),
      related: [...namesOf(row?.item), ...namesOf(row?.chain)],
    });
  }
  return subjects;
}

const fold = (value: string): string[] =>
  normalizeAnswer(value)
    .split(' ')
    .map((word) => normalizeAnswer(word))
    .filter(Boolean);

/** Whether `name` appears, word for word, in `words`. */
const namedIn = (name: string, words: readonly string[]): boolean => {
  const target = fold(name);
  if (!target.length) return false;
  for (let at = 0; at + target.length <= words.length; at += 1)
    if (target.every((word, offset) => words[at + offset] === word))
      return true;
  return false;
};

/**
 * The names that, written in a picture's subject, say which subject it is.
 * A one-word alias shorter than five letters («قهوة», «كرك», «ماك», «BK») is
 * left out: it is a word many subjects' pictures carry.
 */
const subjectNames = (subject: BombPictureSubject): string[] => [
  subject.nameAr,
  subject.nameEn,
  ...subject.aliases.filter((alias) => {
    const words = fold(alias);
    return words.length > 1 || (words[0] ?? '').length >= 5;
  }),
  ...subject.related.filter((name) => {
    const words = fold(name);
    return words.length > 1 || (words[0] ?? '').length >= 5;
  }),
];

export const BOMB_PICTURE_ANSWER_NOT_LISTED = 'BOMB_PICTURE_ANSWER_NOT_LISTED';
export const BOMB_PICTURE_SUBJECT_CONFLICT = 'BOMB_PICTURE_SUBJECT_CONFLICT';

/** What the engine records on an open item of a listed family. */
export type BombPictureOpenStamp =
  | { status: 'matched'; subject: string }
  | { status: 'unlisted' }
  | { status: 'conflict'; subject: string; named: string };

/**
 * An item of a listed family that no picked picture was left for, so the
 * model named the subject and the media step searched for it (#641).
 *
 * Food prod jobs 6b2961cc and 6b29657a (2026-12-21): «هرفي» was asked on a
 * picture searched as «Al Baik Broasted chicken meal», «أبلبيز» on a Popeyes
 * sandwich, «صفاوي» on «Sukkari dates close-up»; «عجوة», «مجدول», «صقعي»
 * and «كودو» were accepted under one name only. The list already held the
 * names; nothing read them.
 *
 * - The answer must be a subject the list names (`unlisted` otherwise), and
 *   it is accepted under every name the list gives it.
 * - The picture's subject must not name another listed subject, unless that
 *   one belongs to the answer (`related`), or also names the answer.
 */
export function reviewOpenBombPicture(input: {
  subjects: readonly BombPictureSubject[];
  familyKey: string;
  acceptedAnswers: readonly unknown[];
  pictureSubjects: readonly unknown[];
}): {
  stamp: BombPictureOpenStamp;
  acceptedAnswers: string[];
  subject?: BombPictureSubject;
} {
  const family = input.subjects.filter(
    (subject) => subject.familyKey === input.familyKey,
  );
  const given = input.acceptedAnswers.filter(
    (answer): answer is string => typeof answer === 'string' && !!answer.trim(),
  );
  const folded = new Set(given.map(normalizeAnswer).filter(Boolean));
  const isAnswer = (name: string) => folded.has(normalizeAnswer(name));
  const own = (subject: BombPictureSubject) =>
    [subject.nameAr, subject.nameEn, ...subject.aliases].some(isAnswer);
  // «أصفر» names ten characters: nothing written says whose hair was meant,
  // so an open item of such a family is refused.
  const answerSubject = family.find(
    (subject) => !subject.answerNotSubject && own(subject),
  );
  if (!answerSubject)
    return { stamp: { status: 'unlisted' }, acceptedAnswers: given };
  const accepted: string[] = [];
  const seen = new Set<string>();
  for (const name of [
    ...given,
    answerSubject.nameAr,
    answerSubject.nameEn,
    ...answerSubject.aliases,
  ]) {
    const key = normalizeAnswer(name);
    if (!key || seen.has(key) || accepted.length === MAX_ACCEPTED) continue;
    seen.add(key);
    accepted.push(name);
  }
  const words = input.pictureSubjects
    .filter((value): value is string => typeof value === 'string')
    .map(fold);
  const named = family.filter((subject) =>
    subjectNames(subject).some((name) =>
      words.some((subjectWords) => namedIn(name, subjectWords)),
    ),
  );
  const belongs = (subject: BombPictureSubject) =>
    own(subject) || subject.related.some(isAnswer);
  if (named.length && !named.some(belongs)) {
    return {
      stamp: {
        status: 'conflict',
        subject: answerSubject.nameAr,
        named: named[0].nameAr,
      },
      acceptedAnswers: accepted,
      subject: answerSubject,
    };
  }
  return {
    stamp: { status: 'matched', subject: answerSubject.nameAr },
    acceptedAnswers: accepted,
    subject: answerSubject,
  };
}

/**
 * What the model is told about a listed-family slot no picked picture was
 * left for: name one of the list's subjects, the slot's template first.
 */
export function bombPictureOpenBrief(input: {
  subjects: readonly BombPictureSubject[];
  familyKey: string;
  variantKey?: string;
}): string {
  const family = input.subjects.filter(
    (subject) => subject.familyKey === input.familyKey,
  );
  const ofVariant = input.variantKey
    ? family.filter((subject) => subject.variant === input.variantKey)
    : [];
  const listed = (ofVariant.length ? ofVariant : family)
    .map((subject) => `${subject.nameAr} (${subject.nameEn})`)
    .join('، ');
  return (
    `The answer must be one of this Scope's listed subjects: ${listed}. ` +
    `Write its name exactly as listed, set imageSubject to its English name, ` +
    `and describe a picture that shows that subject itself — never another listed one, and no name, logo text, menu or sign in view.`
  );
}
