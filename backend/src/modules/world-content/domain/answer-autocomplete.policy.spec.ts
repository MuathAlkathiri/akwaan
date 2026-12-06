import {
  AnswerLibraryEntry,
  answerChoiceLabel,
  answerKeyPayloadProblems,
  buildAnswerAutocomplete,
  resolveAnswerLibraryEntry,
} from './answer-autocomplete.policy';

const SCOPE = 'scope-naruto';
const OTHER_SCOPE = 'scope-onepiece';

function character(
  canonicalKey: string,
  forms: string[],
  extra: Partial<AnswerLibraryEntry> = {},
): AnswerLibraryEntry {
  return { canonicalKey, forms, kind: 'character', ...extra };
}

const narutoCharacters: AnswerLibraryEntry[] = [
  character('ايتاتشي', ['إيتاتشي', 'Itachi'], { scopeIds: [SCOPE] }),
  character('ساسكي', ['ساسكي', 'Sasuke'], { scopeIds: [SCOPE] }),
  character('ناروتو', ['ناروتو', 'Naruto'], { scopeIds: [SCOPE] }),
  character('كاكاشي', ['كاكاشي'], { scopeIds: [SCOPE] }),
  character('مادارا', ['مادارا'], { scopeIds: [SCOPE] }),
  character('جيرايا', ['جيرايا'], { scopeIds: [SCOPE] }),
  character('ساكورا', ['ساكورا'], { scopeIds: [SCOPE] }),
];
const worldWide = character('غوكو', ['غوكو', 'Goku']);
const elsewhere = character('لوفي', ['لوفي'], { scopeIds: [OTHER_SCOPE] });
const place = {
  canonicalKey: 'كونوها',
  forms: ['كونوها'],
  kind: 'place',
  scopeIds: [SCOPE],
};
const library = [...narutoCharacters, worldWide, elsewhere, place];

describe('resolveAnswerLibraryEntry', () => {
  it('uses an explicit key the library holds', () => {
    expect(
      resolveAnswerLibraryEntry(
        { answerKey: 'ايتاتشي', acceptedAnswers: [] },
        library,
      ),
    ).toMatchObject({ status: 'resolved', by: 'key' });
  });

  it('reports an explicit key the library does not hold', () => {
    expect(
      resolveAnswerLibraryEntry(
        { answerKey: 'missing', acceptedAnswers: ['إيتاتشي'] },
        library,
      ).status,
    ).toBe('unknown-key');
  });

  it('links an unkeyed item through its accepted answers after normalization', () => {
    const resolution = resolveAnswerLibraryEntry(
      { acceptedAnswers: ['ايتاتشي اوتشيها', 'itachi'] },
      library,
    );
    expect(resolution).toMatchObject({
      status: 'resolved',
      by: 'answers',
      entry: { canonicalKey: 'ايتاتشي' },
    });
  });

  it('refuses a link when the answers match more than one entry', () => {
    expect(
      resolveAnswerLibraryEntry(
        { acceptedAnswers: ['Itachi', 'Sasuke'] },
        library,
      ),
    ).toEqual({ status: 'ambiguous', keys: ['ايتاتشي', 'ساسكي'] });
  });

  it('reports no link when nothing matches', () => {
    expect(
      resolveAnswerLibraryEntry({ acceptedAnswers: ['هيناتا'] }, library)
        .status,
    ).toBe('unmatched');
  });
});

