import type { CandidateMediaSlot } from './candidate-media-plan';

/**
 * What the media stage holds a real-photo picture question to (a family
 * with `photographOnly`, the Animals catalogs), across one batch.
 *
 * Animals prod-1 (2026-12-12): 9 of 48 picture questions reached the
 * reviewer with no picture, the sea turtle was written twice in one
 * close-up batch, and one peacock file was attached to two questions. Each
 * is now parked with its reason before a person is asked. Families without
 * `photographOnly` are not read here.
 */

/** A required picture was not found: the question has nothing to show. */
export const PICTURE_REQUIRED_NOT_FOUND = 'PICTURE_REQUIRED_NOT_FOUND';
/** The same animal is already a question of this family in the batch. */
export const PICTURE_SUBJECT_REPEATED_IN_BATCH =
  'PICTURE_SUBJECT_REPEATED_IN_BATCH';
/** The same file is already attached to another question of the batch. */
export const PICTURE_FILE_REPEATED_IN_BATCH = 'PICTURE_FILE_REPEATED_IN_BATCH';

export interface RealPhotoPicture {
  /** `familyKey:answer`: one animal once per family per batch. */
  subjectKey: string;
}

/** The real-photo picture question a candidate is, or null for anything else. */
export function realPhotoPictureOf(
  authoring: unknown,
): RealPhotoPicture | null {
  const record = authoring as {
    mediaIntent?: { photographOnly?: unknown };
    catalogAnswer?: { status?: unknown; answer?: unknown };
    assignedSlot?: { familyKey?: unknown };
  } | null;
  if (record?.mediaIntent?.photographOnly !== true) return null;
  const familyKey =
    typeof record.assignedSlot?.familyKey === 'string'
      ? record.assignedSlot.familyKey
      : '';
  const answer =
    record.catalogAnswer?.status === 'matched' &&
    typeof record.catalogAnswer.answer === 'string'
      ? record.catalogAnswer.answer.trim()
      : '';
  return { subjectKey: familyKey && answer ? `${familyKey}:${answer}` : '' };
}

/** The first required slot that holds no file, with why. */
export function missingRequiredPicture(
  plan: readonly CandidateMediaSlot[],
): { slotKey: string; failureReason: string } | null {
  for (const slot of plan) {
    if (!slot.required || slot.asset?.url) continue;
    return {
      slotKey: slot.slotKey,
      failureReason: slot.failureReason ?? slot.status,
    };
  }
  return null;
}

/** The files a plan holds: their hashes and the addresses they came from. */
export function attachedFilesOf(plan: readonly CandidateMediaSlot[]): {
  sha256s: string[];
  sources: string[];
} {
  const sha256s: string[] = [];
  const sources: string[] = [];
  for (const slot of plan) {
    if (!slot.asset?.url) continue;
    if (slot.asset.sha256) sha256s.push(slot.asset.sha256);
    const provenance = slot.provenance as
      { sourceUrl?: unknown; requestedUrl?: unknown } | null | undefined;
    for (const url of [provenance?.sourceUrl, provenance?.requestedUrl])
      if (typeof url === 'string' && url) sources.push(url);
  }
  return { sha256s, sources };
}
