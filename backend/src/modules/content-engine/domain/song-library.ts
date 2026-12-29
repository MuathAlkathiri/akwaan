import { CANONICAL_SCOPE_ALIASES } from '../application/authoring-target-aliases';
import { mentionsIsrael } from '../../world-content/domain/banned-mentions.policy';
import {
  viralPartIssue,
  type SongFame,
  type SongViralPart,
} from './song-sources';
import {
  LATIN_TITLE_SCOPES,
  type FirstNotePinnedSong,
} from './first-note-songs';

/**
 * The song library (owner, 2026-12-26): a song is approved once, and every
 * family that can use it draws from it. These are the rules with no database
 * in them, shared by the Admin page and `scripts/apply-song-library.ts`.
 */
export const SONG_LIBRARY_STATUSES = [
  'proposed',
  /**
   * Found by the engine (`song-sources.ts`) and not decided one by one: the
   * sound families and «من أول نغمة» may use it, and the owner reviews the
   * finished question. Nothing else reads it.
   */
  'sourced',
  'approved',
  'rejected',
] as const;
export type SongLibraryStatus = (typeof SONG_LIBRARY_STATUSES)[number];

export const SONG_LIBRARY_FLAGS = [
  'opening-gives-title',
  'cover-or-remake',
  'more-than-one-singer',
] as const;
export type SongLibraryFlag = (typeof SONG_LIBRARY_FLAGS)[number];

export interface SongLibraryLyric {
  line: string;
  hiddenWord: string;
  /** Two pages where the line can be read. */
  sources: readonly string[];
}

/** One song in one Scope. `scopeKey` with `trackId` is its identity. */
export interface SongLibraryRecord {
  scopeKey: string;
  /** The Saudi store's track: `itunes:track:<id>` once it is a question. */
  trackId: number;
  artistId: number;
  /** Null until somebody confirms it; never a transliteration. */
  titleAr: string | null;
  titleSource: string | null;
  titleStore: string;
  alternates: readonly string[];
  singerAr: string;
  singerLatin: string;
  /** The original year; null unless a source beside the store agrees. */
  year: number | null;
  yearSource: string | null;
  fame: SongFame;
  status: SongLibraryStatus;
  flags: readonly SongLibraryFlag[];
  lyric: SongLibraryLyric | null;
  /** The store's own preview. The library keeps no audio. */
  previewUrl: string | null;
  /**
   * People know only the part that went viral. Set by a person; such a song is
   * in no Music question, and only `viralPart` of it is ever played.
   */
  trendOnly?: boolean;
  viralPart?: SongViralPart | null;
}

const ARABIC = /[\u0600-\u06FF]/;
const wholeId = (value: unknown): boolean =>
  Number.isInteger(value) && (value as number) > 0;

/** What is wrong with a record, one line each; empty when it is sound. */
export function songLibraryIssues(song: SongLibraryRecord): string[] {
  const at = `${song.scopeKey}/${song.trackId}`;
  const issues: string[] = [];
  const need = (ok: boolean, what: string) => {
    if (!ok) issues.push(`${at}: ${what}`);
  };
  need(song.scopeKey in CANONICAL_SCOPE_ALIASES, 'unknown Scope');
  need(wholeId(song.trackId), 'trackId must be a store track id');
  need(wholeId(song.artistId), 'artistId must be a store artist id');
  need(Boolean(song.titleStore?.trim()), 'titleStore is empty');
  need(
    song.titleAr === null ||
      ARABIC.test(song.titleAr) ||
      (LATIN_TITLE_SCOPES.has(song.scopeKey) && Boolean(song.titleAr?.trim())),
    'titleAr must be Arabic',
  );
  need(
    (song.titleAr === null) === (song.titleSource === null),
    'a title and its source go together',
  );
  // A foreign singer may have no Arabic name: the players read the English one.
  need(
    ARABIC.test(song.singerAr ?? '') ||
      (LATIN_TITLE_SCOPES.has(song.scopeKey) && Boolean(song.singerAr?.trim())),
    'singerAr must be Arabic',
  );
  need(Boolean(song.singerLatin?.trim()), 'singerLatin is empty');
  need(
    song.year === null
      ? song.yearSource === null
      : Number.isInteger(song.year) &&
          song.year >= 1900 &&
          Boolean(song.yearSource?.trim()) &&
          song.yearSource?.trim().toLowerCase() !== 'store',
    'the year needs a source beside the store',
  );
  need(
    (SONG_LIBRARY_STATUSES as readonly string[]).includes(song.status),
    'unknown status',
  );
  need(
    song.flags.every((flag) =>
      (SONG_LIBRARY_FLAGS as readonly string[]).includes(flag),
    ),
    'unknown flag',
  );
  need(
    song.previewUrl === null ||
      /^https:\/\/[\w.-]+\.apple\.com\//.test(song.previewUrl),
    "previewUrl must be the store's",
  );
  if (song.viralPart) {
    const issue = viralPartIssue(song.viralPart);
    need(!issue, issue ?? '');
  }
  need(
    !mentionsIsrael(
      [song.titleAr, song.titleStore, ...song.alternates, song.lyric?.line]
        .filter(Boolean)
        .join(' \n '),
    ),
    'banned mention',
  );
  return issues;
}