describe('buildAnswerAutocomplete', () => {
  it('builds the pool from same-kind names of the Scope plus World-wide names', () => {
    const result = buildAnswerAutocomplete({
      acceptedAnswers: ['إيتاتشي'],
      scopeId: SCOPE,
      library,
    });
    expect(result?.answerKey).toBe('ايتاتشي');
    const keys = result!.choices.map((choice) => choice.key);
    expect(keys).toHaveLength(8);
    expect(keys).toContain('غوكو');
    expect(keys).not.toContain('لوفي');
    expect(keys).not.toContain('كونوها');
    // Sorted by key, so the order cannot point at the answer.
    expect(keys).toEqual([...keys].sort());
    expect(result!.choices.find((c) => c.key === 'ايتاتشي')).toEqual({
      key: 'ايتاتشي',
      label: 'إيتاتشي',
      forms: ['إيتاتشي', 'Itachi'],
    });
  });

  it('falls back to free text when the pool has fewer than 8 names', () => {
    expect(
      buildAnswerAutocomplete({
        acceptedAnswers: ['إيتاتشي'],
        scopeId: SCOPE,
        library: [...narutoCharacters, place],
      }),
    ).toBeUndefined();
  });

  it('falls back when the entry has no kind, the kinds disagree, or the link fails', () => {
    const unkinded = library.map((entry) =>
      entry.canonicalKey === 'ايتاتشي' ? { ...entry, kind: undefined } : entry,
    );
    expect(
      buildAnswerAutocomplete({
        acceptedAnswers: ['إيتاتشي'],
        scopeId: SCOPE,
        library: unkinded,
      }),
    ).toBeUndefined();
    expect(
      buildAnswerAutocomplete({
        answerKey: 'ايتاتشي',
        answerKind: 'place',
        acceptedAnswers: ['إيتاتشي'],
        scopeId: SCOPE,
        library,
      }),
    ).toBeUndefined();
    expect(
      buildAnswerAutocomplete({
        acceptedAnswers: ['Itachi', 'Sasuke'],
        scopeId: SCOPE,
        library,
      }),
    ).toBeUndefined();
  });

  it('falls back when the answer name does not apply to the Scope', () => {
    expect(
      buildAnswerAutocomplete({
        acceptedAnswers: ['لوفي'],
        scopeId: SCOPE,
        library,
      }),
    ).toBeUndefined();
  });

  it("reads a name two Scopes share as each Scope's own character", () => {
    const twice = [
      ...narutoCharacters,
      character('نيفا', ['نيفا', 'Nifa'], { scopeIds: [SCOPE] }),
      character('نيفا', ['نيفا'], { scopeIds: [OTHER_SCOPE] }),
    ];
    const question = buildAnswerAutocomplete({
      answerKey: 'نيفا',
      acceptedAnswers: ['نيفا'],
      scopeId: SCOPE,
      library: twice,
    });
    expect(question?.answerKey).toBe('نيفا');
    expect(question?.choices.filter((c) => c.key === 'نيفا')).toEqual([
      { key: 'نيفا', label: expect.any(String), forms: ['نيفا', 'Nifa'] },
    ]);
  });

  it('honours a configurable minimum pool', () => {
    expect(
      buildAnswerAutocomplete({
        acceptedAnswers: ['إيتاتشي'],
        scopeId: SCOPE,
        library: narutoCharacters,
        minPool: 3,
      })?.choices,
    ).toHaveLength(7);
  });
});

describe('answerChoiceLabel', () => {
  it('prefers the first Arabic form', () => {
    expect(answerChoiceLabel(['Itachi', 'إيتاتشي'])).toBe('إيتاتشي');
    expect(answerChoiceLabel(['Itachi'])).toBe('Itachi');
  });
});

describe('answerKeyPayloadProblems', () => {
  it('accepts absence and a normalized key with a known kind', () => {
    expect(answerKeyPayloadProblems(undefined)).toEqual([]);
    expect(answerKeyPayloadProblems({ comboStage: 1 })).toEqual([]);
    expect(
      answerKeyPayloadProblems({
        answerKey: 'ايتاتشي',
        answerKind: 'character',
      }),
    ).toEqual([]);
  });

  it('rejects unnormalized keys, unknown kinds and a kind without a key', () => {
    expect(answerKeyPayloadProblems({ answerKey: 'إيتاتشي' })).toHaveLength(1);
    expect(answerKeyPayloadProblems({ answerKey: 7 })).toHaveLength(1);
    expect(
      answerKeyPayloadProblems({ answerKey: 'x', answerKind: 'planet' }),
    ).toHaveLength(1);
    expect(answerKeyPayloadProblems({ answerKind: 'place' })).toHaveLength(1);
  });
});
