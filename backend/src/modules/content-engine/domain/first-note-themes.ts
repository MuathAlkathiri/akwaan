import { FIRST_NOTE_THEME_REGISTRY } from './first-note-themes.data';
import {
  FIRST_NOTE_SONG_FAMES,
  FIRST_NOTE_SONG_FAME_LABELS,
  firstNoteSongFameOfVariant,
  type FirstNoteOriginalYear,
  type FirstNoteSongFame,
} from './first-note-songs';

/**
 * من أول نغمة over a closed list of cartoon themes («سبيستون», owner Gate 1,
 * 2026-12-11).
 *
 * A theme is not a song in the store's sense: the answer is the cartoon's
 * name, the store holds re-recordings and covers, and «سبيستون» is no
 * performer. So a theme Scope names each theme itself, with its answers and
 * its clue, and the model only chooses which themes a batch asks. The
 * recording is picked by the reviewer on YouTube (the open-song path's
 * `skipStore`), and the clip must not sing the cartoon's name.
 */

/** The prompt of a theme item: the player names the cartoon, not a song. */
export const FIRST_NOTE_THEME_PROMPT_AR = 'وش الكرتون؟';
/** The prompt of a channel song («يا طيبة»): it opens no cartoon. */
export const FIRST_NOTE_CHANNEL_SONG_PROMPT_AR = 'وش اسم الأغنية؟';

export interface FirstNoteThemePerformer {
  /** The voice of the theme, as fans write it in Arabic. */
  nameAr: string;
  /** At least two independent sources that credit the VOICE, not the music. */
  sources: readonly string[];
}

export interface FirstNoteTheme {
  /** Stable key, kebab-case. */
  key: string;
  /**
   * A song of the channel itself (owner, 2026-12-27): the answer is the
   * song's name, so the item never says «كرتون». Absent for a cartoon theme.
   */
  kind?: 'channel-song';
  /** The Arabic name as fans write it. Leads the accepted answers. */
  titleAr: string;
  /** Other names fans really type («كونان»). */
  alternates?: readonly string[];
  /** The original title («Hunter × Hunter»), accepted too. A cartoon's only. */
  originalTitle?: string;
  fame: FirstNoteSongFame;
  /** The clue when no voice is verified: never a word of the cartoon's name. */
  genreAr: string;
  /** Only with two sources for the voice; otherwise the genre is the clue. */
  performer?: FirstNoteThemePerformer;
  /** The original show's year, with its source. Kept, never shown here. */
  originalYear?: FirstNoteOriginalYear;
  /** Which Arabic theme is meant when a show had several («الجزء الأول»). */
  version?: string;
}

export interface FirstNoteThemeScope {
  /** What the reviewer's YouTube search adds to the cartoon's name. */
  searchSuffixAr: string;
  themes: readonly FirstNoteTheme[];
}

export type FirstNoteThemeRegistry = Readonly<
  Record<string, FirstNoteThemeScope>
>;

export function firstNoteThemesOf(
  scopeKey: string,
  registry: FirstNoteThemeRegistry = FIRST_NOTE_THEME_REGISTRY,
): FirstNoteThemeScope | null {
  const scope = registry[scopeKey];
  return scope?.themes.length ? scope : null;
}

/** The library identity of a theme item: one theme is asked once. */
export function themeEntityId(scopeKey: string, themeKey: string): string {
  return `first-note:theme:${scopeKey}:${themeKey}`;
}

/** Every name a player may type for the theme, Arabic first. */
export function themeAnswers(theme: FirstNoteTheme): string[] {
  return [
    theme.titleAr,
    ...(theme.alternates ?? []),
    ...(theme.originalTitle ? [theme.originalTitle] : []),
  ];
}

/** What the player is asked to name. */
export function themePrompt(theme: FirstNoteTheme): string {
  return theme.kind === 'channel-song'
    ? FIRST_NOTE_CHANNEL_SONG_PROMPT_AR
    : FIRST_NOTE_THEME_PROMPT_AR;
}

/**
 * The pre-auction clue. The voice only when two sources credit it (owner,
 * 2026-12-11); otherwise the cartoon's genre, whatever the model asked for.
 */
export function themeClue(
  theme: FirstNoteTheme,
  asked: string | undefined,
): { kind: 'artist' | 'other'; clue: string } {
  return asked === 'artist' && theme.performer
    ? { kind: 'artist', clue: theme.performer.nameAr }
    : { kind: 'other', clue: theme.genreAr };
}

/** One batch of theme items: the ids the model reads, and what is used. */
export interface ThemeBatchEntry {
  id: string;
  theme: FirstNoteTheme;
}

/**
 * The themes a batch offers the model, numbered T01…: every unused theme,
 * so a slot always has one of its fame to take. Shuffled by the caller's
 * random so two batches do not open on the same themes.
 */
export function themeBatchEntries(
  scopeKey: string,
  scope: FirstNoteThemeScope,
  usedEntityIds: readonly string[] = [],
  random: () => number = Math.random,
): ThemeBatchEntry[] {
  const used = new Set(usedEntityIds);
  const free = scope.themes.filter(
    (theme) => !used.has(themeEntityId(scopeKey, theme.key)),
  );
  for (let index = free.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1));
    [free[index], free[swap]] = [free[swap], free[index]];
  }
  return free.map((theme, index) => ({
    id: `T${String(index + 1).padStart(2, '0')}`,
    theme,
  }));
}

