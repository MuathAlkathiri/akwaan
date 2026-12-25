import { storeIdsOf } from './first-note-artists';
import {
  pinnedSongTitleKeys,
  songTitleKey,
  type FirstNotePinnedSong,
  type FirstNoteSongRegistry,
  type FirstNoteSongScope,
} from './first-note-songs';
import { FIRST_NOTE_SONG_REGISTRY } from './first-note-songs.data';

/**
 * Which songs a Scope has already asked, by the entity ids of its questions.
 *
 * Most are store tracks. From 2026-12-11 to 2026-12-25 the model could also
 * name a song itself, and such a question carries its title instead
 * (`first-note:song:<scope>:<title>`). Those are no longer made, but the ones
 * in the library still count: a song found in the store later is the same song.
 */
const TITLE_ENTITY_PREFIX = 'first-note:song:';
/** A published song that kept no id at all, known by its answers only. */
const ANSWER_ENTITY_PREFIX = 'first-note:answer:';
const trackEntityId = (trackId: number): string => `itunes:track:${trackId}`;

/** A title as the title ids write it: word by word, hyphenated. */
const titleEntityKey = (title: string): string =>
  title
    .replace(/\([^)]*\)|\[[^\]]*\]/g, ' ')
    .split(/\s+/)
    .map((word) => songTitleKey(word))
    .filter(Boolean)
    .join('-');

/** The ids that stand for a published song with no id of its own. */
export const answerEntityIds = (answers: readonly string[]): string[] => [
  ...new Set(
    answers
      .map(titleEntityKey)
      .filter(Boolean)
      .map((key) => `${ANSWER_ENTITY_PREFIX}${key}`),
  ),
];

export interface SongToCheck {
  trackId: number;
  artistId: number;
  titles: readonly string[];
}

export function askedSongs(
  scopeKey: string,
  usedEntityIds: readonly string[],
  registry: FirstNoteSongRegistry = FIRST_NOTE_SONG_REGISTRY,
): (song: SongToCheck) => boolean {
  const used = new Set(usedEntityIds);
  const prefix = `${TITLE_ENTITY_PREFIX}${scopeKey}:`;
  const askedPins = (registry[scopeKey]?.songs ?? []).filter((pin) =>
    used.has(trackEntityId(pin.trackId)),
  );
  return ({ trackId, artistId, titles }) => {
    if (used.has(trackEntityId(trackId))) return true;
    if (titles.some((title) => used.has(`${prefix}${titleEntityKey(title)}`)))
      return true;
    if (answerEntityIds(titles).some((id) => used.has(id))) return true;
    const keys = new Set(titles.map(songTitleKey).filter(Boolean));
    return askedPins.some(
      (pin) =>
        storeIdsOf(pin.artist).includes(artistId) &&
        pinnedSongTitleKeys(pin).some((key) => keys.has(key)),
    );
  };
}

/** The Scope's pinned songs it has not asked yet. */
export function unusedPins(
  scopeKey: string,
  scope: FirstNoteSongScope,
  usedEntityIds: readonly string[],
): FirstNotePinnedSong[] {
  const asked = askedSongs(scopeKey, usedEntityIds, { [scopeKey]: scope });
  return scope.songs.filter(
    (pin) =>
      !asked({
        trackId: pin.trackId,
        artistId: pin.artist.artistId,
        titles: [pin.titleAr, pin.titleStore, ...(pin.alternates ?? [])],
      }),
  );
}
