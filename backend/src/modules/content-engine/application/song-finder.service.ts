import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { mentionsIsrael } from '../../world-content/domain/banned-mentions.policy';
import { storeIdsOf } from '../domain/first-note-artists';
import { LATIN_TITLE_SCOPES } from '../domain/first-note-songs';
import {
  songLibraryIssues,
  type SongLibraryRecord,
} from '../domain/song-library';
import {
  MUSIC_SCOPES,
  singerNameKeys,
  songSourcesOf,
  sourceSingersOf,
  trendOnlyCheck,
  type SongFame,
  type SongSourceRecipe,
  type SongSourceSinger,
} from '../domain/song-sources';
import {
  agreedYear,
  confirmedArabicTitle,
  creditedNames,
  creditsSeveral,
  foldedTitle,
  sameSongTitle,
  songDropReason,
} from '../domain/song-title-match';
import type { ArtistSong } from '../infrastructure/itunes-song-preview.discovery';
import {
  SongSearchSpent,
  SongSiteRefused,
  SongSourceReader,
  type SongSourceSession,
} from '../infrastructure/song-source.reader';
import { youtubeWatchUrl } from '../infrastructure/youtube-song-search.provider';
import { EngineJobDocument } from '../schemas/engine-job.schema';
import { EngineSongLibraryDocument } from '../schemas/engine-song-library.schema';
import { EngineSongSingerDocument } from '../schemas/engine-song-source.schema';
import { SongLibraryFeed } from './song-library-feed.service';

/** One refill stays small: the server is, and the sites refuse bursts. */
export const MAX_SONGS_PER_REFILL = 24;
const MAX_ASKED_PER_REFILL = 90;
const MAX_REFILL_MS = 4 * 60_000;
const ARABIC = /[\u0600-\u06ff]/;
/** Shelves of the store no question is taken from. */
const LEFT_OUT_GENRES =
  /islamic|religious|christian|gospel|devotional|children/i;
/** What a shelf says of where a singer is heard; only ever a suggestion. */
const SCOPE_OF_GENRE: ReadonlyArray<readonly [RegExp, string | null]> = [
  [/khaleeji|gulf/i, 'gulf-music'],
  [/iraq/i, 'iraqi-music'],
  [/egypt|shaabi|mahraganat/i, 'egyptian-music'],
  [/levant|dabke/i, 'levantine-music'],
  [/maghreb|north africa|rai|gnawa/i, 'maghreb-music'],
  // Arabic, and no more is said.
  [/arab|tarab|worldwide/i, null],
];

export interface SongRefill {
  added: number;
  /** Of those, the ones with a year two sources agree on. */
  dated: number;
  byRecipe: Record<string, number>;
  /** For the batch's record, in Arabic. */
  notes: string[];
}

interface Found {
  singer: SongSourceSinger;
  track: ArtistSong;
  fame: SongFame;
  /** The song's names in the chart. */
  chart: string[];
}

type Known = Partial<Pick<SongLibraryRecord, 'scopeKey' | 'status'>> &
  Pick<
    SongLibraryRecord,
    | 'trackId'
    | 'artistId'
    | 'titleAr'
    | 'titleStore'
    | 'alternates'
    | 'singerAr'
    | 'singerLatin'
  > & { trendOnly?: boolean };

/**
 * Fills the song library from real sources when a Scope's songs run low
 * (owner, 2026-12-29). No model is asked: a singer comes from a list a person
 * checked, a song from the store, its fame from the chart, the store's order
 * or YouTube. What it adds is `sourced`, and a song in the library already,
 * under any status and in any Scope, is never added again.
 */
@Injectable()
export class SongFinderService {
  private readonly logger = new Logger(SongFinderService.name);
  /** One refill at a time, whichever batches ask. */
  private last: Promise<unknown> = Promise.resolve();
  private readonly catalogues = new WeakMap<
    SongSourceSession,
    Map<string, Promise<ArtistSong[]>>
  >();
  /** Tests and new sources give their own. */
  recipes?: readonly SongSourceRecipe[];

  constructor(
    @InjectModel(EngineSongLibraryDocument.name)
    private readonly songs: Model<EngineSongLibraryDocument>,
    @InjectModel(EngineSongSingerDocument.name)
    private readonly singers: Model<EngineSongSingerDocument>,
    @InjectModel(EngineJobDocument.name)
    private readonly jobs: Model<EngineJobDocument>,
    private readonly feed: SongLibraryFeed,
    private readonly reader: SongSourceReader,
  ) {}

