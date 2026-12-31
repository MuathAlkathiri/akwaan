import {
  PINNED_CLIP_MAX_SECONDS,
  PINNED_CLIP_MIN_SECONDS,
} from './voice-mimic-clips.data';
import { CLOSEST_REVEAL_SOUND_MAX_SECONDS } from '../../world-content/domain/world-content.types';

/**
 * «كم طوّلت الصرخة؟» (owner, 2026-12-31): the question plays only how a sound
 * begins, and the whole of it is heard with the answer. The recording, where
 * the sound starts in it and how long it lasts are on the bank entry, so the
 * length is true of that one recording and of no other.
 */
const REVEAL_SOUND_FAMILY_KEYS: readonly string[] = ['scream-length'];

export const isRevealSoundFamily = (
  mechanicKey: string | null | undefined,
  familyKey: string | null | undefined,
): boolean =>
  mechanicKey === 'closest' &&
  typeof familyKey === 'string' &&
  REVEAL_SOUND_FAMILY_KEYS.includes(familyKey);

/** Anything shorter is guessed right by everybody (owner). */
export const REVEAL_SOUND_MIN_SECONDS = 4;

export interface FamilyBankSound {
  youtubeVideoId: string;
  /** Where the sound begins in the recording. */
  startSeconds: number;
  /** How much of its beginning the question plays. */
  clipSeconds: number;
  /** All of it: what the reveal plays, and the answer once rounded. */
  fullSeconds: number;
}

const inside = (value: unknown, min: number, max: number): value is number =>
  typeof value === 'number' &&
  Number.isFinite(value) &&
  value >= min &&
  value <= max;

/** A bank entry's sound, read strictly; anything incomplete is absent. */
export function familyBankSoundOf(raw: unknown): FamilyBankSound | undefined {
  const sound = (raw ?? {}) as Record<string, unknown>;
  const { youtubeVideoId, startSeconds, clipSeconds, fullSeconds } = sound;
  if (
    typeof youtubeVideoId !== 'string' ||
    !/^[A-Za-z0-9_-]{11}$/.test(youtubeVideoId) ||
    !inside(startSeconds, 0, Number.MAX_SAFE_INTEGER) ||
    !inside(clipSeconds, PINNED_CLIP_MIN_SECONDS, PINNED_CLIP_MAX_SECONDS) ||
    !inside(
      fullSeconds,
      REVEAL_SOUND_MIN_SECONDS,
      CLOSEST_REVEAL_SOUND_MAX_SECONDS,
    ) ||
    clipSeconds >= fullSeconds
  )
    return undefined;
  return { youtubeVideoId, startSeconds, clipSeconds, fullSeconds };
}
