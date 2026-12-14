import { createHash } from 'crypto';

/**
 * Pinned «تقليد الصوت» clips for the Music World.
 *
 * A model asked for a voice-mimic item names a song from memory, and the
 * enricher then guesses where the part sits inside a 30-second store
 * preview. Both guesses fail in the same way: a song nobody chose, cut at a
 * moment nobody heard. A clip listed here was chosen by a person who listened
 * to it: one iconic vocal moment (a scream, a maqam run, a vocal hook, a
 * catchphrase) of 2–4 seconds, at an exact second of one exact recording.
 *
 * A Scope with clips here gets its voice-mimic items from this list, with no
 * model call (Bank-Direct), and each clip is cut at its own window with
 * nothing searched or located. A Scope with none is generated as before.
 *
 * The list starts empty on purpose: it is the owner's curated list, filled in
 * by hand. Nothing here may be invented.
 */

/** The Music Scopes a clip can belong to. */
export const MUSIC_SCOPE_KEYS = [
  'saudi-music',
  'gulf-music',
  'egyptian-music',
  'levantine-music',
  'iraqi-music',
  'maghreb-music',
  'sheilat',
  'zaman-al-tayyibin',
  'international-music',
  'spacetoon',
] as const;
export type MusicScopeKey = (typeof MUSIC_SCOPE_KEYS)[number];

/** A clip lasts at least this long: shorter is not a moment anyone can copy. */
export const PINNED_CLIP_MIN_SECONDS = 2;
/** A clip lasts at most this long: one moment, not a line of the song. */
export const PINNED_CLIP_MAX_SECONDS = 4;
/** How long a player may record, bounds included. */
export const PINNED_RECORD_MIN_SECONDS = 4;
export const PINNED_RECORD_MAX_SECONDS = 8;

export interface PinnedVoiceMimicClip {
  /** Unique kebab-case key, e.g. `saudi-music-al-amaken-aah`. */
  key: string;
  /** One of the ten Music Scopes. */
  scopeKey: string;
  /** The question as players read it, in lively Saudi Arabic. */
  promptAr: string;
  /** The artist, song or show, in Arabic. */
  characterOrSource: string;
  clipKind: 'speech' | 'sound-effect';
  /** The short sung or spoken line, or the vocal cue, the AI scores against. */
  referenceTranscript: string;
  /** How long a player may record (4–8 seconds; 5–6 recommended). */
  maxRecordSeconds: number;
  /**
   * The one recording the clip is cut from; at least one id. When both are
   * given the YouTube video is used, and `startSeconds` is timed on it.
   */
  source: {
    youtubeVideoId?: string;
    itunesTrackId?: number;
  };
  /**
   * Where the moment starts, in seconds, inside that recording. For an
   * `itunesTrackId` source it is inside the store's 30-second preview.
   */
  startSeconds: number;
  /** How long the moment lasts: 2–4 seconds. */
  durationSeconds: number;
}

/**
 * The owner's curated clips. Empty until the owner's list is added; every
 * entry must pass `validatePinnedVoiceMimicClips`.
 */
export const VOICE_MIMIC_CLIPS: readonly PinnedVoiceMimicClip[] = [];

const KEY = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
/** YouTube video ids are 11 characters of [A-Za-z0-9_-]. */
const YOUTUBE_VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;

const filled = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length > 0;

const finite = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

/**
 * Every rule a clip breaks, as `<key>: <rule>` lines; empty when the list is
 * usable. A list with any error is not used at all: a wrong second or a
 * missing source is a curation mistake, not something to generate around.
 */
