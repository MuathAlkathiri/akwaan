import {
  FUN_CLOSEST_VARIANTS,
  FunClosestFamily,
  composeFunClosest,
} from './composed-closest-fun';
import { composeClosest } from './composed-closest';

const seeds = Array.from({ length: 80 }, (_, index) => `job:${index}`);
const all = Object.entries(FUN_CLOSEST_VARIANTS).flatMap(([family, variants]) =>
  (variants as readonly string[]).map(
    (variant) => [family, variant] as [FunClosestFamily, string],
  ),
);
const words = (prompt: string) => prompt.trim().split(/\s+/).length;
const number = (svg: string, name: string) =>
  Number(new RegExp(`${name}="(-?[\\d.]+)"`).exec(svg)![1]);

describe('مين أقرب: the five easy picture families (owner, 2026-12-25)', () => {
  it.each(all)('%s / %s: short, on its slider, not written', (family, key) => {
    for (const seed of seeds) {
      const item = composeClosest(family, seed, key);
      expect(item).toEqual(composeFunClosest(family, seed, key));
      expect(words(item.prompt)).toBeLessThanOrEqual(9);
      const { min, max, step } = item.slider;
      expect(item.value).toBeGreaterThan(min);
      expect(item.value).toBeLessThan(max);
      expect((item.value - min) % step).toBe(0);
      if (family !== 'hidden-line-exit')
        expect(item.svg).not.toMatch(new RegExp(`>${item.value}%?<`));
    }
  });

  it.each(all)('%s / %s: a batch repeats no question', (family, key) => {
    const batch = Array.from({ length: 5 }, (_, ordinal) =>
      composeFunClosest(family, `j:${ordinal}`, key, { seed: 'j', ordinal }),
    );
    expect(new Set(batch.map((item) => item.svg)).size).toBe(5);
  });

  it('كم واحد بطوله؟: the heights drawn give the answer', () => {
    for (const key of FUN_CLOSEST_VARIANTS['stack-height'])
      for (const seed of seeds) {
        const item = composeFunClosest('stack-height', seed, key);
        const [tall, small] = [
          ...item.svg.matchAll(/data-height="([\d.]+)"/g),
        ].map(([, height]) => Number(height));
        expect(Math.round(tall / small)).toBe(item.value);
        expect(Math.abs(tall / small - item.value)).toBeLessThan(0.03);
        // Still a thing on a phone.
        expect(small).toBeGreaterThanOrEqual(44);
      }
  });

  it('كم باقي؟: the share drawn is the answer, and never a round guess', () => {
    for (const key of FUN_CLOSEST_VARIANTS['how-much-left'])
      for (const seed of seeds) {
        const item = composeFunClosest('how-much-left', seed, key);
        expect(number(item.svg, 'data-share')).toBe(item.value);
        for (const round of [25, 50, 75])
          expect(Math.abs(item.value - round)).toBeGreaterThan(1);
      }
  });

  it('وين بيطلع الخط؟: the line drawn, carried on, meets the answer', () => {
    for (const key of FUN_CLOSEST_VARIANTS['hidden-line-exit'])
      for (const seed of seeds) {
        const item = composeFunClosest('hidden-line-exit', seed, key);
        const [x1, y1, x2, y2] = ['x1', 'y1', 'x2', 'y2'].map((name) =>
          Number(
            new RegExp(`data-line="seen"[^>]* ${name}="([\\d.]+)"`).exec(
              item.svg,
            )![1],
          ),
        );
        const zero = number(item.svg, 'data-zero');
        const unit = number(item.svg, 'data-unit');
        const ruler = number(item.svg, 'data-ruler');
        const y = y1 + ((y2 - y1) * (ruler - x1)) / (x2 - x1);
        expect(Math.abs((zero - y) / unit - item.value)).toBeLessThan(0.1);
        // Enough of it to carry on by eye.
        expect(number(item.svg, 'data-wall') - x1).toBeGreaterThanOrEqual(220);
      }
  });

  it('كم واحد يعبّيه؟: the container holds exactly the answer', () => {
    for (const key of FUN_CLOSEST_VARIANTS['how-many-fill'])
      for (const seed of seeds) {
        const item = composeFunClosest('how-many-fill', seed, key);
        const one = number(item.svg, 'data-one');
        const cols = number(item.svg, 'data-width') / one;
        const rows = number(item.svg, 'data-tall') / one;
        expect(cols).toBe(Math.round(cols));
        expect(rows).toBe(Math.round(rows));
        expect(cols * rows).toBe(item.value);
        expect(one).toBeGreaterThanOrEqual(60);
      }
  });

  it('كم مايل؟: turned by the answer', () => {
    for (const key of FUN_CLOSEST_VARIANTS['how-tilted'])
      for (const seed of seeds) {
        const item = composeFunClosest('how-tilted', seed, key);
        const [, angle] = /rotate\((-?\d+) /.exec(item.svg)!;
        expect(Math.abs(Number(angle))).toBe(item.value);
      }
  });
});
