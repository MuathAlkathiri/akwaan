import { RANKED_TABLES, rankedTableProblems } from './ranked-tables';

describe('the ranked quantity tables', () => {
  it('holds a table only when Top 5 could actually be built from it', () => {
    const problems = RANKED_TABLES.flatMap(rankedTableProblems);
    expect(problems).toEqual([]);
  });

  it('cites a source and an as-of date for every table', () => {
    for (const table of RANKED_TABLES) {
      expect(table.source).toMatch(/^https?:\/\//);
      expect(table.sourceLabel.trim()).not.toBe('');
      expect(table.asOf).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  /**
   * The basis has to name its window. Shearer scored 260 in the Premier
   * League and 283 in the English top flight; a card that says only "English
   * league goals" is wrong while every number in it is right.
   */
  it('states the window in every ranking basis', () => {
    for (const table of RANKED_TABLES) {
      expect(table.rankingBasis.length).toBeGreaterThan(30);
    }
  });

  it('writes every label in Arabic alone', () => {
    const broken: string[] = [];
    for (const table of RANKED_TABLES) {
      for (const entry of table.entries) {
        if (!/^[ء-يٰٱ ]+$/.test(entry.label)) {
          broken.push(`${table.key}: «${entry.label}»`);
        }
      }
    }
    expect(broken).toEqual([]);
  });

  it('names no two tables the same', () => {
    const keys = RANKED_TABLES.map((table) => table.key);
    expect(new Set(keys).size).toBe(keys.length);
  });

  // The negative control: the guard must actually reject a tied table.
  it('rejects a table whose top five tie', () => {
    const tied = {
      ...RANKED_TABLES[0],
      entries: RANKED_TABLES[0].entries.map((entry, index) => ({
        ...entry,
        value: index < 5 ? 100 : entry.value,
      })),
    };
    expect(rankedTableProblems(tied)).not.toEqual([]);
  });
});