  /** Whether songs can be found for the Scope at all: it has checked singers. */
  async covers(scopeKey: string): Promise<boolean> {
    if (!this.reader.ready) return false;
    const pins = this.feed.firstNotePins();
    return (
      sourceSingersOf(scopeKey, 'today', pins).length > 0 ||
      sourceSingersOf(scopeKey, 'classic', pins).length > 0 ||
      (await this.confirmedSingers(scopeKey)).length > 0
    );
  }

  /** Up to `songs` new songs, or until `dated` of them have an agreed year. */
  refill(input: {
    scopeKey: string;
    songs: number;
    dated?: number;
    /** The batch it is for: what a site refused is written on it. */
    jobId?: string;
  }): Promise<SongRefill> {
    const run = this.last.then(async () => {
      const done = await this.fill(input);
      if (input.jobId && done.notes.length)
        await this.jobs
          .updateOne(
            { _id: input.jobId },
            { $addToSet: { notes: { $each: done.notes } } },
          )
          .exec();
      return done;
    });
    this.last = run.catch(() => undefined);
    return run;
  }

  private async fill(input: {
    scopeKey: string;
    songs: number;
    dated?: number;
  }): Promise<SongRefill> {
    const { scopeKey } = input;
    const done: SongRefill = { added: 0, dated: 0, byRecipe: {}, notes: [] };
    if (!(await this.covers(scopeKey))) return done;
    const session = this.reader.open({
      maxAsked: MAX_ASKED_PER_REFILL,
      maxMs: MAX_REFILL_MS,
    });
    const wanted = Math.min(input.songs, MAX_SONGS_PER_REFILL);
    const enough = () =>
      done.added >= MAX_SONGS_PER_REFILL ||
      (done.added >= wanted && done.dated >= (input.dated ?? 0));
    const pins = this.feed.firstNotePins();
    const held = (await this.songs
      .find(
        {},
        {
          scopeKey: 1,
          status: 1,
          trackId: 1,
          artistId: 1,
          titleAr: 1,
          titleStore: 1,
          alternates: 1,
          singerAr: 1,
          singerLatin: 1,
          trendOnly: 1,
        },
      )
      .lean()
      .exec()) as unknown as Known[];
    const isTrend = trendOnlyCheck(held.filter((song) => song.trendOnly));
    const known = new KnownSongs();
    held.forEach((song) => known.add(song));
    const counts = new SingerCounts();
    for (const song of held)
      if (song.scopeKey === scopeKey && song.status !== 'rejected')
        counts.add(singerOf(song));
    for (const { artist } of pins[scopeKey]?.songs ?? [])
      counts.add({
        nameAr: artist.nameAr,
        nameLatin: artist.name,
        artistIds: storeIdsOf(artist),
        names: [],
      });
    for (const { songs } of Object.values(pins))
      for (const pin of songs)
        known.add({
          trackId: pin.trackId,
          artistId: pin.artist.artistId,
          titleAr: pin.titleAr,
          titleStore: pin.titleStore,
          alternates: pin.alternates ?? [],
          singerAr: pin.artist.nameAr,
          singerLatin: pin.artist.name,
        });
    const confirmed = await this.confirmedSingers(scopeKey);
    try {
      // A singer the Scope has no song of comes before one more song of those
      // it has (owner, 2027-01-01): their best known ones are looked at first.
      const tried = new Set<string>();
      for (const newSingersOnly of [true, false])
        for (const recipe of songSourcesOf(scopeKey, this.recipes)) {
          if (enough()) break;
          if (recipe.reader === 'chart-newcomers') continue;
          const singers = sourceSingersOf(
            scopeKey,
            recipe.singers,
            pins,
            confirmed,
          )
            .filter((singer) => !newSingersOnly || !counts.of(singer))
            .sort((a, b) => counts.of(a) - counts.of(b));
          try {
            for await (const found of this.read(
              newSingersOnly
                ? { ...recipe, maxDepth: recipe.perTurn ?? 3 }
                : recipe,
              singers,
              session,
            )) {
              if (newSingersOnly && counts.of(found.singer)) continue;
              const once = `${recipe.key}:${found.track.trackId}`;
              if (tried.has(once)) continue;
              tried.add(once);
              const song = await this.record(
                scopeKey,
                recipe,
                found,
                known,
                isTrend,
                pins[scopeKey]?.maxOriginalYear,
                session,
              ).catch((error: unknown) => {
                // Nothing is known of this one; the next may be kept already.
                // Without YouTube no song of its recipe has evidence.
                if (
                  error instanceof SongSiteRefused &&
                  error.site !== 'youtube'
                )
                  return null;
                throw error;
              });
              if (!song || !(await this.keep(song, recipe.key))) continue;
              known.add(song);
              counts.add(found.singer);
              done.added += 1;
              if (song.year !== null) done.dated += 1;
              done.byRecipe[recipe.key] = (done.byRecipe[recipe.key] ?? 0) + 1;
              if (enough()) break;
            }
          } catch (error) {
            if (!(error instanceof SongSiteRefused)) throw error;
          }
        }
      for (const recipe of songSourcesOf(scopeKey, this.recipes))
        if (recipe.reader === 'chart-newcomers')
          await this.proposeSingers(recipe, session);
    } catch (error) {
      if (
        !(error instanceof SongSearchSpent) &&
        !(error instanceof SongSiteRefused)
      )
        throw error;
    }
    done.notes = this.reader.notesOf(session);
    if (done.added) await this.feed.refresh();
    this.logger.log(
      `song refill ${scopeKey}: ${done.added} added ${JSON.stringify(done.byRecipe)}, ${session.asked} calls${session.refused.size ? `, refused by ${[...session.refused].join(', ')}` : ''}`,
    );
    return done;
  }

