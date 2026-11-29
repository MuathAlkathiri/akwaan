import { tableSvg, lineupSvg } from './composed-football';
import { flagCircleSvg, hasFlag } from './country-flags';

describe('the football composer', () => {
  const group = {
    title: 'المجموعة الثالثة',
    headings: ['نقاط', 'فرق', 'لعب'],
    rows: [
      { team: 'الأرجنتين', cells: [6, '+3', 3] },
      { team: null, cells: [4, '0', 3] },
      { team: 'السعودية', cells: [3, '-2', 3] },
    ],
  };

  it('draws a table with its one unknown row marked', () => {
    const svg = tableSvg(group);
    expect(svg).toContain('الأرجنتين');
    expect(svg).toContain('؟');
  });

  it('refuses a table with no unknown row, or with two', () => {
    expect(() =>
      tableSvg({
        ...group,
        rows: group.rows.map((row) => ({ ...row, team: row.team ?? 'بولندا' })),
      }),
    ).toThrow(/exactly one/);
    expect(() =>
      tableSvg({
        ...group,
        rows: group.rows.map((row) => ({ ...row, team: null })),
      }),
    ).toThrow(/exactly one/);
  });

  it('refuses a row that does not carry one cell per heading', () => {
    expect(() =>
      tableSvg({ ...group, rows: [{ team: null, cells: [1] }] }),
    ).toThrow(/one cell per heading/);
  });

  it('draws a signed difference left to right, so "+3" is not "3+"', () => {
    // The table is set right-to-left; a number inheriting that direction
    // puts its sign on the wrong side.
    const svg = tableSvg(group);
    const cell = svg.slice(svg.indexOf('+3') - 160, svg.indexOf('+3'));
    expect(cell).toContain('direction="ltr"');
  });

  it('refuses a lineup whose shape and labels disagree', () => {
    expect(() =>
      lineupSvg({ kind: 'names', shape: [1, 4], labels: ['أ'] }),
    ).toThrow(/5 players but 1 label/);
    expect(() =>
      lineupSvg({ kind: 'names', shape: [2, 3], labels: ['أ', 'ب', 'ج', 'د', 'ه'] }),
    ).toThrow(/one goalkeeper/);
  });

  it('puts each flag inside its own circle, not scaled away with it', () => {
    // The clip and the transform must sit on different elements: a clip path
    // resolves in the referencing element's coordinate system, so a circle
    // written beside scale(0.12) shrinks with the flag and clips nothing.
    const badge = flagCircleSvg('br', 100, 100, 60, 'x');
    expect(badge).not.toBeNull();
    const clipped = badge!.indexOf('clip-path=');
    const scaled = badge!.indexOf('scale(');
    expect(clipped).toBeGreaterThanOrEqual(0);
    expect(scaled).toBeGreaterThan(clipped);
    expect(badge!.slice(clipped, scaled)).toContain('<g');
  });

  it('gives two flags in one picture separate ids', () => {
    const first = flagCircleSvg('br', 100, 100, 40, 'a') ?? '';
    const second = flagCircleSvg('br', 200, 100, 40, 'b') ?? '';
    expect(first).toContain('id="fa-clip"');
    expect(second).toContain('id="fb-clip"');
    expect(first).not.toContain('id="fb-clip"');
  });

  it('still fields eleven players when a flag is missing', () => {
    expect(hasFlag('zz')).toBe(false);
    const svg = lineupSvg({
      kind: 'flags',
      shape: [1, 4, 3, 3],
      labels: ['zz', ...Array.from({ length: 10 }, () => 'br')],
    });
    expect(svg).toContain('ZZ');
  });
});

describe('the composed group table', () => {
  const { composeGroupMissing, GROUP_MISSING_VARIANTS } =
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    require('./composed-football');
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { WORLD_CUP_GROUPS, isHostGroup, isUpsetGroup } = require('./football-groups');

  it('draws the same table for the same seed', () => {
    const a = composeGroupMissing('job:1');
    const b = composeGroupMissing('job:1');
    expect(a.svg).toBe(b.svg);
    expect(a.acceptedAnswers).toEqual(b.acceptedAnswers);
  });

  it('withholds a side that is really in that table', () => {
    for (let i = 0; i < 60; i += 1) {
      const item = composeGroupMissing(`job:${i}`);
      const [, year, letter] = item.concept.split(':');
      const group = WORLD_CUP_GROUPS.find(
        (g: { year: number; letter: string }) =>
          String(g.year) === year && g.letter === letter,
      );
      expect(group).toBeDefined();
      expect(group.table.map((r: { team: string }) => r.team)).toContain(
        item.acceptedAnswers[0],
      );
      // The withheld side must not also be printed on the table.
      expect(item.svg).not.toContain(`>${item.acceptedAnswers[0]}<`);
    }
  });

  it('withholds exactly one row', () => {
    for (let i = 0; i < 20; i += 1) {
      const svg = composeGroupMissing(`row:${i}`).svg;
      expect(svg.split('؟').length - 1).toBe(1);
    }
  });

  it('honours the variant it is given', () => {
    expect(composeGroupMissing('x', 'winner-hidden').variantKey).toBe('winner-hidden');
    const host = composeGroupMissing('x', 'host-group');
    const [, year, letter] = host.concept.split(':');
    const group = WORLD_CUP_GROUPS.find(
      (g: { year: number; letter: string }) =>
        String(g.year) === year && g.letter === letter,
    );
    expect(isHostGroup(group)).toBe(true);
    const upset = composeGroupMissing('y', 'upset-group');
    const [, uy, ul] = upset.concept.split(':');
    expect(
      isUpsetGroup(
        WORLD_CUP_GROUPS.find(
          (g: { year: number; letter: string }) => String(g.year) === uy && g.letter === ul,
        ),
      ),
    ).toBe(true);
  });

  it('keeps no year in the prompt, because the picture carries it', () => {
    for (const variant of GROUP_MISSING_VARIANTS) {
      expect(composeGroupMissing('p', variant).prompt).not.toMatch(/[0-9٠-٩]{4}/);
    }
  });

  it('reaches every group it holds', () => {
    const tables = new Set(
      Array.from({ length: 400 }, (_, i) => composeGroupMissing(`s:${i}`).concept),
    );
    expect(tables.size).toBe(WORLD_CUP_GROUPS.length);
  });

  it('holds no table with a row its source did not state', () => {
    // 2014 Group D is absent on purpose: Costa Rica's final points were not
    // in the source, and a guessed row is worse than no table.
    expect(
      WORLD_CUP_GROUPS.find(
        (g: { year: number; letter: string }) => g.year === 2014 && g.letter === 'D',
      ),
    ).toBeUndefined();
    for (const group of WORLD_CUP_GROUPS) {
      expect(group.table).toHaveLength(4);
      for (const row of group.table) {
        expect(typeof row.points).toBe('number');
        expect(typeof row.difference).toBe('number');
      }
    }
  });
});