/** A pinned song as the library would hold it. */
export function songRecordOfPin(
  scopeKey: string,
  pin: FirstNotePinnedSong,
): SongLibraryRecord {
  return {
    scopeKey,
    trackId: pin.trackId,
    artistId: pin.artist.artistId,
    titleAr: pin.titleAr,
    titleSource: 'owner list',
    titleStore: pin.titleStore,
    alternates: [...(pin.alternates ?? [])],
    singerAr: pin.artist.nameAr,
    singerLatin: pin.artist.name,
    year: pin.originalYear?.year ?? null,
    yearSource: pin.originalYear?.source ?? null,
    fame: { source: 'owner-list' },
    status: 'approved',
    flags: pin.singleSinger ? [] : ['more-than-one-singer'],
    lyric: null,
    previewUrl: null,
  };
}

export type SongDecision = Exclude<SongLibraryStatus, 'proposed' | 'sourced'>;

const HEADINGS: Readonly<Record<string, SongDecision | null>> = {
  حلوة: 'approved',
  لا: 'rejected',
  'ما اخترت': null,
};

/**
 * The choices in the text that the review page copies
 * (`ai/scripts/build_song_review_page.py`): a heading with its count, then a
 * song a line ending in its track id. A count that does not match its lines
 * means the paste was cut, so nothing of it is used.
 */
export function readSongDecisions(text: string): Map<number, SongDecision> {
  const found = new Map<number, SongDecision>();
  let current: SongDecision | null = null;
  let heading = '';
  let expected = 0;
  let headings = 0;
  const close = () => {
    if (expected)
      throw new Error(`«${heading}»: ${expected} songs missing from the text`);
  };
  for (const raw of text.split(/\r?\n/)) {
    const line = raw
      .replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '')
      .trim();
    const head = /^(.+?)\s*\((\d+)\):?$/.exec(line);
    if (head && head[1] in HEADINGS) {
      close();
      heading = head[1];
      current = HEADINGS[heading];
      expected = Number(head[2]);
      headings += 1;
      continue;
    }
    const row = /\|\s*(\d+)$/.exec(line);
    if (!row || !headings) continue;
    expected -= 1;
    if (!current) continue;
    const trackId = Number(row[1]);
    if (found.has(trackId) && found.get(trackId) !== current)
      throw new Error(`${trackId}: chosen both ways`);
    found.set(trackId, current);
  }
  close();
  if (!headings) throw new Error('No choices found in the text');
  return found;
}

export interface SongLibraryPlan {
  insert: SongLibraryRecord[];
  decide: { scopeKey: string; trackId: number; status: SongDecision }[];
  /** Proposed again, and left as they are. */
  known: number[];
  /** Decided the other way in Admin already: Admin's decision stays. */
  conflicts: number[];
  /** Chosen on the page, but neither in the library nor in the proposals. */
  unknown: number[];
  refused: string[];
}

/** What one run would write. A song seen before is never proposed again. */
export function planSongLibrary(
  existing: readonly Pick<
    SongLibraryRecord,
    'scopeKey' | 'trackId' | 'status'
  >[],
  proposals: readonly SongLibraryRecord[],
  decisions: ReadonlyMap<number, SongDecision>,
): SongLibraryPlan {
  const plan: SongLibraryPlan = {
    insert: [],
    decide: [],
    known: [],
    conflicts: [],
    unknown: [],
    refused: [],
  };
  const idOf = (song: { scopeKey: string; trackId: number }) =>
    `${song.scopeKey}/${song.trackId}`;
  const held = new Set(existing.map(idOf));
  const met = new Set(existing.map((song) => song.trackId));
  const added = new Set<string>();
  for (const song of proposals) {
    met.add(song.trackId);
    if (held.has(idOf(song))) {
      plan.known.push(song.trackId);
      continue;
    }
    const issues = songLibraryIssues(song);
    if (added.has(idOf(song))) issues.push(`${idOf(song)}: proposed twice`);
    if (issues.length) {
      plan.refused.push(...issues);
      continue;
    }
    added.add(idOf(song));
    plan.insert.push({
      ...song,
      status: decisions.get(song.trackId) ?? song.status,
    });
  }
  for (const song of existing) {
    const status = decisions.get(song.trackId);
    if (!status || status === song.status) continue;
    if (song.status === 'approved' || song.status === 'rejected')
      plan.conflicts.push(song.trackId);
    else
      plan.decide.push({
        scopeKey: song.scopeKey,
        trackId: song.trackId,
        status,
      });
  }
  plan.unknown = [...decisions.keys()].filter((id) => !met.has(id));
  return plan;
}
