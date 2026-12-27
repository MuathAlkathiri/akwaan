import { readFileSync } from 'fs';
import { join } from 'path';
import { ConfigService } from '@nestjs/config';
import { resolveCanonicalFamilies } from '../domain/canonical-families';
import { audioIntentOf } from '../domain/candidate-media-intent';
import { firstNoteSongFameOfVariant } from '../domain/first-note-songs';
import { FIRST_NOTE_AUDIO_SLOT } from '../domain/media-requirements';
import {
  FIRST_NOTE_THEME_PROMPT_AR,
  firstNoteThemesOf,
  formatThemeBatch,
  themeAnswers,
  themePrompt,
  themeBatchEntries,
  themeEntityId,
  themesCoverBatch,
  validateFirstNoteThemeRegistry,
  type FirstNoteTheme,
  type FirstNoteThemeScope,
} from '../domain/first-note-themes';
import { FIRST_NOTE_THEME_REGISTRY } from '../domain/first-note-themes.data';
import { CANONICAL_SCOPE_ALIASES } from './authoring-target-aliases';
import {
  CandidateGeneratorService,
  FIRST_NOTE_THEME_CANDIDATE_SCHEMA,
  type ThemeBatch,
} from './candidate-generator.service';
import { DeterministicScreenService } from './deterministic-screen.service';

/**
 * «سبيستون» (Gate 1, 2026-12-11): من أول نغمة over the owner's closed list of
 * cartoon themes. The answer is the cartoon, the prompt «وش الكرتون؟», the
 * clue a verified voice or the genre, and the recording the reviewer's
 * YouTube pick with no sung name in the clip.
 */

const KNOWLEDGE = join(
  __dirname,
  '../../../../../ai/.opencode/skills/worlds/music/scopes/spacetoon/KNOWLEDGE.md',
);

const withVoice: FirstNoteTheme = {
  key: 'hunter',
  titleAr: 'القناص',
  alternates: ['هنتر'],
  originalTitle: 'Hunter × Hunter',
  fame: 'icon',
  genreAr: 'مغامرات وقتال',
  performer: {
    nameAr: 'رشا رزق',
    sources: ['https://example.org/a', 'https://example.org/b'],
  },
};
const noVoice: FirstNoteTheme = {
  key: 'slam-dunk',
  titleAr: 'سلام دانك',
  originalTitle: 'Slam Dunk',
  fame: 'known',
  genreAr: 'كرتون رياضة',
};
const fixture: FirstNoteThemeScope = {
  searchSuffixAr: 'سبيستون',
  themes: [withVoice, noVoice],
};

const batchOf = (used: string[] = []): ThemeBatch => ({
  scopeKey: 'spacetoon',
  entries: themeBatchEntries('spacetoon', fixture, used, () => 0),
  searchSuffixAr: fixture.searchSuffixAr,
});

const generator = () =>
  new CandidateGeneratorService(
    {} as never,
    {} as never,
    {} as never,
    { get: () => undefined } as unknown as ConfigService,
  );

const parse = (items: unknown[], batch = batchOf()) =>
  generator().parse(
    JSON.stringify({ candidates: items }),
    items.length,
    'match',
    {
      mechanicKey: 'first-note',
      themes: batch,
    },
  );

const idOf = (batch: ThemeBatch, key: string) =>
  batch.entries.find((entry) => entry.theme.key === key)!.id;

const item = (themeId: string, clueKind: string) => ({
  concept: 'شارة يعرفها جيل سبيستون',
  themeId,
  clueKind,
  factualClaims: ['شارة البداية العربية'],
});

