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