  // --- the readers ---------------------------------------------------------

  private async *read(
    recipe: SongSourceRecipe,
    singers: readonly SongSourceSinger[],
    session: SongSourceSession,
  ): AsyncGenerator<Found> {
    if (recipe.reader === 'chart')
      yield* this.fromChart(recipe, singers, session);
    else yield* this.fromCatalogues(recipe, singers, session);
  }

  private async *fromChart(
    recipe: SongSourceRecipe,
    singers: readonly SongSourceSinger[],
    session: SongSourceSession,
  ): AsyncGenerator<Found> {
    const songs: Array<{
      singer: SongSourceSinger;
      titles: string[];
      days: number;
      peak: number;
    }> = [];
    const names = singers.map((singer) => ({
      singer,
      keys: singerNameKeys(singer),
    }));
    for (const row of await this.reader.chart(session)) {
      if (row.days < (recipe.minDays ?? 0) || songDropReason(row.title))
        continue;
      const singer = names.find(({ keys }) =>
        keys.has(foldedTitle(row.artist)),
      )?.singer;
      if (!singer) continue;
      const held = songs.find(
        (song) =>
          song.singer === singer &&
          song.titles.some((title) => sameSongTitle(title, row.title)),
      );
      if (held) {
        held.titles.push(row.title);
        held.peak = Math.min(held.peak, row.peak);
      } else
        songs.push({
          singer,
          titles: [row.title],
          days: row.days,
          peak: row.peak,
        });
    }
    for (const { singer, titles, days, peak } of songs) {
      const track = recordingOf(
        titles,
        await this.catalogueOf(singer, session),
      );
      if (track)
        yield {
          singer,
          track,
          chart: titles,
          fame: { source: 'saudi-chart', days, peak },
        };
    }
  }

  /** The best known songs of every singer before the next ones of any. */
  private async *fromCatalogues(
    recipe: SongSourceRecipe,
    singers: readonly SongSourceSinger[],
    session: SongSourceSession,
  ): AsyncGenerator<Found> {
    const { perTurn = 3, maxDepth = 40 } = recipe;
    for (let from = 0; from < maxDepth; from += perTurn)
      for (const singer of singers) {
        const songs = (await this.catalogueOf(singer, session)).filter(
          (track) => !songDropReason(track.trackName),
        );
        const turn = songs.slice(from, Math.min(from + perTurn, maxDepth));
        for (const [at, track] of turn.entries())
          yield {
            singer,
            track,
            chart: [],
            fame: { source: 'store-rank', rank: from + at + 1 },
          };
      }
  }