describe('سبيستون: the shipped theme list', () => {
  const scope = firstNoteThemesOf('spacetoon');

  it('is sound', () => {
    expect(validateFirstNoteThemeRegistry(FIRST_NOTE_THEME_REGISTRY)).toEqual(
      [],
    );
  });

  it('asks a channel song by its own name, never as a cartoon', () => {
    const songs = scope!.themes.filter((one) => one.kind === 'channel-song');
    expect(songs.map((one) => one.titleAr)).toEqual(
      expect.arrayContaining(['يا طيبة', 'من يعرف كيف يكون', 'أنا وأختي']),
    );
    for (const song of songs) {
      expect(themePrompt(song)).toBe('وش اسم الأغنية؟');
      expect(song.genreAr).not.toContain('كرتون');
      expect(themeAnswers(song)[0]).toBe(song.titleAr);
    }
    const cartoons = scope!.themes.filter((one) => !one.kind);
    expect(cartoons.length).toBeGreaterThanOrEqual(50);
    for (const cartoon of cartoons)
      expect(themePrompt(cartoon)).toBe('وش الكرتون؟');
  });

  it('names a voice only with two sources, and each fame fills a batch', () => {
    for (const theme of scope!.themes) {
      if (theme.performer)
        expect(new Set(theme.performer.sources).size).toBeGreaterThanOrEqual(2);
    }
    const entries = themeBatchEntries('spacetoon', scope!);
    expect(
      themesCoverBatch(
        entries,
        ['icon-genre', 'icon-artist', 'known-genre'],
        3,
      ),
    ).toBe(true);
  });
});

describe('سبيستون: a channel song as an item', () => {
  it('says the song, not a cartoon, in the question, the claim and the search', () => {
    const song: FirstNoteTheme = {
      key: 'ya-taiba',
      kind: 'channel-song',
      titleAr: 'يا طيبة',
      fame: 'icon',
      genreAr: 'أغنية من القناة',
    };
    const batch: ThemeBatch = {
      scopeKey: 'spacetoon',
      entries: [{ id: 'T01', theme: song }],
      searchSuffixAr: 'سبيستون',
    };
    const [made] = parse(
      [{ ...item('T01', 'other'), factualClaims: [] }],
      batch,
    );
    expect(made.draft).toMatchObject({
      prompt: { ar: 'وش اسم الأغنية؟' },
      answerPayload: { acceptedAnswers: ['يا طيبة'] },
    });
    const written = JSON.stringify(made);
    expect(written).not.toContain('undefined');
    expect(written).not.toMatch(/كرتون|شارة يا/);
  });
});

describe('سبيستون: registration', () => {
  it('resolves its Arabic name to the Scope', () => {
    expect(CANONICAL_SCOPE_ALIASES.spacetoon).toEqual(
      expect.arrayContaining(['spacetoon', 'سبيستون']),
    );
  });

  it('declares «الشارة من أول نغمة» with templates the fame map knows', () => {
    const catalog = resolveCanonicalFamilies(
      [
        {
          slot: 'knowledge',
          source: KNOWLEDGE,
          text: readFileSync(KNOWLEDGE, 'utf8'),
        },
      ],
      { worldKey: 'music', scopeKey: 'spacetoon' },
    );
    const family = catalog.families.find(
      (entry) => entry.familyKey === 'song-opening',
    );
    expect(family?.mechanicFit?.['first-note']).toBe('EXCELLENT');
    const fames = (family?.variants ?? []).map((variant) =>
      firstNoteSongFameOfVariant(variant.key),
    );
    expect(fames).toEqual(['icon', 'icon', 'known']);
  });
});

describe('سبيستون: the theme list as the model reads it', () => {
  it('lists unused themes only and says where a voice may be the clue', () => {
    const used = themeEntityId('spacetoon', 'slam-dunk');
    const listed = formatThemeBatch(batchOf([used]).entries);
    expect(listed).toContain('القناص');
    expect(listed).toContain('clue: artist (رشا رزق) or other');
    expect(listed).not.toContain('سلام دانك');
  });

  it('refuses a batch the unused themes cannot fill', () => {
    const entries = batchOf().entries;
    expect(themesCoverBatch(entries, ['icon-genre', 'icon-artist'], 2)).toBe(
      false,
    );
    expect(themesCoverBatch(entries, ['icon-genre', 'known-genre'], 2)).toBe(
      true,
    );
  });

  it('lets the model write only the theme and the clue kind', () => {
    const items = (
      FIRST_NOTE_THEME_CANDIDATE_SCHEMA.properties as {
        candidates: { items: { properties: Record<string, unknown> } };
      }
    ).candidates.items.properties;
    expect(Object.keys(items).sort()).toEqual(
      ['clueKind', 'concept', 'factualClaims', 'themeId'].sort(),
    );
  });
});

