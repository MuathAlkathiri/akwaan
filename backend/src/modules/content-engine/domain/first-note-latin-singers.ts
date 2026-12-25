import { LATIN_TITLE_SCOPES, songTitleKey } from './first-note-songs';

/**
 * The singer as a من أول نغمة hint shows them (owner, 2026-12-25): in
 * «الأغاني الأجنبية» the Latin name («Billie Eilish»), never Arabic letters;
 * everywhere else the Arabic name. The registries keep both names: the Arabic
 * one is still what searches, claims and the used-songs list read.
 */
export const showsLatinSingers = (scopeKey: string): boolean =>
  LATIN_TITLE_SCOPES.has(scopeKey);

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