  /** A singer's songs, worked out once a refill; none when the store refuses. */
  private catalogueOf(
    singer: SongSourceSinger,
    session: SongSourceSession,
  ): Promise<ArtistSong[]> {
    const read = this.catalogues.get(session) ?? new Map();
    this.catalogues.set(session, read);
    const key = singer.artistIds.join();
    const songs =
      read.get(key) ??
      this.readCatalogue(singer, session).catch((error: unknown) => {
        if (error instanceof SongSiteRefused) return [];
        throw error;
      });
    read.set(key, songs);
    return songs;
  }

  /** The singer's originals under every id of theirs, one of each title. */
  private async readCatalogue(
    singer: SongSourceSinger,
    session: SongSourceSession,
  ): Promise<ArtistSong[]> {
    const songs: ArtistSong[] = [];
    for (const id of singer.artistIds) {
      for (const track of await this.reader.catalogue(session, id)) {
        if (
          songDropReason(`${track.collectionName ?? ''}`) === 'version' ||
          LEFT_OUT_GENRES.test(track.genre ?? '') ||
          // Someone else's song they only appear in.
          !singer.artistIds.includes(track.artistId)
        )
          continue;
        const twin = songs.find(
          (held) =>
            foldedTitle(held.trackName) === foldedTitle(track.trackName),
        );
        if (!twin) songs.push({ ...track });
        // The earliest copy dates the song; the best ranked one is played.
        else if (
          track.releaseYear &&
          track.releaseYear < (twin.releaseYear ?? Infinity)
        )
          twin.releaseYear = track.releaseYear;
      }
    }
    return songs;
  }

  // --- one song ------------------------------------------------------------

  private async record(
    scopeKey: string,
    recipe: SongSourceRecipe,
    { singer, track, fame, chart }: Found,
    known: KnownSongs,
    isTrend: ReturnType<typeof trendOnlyCheck>,
    eraEnds: number | undefined,
    session: SongSourceSession,
  ): Promise<SongLibraryRecord | null> {
    const names = [singer.nameAr, singer.nameLatin, ...singer.names];
    const refuses = (titles: readonly string[]) =>
      titles.some((title) => songDropReason(title) || mentionsIsrael(title)) ||
      isTrend({
        trackId: track.trackId,
        titles,
        singers: [...names, track.artistName],
      }) ||
      known.has(track.trackId, titles, singer);
    const titles = [track.trackName, ...chart];
    if (refuses(titles)) return null;
    let title: { title: string; source: string } | null;
    if (LATIN_TITLE_SCOPES.has(scopeKey))
      title = { title: bareTitle(track.trackName), source: 'store' };
    else {
      const inArabic = chart.some((one) => ARABIC.test(one));
      title = confirmedArabicTitle({
        chart,
        storeLatin: track.trackName,
        storeArabic: ARABIC.test(track.trackName)
          ? track.trackName
          : inArabic
            ? null
            : await this.reader.arabicTitle(session, track.trackId),
      });
    }
    if (!title || refuses([title.title, ...titles])) return null;
    let evidence = fame;
    if (recipe.reader === 'catalogue-by-views') {
      const seen = await this.viewsOf(title.title, singer, session);
      if (!seen || seen.views < (recipe.minViews ?? 0)) return null;
      evidence = seen;
    }
    const year = agreedYear(
      [track.releaseYear],
      await this.deezerYear(singer, [title.title, track.trackName], session),
    );
    // A copy from before the cut proves the song is older still.
    if (eraEnds !== undefined && !(year.earliest && year.earliest <= eraEnds))
      return null;
    // The two agree on an old song's reissue too: «امتى الزمان» is 1992 in
    // both, and decades older. Only the era cut can use such a year.
    const dated = year.confirmed && recipe.singers !== 'classic';
    const song: SongLibraryRecord = {
      scopeKey,
      trackId: track.trackId,
      artistId: track.artistId,
      titleAr: title.title,
      titleSource: title.source,
      titleStore: track.trackName,
      alternates: [],
      singerAr: singer.nameAr,
      singerLatin: singer.nameLatin,
      year: dated ? year.earliest : null,
      yearSource: dated ? 'store and deezer' : null,
      fame: evidence,
      status: 'sourced',
      flags:
        creditsSeveral(track.artistName) ||
        /\b(?:feat|ft)\b/i.test(track.trackName)
          ? ['more-than-one-singer']
          : [],
      lyric: null,
      previewUrl: track.previewUrl,
    };
    const issues = songLibraryIssues(song);
    if (issues.length) {
      this.logger.warn(`song left out: ${issues.join('; ')}`);
      return null;
    }
    return song;
  }

