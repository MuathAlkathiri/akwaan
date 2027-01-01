import { CLOSEST_SOUND_LENGTH_MAX_SECONDS } from '../../world-content/domain/world-content.types';

/**
 * «كم طوّلت الصرخة؟» (owner, 2026-12-31): the question plays the whole of a
 * sound, from its start to its end, and asks how long it was. The recording,
 * where the sound starts in it and how long it lasts are on the bank entry, so
 * the length is true of that one recording and of no other.
 */
const SOUND_LENGTH_FAMILY_KEYS: readonly string[] = ['scream-length'];

export const isSoundLengthFamily = (
  mechanicKey: string | null | undefined,
  familyKey: string | null | undefined,
): boolean =>
  mechanicKey === 'closest' &&
  typeof familyKey === 'string' &&
  SOUND_LENGTH_FAMILY_KEYS.includes(familyKey);

/** Anything shorter is guessed right by everybody (owner). */
export const SOUND_LENGTH_MIN_SECONDS = 4;

/** What rounding the answer to a whole second forgives. */
export const SOUND_LENGTH_TOLERANCE_SECONDS = 0.5;

export const isSoundLength = (value: unknown): value is number =>
  typeof value === 'number' &&
  value >= SOUND_LENGTH_MIN_SECONDS &&
  value <= CLOSEST_SOUND_LENGTH_MAX_SECONDS;

export interface FamilyBankSound {
  youtubeVideoId: string;
  /** Where the sound begins in the recording. */
  startSeconds: number;
  /** All of it: what the question plays, and the answer once rounded. */
  fullSeconds: number;
}

/** A bank entry's sound, read strictly; anything incomplete is absent. */
export function familyBankSoundOf(raw: unknown): FamilyBankSound | undefined {
  const sound = (raw ?? {}) as Record<string, unknown>;
  const { youtubeVideoId, startSeconds, fullSeconds } = sound;
  if (
    typeof youtubeVideoId !== 'string' ||
    !/^[A-Za-z0-9_-]{11}$/.test(youtubeVideoId) ||
    typeof startSeconds !== 'number' ||
    !(startSeconds >= 0 && startSeconds < Infinity) ||
    !isSoundLength(fullSeconds)
  )
    return undefined;
  return { youtubeVideoId, startSeconds, fullSeconds };
}