/** Whether the unused themes can fill the batch, fame by fame. */
export function themesCoverBatch(
  entries: readonly ThemeBatchEntry[],
  variantKeys: readonly (string | undefined)[],
  count: number,
): boolean {
  if (entries.length < count) return false;
  for (const fame of FIRST_NOTE_SONG_FAMES) {
    let wanted = 0;
    for (let ordinal = 0; ordinal < count; ordinal += 1) {
      if (firstNoteSongFameOfVariant(variantKeys[ordinal]) === fame)
        wanted += 1;
    }
    if (entries.filter((entry) => entry.theme.fame === fame).length < wanted)
      return false;
  }
  return true;
}

/** The theme list as the model reads it. */
export function formatThemeBatch(entries: readonly ThemeBatchEntry[]): string {
  return [
    '## THEME LIST',
    ...entries.map(({ id, theme }) =>
      [
        id,
        theme.titleAr,
        theme.originalTitle ?? 'song of the channel, not a cartoon',
        FIRST_NOTE_SONG_FAME_LABELS[theme.fame],
        theme.performer
          ? `clue: artist (${theme.performer.nameAr}) or other`
          : 'clue: other only',
      ].join(' · '),
    ),
  ].join('\n');
}

/** The task as the model reads it for a theme Scope. */
export function themeTaskGuidance(maxBidSeconds: number): string {
  return [
    '## FIRST NOTE TASK (CARTOON THEMES)',
    `من أول نغمة is an auction. Both teams see one clue, then bid on how few seconds of the Arabic theme song (الشارة) they need to name the cartoon (${maxBidSeconds} at most). The winner hears exactly that many seconds and types the cartoon's name.`,
    'Each item is ONE theme from the THEME LIST below, named by its id. You write no question, no answer and no clue text: the engine writes them from the list. You choose the theme and the clue kind.',
    'Each slot names its fame in its Direction (ICON or KNOWN); choose a theme of that fame. ICON: a theme nearly everyone who grew up on Spacetoon sings. KNOWN: a theme its followers know.',
    "Clue kinds: artist (the engine writes the verified voice of the theme) only where the list allows it; other (the engine writes the cartoon's genre) everywhere. Vary the clue kind across the batch.",
    'Never the same theme twice in a batch.',
    'factualClaims: state that the theme is the Arabic opening of that cartoon as aired on Spacetoon. For a song of the channel, state that Spacetoon aired it; never call it a cartoon.',
  ].join('\n');
}

const ARABIC = /[؀-ۿ]/;
/** The fewest themes a genre clue must fit. */
export const MIN_THEMES_PER_GENRE = 3;
const KEY_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * Everything wrong with a theme registry, one line each; empty when sound.
 * Run by the spec over the shipped registry.
 */
export function validateFirstNoteThemeRegistry(
  registry: FirstNoteThemeRegistry,
): string[] {
  const issues: string[] = [];
  for (const [scopeKey, scope] of Object.entries(registry)) {
    const keys = new Set<string>();
    const answers = new Map<string, string>();
    if (!ARABIC.test(scope.searchSuffixAr))
      issues.push(`${scopeKey}: searchSuffixAr must be Arabic`);
    for (const theme of scope.themes) {
      const at = `${scopeKey}/${theme.key}`;
      if (!KEY_PATTERN.test(theme.key))
        issues.push(`${at}: key must be kebab-case`);
      if (keys.has(theme.key)) issues.push(`${at}: key used twice`);
      keys.add(theme.key);
      if (!ARABIC.test(theme.titleAr))
        issues.push(`${at}: titleAr must be Arabic`);
      if (theme.kind !== 'channel-song' && !theme.originalTitle?.trim())
        issues.push(`${at}: originalTitle is empty`);
      if (!(FIRST_NOTE_SONG_FAMES as readonly string[]).includes(theme.fame))
        issues.push(
          `${at}: fame must be one of ${FIRST_NOTE_SONG_FAMES.join(', ')}`,
        );
      if (!ARABIC.test(theme.genreAr))
        issues.push(`${at}: genreAr must be Arabic`);
      const names = themeAnswers(theme);
      const genre = theme.genreAr.replace(/^ال/, '');
      for (const name of names) {
        // A genre clue that holds a word of the name answers the question.
        for (const word of name.split(/\s+/)) {
          const bare = word.replace(/^ال/, '');
          if (bare.length > 2 && genre.includes(bare))
            issues.push(`${at}: genre clue «${theme.genreAr}» holds «${word}»`);
        }
        const key = name.trim().toLowerCase();
        const owner = answers.get(key);
        if (owner && owner !== at)
          issues.push(`${at}: answer «${name}» also answers ${owner}`);
        answers.set(key, at);
      }
      if (theme.performer) {
        if (!ARABIC.test(theme.performer.nameAr))
          issues.push(`${at}: performer nameAr must be Arabic`);
        const sources = new Set(
          theme.performer.sources
            .map((source) => source.trim())
            .filter((source) => /^https?:\/\//.test(source)),
        );
        if (sources.size < 2)
          issues.push(`${at}: performer needs two source links`);
      }
      if (theme.originalYear) {
        const { year, source } = theme.originalYear;
        if (!Number.isInteger(year) || year < 1900)
          issues.push(`${at}: originalYear must be a whole year`);
        if (!source?.trim())
          issues.push(`${at}: originalYear needs its source`);
      }
    }
    // A genre only one or two themes share names the theme without a note
    // heard (ANGLES §1: a clue fits three themes or more).
    const genres = new Map<string, number>();
    for (const theme of scope.themes)
      genres.set(theme.genreAr, (genres.get(theme.genreAr) ?? 0) + 1);
    for (const [genre, uses] of genres) {
      if (uses < MIN_THEMES_PER_GENRE)
        issues.push(
          `${scopeKey}: genre clue «${genre}» fits ${uses} theme(s), fewer than ${MIN_THEMES_PER_GENRE}`,
        );
    }
  }
  return issues;
}
