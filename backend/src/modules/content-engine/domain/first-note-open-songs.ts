import {
  FIRST_NOTE_SONG_FAMES,
  firstNoteSongFameOfVariant,
  songTitleKey,
  type FirstNotePinnedSong,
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
 * Whether the unused pins can fill the batch, fame by fame. A slot with no
 * fame takes any pin.
 */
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
  // One song per singer in a batch, so a singer counts once.
  const singers = (songs: readonly FirstNotePinnedSong[]) =>
    new Set(songs.map((song) => song.artist.artistId)).size;
  for (const fame of FIRST_NOTE_SONG_FAMES) {
    let wanted = 0;
    for (let ordinal = 0; ordinal < input.count; ordinal += 1) {
      if (firstNoteSongFameOfVariant(input.variantKeys[ordinal]) === fame)
        wanted += 1;
    }
    if (singers(free.filter((song) => song.fame === fame)) < wanted)
      return false;
  }
  return singers(free) >= input.count;
}

/**
 * The identity of a song the model named. A song that is also pinned keeps
 * the pin's id, so the two paths never ask it twice.
 */
export function openSongEntityId(
  scopeKey: string,
  scope: FirstNoteSongScope,
  song: { titles: readonly string[] },
): string {
  const keys = new Set(song.titles.map(songTitleKey).filter(Boolean));
  const pin = scope.songs.find((entry) =>
    titlesOf(entry).some((title) => keys.has(songTitleKey(title))),
  );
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

/** The task as the model reads it when it names the songs itself. */
export function openSongGuidance(input: {
  maxBidSeconds: number;
  maxOriginalYear?: number;
  singers: readonly string[];
  used: readonly string[];
}): string {
  return [
    '## FIRST NOTE TASK',
    `من أول نغمة is an auction. Both teams see one clue, then bid on how few seconds of the song they need to name it (${input.maxBidSeconds} at most). The winner hears exactly that many seconds and types the title.`,
    'Each item is ONE real, released song that belongs to this Scope. You write no question: you choose the song, its clue and its accepted answers. A person then picks the recording and where the clip starts.',
    input.maxOriginalYear
      ? `CLASSICS ONLY: every song was first released in ${input.maxOriginalYear} or earlier. Put the year of the ORIGINAL release in releaseYear, never a reissue's. If you are not sure of the song's original singer or its decade, choose another song.`
      : "Put the year of the song's ORIGINAL release in releaseYear, never a reissue's.",
    "Each slot names its fame in its Direction (ICON or KNOWN). ICON: a song today's 20–35 year-olds know even if they never lived it. KNOWN: a song those raised on it with their parents know. Never a song only a specialist knows.",
    'Name the song by the singer whose recording made it famous, in songTitleAr and artistAr as fans write them in Arabic. Never invent a title: a song you cannot place with a singer is not a candidate.',
    input.singers.length
      ? `Singers this Scope has asked so far, as a guide to its voice (others of the same kind are welcome): ${input.singers.join('، ')}.`
      : '',
    "Clues: artist (the singer's Arabic name), era (the decade, e.g. «السبعينات»), other (the colour and country of the song, e.g. «طرب كويتي», «طرب حضرمي»). Never a year, never an album, never a word of the title or a lyric, never a label like «الفنان:».",
    'One song per singer in the batch.',
    'The answer is the song title, typed. Add only other names fans really use for it.',
    input.used.length
      ? `ALREADY ASKED — never any of these, under any spelling:\n${input.used.map((label) => `- ${label}`).join('\n')}`
      : '',
  ]
    .filter(Boolean)
    .join('\n');
}
