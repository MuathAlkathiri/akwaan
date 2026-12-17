import {
  aliasesForScope,
  aliasScopesOverlap,
  expandAcceptedAnswers,
  isAnswerAliasKind,
  validateAliasEntry,
} from './answer-alias.policy';

describe('answer alias policy', () => {
  it('knows ingredient as a kind', () => {
    expect(isAnswerAliasKind('ingredient')).toBe(true);
    expect(isAnswerAliasKind('nonsense')).toBe(false);
  });

  // «الصياد» already normalizes to «صياد» and cannot be stored twice.
  const hunter = { canonicalKey: 'hunter', forms: ['hunter', 'هنتر', 'صياد'] };

  it('expands a matching term once and preserves the authored answer first', () => {
    expect(expandAcceptedAnswers(['hunter'], [hunter])).toEqual({
      expanded: ['hunter', 'هنتر', 'صياد'],
      applied: ['hunter'],
    });
  });

  it('does not expand an unrelated answer or chain through a newly added form', () => {
    expect(expandAcceptedAnswers(['architect'], [hunter])).toEqual({
      expanded: ['architect'],
      applied: [],
    });
    expect(
      expandAcceptedAnswers(
        ['hunter'],
        [hunter, { canonicalKey: 'صياد', forms: ['صياد', 'قناص'] }],
      ).applied,
    ).toEqual(['hunter']);
  });

  it('rejects invalid keys, duplicate forms and more than twelve forms', () => {
    expect(
      validateAliasEntry({ canonicalKey: 'not-a-form', forms: ['hunter'] }),
    ).toContain('canonicalKey must be a normalized form');
    expect(
      validateAliasEntry({
        canonicalKey: 'hunter',
        forms: ['hunter', 'HUNTER'],
      }),
    ).toContain('forms must be distinct after normalization');
    expect(
      validateAliasEntry({
        canonicalKey: 'hunter',
        forms: ['hunter', 'صياد', 'الصياد'],
      }),
    ).toContain('forms must be distinct after normalization');
    expect(
      validateAliasEntry({
        canonicalKey: 'hunter',
        forms: Array.from({ length: 13 }, (_, i) => `hunter${i}`),
      }),
    ).toContain('forms must contain 1..12 answers');
    expect(
      validateAliasEntry({ canonicalKey: 'hunter', forms: ['hunter', ''] }),
    ).toContain('forms must contain nonempty answers');
  });
});

describe('alias Scopes', () => {
  it('lets two Scopes hold the same name apart; World-wide overlaps all', () => {
    expect(aliasScopesOverlap(['a'], ['b'])).toBe(false);
    expect(aliasScopesOverlap(['a', 'b'], ['b'])).toBe(true);
    expect(aliasScopesOverlap([], ['b'])).toBe(true);
    expect(aliasScopesOverlap(undefined, undefined)).toBe(true);
  });

  it('expands an answer only with the names of its own Scope', () => {
    const entries = [
      { canonicalKey: 'نيفا', forms: ['نيفا', 'Nifa'], scopeIds: ['aot'] },
      { canonicalKey: 'نيفا', forms: ['نيفا', 'Niva'], scopeIds: ['db'] },
    ];
    expect(
      expandAcceptedAnswers(['نيفا'], aliasesForScope(entries, 'aot')).expanded,
    ).toEqual(['نيفا', 'Nifa']);
  });
});
