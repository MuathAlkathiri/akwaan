import { createHash } from 'crypto';
import { SONG_DRAW_TAG_PREFIX } from '../../world-content/domain/draw-tags';
import type { CanonicalFamilyCatalog } from './canonical-family.types';
import { parseFamilyBank, type FamilyBankEntry } from './family-bank';
import { showsLatinSingers } from './first-note-latin-singers';
import {
  pinnedSongTitleKeys,
  reservedSongOwner,
  songTitleKey,
  type FirstNotePinnedSong,
  type FirstNoteSongRegistry,
} from './first-note-songs';
import type { SongLibraryRecord } from './song-library';
import { songFameScore, trendOnlyCheck } from './song-sources';
import { YEAR_BY_EAR_VARIANT } from './song-sound';

/**
 * What an approved song gives each Music family (design 2026-12-26): bank
 * entries for the text families, and a pin for «من أول نغمة». The engine
 * writes every fact from the record; a song that lacks what a family needs
 * gives it nothing.
 */

type Family = CanonicalFamilyCatalog['families'][number];
type RawEntry = Record<string, unknown>;
type TitledSong = SongLibraryRecord & { titleAr: string };

/** A song most followers know: a year in the Saudi chart, or the owner's own. */
const FAMOUS_DAYS = 365;
/** Two references nearer than this tell a player almost nothing. */
const MIN_REFERENCE_SPAN = 8;
/** Library songs that may stand as references, the best known first. */
const MAX_REFERENCES = 12;
/** A little over the bank's own middle fifth, which it refuses. */
const CENTRE_BAND = 0.1;
const MAX_SHOWN_TITLE_WORDS = 4;
const MAX_CARD_WORDS = 6;
const MAX_SONG_CARD_WORDS = 4;
const BLANK = '____';

export const songDrawTag = (trackId: number): string =>
  `${SONG_DRAW_TAG_PREFIX}${trackId}`;

const daysOf = ({ fame }: SongLibraryRecord): number =>
  fame.source === 'owner-list'
    ? Number.MAX_SAFE_INTEGER
    : fame.source === 'saudi-chart'
      ? fame.days
      : 0;
const isFamous = (song: SongLibraryRecord): boolean =>
  daysOf(song) >= FAMOUS_DAYS || song.fame.source === 'youtube-views';

const words = (text: string): string[] => text.trim().split(/\s+/);

/** Items in an order that depends on `seed` alone, so a new song moves none. */
const ranked = <T>(
  items: readonly T[],
  seed: string,
  id: (item: T) => string,
) =>
  items
    .map((item) => ({
      item,
      rank: createHash('sha256')
        .update(`${seed}|${id(item)}`)
        .digest('hex'),
    }))
    .sort((a, b) => (a.rank < b.rank ? -1 : a.rank > b.rank ? 1 : 0))
    .map(({ item }) => item);

const keysOf = new WeakMap<TitledSong, string[]>();
const titleKeys = (song: TitledSong): string[] => {
  const held = keysOf.get(song);
  if (held) return held;
  const keys = [song.titleAr, song.titleStore, ...song.alternates]
    .map(songTitleKey)
    .filter(Boolean);
  keysOf.set(song, keys);
  return keys;
};

const storeReading = (song: TitledSong) => ({
  source: 'Apple Music',
  url: `https://music.apple.com/sa/song/${song.trackId}`,
  quote: `${song.titleStore} — ${song.singerLatin}`,
});

const yearReading = (song: TitledSong) => ({
  source: song.yearSource!,
  quote: `${song.titleAr} — ${song.singerAr}: ${song.year}`,
});

interface Reference {
  title: string;
  label: string;
  year: number;
  reading: unknown;
}

