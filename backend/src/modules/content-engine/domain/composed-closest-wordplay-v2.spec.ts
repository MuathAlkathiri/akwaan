import {
  WORDPLAY_V2_CLOSEST_VARIANTS,
  WordplayV2ClosestFamily,
  composeWordplayV2Closest,
} from './composed-closest-wordplay-v2';
import { composeClosest, isComposedClosestFamily } from './composed-closest';

const families = Object.keys(
  WORDPLAY_V2_CLOSEST_VARIANTS,
) as WordplayV2ClosestFamily[];
const templates = families.flatMap((familyKey) =>
  (WORDPLAY_V2_CLOSEST_VARIANTS[familyKey] as readonly string[]).map(
    (variantKey) => [familyKey, variantKey] as const,
  ),
);
const seeds = Array.from({ length: 40 }, (_, i) => `wp-v2:${i}`);

describe('wordplay-letters V2 Closest drawn families', () => {
  it('registers every family in composeClosest', () => {
    for (const familyKey of families) {
      expect(isComposedClosestFamily(familyKey)).toBe(true);
    }
  });

  it.each(templates)(
    '%s / %s: deterministic SVG with valid in-range slider answer',
    (familyKey, variantKey) => {
      for (const seed of seeds) {
        const reading = composeClosest(familyKey, seed, variantKey);
        expect(reading).toEqual(
          composeWordplayV2Closest(familyKey, seed, variantKey),
        );
        expect(reading.svg.startsWith('<svg')).toBe(true);
        expect(reading.value).toBeGreaterThanOrEqual(reading.slider.min);
        expect(reading.value).toBeLessThanOrEqual(reading.slider.max);
        expect(reading.prompt.length).toBeGreaterThan(10);
        if (
          (familyKey === 'sentence-dots-count' && variantKey === 'count-dots') ||
          familyKey === 'sentence-dotted-ratio'
        ) {
          expect(reading.svg).toContain('<tspan fill="#D8493F">');
        }
      }
    },
  );

  it.each(['alphabet-order', 'letter-subset'])(
    'alphabet-position / %s: the letter stands between its two ends as the alphabet has it',
    (variantKey) => {
      const nth = (letter: string) =>
        'أبتثجحخدذرزسشصضطظعغفقكلمنهوي'.indexOf(letter);
      for (const seed of seeds) {
        const { value, slider, variant } = composeWordplayV2Closest(
          'alphabet-position',
          seed,
          variantKey,
        );
        if (slider.mode !== 'between-anchors') throw new Error(slider.mode);
        const [, target] = /(.)@\d+$/.exec(variant)!;
        const [left, right] = [slider.leftAnchor, slider.rightAnchor].map(nth);
        expect((value - slider.min) / (slider.max - slider.min)).toBeCloseTo(
          (nth(target) - left) / (right - left),
        );
      }
    },
  );
});
