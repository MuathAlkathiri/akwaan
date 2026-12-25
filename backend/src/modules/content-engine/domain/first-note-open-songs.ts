import { clueNamesSinger } from './first-note-latin-singers';
import {
  decadeLabelAr,
  firstNoteSongFameOfVariant,
  songTitleKey,
  type FirstNoteOriginalYear,
  type FirstNotePinnedSong,
  type FirstNoteSongFame,
  type FirstNoteSongScope,
} from './first-note-songs';

/**
 * من أول نغمة beyond the pinned list (owner, 2026-12-11).
 *
 * A pinned Scope («زمن الطيبين») could only ask the songs a person had tied to
 * a store recording: nineteen, used up in three batches. The pin existed
 * because the store was the only source and its recordings of the classics
 * are unreliable. With YouTube results chosen by the reviewer, the recording
 * no longer has to be pinned first: once the pins cannot fill a batch, the
 * model names the songs and the reviewer picks each recording.
 */

const PINNED_ENTITY = /^itunes:track:(\d+)$/;
const OPEN_ENTITY_PREFIX = 'first-note:song:';

/** The id of a pinned store track, as the song catalog writes it. */
const pinnedEntityId = (trackId: number): string => `itunes:track:${trackId}`;

const titlesOf = (pin: FirstNotePinnedSong): string[] => [
  pin.titleAr,
  pin.titleStore,
  ...(pin.alternates ?? []),
];

/**
 * How many of a batch's slots these pins can fill, fame by fame: a slot of
 * one fame takes a pin of that fame, a slot with no fame takes any pin left.
 * A singer may fill two slots (owner, 2026-12-15): a batch tops up the
 * Scope's stock, it is not one round of play, so the pins run out before
 * the model names a song. One song still fills one slot only.
 */
export function pinnedSlotsCovered(
  pins: readonly Pick<FirstNotePinnedSong, 'fame'>[],
  slotFames: readonly (FirstNoteSongFame | null)[],
): number {
  const left = new Map<FirstNoteSongFame, number>();
  for (const pin of pins) left.set(pin.fame, (left.get(pin.fame) ?? 0) + 1);
  let filled = 0;
  let untiered = 0;
  for (const fame of slotFames) {
    if (!fame) {
      untiered += 1;
      continue;
    }
    const free = left.get(fame) ?? 0;
    if (!free) continue;
    left.set(fame, free - 1);
    filled += 1;
  }
  let rest = 0;
  for (const free of left.values()) rest += free;
  return filled + Math.min(untiered, rest);
}

/** Whether the unused pins can fill the whole batch, fame by fame. */
export function pinsCoverBatch(
  scope: FirstNoteSongScope,
  input: {
    count: number;
    variantKeys: readonly (string | undefined)[];
    usedEntityIds?: readonly string[];
  },
): boolean {
  const used = new Set(input.usedEntityIds ?? []);
  const free = scope.songs.filter(
    (song) => !used.has(pinnedEntityId(song.trackId)),
  );
  const fames = Array.from({ length: input.count }, (_, ordinal) =>
    firstNoteSongFameOfVariant(input.variantKeys[ordinal]),
  );
  return pinnedSlotsCovered(free, fames) >= input.count;
}

/**
 * The identity of a song the model named. A song that is also pinned keeps
 * the pin's id, so the two paths never ask it twice.
 */
export function openSongEntityId(
  scopeKey: string,
  scope: FirstNoteSongScope,
  song: { titles: readonly string[]; singers?: readonly string[] },
): string {
  const keys = new Set(song.titles.map(songTitleKey).filter(Boolean));
  const pins = scope.songs.filter((entry) =>
    titlesOf(entry).some((title) => keys.has(songTitleKey(title))),
  );
  // Two pins of one title («غزالي»): the singer says which song it is.
  const singers = new Set((song.singers ?? []).map(songTitleKey));
  const pin =
    pins.find(({ artist }) =>
      [artist.name, artist.nameAr, artist.itunesName].some((name) =>
        singers.has(songTitleKey(name)),
      ),
    ) ?? pins[0];
  if (pin) return pinnedEntityId(pin.trackId);
  // The title alone: a singer's name is spelt too many ways («عبدالحليم»,
  // «عبد الحليم») to tell two askings of one song apart, and two classics
  // of one title in one Scope are rarer than that.
  // Word by word, so the id still reads as a title when it is listed back
  // to the model as already asked.
  const title = (song.titles.find(Boolean) ?? '')
    .replace(/\([^)]*\)|\[[^\]]*\]/g, ' ')
    .split(/\s+/)
    .map((word) => songTitleKey(word))
    .filter(Boolean)
    .join('-');
  return `${OPEN_ENTITY_PREFIX}${scopeKey}:${title}`;
}