/** Pairs of reference songs: the catalog's own first, then the library's. */
function referencePairs(
  families: readonly Family[],
  songs: readonly TitledSong[],
): [Reference, Reference][] {
  const pairs = new Map<string, [Reference, Reference]>();
  for (const entry of families.find((f) => f.familyKey === 'era-timeline')
    ?.bank ?? []) {
    const { slider, readings = [] } = entry;
    if (!slider?.leftAnchor || !slider.rightAnchor) continue;
    const reference = (label: string, year: number): Reference | null => {
      const title = label.split(' — ')[0];
      const reading = readings.find(
        ({ quote }) => quote.includes(title) && quote.includes(String(year)),
      );
      return reading ? { title, label, year, reading } : null;
    };
    const left = reference(slider.leftAnchor, slider.min);
    const right = reference(slider.rightAnchor, slider.max);
    if (left && right) pairs.set(`${left.label}|${right.label}`, [left, right]);
  }
  if (pairs.size) return [...pairs.values()];
  const known = songs
    .filter((song) => song.year !== null && isFamous(song))
    .sort((a, b) => daysOf(b) - daysOf(a) || a.trackId - b.trackId)
    .slice(0, MAX_REFERENCES)
    .map((song) => ({
      title: song.titleAr,
      label: `${song.titleAr} — ${song.singerAr}`,
      year: song.year!,
      reading: yearReading(song),
    }));
  return known.flatMap((left) =>
    known
      .filter((right) => right.year - left.year >= MIN_REFERENCE_SPAN)
      .map((right): [Reference, Reference] => [left, right]),
  );
}

interface Source {
  songs: readonly TitledSong[];
  pairs: readonly [Reference, Reference][];
  scopeKey: string;
}

/** Around the song's year, and never the song itself. */
const pairFor = (
  song: TitledSong,
  { pairs }: Source,
  fits: (min: number, max: number) => boolean = () => true,
): [Reference, Reference] | undefined => {
  const own = new Set(titleKeys(song));
  return ranked(
    pairs.filter(
      ([left, right]) =>
        left.year < song.year! &&
        song.year! < right.year &&
        !own.has(songTitleKey(left.title)) &&
        !own.has(songTitleKey(right.title)) &&
        fits(left.year, right.year),
    ),
    String(song.trackId),
    ([left, right]) => `${left.label}|${right.label}`,
  )[0];
};

const bySeveral = (song: SongLibraryRecord): boolean =>
  song.flags.includes('more-than-one-singer') ||
  song.flags.includes('cover-or-remake');

function songToArtist(song: TitledSong, source: Source): RawEntry | null {
  if (bySeveral(song)) return null;
  const keys = new Set(titleKeys(song));
  // Another singer's song of the same name would make two right answers.
  if (
    source.songs.some(
      (other) =>
        other.artistId !== song.artistId &&
        titleKeys(other).some((key) => keys.has(key)),
    )
  )
    return null;
  const nameOf = (one: TitledSong) =>
    showsLatinSingers(source.scopeKey) ? one.singerLatin : one.singerAr;
  const others = new Map<string, TitledSong>();
  for (const other of source.songs) {
    if (!bySeveral(other) && other.singerAr !== song.singerAr)
      if (!others.has(other.singerAr)) others.set(other.singerAr, other);
  }
  const wrong = ranked(
    [...others.values()],
    String(song.trackId),
    (other) => other.singerAr,
  ).slice(0, 3);
  if (wrong.length < 3) return null;
  return {
    brief: `«${song.titleAr}» أغنية ${song.singerAr}.`,
    readings: [storeReading(song)],
    prompt: `مين غنّى أغنية «${song.titleAr}»؟`,
    options: [nameOf(song), ...wrong.map(nameOf)],
    reasons: wrong.map(
      (other) => `أغنية «${other.titleAr}» بصوت ${nameOf(other)}`,
    ),
  };
}

