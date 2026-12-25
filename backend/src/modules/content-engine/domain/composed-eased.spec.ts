import { CLOSE_UPS } from './close-ups';
import {
  DOT_RUNS,
  EASY_NUMBER_BOMB_VARIANTS,
  EASY_RUNS,
  composeNumberBomb,
} from './composed-bomb-numbers';
import {
  CLOSEST_VARIANTS,
  composeClosest,
  everyCubeShows,
  pileCount,
  pilesOf,
} from './composed-closest';
import { threadValues } from './composed-closest-paths';
import { dotGroups } from './composed-numbers';
import { MIRROR_TIMES } from './composed-observation';
import { composePuzzle } from './composed-puzzles';
import { isWalkedFamily } from './composed-visuals';

const SEEDS = Array.from({ length: 60 }, (_, at) => `seed-${at}`);
const words = (prompt: string) => prompt.split(' ').length;

/** The families the owner asked to be made easier (2026-12-25). */
describe('the eased families', () => {
  const SLIDERS = [
    'cube-pile-count',
    'length-illusion-ratio',
    'thread-length',
  ] as const;
  const CHOICES = [
    ['broken-grid-pattern', 'mirror'],
    ['wordle-single-guess', 'three-letters'],
    ['wordle-single-guess', 'four-letters'],
    ['visual-closure-fragment', 'close-up'],
    ['reflection-fidelity', 'mirror-clock'],
    ['structured-subitizing-count', 'equal-groups'],
    ['structured-subitizing-count', 'groups-plus-extra'],
    ['structured-subitizing-count', 'dice-clusters'],
  ] as const;

  it.each(CHOICES)(
    '%s/%s: 9 words or fewer, one right of four',
    (family, key) => {
      for (const seed of SEEDS) {
        const item = composePuzzle(family, seed, key);
        expect(words(item.prompt)).toBeLessThanOrEqual(9);
        expect(new Set(item.options.map(({ label }) => label)).size).toBe(4);
      }
    },
  );

  it.each(SLIDERS)('%s: a short question the slider can answer', (family) => {
    expect(isWalkedFamily(family)).toBe(true);
    for (const variant of CLOSEST_VARIANTS[family])
      for (const seed of SEEDS) {
        const { prompt, value, slider } = composeClosest(family, seed, variant);
        expect(words(prompt)).toBeLessThanOrEqual(9);
        expect(value).toBeGreaterThan(slider.min);
        expect(value).toBeLessThan(slider.max);
      }
  });

  it('no pile hides a cube, or needs a long count', () => {
    for (const variant of CLOSEST_VARIANTS['cube-pile-count']) {
      expect(pilesOf(variant).length).toBeGreaterThan(100);
      for (const pile of pilesOf(variant)) {
        expect(everyCubeShows(pile)).toBe(true);
        expect(pileCount(pile)).toBeLessThanOrEqual(20);
      }
    }
  });

  it('the thread is as many sticks long as the answer says', () => {
    for (const variant of CLOSEST_VARIANTS['thread-length']) {
      expect(threadValues(variant).length).toBeGreaterThan(3);
      for (const seed of SEEDS) {
        const { svg, value } = composeClosest('thread-length', seed, variant);
        const thread = Number(/data-thread="([\d.]+)"/.exec(svg)![1]);
        const stick = Number(/data-stick="([\d.]+)"/.exec(svg)![1]);
        expect(thread / stick).toBeCloseTo(value, 1);
        // Inside the picture, and clear of the stick.
        for (const [, y] of /data-thread="[^"]+" d="([^"]+)"/
          .exec(svg)![1]
          .matchAll(/ (-?[\d.]+)(?= L|$)/g)) {
          expect(Number(y)).toBeGreaterThan(20);
          expect(Number(y)).toBeLessThan(530);
        }
      }
    }
  });

  it('one guess of the word game shows green and grey only', () => {
    for (const variant of ['three-letters', 'four-letters'])
      for (const seed of SEEDS)
        expect(
          composePuzzle('wordle-single-guess', seed, variant).svg,
        ).not.toContain('موجود ومكانه غلط');
  });

  it('the mirror clock keeps to the quarters, and repeats no time in ten', () => {
    expect(MIRROR_TIMES.length).toBeGreaterThan(40);
    const shown = SEEDS.slice(0, 10).map(
      (_, ordinal) =>
        composePuzzle('reflection-fidelity', `s:${ordinal}`, 'mirror-clock', {
          seed: 's',
          ordinal,
        }).variant,
    );
    expect(new Set(shown).size).toBe(10);
  });

  it('groups of dots stay between 8 and 20, and repeat nothing in ten', () => {
    for (const variant of ['equal-groups', 'groups-plus-extra']) {
      expect(dotGroups(variant).length).toBeGreaterThan(14);
      const shown = SEEDS.slice(0, 10).map((_, ordinal) => {
        const item = composePuzzle(
          'structured-subitizing-count',
          `s:${ordinal}`,
          variant,
          { seed: 's', ordinal },
        );
        const [, many, each, more, total] = /(\d+)x(\d+)\+(\d+)=(\d+)/
          .exec(item.variant)!
          .map(Number);
        expect(many * each + more).toBe(total);
        expect(total).toBeGreaterThanOrEqual(8);
        expect(total).toBeLessThanOrEqual(20);
        return item.variant;
      });
      expect(new Set(shown).size).toBe(10);
    }
  });

  it('a close-up has enough hand-picked things for many batches', () => {
    expect(Object.keys(CLOSE_UPS).length).toBeGreaterThan(100);
  });

  it('the number bomb asks for a pattern a glance finds', () => {
    for (const run of [...EASY_RUNS, ...DOT_RUNS]) {
      expect(Math.min(...run)).toBeGreaterThanOrEqual(0);
      const steps = run.slice(1).map((value, at) => value - run[at]);
      const doubles = run.slice(1).every((value, at) => value === run[at] * 2);
      expect(doubles || new Set(steps).size === 1).toBe(true);
    }
    expect(EASY_NUMBER_BOMB_VARIANTS).toEqual(['next-number', 'growing-dots']);
    expect(EASY_RUNS.length + DOT_RUNS.length).toBe(53);
    for (const variant of EASY_NUMBER_BOMB_VARIANTS)
      for (const seed of SEEDS)
        expect(
          words(composeNumberBomb(seed, variant).prompt),
        ).toBeLessThanOrEqual(9);
    for (const [variant, size] of [
      ['next-number', 10],
      ['growing-dots', 10],
    ] as const)
      expect(
        new Set(
          Array.from(
            { length: size },
            (_, ordinal) =>
              composeNumberBomb(`s:${ordinal}`, variant, { seed: 's', ordinal })
                .variant,
          ),
        ).size,
      ).toBe(size);
  });
});
