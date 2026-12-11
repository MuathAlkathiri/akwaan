import type { FactVerificationResult } from './fact-verification.types';

/**
 * «كم مدة الأغنية؟» (owner, 2026-12-10): a مين أقرب family in every Music
 * Scope. The team guesses how long a named song is. The number is never the
 * model's: the engine picks a store track and the answer is that track's
 * own duration, so the reveal and the fact check read the same recording.
 */
export const SONG_LENGTH_FAMILY_KEY = 'song-length';
export const SONG_LENGTH_MECHANIC_KEY = 'closest';

/** How a song-length item marks the library, so a later batch skips the song. */
export const SONG_LENGTH_ENTITY_PREFIX = 'song-length:itunes:track:';
export const songLengthEntityId = (trackId: number): string =>
  `${SONG_LENGTH_ENTITY_PREFIX}${trackId}`;

/** Shorter is an interlude or a jingle, not a song a table knows. */
export const SONG_LENGTH_MIN_SECONDS = 90;
/** Up to here the question is asked in seconds (kept off the slider's 480 end); longer, in minutes. */
export const SONG_LENGTH_SECONDS_UP_TO = 7 * 60;
/** A recording longer than this is a concert, not a song. */
export const SONG_LENGTH_MAX_SECONDS = 90 * 60;

/**
 * Versions whose length is not the song's: the catalog already drops
 * remixes, live takes, covers and sessions; these slip through it.
 */
const NOT_THE_SONG_LENGTH =
  /\b(extended|version|radio|demo|intro|outro|interlude|skit|medley|mashup|reprise|belly ?dance|orchestra|instrumental)\b/i;

export function isCanonicalLengthTrack(track: {
  trackName: string;
  collectionName?: string;
  trackSeconds?: number;
}): boolean {
  const seconds = track.trackSeconds;
  return (
    typeof seconds === 'number' &&
    seconds >= SONG_LENGTH_MIN_SECONDS &&
    seconds <= SONG_LENGTH_MAX_SECONDS &&
    !NOT_THE_SONG_LENGTH.test(
      `${track.trackName} ${track.collectionName ?? ''}`,
    )
  );
}

export interface SongLengthSlider {
  unit: 'ثانية' | 'دقيقة';
  min: number;
  max: number;
  step: 1;
  /** The answer on this slider: seconds, or whole minutes. */
  value: number;
}

/**
 * The slider for a track. One fixed range per unit, so the range itself
 * says nothing about the answer: 60–480 seconds for a song, 0–90 minutes for
 * a long طرب recording. Seconds are exact; minutes are rounded.
 */
export function songLengthSlider(trackSeconds: number): SongLengthSlider {
  if (trackSeconds <= SONG_LENGTH_SECONDS_UP_TO) {
    return { unit: 'ثانية', min: 60, max: 480, step: 1, value: trackSeconds };
  }
  return {
    unit: 'دقيقة',
    min: 0,
    max: 90,
    step: 1,
    value: Math.round(trackSeconds / 60),
  };
}

/** «3:45» for 225. */
export function minutesAndSeconds(trackSeconds: number): string {
  const minutes = Math.floor(trackSeconds / 60);
  const seconds = trackSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

/** The question, with the unit in it: the slider and the prompt never disagree. */
export function songLengthPrompt(input: {
  title: string;
  artistAr: string;
  unit: SongLengthSlider['unit'];
}): string {
  return input.unit === 'ثانية'
    ? `كم ثانية مدة أغنية «${input.title}» لـ${input.artistAr}؟`
    : `كم دقيقة مدة تسجيل «${input.title}» لـ${input.artistAr}؟`;
}

/** What a song-length candidate carries, for its fact check. */
export interface SongLengthStamp {
  trackId: number;
  artistId: number;
  trackName: string;
  artistName: string;
  trackSeconds: number;
  trackViewUrl: string;
  unit: SongLengthSlider['unit'];
  value: number;
}

/**
 * The fact check: the store's current duration of the same track, read
 * again. The track is the evidence; nothing is searched for on the web,
 * where a song's length differs from one release to the next.
 */
export function verifySongLength(input: {
  stamp: SongLengthStamp;
  correctValue: unknown;
  claim: string;
  current: { trackSeconds?: number; trackViewUrl: string } | null;
  retrievedAt: string;
}): FactVerificationResult {
  const { stamp, current } = input;
  if (!current?.trackSeconds) {
    return {
      state: 'UNRESOLVED',
      claims: [
        {
          claim: input.claim,
          state: 'UNRESOLVED',
          evidence: [],
          attempts: 1,
          reason: 'SONG_LENGTH_TRACK_UNAVAILABLE',
        },
      ],
      automaticAdvance: false,
    };
  }
  const expected = songLengthSlider(current.trackSeconds);
  const matches =
    expected.unit === stamp.unit &&
    expected.value === stamp.value &&
    input.correctValue === stamp.value;
  const state = matches ? 'SUPPORTED' : 'CONTRADICTED';
  return {
    state,
    claims: [
      {
        claim: input.claim,
        state,
        evidence: [
          {
            sourceId: `itunes:track:${stamp.trackId}`,
            sourceName: 'Apple iTunes (store track)',
            url: current.trackViewUrl,
            excerpt: `${stamp.trackName} — ${stamp.artistName}: ${minutesAndSeconds(current.trackSeconds)} (${current.trackSeconds} s).`,
            retrievedAt: input.retrievedAt,
            relation: matches ? 'supports' : 'contradicts',
          },
        ],
        attempts: 1,
        reason: matches
          ? 'SONG_LENGTH_STORE_TRACK'
          : 'SONG_LENGTH_DIFFERS_FROM_STORE_TRACK',
      },
    ],
    automaticAdvance: matches,
  };
}
