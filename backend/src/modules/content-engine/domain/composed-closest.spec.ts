import {
  CLOSEST_VARIANTS,
  ILLUSION_VALUES,
  composeClosest,
  isComposedClosestFamily,
} from './composed-closest';
import { offCentre } from './composed-closest-paths';
import { isComposedFamily } from './composed-visuals';

const seeds = Array.from({ length: 60 }, (_, index) => `job:${index}`);
const all = Object.entries(CLOSEST_VARIANTS).flatMap(([family, variants]) =>
  (variants as readonly string[]).map(
    (variant) => [family, variant] as [keyof typeof CLOSEST_VARIANTS, string],
  ),
);

type Item = ReturnType<typeof composeClosest>;

/** The pieces a row is drawn from: where each stands, and its tag without that. */
const pieces = (svg: string, tag: RegExp) =>
  [...svg.matchAll(tag)].map(([drawn, x]) => ({
    x: Number(x),
    look: drawn.replace(x, ''),
  }));

const unlikeTheRest = (row: Array<{ x: number; look: string }>) =>
  row.find(({ look }) => row.filter((one) => one.look === look).length === 1)!
    .x;

/** The families that hide one odd thing in a row, and where the picture has it. */
const ODD_ONE_AT: Partial<
  Record<keyof typeof CLOSEST_VARIANTS, (item: Item) => number>