describe('سبيستون: a theme item', () => {
  it('asks «وش الكرتون؟» and accepts the cartoon’s names', () => {
    const batch = batchOf();
    const [parsed] = parse([item(idOf(batch, 'hunter'), 'artist')], batch);
    expect(parsed.draft.prompt).toEqual({ ar: FIRST_NOTE_THEME_PROMPT_AR });
    expect(parsed.draft.answerPayload).toEqual({
      mode: 'match',
      acceptedAnswers: ['القناص', 'هنتر', 'Hunter × Hunter'],
    });
    expect(parsed.draft.metadata).toEqual({
      entityId: themeEntityId('spacetoon', 'hunter'),
    });
  });

  it('shows the verified voice when asked for it', () => {
    const batch = batchOf();
    const [parsed] = parse([item(idOf(batch, 'hunter'), 'artist')], batch);
    expect(parsed.draft.mechanicPayload).toMatchObject({
      contextualClue: { ar: 'رشا رزق' },
      clueLabel: { ar: 'الفنان' },
    });
    expect(parsed.factualClaims).toContain(
      'شارة «القناص» العربية بصوت رشا رزق',
    );
  });

  it('falls back to the genre where no voice is verified', () => {
    const batch = batchOf();
    const [parsed] = parse([item(idOf(batch, 'slam-dunk'), 'artist')], batch);
    expect(parsed.draft.mechanicPayload).toMatchObject({
      contextualClue: { ar: 'كرتون رياضة' },
      clueLabel: { ar: 'التلميح' },
    });
  });

  it('takes its recording from the reviewer’s YouTube pick, never the store', () => {
    const batch = batchOf();
    const [parsed] = parse([item(idOf(batch, 'hunter'), 'other')], batch);
    const intent = audioIntentOf(parsed.authoring, FIRST_NOTE_AUDIO_SLOT)!;
    expect(intent).toMatchObject({
      songPreview: true,
      skipStore: true,
      subjectAr: 'شارة القناص - سبيستون',
      avoidSungTitles: ['القناص', 'هنتر', 'Hunter × Hunter'],
    });
    expect(intent.minReleaseYear).toBeUndefined();
    expect(intent.songTrack).toBeUndefined();
  });

  it('holds back a theme asked twice in one batch', () => {
    const batch = batchOf();
    const id = idOf(batch, 'hunter');
    const [first, second] = parse(
      [item(id, 'other'), item(id, 'other')],
      batch,
    );
    expect(first.authoring?.songCatalogMiss).toBeUndefined();
    expect(second.authoring?.songCatalogMiss).toBe('القناص (twice)');
  });

  it('fails an id the list does not hold', () => {
    expect(() => parse([item('T99', 'other')])).toThrow(
      /not in the batch's theme list/,
    );
  });

  it('passes the screen with no year floor', () => {
    const batch = batchOf();
    const [parsed] = parse([item(idOf(batch, 'slam-dunk'), 'other')], batch);
    const screen = new DeterministicScreenService({
      get: () => undefined,
    } as unknown as ConfigService);
    const codes = screen
      .screen(
        parsed.draft,
        (parsed.authoring ?? {}) as Record<string, unknown>,
        {
          scopeKey: 'spacetoon',
          mechanicKey: 'first-note',
        },
      )
      .findings.filter((finding) => finding.severity === 'blocking')
      .map((finding) => finding.code);
    expect(codes).toEqual([]);
  });
});

describe('سبيستون: the registry rules', () => {
  const issues = (theme: Partial<FirstNoteTheme>) =>
    validateFirstNoteThemeRegistry({
      spacetoon: {
        searchSuffixAr: 'سبيستون',
        themes: [{ ...noVoice, ...theme }],
      },
    });

  it('refuses a voice with one source', () => {
    expect(
      issues({
        performer: { nameAr: 'رشا رزق', sources: ['https://example.org/a'] },
      }),
    ).toEqual(
      expect.arrayContaining([expect.stringContaining('two source links')]),
    );
  });

  it('refuses a genre clue that holds the cartoon’s name', () => {
    expect(issues({ genreAr: 'كرتون سلام' })).toEqual(
      expect.arrayContaining([expect.stringContaining('holds')]),
    );
  });

  it('refuses a genre clue too few themes share', () => {
    expect(issues({})).toEqual([
      expect.stringContaining('fits 1 theme(s), fewer than 3'),
    ]);
  });
});
