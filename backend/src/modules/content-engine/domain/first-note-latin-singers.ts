import { FIRST_NOTE_ARTIST_REGISTRY } from './first-note-artists.data';
import {
  LATIN_TITLE_SCOPES,
  songTitleKey,
  type FirstNoteSongScope,
} from './first-note-songs';

/**
 * The singer as a من أول نغمة hint shows them (owner, 2026-12-25): in
 * «الأغاني الأجنبية» the Latin name («Billie Eilish»), never Arabic letters;
 * everywhere else the Arabic name. The registries keep both names: the Arabic
 * one is still what searches, claims and the used-songs list read.
 */
export const showsLatinSingers = (scopeKey: string): boolean =>
  LATIN_TITLE_SCOPES.has(scopeKey);

const isLatinName = (name: string): boolean =>
  /[a-z]/i.test(name) && !/[\u0600-\u06FF]/.test(name);

/**
 * The Latin name of a singer the model named: the engine's own spelling when
 * its lists hold the singer under any of the names, else the first name
 * written in Latin letters. Undefined when there is none: the song cannot be
 * shown in a Scope of Latin hints.
 */
export function latinSingerName(
  scopeKey: string,
  scope: FirstNoteSongScope,
  names: readonly string[],
): string | undefined {
  const known = [
    ...scope.songs.map((song) => song.artist),
    ...Object.values(FIRST_NOTE_ARTIST_REGISTRY[scopeKey] ?? {}).flat(),
  ];
  const keys = new Set(names.map(songTitleKey).filter(Boolean));
  const artist = known.find((entry) =>
    [entry.name, entry.nameAr, entry.itunesName].some((name) =>
      keys.has(songTitleKey(name)),
    ),
  );
  return artist?.name ?? names.find(isLatinName);
}

/**
 * A free hint («نجمة البوب أديل») that spells the singer in Arabic letters:
 * it is a singer hint in all but its label, so the Latin name replaces it.
 */
export function clueNamesSinger(
  clue: string,
  singerAr: string | undefined,
): boolean {
  const singer = songTitleKey(singerAr);
  return Boolean(singer) && songTitleKey(clue).includes(singer);
}