> = {
  'odd-one-place': ({ svg, variantKey }) => {
    const row = pieces(
      svg,
      /<(?:rect [^>]*translate\(|circle cx=")([\d.]+)[^>]*>/g,
    );
    // An empty place has no look: a full row balances on the picture's middle.
    return variantKey === 'gap'
      ? 20 * 600 - row.reduce((sum, { x }) => sum + x, 0)
      : unlikeTheRest(row);
  },
  'pattern-break': ({ svg }) => {
    const row = [
      ...svg.matchAll(/<text x="([\d.]+)"[^>]*font-size="30"[^>]*>(-?\d+)</g),
    ].map(([, x, number], i) => ({ i, x: Number(x), number: Number(number) }));
    // Without the odd one, the run goes by one step from end to end.
    return row.find((odd) => {
      const run = row.filter((one) => one !== odd);
      const steps = run
        .slice(1)
        .map((one, n) => (one.number - run[n].number) / (one.i - run[n].i));
      return new Set(steps).size === 1;
    })!.x;
  },
  'shadow-break': ({ svg }) =>
    unlikeTheRest(
      [...svg.matchAll(/<path d="M([\d.]+) [\d.]+ L([\d.]+)/g)].map(
        ([, x, tip]) => ({
          x: Number(x),
          look: Number(tip) > Number(x) ? 'right' : 'left',
        }),
      ),
    ),
  'odd-word-place': ({ svg, variant }) =>
    pieces(svg, /<text x="([\d.]+)"[^>]*font-size="32"[^>]*>[^<]+</g).find(
      ({ look }) => look.endsWith(`>${variant.split(':').pop()}<`),
    )!.x,
  'odd-letter-spot': ({ svg }) =>
    unlikeTheRest(
      pieces(svg, /<text x="([\d.]+)"[^>]*font-size="46"[^>]*>[^<]+</g),
    ),
};

describe('مين أقرب, drawn by the engine', () => {
  it('is known to the engine as drawn', () => {
    for (const family of Object.keys(CLOSEST_VARIANTS)) {
      expect(isComposedClosestFamily(family)).toBe(true);
      expect(isComposedFamily(family)).toBe(true);
    }
  });

  it.each(all)(
    '%s / %s: the answer sits on the slider grid',
    (family, variant) => {
      for (const seed of seeds) {
        const item = composeClosest(family, seed, variant);
        expect(item.variantKey).toBe(variant);
        const { min, max, step } = item.slider;
        expect(item.value).toBeGreaterThanOrEqual(min);
        expect(item.value).toBeLessThanOrEqual(max);
        expect((item.value - min) % step).toBe(0);
        expect(composeClosest(family, seed, variant)).toEqual(item);
      }
    },
  );

  it('the shortest walk is the one the rule forces, and the rule costs steps', () => {
    for (const variant of CLOSEST_VARIANTS['key-door-route']) {
      for (const seed of seeds) {
        const item = composeClosest('key-door-route', seed, variant);
        const [, plain] = /without the rule: (\d+)/.exec(item.factualClaim)!;
        expect(item.value - Number(plain)).toBeGreaterThanOrEqual(4);
        expect(item.value).toBeGreaterThanOrEqual(12);
        expect(item.value).toBeLessThanOrEqual(26);
      }
    }
  });

  it('every cube drawn is counted', () => {
    for (const variant of CLOSEST_VARIANTS['cube-pile-count']) {
      for (const seed of seeds) {
        const item = composeClosest('cube-pile-count', seed, variant);
        expect(item.svg.match(/data-cube=/g)!.length).toBe(item.value);
        expect(item.value).toBeGreaterThanOrEqual(8);
        expect(item.value).toBeLessThanOrEqual(20);
      }
    }
  });

  it('the blue length is drawn at the answer, and the eye is pulled the other way', () => {
    for (const variant of CLOSEST_VARIANTS['length-illusion-ratio']) {
      for (const seed of seeds) {
        const item = composeClosest('length-illusion-ratio', seed, variant);
        expect(ILLUSION_VALUES).toContain(item.value);
        const reference = Number(
          /data-line="reference" data-length="([\d.]+)"/.exec(item.svg)![1],
        );
        const asked = Number(
          /data-line="asked" data-length="([\d.]+)"/.exec(item.svg)![1],
        );
        // The red one is 10, and the answer is read against it.
        expect((asked / reference) * 10).toBeCloseTo(item.value, 1);
      }
    }
  });

  it('the wrong clock is off by the answer', () => {
    for (const variant of CLOSEST_VARIANTS['wrong-clock-minutes']) {
      for (const seed of seeds) {
        const item = composeClosest('wrong-clock-minutes', seed, variant);
        const [right, wrong] = [
          ...item.svg.matchAll(/data-clock="(\d+)"/g),
        ].map((match) => Number(match[1]));
        const off =
          (variant === 'behind' ? right - wrong : wrong - right) + 720;
        expect(off % 720).toBe(item.value);
      }
    }
  });

  // The pointer runs from the left of the picture to its right, on the phone and
  // on the TV: `leftAnchor` is what the picture has on the left, whichever end
  // comes first in Arabic.
  it.each(
    all.filter(
      ([family, variant]) =>
        composeClosest(family, seeds[0], variant).slider.mode ===
        'between-anchors',
    ),
  )(
    '%s / %s: each end of the pointer is written on its own side of the picture',
    (family, variant) => {
      for (const seed of seeds) {
        const { svg, slider } = composeClosest(family, seed, variant);
        if (slider.mode !== 'between-anchors') continue;
        const side = (anchor: string) => {
          const end = [
            ...svg.matchAll(/<text x="([\d.]+)"[^>]*>([^<]*)</g),
          ].find(
            ([, , written]) => written.replace(/[◄►]/g, '').trim() === anchor,
          );
          return end && (Number(end[1]) < 600 ? 'left' : 'right');
        };
        expect([side(slider.leftAnchor), side(slider.rightAnchor)]).toEqual(
          // The one picture with no ends written on it.
          family === 'robot-stop' ? [undefined, undefined] : ['left', 'right'],
        );
      }
    },
  );

  // So the answer is as far along it as the odd one is drawn.
  it.each(all.filter(([family]) => family in ODD_ONE_AT))(
    '%s / %s: the answer is where the odd one stands in the picture',
    (family, variant) => {
      for (const seed of seeds) {
        const item = composeClosest(family, seed, variant);
        // The white boxes the row is drawn in: one strip, or a box each.
        const boxes = [
          ...item.svg.matchAll(
            /<rect x="([\d.]+)" y="[\d.]+" width="([\d.]+)" height="\d+" rx="1[02]" fill="#FFFFFF"/g,
          ),
        ].map(([, x, width]) => [Number(x), Number(x) + Number(width)]);
        const left = Math.min(...boxes.map(([from]) => from));
        const right = Math.max(...boxes.map(([, to]) => to));
        const { min, max } = item.slider;
        expect((item.value - min) / (max - min)).toBeCloseTo(
          (ODD_ONE_AT[family]!(item) - left) / (right - left),
          2,
        );
        // And clear of the middle fifth, which the screen refuses.
        expect(offCentre(item.value - min, max - min)).toBe(true);
      }
    },
  );
});