/** The songs already asked, as a model can read them: «العنوان — الفنان». */
export function usedSongLabels(
  scope: FirstNoteSongScope,
  usedEntityIds: readonly string[] = [],
): string[] {
  const labels: string[] = [];
  for (const entityId of new Set(usedEntityIds)) {
    const pinned = PINNED_ENTITY.exec(entityId);
    if (pinned) {
      const pin = scope.songs.find(
        (song) => song.trackId === Number(pinned[1]),
      );
      if (pin) labels.push(`${pin.titleAr} — ${pin.artist.nameAr}`);
      continue;
    }
    if (entityId.startsWith(OPEN_ENTITY_PREFIX)) {
      const title = entityId.slice(OPEN_ENTITY_PREFIX.length).split(':')[1];
      if (title) labels.push(title.replace(/-/g, ' '));
    }
  }
  return labels;
}

/**
 * Spare songs asked for beside the slots, in the same call (owner,
 * 2026-12-11). The first staging batch of four came back with two usable:
 * one song already asked, one second song of a singer. A slot whose song is
 * held back takes the first valid spare of its fame instead, so a batch comes
 * back full without a second paid call. Three: the two misses of that batch
 * and one more, for about 0.02 SAR of output on a batch of four.
 */
export const OPEN_SONG_SPARES = 3;

/** The pin a model-named song resolved to, if it is one. */
export function openSongPin(
  scope: FirstNoteSongScope,
  entityId: string,
): FirstNotePinnedSong | undefined {
  const pinned = PINNED_ENTITY.exec(entityId);
  return pinned
    ? scope.songs.find((song) => song.trackId === Number(pinned[1]))
    : undefined;
}

/**
 * A clue that dates the song: a year, a decade («الستينات», «الستينيات»,
 * «60s»), «عقد», «قرن», «زمن». A model-named song's date cannot be checked,
 * so its colour clue may not carry one.
 */
export function clueDatesTheSong(clue: string): boolean {
  return (
    /[0-9٠-٩]{2,4}/u.test(clue) ||
    /(عشرين|ثلاثين|أربعين|اربعين|إربعين|خمسين|ستين|سبعين|ثمانين|تسعين)(ات|يات)/u.test(
      clue,
    ) ||
    /(^|\s)(ال)?(عقد|قرن|حقبة|زمن)(\s|$)/u.test(clue)
  );
}

/**
 * The clue a model-named song is shown with. The pinned path's standard: an
 * era only from an original year with a recorded source, never the model's
 * year (owner, 2026-12-11: «أهواك» came back «الستينات», a 1957 song). So an
 * era clue survives only when the song is a pin with a sourced year; a
 * colour clue only when it dates nothing; otherwise the singer.
 */
export function openSongClue(input: {
  pin?: FirstNotePinnedSong;
  asked?: string;
  modelClue?: string;
  artistAr: string;
  /** The singer as a Scope of Latin hints shows them; absent, Arabic. */
  latinSinger?: string;
}): {
  kind: 'artist' | 'era' | 'other';
  clue: string;
  originalYear?: FirstNoteOriginalYear;
} {
  const sourced = input.pin?.originalYear;
  const decade = decadeLabelAr(sourced?.year);
  if (input.asked === 'era' && sourced && decade)
    return { kind: 'era', clue: decade, originalYear: sourced };
  if (
    input.asked === 'other' &&
    input.modelClue &&
    !clueDatesTheSong(input.modelClue) &&
    !(input.latinSinger && clueNamesSinger(input.modelClue, input.artistAr))
  )
    return {
      kind: 'other',
      clue: input.modelClue,
      ...(sourced ? { originalYear: sourced } : {}),
    };
  return {
    kind: 'artist',
    clue: input.latinSinger ?? input.pin?.artist.nameAr ?? input.artistAr,
    ...(sourced ? { originalYear: sourced } : {}),
  };
}

/** The fame a slot asks for, slot by slot, from its template. */
export function openSongSlotFames(
  variantKeys: readonly (string | undefined)[],
): (FirstNoteSongFame | null)[] {
  return variantKeys.map((key) => firstNoteSongFameOfVariant(key));
}

