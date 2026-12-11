import { normalizeAnswer } from '../../../common/utils/answer-normalization.util';
import {
  pinnedMediaOf,
  type CandidateMediaIntent,
  type PinnedMedia,
} from './candidate-media-intent';
import { seededRandom, shuffled } from './composed-kit';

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
): boolean =>
  mechanicKey === BOMB_PICTURE_MECHANIC && familyKey === BOMB_PICTURE_FAMILY;

export interface BombPictureRecord {
  key: string;
  nameAr: string;
  nameEn: string;
  /** Other spellings a player may say or type. */
  aliases: string[];
  /** The question this subject is asked with. */
  prompt: string;
  image: PinnedMedia;
}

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
): string => `bomb-picture:${worldKey}:${scopeKey}:${key}`;

const text = (value: unknown): string =>
  typeof value === 'string' ? value.trim() : '';

/** The file's usable records. A record missing a name or a picture is dropped. */
export function readBombPictureFile(raw: unknown): BombPictureRecord[] {
  const rows = (raw as { subjects?: unknown } | null)?.subjects;
  if (!Array.isArray(rows)) return [];
  const seen = new Set<string>();
  const records: BombPictureRecord[] = [];
  for (const row of rows as Array<Record<string, unknown> | null>) {
    const key = text(row?.key);
    const nameAr = text(row?.nameAr);
    const nameEn = text(row?.nameEn);
    const image = pinnedMediaOf(row?.image);
    if (!key || !nameAr || !nameEn || !image || seen.has(key)) continue;
    seen.add(key);
    records.push({
      key,
      nameAr,
      nameEn,
      aliases: (Array.isArray(row?.aliases) ? row.aliases : [])
        .map((alias) => text(alias))
        .filter(Boolean),
      prompt: text(row?.prompt) || DEFAULT_PROMPT,
      image,
    });
  }
  return records;
}

/** Every name the item accepts: Arabic first, no two that grade the same. */
export function bombPictureAnswers(record: BombPictureRecord): string[] {
  const seen = new Set<string>();
  const answers: string[] = [];
  for (const name of [record.nameAr, record.nameEn, ...record.aliases]) {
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
 * each slot takes the next record no earlier slot took and the library does
 * not already hold. `null` when none is left.
 */
export function planBombPicture(input: {
  worldKey: string;
  scopeKey: string;
  records: readonly BombPictureRecord[];
  jobId: string;
  taken: Set<string>;
  used: ReadonlySet<string>;
}): BombPicturePlan | null {
  const deck = shuffled(
    input.records,
    seededRandom(`bomb-pictures:${input.jobId}`),
  );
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
  `The subject of this item is fixed by the engine: ${plan.record.nameEn} (${plan.record.nameAr}). ` +
  `Its picture is already chosen. Set imageSubject to exactly "${plan.record.nameEn}", ` +
  `the prompt to exactly «${plan.record.prompt}», and accept "${plan.record.nameAr}". Name no other subject.`;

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
  const mustNotShow = [
    ...new Set([
      ...(Array.isArray(written.mustNotShow) ? written.mustNotShow : []),
      record.nameEn,
      record.nameAr,
    ]),
  ];
  const mediaIntent: CandidateMediaIntent = {
    slotKey: written.slotKey || 'item-image',
    subject: record.nameEn,
    subjectAr: record.nameAr,
    kind: 'object',
    mustNotShow,
    ...(written.altText ? { altText: written.altText } : {}),
    pinned: record.image,
  };
  const metadata = (input.draft?.metadata ?? {}) as Record<string, unknown>;
  return {
    draft: {
      ...(input.draft ?? {}),
      prompt: { ar: record.prompt },
      answerPayload: { mode: 'match', acceptedAnswers: answers },
      metadata: { ...metadata, entityId: plan.entityId },
    },
    factualClaims: [`The picture shows ${record.nameEn} (${record.nameAr}).`],
    authoring: {
      ...(input.authoring ?? {}),
      concept: `${record.nameEn} — picture chosen by the owner`,
      mediaIntent,
      bombPicture: {
        dataset: plan.datasetPath,
        key: record.key,
        pageUrl: record.image.pageUrl,
      },
    },
  };
}