  private async viewsOf(
    title: string,
    singer: SongSourceSinger,
    session: SongSourceSession,
  ): Promise<Extract<SongFame, { source: 'youtube-views' }> | null> {
    const wanted = foldedTitle(title);
    const names = singerNameKeys(singer);
    const [best] = (
      await this.reader.videos(session, `${singer.nameAr} ${title}`)
    )
      .filter((video) => {
        const text = foldedTitle(`${video.title} ${video.channel}`);
        return (
          video.views !== undefined &&
          foldedTitle(video.title).includes(wanted) &&
          [...names].some((name) => text.includes(name))
        );
      })
      .sort((a, b) => b.views! - a.views!);
    return best
      ? {
          source: 'youtube-views',
          views: best.views!,
          url: youtubeWatchUrl(best.id),
          readOn: new Date(this.reader.now()).toISOString().slice(0, 10),
        }
      : null;
  }

  /** The year of the singer's earliest release of the song on Deezer. */
  private async deezerYear(
    singer: SongSourceSinger,
    titles: readonly string[],
    session: SongSourceSession,
  ): Promise<number | null> {
    const names = singerNameKeys(singer);
    const years: number[] = [];
    try {
      for (const title of new Set(titles)) {
        const albums = new Set(
          (
            await this.reader.deezerSongs(
              session,
              `${singer.nameLatin} ${title}`,
            )
          )
            .filter(
              (song) =>
                creditedNames(song.artist).some((name) => names.has(name)) &&
                titles.some((one) => sameSongTitle(one, song.title)) &&
                !songDropReason(song.title),
            )
            .map(({ albumId }) => albumId),
        );
        for (const id of [...albums].slice(0, 3)) {
          const year = await this.reader.deezerAlbumYear(session, id);
          if (year) years.push(year);
        }
        if (years.length) break;
      }
    } catch (error) {
      // Without a second source the song simply has no year.
      if (!(error instanceof SongSiteRefused)) throw error;
    }
    return years.length ? Math.min(...years) : null;
  }

  private async keep(
    song: SongLibraryRecord,
    foundBy: string,
  ): Promise<boolean> {
    const { upsertedCount } = await this.songs
      .updateOne(
        { scopeKey: song.scopeKey, trackId: song.trackId },
        { $setOnInsert: { ...song, foundBy } },
        { upsert: true },
      )
      .exec();
    return upsertedCount > 0;
  }

  // --- singers -------------------------------------------------------------

  private async confirmedSingers(
    scopeKey: string,
  ): Promise<SongSourceSinger[]> {
    const rows = await this.singers
      .find({ status: 'confirmed', scopeKey })
      .lean()
      .exec();
    return rows.flatMap(({ nameAr, nameLatin, artistIds, names }) =>
      nameAr ? [{ nameAr, nameLatin, artistIds, names }] : [],
    );
  }

  /**
   * Singers often in the chart and on no Scope's list. The store says which
   * artist it is and on which shelf; a person says where they belong.
   */
  private async proposeSingers(
    recipe: SongSourceRecipe,
    session: SongSourceSession,
  ): Promise<void> {
    const byKey = new Map<
      string,
      { name: string; titles: string[]; days: number }
    >();
    for (const row of await this.reader.chart(session)) {
      if (row.days < (recipe.minDays ?? 0) || songDropReason(row.title))
        continue;
      const key = foldedTitle(row.artist);
      const held = byKey.get(key) ?? { name: row.artist, titles: [], days: 0 };
      if (!held.titles.some((title) => sameSongTitle(title, row.title)))
        held.titles.push(row.title);
      held.days += row.days;
      if (key) byKey.set(key, held);
    }
    const pins = this.feed.firstNotePins();
    const listed = new Set(
      MUSIC_SCOPES.flatMap((scopeKey) =>
        (['today', 'classic'] as const).flatMap((era) =>
          sourceSingersOf(scopeKey, era, pins).flatMap((singer) => [
            ...singerNameKeys(singer),
          ]),
        ),
      ),
    );
    const met = await this.singers
      .find({}, { key: 1, names: 1, artistIds: 1 })
      .lean()
      .exec();
    for (const { key, names } of met)
      [key, ...names.map(foldedTitle)].forEach((name) => listed.add(name));
    const often = [...byKey]
      .filter(
        ([key, { titles }]) =>
          !listed.has(key) && titles.length >= (recipe.minSongs ?? 1),
      )
      .sort(([, a], [, b]) => b.days - a.days);
    let left = recipe.perRefill ?? 1;
    for (const [key, { name, titles, days }] of often) {
      if (left <= 0) break;
      const songs = (await this.reader.artistNamed(session, name)).filter(
        (song) => foldedTitle(song.artistName) === key,
      );
      // Without a page in the store there would be no songs to read.
      if (!songs.length || LEFT_OUT_GENRES.test(songs[0].genre ?? '')) continue;
      left -= 1;
      await this.singers
        .updateOne(
          { key },
          {
            $setOnInsert: {
              key,
              nameLatin: name,
              nameAr: ARABIC.test(name) ? name : null,
              artistIds: [...new Set(songs.map(({ artistId }) => artistId))],
              names: [name],
              suggestedScopeKey: scopeSuggested(songs, titles),
              evidence: {
                songs: titles.length,
                days,
                examples: titles.slice(0, 3),
              },
              status: 'proposed',
            },
          },
          { upsert: true },
        )
        .exec();
    }
  }
}