export function validatePinnedVoiceMimicClips(
  clips: readonly PinnedVoiceMimicClip[],
): string[] {
  const errors: string[] = [];
  const keys = new Set<string>();
  clips.forEach((clip, index) => {
    const at = filled(clip?.key) ? clip.key : `clips[${index}]`;
    if (!filled(clip?.key) || !KEY.test(clip.key)) {
      errors.push(`${at}: key must be kebab-case`);
    } else if (keys.has(clip.key)) {
      errors.push(`${at}: key is not unique`);
    } else {
      keys.add(clip.key);
    }
    if (!MUSIC_SCOPE_KEYS.includes(clip?.scopeKey as MusicScopeKey)) {
      errors.push(`${at}: scopeKey must be one of the Music Scopes`);
    }
    for (const field of [
      'promptAr',
      'characterOrSource',
      'referenceTranscript',
    ] as const) {
      if (!filled(clip?.[field])) errors.push(`${at}: ${field} is empty`);
    }
    if (clip?.clipKind !== 'speech' && clip?.clipKind !== 'sound-effect') {
      errors.push(`${at}: clipKind must be speech or sound-effect`);
    }
    if (
      !finite(clip?.durationSeconds) ||
      clip.durationSeconds < PINNED_CLIP_MIN_SECONDS ||
      clip.durationSeconds > PINNED_CLIP_MAX_SECONDS
    ) {
      errors.push(
        `${at}: durationSeconds must be ${PINNED_CLIP_MIN_SECONDS}–${PINNED_CLIP_MAX_SECONDS}`,
      );
    }
    if (!finite(clip?.startSeconds) || clip.startSeconds < 0) {
      errors.push(`${at}: startSeconds must be 0 or more`);
    }
    if (
      !finite(clip?.maxRecordSeconds) ||
      clip.maxRecordSeconds < PINNED_RECORD_MIN_SECONDS ||
      clip.maxRecordSeconds > PINNED_RECORD_MAX_SECONDS
    ) {
      errors.push(
        `${at}: maxRecordSeconds must be ${PINNED_RECORD_MIN_SECONDS}–${PINNED_RECORD_MAX_SECONDS}`,
      );
    }
    const youtube = clip?.source?.youtubeVideoId;
    const itunes = clip?.source?.itunesTrackId;
    if (youtube === undefined && itunes === undefined) {
      errors.push(`${at}: source needs a youtubeVideoId or an itunesTrackId`);
    }
    if (youtube !== undefined && !YOUTUBE_VIDEO_ID.test(String(youtube))) {
      errors.push(`${at}: youtubeVideoId is not a YouTube video id`);
    }
    if (
      itunes !== undefined &&
      !(Number.isInteger(itunes) && (itunes as number) > 0)
    ) {
      errors.push(`${at}: itunesTrackId must be a positive integer`);
    }
  });
  return errors;
}

/**
 * The Scope's pinned clips, in list order. Empty for a Scope with none, and
 * for any list that breaks a rule (see `validatePinnedVoiceMimicClips`).
 */
export function pinnedVoiceMimicClipsForScope(
  scopeKey: string,
  clips: readonly PinnedVoiceMimicClip[] = VOICE_MIMIC_CLIPS,
): PinnedVoiceMimicClip[] {
  if (validatePinnedVoiceMimicClips(clips).length) return [];
  return clips.filter((clip) => clip.scopeKey === scopeKey);
}

/** The library identity of a pinned clip, so it is never asked twice. */
export function pinnedVoiceMimicEntityId(key: string): string {
  return `voice-mimic-clip:${key}`;
}

/**
 * One unused clip per ordinal, in an order seeded by the job, never the same
 * clip twice in a batch and never one the library already holds. Ordinals
 * the Scope has no unused clip left for are returned in `unplanned`; the
 * caller leaves those to the model.
 */
export function planPinnedVoiceMimicClips(input: {
  clips: readonly PinnedVoiceMimicClip[];
  ordinals: readonly number[];
  seed: string;
  usedEntityIds?: readonly string[];
}): { plans: Map<number, PinnedVoiceMimicClip>; unplanned: number[] } {
  const used = new Set(input.usedEntityIds ?? []);
  const open = input.clips
    .filter((clip) => !used.has(pinnedVoiceMimicEntityId(clip.key)))
    .map((clip) => ({
      clip,
      rank: createHash('sha256')
        .update(`${input.seed}:${clip.key}`)
        .digest('hex'),
    }))
    .sort((a, b) => a.rank.localeCompare(b.rank))
    .map(({ clip }) => clip);
  const plans = new Map<number, PinnedVoiceMimicClip>();
  const unplanned: number[] = [];
  input.ordinals.forEach((ordinal, index) => {
    const clip = open[index];
    if (clip) plans.set(ordinal, clip);
    else unplanned.push(ordinal);
  });
  return { plans, unplanned };
}

/** Where a pinned clip comes from, as a page a person can open. */
export function pinnedVoiceMimicSourceUrl(clip: PinnedVoiceMimicClip): string {
  return clip.source.youtubeVideoId
    ? `https://www.youtube.com/watch?v=${clip.source.youtubeVideoId}`
    : `https://music.apple.com/song/${clip.source.itunesTrackId}`;
}
