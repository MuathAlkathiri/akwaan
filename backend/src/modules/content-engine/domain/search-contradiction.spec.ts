import { searchContradictionOf } from './search-contradiction';

const row = (relation: string, excerpt: string) => ({
  relation,
  excerpt,
  sourceName: 'ESPN',
  url: 'https://espn.test/a',
});
const claim = (state: string, ...evidence: unknown[]) => ({ state, evidence });

describe('what the search found against a question', () => {
  it('is nothing when no source disagrees', () => {
    expect(searchContradictionOf({ factVerification: null })).toBeNull();
    expect(
      searchContradictionOf({
        status: 'awaiting_review',
        factVerification: {
          state: 'UNRESOLVED',
          claims: [claim('UNRESOLVED', row('mentions', 'x'))],
        },
      }),
    ).toBeNull();
  });

  it('is only the disagreeing text when a source disagrees', () => {
    expect(
      searchContradictionOf({
        status: 'awaiting_review',
        factVerification: {
          state: 'UNRESOLVED',
          claims: [
            claim('SUPPORTED', row('supports', 'yes')),
            claim(
              'UNRESOLVED',
              row('mentions', 'maybe'),
              row('contradicts', ' no '),
            ),
          ],
        },
      }),
    ).toEqual({
      sources: [{ name: 'ESPN', url: 'https://espn.test/a', excerpt: 'no' }],
    });
  });

  it('shows what there is when a contradicted claim is only mentioned', () => {
    expect(
      searchContradictionOf({
        status: 'fact_blocked',
        factVerification: {
          state: 'CONTRADICTED',
          claims: [claim('CONTRADICTED', row('mentions', '52nd minute'))],
        },
      })?.sources.map((source) => source.excerpt),
    ).toEqual(['52nd minute']);
  });

  it('still warns with nothing to show', () => {
    for (const candidate of [
      { status: 'fact_blocked', factVerification: null },
      { factVerification: { state: 'CONTRADICTED' } },
    ])
      expect(searchContradictionOf(candidate)).toEqual({ sources: [] });
  });
});
