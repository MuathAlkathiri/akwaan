import {
  COMBINE_LAYOUT,
  RecipeCompositionError,
  RecipeCompositor,
} from './recipe-compositor.service';
import { SvgRasterizer, isPng } from '../infrastructure/svg-rasterizer';
import type { RecipePicture } from '../domain/recipe-picture';

const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);
const icons = new Map([
  ['a', png],
  ['b', png],
  ['c', png],
]);
const row = (over: Partial<RecipePicture> = {}): RecipePicture => ({
  layout: 'combine-row',
  cells: ['a', 'b'],
  result: 'c',
  count: 1,
  hidden: 1,
  title: 'Resident Evil 2 · 2019 <&>',
  ...over,
});

describe('RecipeCompositor', () => {
  const compositor = new RecipeCompositor(new SvgRasterizer());

  it('refuses to draw an item with no icon, naming it', () => {
    expect(() =>
      compositor.buildSvg(row({ hidden: 0, cells: ['zz', 'b'] }), icons),
    ).not.toThrow();
    expect(() =>
      compositor.buildSvg(row({ cells: ['zz', 'b'] }), icons),
    ).toThrow(new RecipeCompositionError('icon missing: zz'));
    expect(
      compositor.canDraw(row({ hidden: 'result', result: 'zz' }), icons),
    ).toBe(true);
    expect(compositor.canDraw(row({ result: 'zz' }), icons)).toBe(false);
  });

  it('combine-row draws two or three items and nothing else', () => {
    expect(() => compositor.buildSvg(row({ cells: ['a'] }), icons)).toThrow(
      RecipeCompositionError,
    );
    expect(() =>
      compositor.buildSvg(row({ cells: ['a', 'b', 'c', 'a'] }), icons),
    ).toThrow(RecipeCompositionError);
    const three = compositor.buildSvg(row({ cells: ['a', 'b', 'c'] }), icons);
    expect(three.match(/<image /g)).toHaveLength(3);
  });

  it('marks only the asked spot, and prints the title escaped', () => {
    const asked = compositor.buildSvg(row({ hidden: 'result' }), icons);
    expect(asked.match(/>\?</g)).toHaveLength(1);
    expect(asked.match(/<image /g)).toHaveLength(2);
    expect(asked).toContain('RESIDENT EVIL 2 · 2019 &lt;&amp;&gt;');
  });

  it('centres the row on the panel', () => {
    const svg = compositor.buildSvg(row(), icons);
    const xs = [...svg.matchAll(/<rect x="(\d+)" y="150" width="220"/g)].map(
      (m) => Number(m[1]),
    );
    const left = xs[0];
    const right = COMBINE_LAYOUT.width - (xs[xs.length - 1] + 220);
    expect(Math.abs(left - right)).toBeLessThanOrEqual(1);
  });

  it('rasterises to PNG', async () => {
    expect(isPng(await compositor.compose(row(), icons))).toBe(true);
  });
});