function completeLastWord(song: TitledSong, source: Source): RawEntry | null {
  const parts = words(song.titleAr);
  const last = parts.pop();
  if (
    !last ||
    !parts.length ||
    parts.length > MAX_SHOWN_TITLE_WORDS ||
    // «ضمني ضمني»: the shown half says the hidden one.
    parts.some((word) => songTitleKey(word) === songTitleKey(last))
  )
    return null;
  const shown = parts.join(' ');
  const titles = new Set(source.songs.flatMap(titleKeys));
  const used = new Set([...parts, last].map(songTitleKey));
  const article = last.startsWith('ال');
  const endings = new Map<string, TitledSong>();
  for (const other of source.songs) {
    const otherWords = words(other.titleAr);
    const word = otherWords[otherWords.length - 1];
    const key = songTitleKey(word);
    if (
      otherWords.length < 2 ||
      key.length < 3 ||
      used.has(key) ||
      titles.has(songTitleKey(`${shown} ${word}`)) ||
      [...endings.keys()].some((held) => songTitleKey(held) === key)
    )
      continue;
    endings.set(word, other);
  }
  const wrong = ranked([...endings], String(song.trackId), ([word]) => word)
    // «ال» beside «ال»: the odd one out would be the answer.
    .sort(
      ([a], [b]) =>
        Number(b.startsWith('ال') === article) -
        Number(a.startsWith('ال') === article),
    )
    .slice(0, 3);
  if (wrong.length < 3) return null;
  const singer = showsLatinSingers(source.scopeKey)
    ? song.singerLatin
    : song.singerAr;
  return {
    brief: `«${song.titleAr}» اسم أغنية ${song.singerAr}.`,
    readings: [storeReading(song)],
    prompt: `كمّل عنوان أغنية ${singer}: «${shown} ...»`,
    options: [last, ...wrong.map(([word]) => word)],
    reasons: wrong.map(([, other]) => `من اسم أغنية ثانية: «${other.titleAr}»`),
  };
}

function songYear(song: TitledSong, source: Source): RawEntry | null {
  const pair = song.year === null ? undefined : pairFor(song, source);
  if (!pair) return null;
  const [left, right] = pair;
  return {
    brief: `نزلت أغنية «${song.titleAr}» (${song.singerAr}) سنة ${song.year}.`,
    readings: [yearReading(song), left.reading, right.reading],
    prompt: `متى نزلت أغنية «${song.titleAr}» (${song.singerAr})؟`,
    correctValue: song.year,
    slider: {
      mode: 'numeric-references',
      min: left.year,
      max: right.year,
      step: 1,
      unit: 'سنة',
      leftAnchor: left.label,
      rightAnchor: right.label,
    },
  };
}

function betweenSongs(song: TitledSong, source: Source): RawEntry | null {
  const pair =
    song.year === null
      ? undefined
      : pairFor(
          song,
          source,
          (min, max) =>
            Math.abs(song.year! - (min + max) / 2) > (max - min) * CENTRE_BAND,
        );
  if (!pair) return null;
  const [left, right] = pair;
  return {
    brief: `نزلت أغنية «${song.titleAr}» (${song.singerAr}) سنة ${song.year}، بين «${left.title}» (${left.year}) و«${right.title}» (${right.year}).`,
    readings: [yearReading(song), left.reading, right.reading],
    prompt: `وين تقع «${song.titleAr}» بين «${left.title}» و«${right.title}»؟`,
    correctValue: song.year,
    slider: {
      mode: 'between-anchors',
      min: left.year,
      max: right.year,
      step: 1,
      leftAnchor: left.label,
      rightAnchor: right.label,
    },
  };
}

const lyricReadings = ({ lyric }: TitledSong) =>
  lyric!.sources.map((url) => ({
    source: new URL(url).hostname,
    url,
    quote: lyric!.line,
  }));

