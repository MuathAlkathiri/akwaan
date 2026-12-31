import { mentionsIsrael } from '../../world-content/domain/banned-mentions.policy';
import { titleKeysOf, type PoolSong } from './song-sound';

/** A song a cover singer sings, checked by hand (owner, 2026-12-31). */
export interface CoverSong {
  /** The cover's own store track, not the original's. */
  trackId: number;
  titleAr: string;
  /** Who sang it first and is known for it. */
  original: string;
  /** A page that says so. The same title is no proof. */
  source: { name: string; url: string };
  /** Where the singing starts in the store's preview. */
  startSeconds?: number;
  /** What the reviewer should listen for, in Arabic. */
  check?: string;
}

/** One voice that sings the songs of others. */
export interface CoverSinger {
  nameAr: string;
  artistId: number;
  /** The Scopes whose players know the original singers. */
  scopeKeys: readonly string[];
  /** YYYY-MM-DD. */
  checkedOn: string;
  songs: readonly CoverSong[];
}

const ARABIC = /[\u0600-\u06ff]/;
/** A store preview is thirty seconds, and a part needs a few of them. */
const LATEST_START_SECONDS = 24;

export function coverSingerIssues(singer: CoverSinger): string[] {
  const issues: string[] = [];
  const ids = new Set<number>();
  const titles = new Set<string>();
  for (const song of singer.songs) {
    const need = (ok: boolean, what: string) => {
      if (!ok) issues.push(`${song.trackId}: ${what}`);
    };
    need(Number.isInteger(song.trackId) && song.trackId > 0, 'no store track');
    need(!ids.has(song.trackId), 'listed twice');
    ids.add(song.trackId);
    need(ARABIC.test(song.titleAr), 'the title must be Arabic');
    const keys = titleKeysOf([song.titleAr]);
    need(!keys.some((key) => titles.has(key)), 'another song has this title');
    keys.forEach((key) => titles.add(key));
    need(ARABIC.test(song.original), 'no original singer');
    need(
      song.original !== singer.nameAr,
      'the singer sings a song of their own',
    );
    need(
      Boolean(song.source.name.trim()) &&
        /^https:\/\/\S+$/.test(song.source.url),
      'no source page',
    );
    need(
      song.startSeconds === undefined ||
        (song.startSeconds >= 0 && song.startSeconds <= LATEST_START_SECONDS),
      'the start is outside the preview',
    );
    need(!mentionsIsrael(`${song.titleAr} ${song.original}`), 'banned mention');
  }
  return issues;
}

/** The covers a Scope may ask about, as songs a question can play. */
export const coverPool = (
  scopeKey: string,
  singers: readonly CoverSinger[],
): PoolSong[] =>
  singers
    .filter(({ scopeKeys }) => scopeKeys.includes(scopeKey))
    .flatMap(({ nameAr, artistId, songs }) =>
      songs.map((song): PoolSong => ({
        id: String(song.trackId),
        trackId: song.trackId,
        artistId,
        title: song.titleAr,
        titleKeys: titleKeysOf([song.titleAr]),
        // Whose song it is: the voice is `cover.voice`.
        singer: song.original,
        year: null,
        yearSource: null,
        flags: {
          openingGivesTitle: false,
          coverOrRemake: true,
          moreThanOneSinger: false,
        },
        openingHeard: false,
        startsAtTheStart: false,
        kind: 'song',
        source: 'cover',
        cover: {
          voice: nameAr,
          source: song.source,
          ...(song.startSeconds ? { startSeconds: song.startSeconds } : {}),
          ...(song.check ? { check: song.check } : {}),
        },
      })),
    );
