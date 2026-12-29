import type { SongPhraseCount } from './song-sound';

/**
 * «كم مرة قالها؟»: phrases a person counted in the whole song, each with the
 * page they checked it on. Empty until somebody counts one: the engine never
 * counts, no model is asked, and the lyrics themselves are never kept here.
 */
export const SONG_PHRASE_COUNTS: readonly SongPhraseCount[] = [];