/** Two pages, as every lyric card of the banks (D-140). */
const hasLyric = ({ lyric }: TitledSong): boolean =>
  Boolean(lyric?.line.trim() && lyric.hiddenWord.trim()) &&
  new Set(lyric!.sources).size >= 2 &&
  lyric!.sources.every((url) => /^https:\/\/[^/]+\//.test(url));

function missingWord(song: TitledSong): RawEntry | null {
  if (!hasLyric(song)) return null;
  const { line, hiddenWord } = song.lyric!;
  const parts = words(line);
  const at = parts.filter((word) => word === hiddenWord);
  if (
    at.length !== 1 ||
    parts.length > MAX_CARD_WORDS ||
    words(song.titleAr).some(
      (word) => songTitleKey(word) === songTitleKey(hiddenWord),
    )
  )
    return null;
  return {
    brief: `«${song.titleAr}» (${song.singerAr}): الكلمة الناقصة «${hiddenWord}».`,
    readings: lyricReadings(song),
    cardText: parts
      .map((word) => (word === hiddenWord ? BLANK : word))
      .join(' '),
    accepted: [hiddenWord],
  };
}

function lyricToSong(song: TitledSong): RawEntry | null {
  if (!hasLyric(song)) return null;
  const { line } = song.lyric!;
  const shown = songTitleKey(line);
  if (
    words(line).length > MAX_SONG_CARD_WORDS ||
    titleKeys(song).some((key) => shown.includes(key))
  )
    return null;
  return {
    brief: `كلمات من «${song.titleAr}» (${song.singerAr}).`,
    readings: lyricReadings(song),
    cardText: line,
    accepted: [...new Set([song.titleAr, ...song.alternates])],
  };
}

const FEEDS: Readonly<
  Record<
    string,
    {
      variant: string;
      entry: (song: TitledSong, source: Source) => RawEntry | null;
    }
  >
> = {
  'song-artist': { variant: 'song-to-artist', entry: songToArtist },
  'title-completion': {
    variant: 'complete-last-word',
    entry: completeLastWord,
  },
  'release-year': { variant: 'song-year', entry: songYear },
  'era-timeline': { variant: 'between-songs', entry: betweenSongs },
  'lyric-missing-word': { variant: 'missing-word', entry: missingWord },
  'lyric-to-song': { variant: 'name-the-song', entry: lyricToSong },
};

/** Whether a hand-written entry already asks about this song. */
function isWritten(song: TitledSong, bank: readonly FamilyBankEntry[]) {
  const keys = new Set(titleKeys(song));
  return bank.some((entry) =>
    entry.subject?.some((name) => keys.has(songTitleKey(name))),
  );
}

/**
 * The Scope's catalog with its approved songs in the banks, after the
 * hand-written entries. A family that had no bank asks its approved songs and
 * nothing else from then on, so its other templates close: their facts would
 * be the model's. With no usable song the catalog is returned as it came.
 */
export function withLibraryBanks(
  catalog: CanonicalFamilyCatalog,
  scopeKey: string,
  library: readonly SongLibraryRecord[],
): CanonicalFamilyCatalog {
  const songs = library.filter(
    (song): song is TitledSong =>
      song.status === 'approved' && Boolean(song.titleAr),
  );
  if (!songs.length) return catalog;
  const source: Source = {
    songs,
    pairs: referencePairs(catalog.families, songs),
    scopeKey,
  };
  const families = catalog.families.map((family) => {
    const feed = FEEDS[family.familyKey];
    if (!feed || !family.variants?.some(({ key }) => key === feed.variant))
      return family;
    const written = family.bank ?? [];
    const added = songs.flatMap((song) => {
      if (isWritten(song, written)) return [];
      const entry = feed.entry(song, source);
      if (!entry) return [];
      // The catalog's own rules decide, one song at a time: a song that
      // breaks one is left out, and the family stays open.
      const parsed = parseFamilyBank(
        [
          {
            ...entry,
            key: `song-${song.trackId}`,
            variant: feed.variant,
            difficulty: isFamous(song) ? 'easy' : 'medium',
            subject: [song.titleAr, song.singerAr],
            tags: [songDrawTag(song.trackId)],
          },
        ],
        {
          answerModes: family.answerModes,
          variantKeys: family.variants!.map(({ key }) => key),
        },
      );
      return 'entries' in parsed
        ? parsed.entries.map((one) => ({ ...one, once: true }))
        : [];
    });
    if (!added.length) return family;
    return {
      ...family,
      bank: [...written, ...added],
      ...(written.length
        ? {}
        : {
            variants: family.variants.map((variant) =>
              variant.key === feed.variant ||
              // Its songs are the engine's own too, never the model's.
              variant.key === YEAR_BY_EAR_VARIANT
                ? variant
                : {
                    ...variant,
                    status: 'paused' as const,
                    pausedReason: 'العائلة تسأل عن أغاني المكتبة المقبولة بس',
                  },
            ),
          }),
    };
  });
  return { ...catalog, families };
}

/** The country of a Scope whose singers all come from one. */
const COUNTRY_OF_SCOPE: Readonly<Record<string, string>> = {
  'saudi-music': 'السعودية',
  'iraqi-music': 'العراق',
  'egyptian-music': 'مصر',
};

/**
 * The «من أول نغمة» pins with the library's decisions on them: an approved
 * song is a pin like any other, a pinned song the owner turned down is not
 * asked, and a pin the library says nothing about stays as it is. A song the
 * engine found is a pin too, marked `sourced`: it is asked after the others.
 * A song known only as a trend is none.
 */
export function withLibraryPins(
  pins: FirstNoteSongRegistry,
  library: readonly SongLibraryRecord[],
): FirstNoteSongRegistry {
  if (!library.length) return pins;
  const isTrend = trendOnlyCheck(library.filter((song) => song.trendOnly));
  const closed = new Set(
    library
      .filter(
        (song) =>
          song.status === 'rejected' ||
          song.flags.includes('opening-gives-title'),
      )
      .map((song) => `${song.scopeKey}/${song.trackId}`),
  );
  const merged: Record<
    string,
    Omit<FirstNoteSongRegistry[string], 'songs'> & {
      songs: FirstNotePinnedSong[];
    }
  > = {};
  for (const [scopeKey, scope] of Object.entries(pins)) {
    merged[scopeKey] = {
      ...scope,
      songs: scope.songs.filter(
        (pin) =>
          !closed.has(`${scopeKey}/${pin.trackId}`) &&
          !isTrend({
            trackId: pin.trackId,
            titles: [pin.titleAr, pin.titleStore],
            singers: [pin.artist.nameAr, pin.artist.name],
          }),
      ),
    };
  }
  const pinned = Object.values(pins).flatMap((scope) => scope.songs);
  const pinnedIds = new Set(pinned.map(({ trackId }) => trackId));
  const artistOf = new Map(
    pinned.map((pin) => [pin.artist.artistId, pin] as const).reverse(),
  );
  const decidedFirst = [
    ...library.filter(({ status }) => status === 'approved'),
    ...library.filter(({ status }) => status === 'sourced'),
  ];
  for (const song of decidedFirst) {
    const sourced = song.status === 'sourced';
    if (
      !song.titleAr ||
      isTrend({
        trackId: song.trackId,
        titles: [song.titleAr, song.titleStore],
        singers: [song.singerAr, song.singerLatin],
      }) ||
      closed.has(`${song.scopeKey}/${song.trackId}`)
    )
      continue;
    const scope = merged[song.scopeKey] ?? { songs: [] };
    const cut = scope.maxOriginalYear;
    // The finder takes a song for such a Scope only once its age is proven,
    // which is less than knowing its year.
    if (cut !== undefined && (song.year === null ? !sourced : song.year > cut))
      continue;
    const held = artistOf.get(song.artistId);
    const pin: FirstNotePinnedSong = {
      key: `library/${song.trackId}`,
      artist: held?.artist ?? {
        name: song.singerLatin,
        nameAr: song.singerAr,
        itunesName: song.singerLatin,
        artistId: song.artistId,
      },
      trackId: song.trackId,
      titleAr: song.titleAr,
      titleStore: song.titleStore,
      alternates: song.alternates,
      fame: isFamous(song) ? 'icon' : 'known',
      countryAr: held?.countryAr ?? COUNTRY_OF_SCOPE[song.scopeKey] ?? '',
      ...(song.year === null
        ? {}
        : { originalYear: { year: song.year, source: song.yearSource! } }),
      singleSinger: !song.flags.includes('more-than-one-singer'),
      fromLibrary: true,
      ...(sourced ? { sourced: songFameScore(song.fame) } : {}),
    };
    // One song, one question: a pin of it wins, in whichever Scope. The finder
    // compared a song it found with every pin already.
    const taken = sourced
      ? pinnedIds.has(pin.trackId)
      : pinnedSongTitleKeys(pin).some(
          (title) =>
            reservedSongOwner(
              {
                trackId: pin.trackId,
                artistId: song.artistId,
                trackName: title,
              },
              null,
              { ...pins, ...merged },
            ) !== null,
        );
    if (taken) continue;
    if (sourced && merged[song.scopeKey]) scope.songs.push(pin);
    else merged[song.scopeKey] = { ...scope, songs: [...scope.songs, pin] };
  }
  return merged;
}