const bareTitle = (title: string): string =>
  title.replace(/\s*(?:\([^)]*\)|\[[^\]]*\])/g, '').trim() || title;

function scopeSuggested(
  songs: readonly ArtistSong[],
  charted: readonly string[],
): string | null {
  const genre = songs[0]?.genre;
  if (!genre) return null;
  const shelf = SCOPE_OF_GENRE.find(([pattern]) => pattern.test(genre));
  if (shelf) return shelf[1];
  const titles = [...songs.map(({ trackName }) => trackName), ...charted];
  return titles.some((title) => ARABIC.test(title))
    ? null
    : 'international-music';
}

/** The chart song's own recording: the same spelling first, then the oldest. */
function recordingOf(
  titles: readonly string[],
  songs: readonly ArtistSong[],
): ArtistSong | undefined {
  const exact = new Set(titles.map(foldedTitle));
  return songs
    .filter(
      (track) =>
        !songDropReason(track.trackName) &&
        titles.some((title) => sameSongTitle(title, track.trackName)),
    )
    .sort(
      (a, b) =>
        Number(exact.has(foldedTitle(b.trackName))) -
          Number(exact.has(foldedTitle(a.trackName))) ||
        (a.releaseYear ?? 9999) - (b.releaseYear ?? 9999),
    )[0];
}

/** The songs held already, found by track or by singer and title. */
class KnownSongs {
  private readonly tracks = new Set<number>();
  private readonly titles = new Map<string, string[]>();

  add(song: Known): void {
    this.tracks.add(song.trackId);
    const titles = [song.titleAr, song.titleStore, ...(song.alternates ?? [])];
    for (const key of singerKeys(singerOf(song))) {
      const held = this.titles.get(key) ?? [];
      held.push(...titles.filter((title): title is string => Boolean(title)));
      this.titles.set(key, held);
    }
  }

  /** This track, or another copy of the song. */
  has(
    trackId: number,
    titles: readonly string[],
    singer: SongSourceSinger,
  ): boolean {
    return (
      this.tracks.has(trackId) ||
      singerKeys(singer).some((key) =>
        this.titles
          .get(key)
          ?.some((held) => titles.some((title) => sameSongTitle(title, held))),
      )
    );
  }
}

const singerOf = (song: Known): SongSourceSinger => ({
  nameAr: song.singerAr,
  nameLatin: song.singerLatin,
  artistIds: [song.artistId],
  names: [],
});

/** How many songs the Scope holds of each singer. */
class SingerCounts {
  private readonly songs = new Map<string, number>();

  add(singer: SongSourceSinger): void {
    const count = this.of(singer) + 1;
    for (const key of singerKeys(singer)) this.songs.set(key, count);
  }

  of(singer: SongSourceSinger): number {
    return Math.max(
      0,
      ...singerKeys(singer).map((key) => this.songs.get(key) ?? 0),
    );
  }
}

const singerKeys = (singer: SongSourceSinger): string[] => [
  ...singer.artistIds.filter(Boolean).map((id) => `id:${id}`),
  ...singerNameKeys(singer),
];