/** The task as the model reads it when it names the songs itself. */
export function openSongGuidance(input: {
  maxBidSeconds: number;
  maxOriginalYear?: number;
  singers: readonly string[];
  used: readonly string[];
  /** «الأغاني الأجنبية»: the singer hint is the Latin name. */
  latinSingers?: boolean;
  spares?: number;
  /**
   * The unused pins this batch must spend before the model names a song
   * (owner, 2026-12-15): too few to fill it, but asked first.
   */
  pinned?: readonly Pick<
    FirstNotePinnedSong,
    'titleAr' | 'alternates' | 'artist' | 'fame' | 'countryAr'
  >[];
}): string {
  const pinned = input.pinned ?? [];
  // The used list went last, after the singers this Scope had asked, and the
  // model named «يا مسافر وحدك» from it anyway: the singers line steers it to
  // each singer's best-known song, which is the one already asked. The list
  // now comes first and says what it costs.
  return [
    '## FIRST NOTE TASK',
    `من أول نغمة is an auction. Both teams see one clue, then bid on how few seconds of the song they need to name it (${input.maxBidSeconds} at most). The winner hears exactly that many seconds and types the title.`,
    'Each item is ONE real, released song that belongs to this Scope. You write no question: you choose the song, its clue and its accepted answers. A person then picks the recording and where the clip starts.',
    pinned.length
      ? [
          `PINNED SONGS FIRST (${pinned.length}): these songs of this Scope are verified and not yet asked. Spend every one of them before you name a song of your own: a slot takes a pinned song of its fame while one is left. Take one song per singer from this list first; a second song of a singer only once every singer here has one. Copy the title into songTitleAr and the singer into artistAr exactly as written here. Only the slots left once the whole list is spent take songs you name yourself.`,
          ...pinned.map(
            (pin) =>
              `- ${[pin.titleAr, ...(pin.alternates ?? [])].join(' / ')} — ${pin.artist.nameAr} | ${pin.fame.toUpperCase()} | ${pin.countryAr}`,
          ),
        ].join('\n')
      : '',
    input.used.length
      ? `ALREADY ASKED (${input.used.length}): every song this Scope has used is taken, under any spelling or other name; a song from this list is thrown away and its slot is lost. A singer named here is still welcome, with a different song.\n${input.used.map((label) => `- ${label}`).join('\n')}`
      : '',
    input.maxOriginalYear
      ? `CLASSICS ONLY: every song was first released in ${input.maxOriginalYear} or earlier. Put the year of the ORIGINAL release in releaseYear, never a reissue's. If you are not sure of the song's original singer or its decade, choose another song.`
      : "Put the year of the song's ORIGINAL release in releaseYear, never a reissue's.",
    "Each slot names its fame in its Direction (ICON or KNOWN). ICON: a song today's 20–35 year-olds know even if they never lived it. KNOWN: a song those raised on it with their parents know. Never a song only a specialist knows.",
    'Name the song by the singer whose recording made it famous, in songTitleAr and artistAr as fans write them in Arabic. Never invent a title: a song you cannot place with a singer is not a candidate.',
    input.singers.length
      ? `Singers this Scope has asked so far, as a guide to its voice (others of the same kind are welcome). Their famous songs are mostly in ALREADY ASKED: choose another of their songs, or another singer: ${input.singers.join('، ')}.`
      : '',
    `Clues: artist (${
      input.latinSingers
        ? "the singer's name in English letters, spelt and capitalised as the singer writes it: «Billie Eilish», never in Arabic letters"
        : "the singer's Arabic name"
    }) or other (the colour and country of the song, e.g. «طرب كويتي», «طرب حضرمي»). Where a slot asks for an era clue, give an other clue: the decade of a song you name cannot be checked, so it is never shown. Never a year or a decade, never an album, never a word of the title or a lyric, never a label like «الفنان:».`,
    pinned.length
      ? 'Among the songs you name yourself, spares included, one song per singer, and never a singer of the PINNED SONGS list.'
      : 'One song per singer in the batch, spares included.',
    'The answer is the song title, typed. Add only other names fans really use for it.',
    input.spares
      ? `SPARES: also return ${input.spares} spare songs in spares, by singers not used in candidates or in each other, under the same rules, each with its fame (icon or known), at least one of each. A slot whose song cannot be used takes a spare of its fame.`
      : '',
    'Before you answer, check every song, spares too, against ALREADY ASKED and against the singers of the other songs.',
  ]
    .filter(Boolean)
    .join('\n');
}
