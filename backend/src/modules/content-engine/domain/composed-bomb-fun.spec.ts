import { normalizeAnswer } from '../../../common/utils/answer-normalization.util';
import { composeBomb } from './composed-bomb';
import {
  BACKWARD_WORDS,
  BODIES,
  FUN_BOMB_VARIANTS,
  FunBombFamily,
  HEADS,
  HIDERS,
} from './composed-bomb-fun';
import { NAMED_COLOURS } from './composed-kit';
import { namesOf, thing } from './composed-fun-kit';

const seeds = Array.from({ length: 60 }, (_, index) => `job:${index}`);
const all = Object.entries(FUN_BOMB_VARIANTS).flatMap(([family, variants]) =>
  (variants as readonly string[]).map(
    (variant) => [family, variant] as [FunBombFamily, string],
  ),
);
const written = (svg: string) =>
  [...svg.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map(([, value]) => value);

describe('القنبلة: the five funny picture families (owner, 2026-12-25)', () => {
  it.each(all)('%s / %s: short, answerable, not given away', (family, key) => {
    for (const seed of seeds) {
      const item = composeBomb(family, seed, key);
      expect(item).toEqual(composeBomb(family, seed, key));
      expect(item.prompt.trim().split(/\s+/).length).toBeLessThanOrEqual(9);
      expect(item.acceptedAnswers.length).toBeGreaterThan(0);
      expect(item.acceptedAnswers.length).toBeLessThanOrEqual(10);
      const answers = item.acceptedAnswers.map(normalizeAnswer);
      // What is written on the picture is never the answer. In «لا تقرا
      // الكلمة» other words are written, and none of them in its own ink.
      if (!(family === 'ink-colour' && key === 'three-words'))
        for (const value of written(item.svg))
          expect(answers).not.toContain(normalizeAnswer(value));
      expect(answers).not.toContain(normalizeAnswer(item.prompt));
    }
  });

  it.each(Object.keys(FUN_BOMB_VARIANTS) as FunBombFamily[])(
    '%s: a batch over all its templates repeats nothing',
    (family) => {
      for (const job of ['a', 'b', 'c', 'd']) {
        const batch = FUN_BOMB_VARIANTS[family].flatMap((variant) =>
          [0, 1, 2, 3].map((ordinal) =>
            composeBomb(family, `${job}:${variant}:${ordinal}`, variant, {
              place: { seed: job, ordinal },
            }),
          ),
        );
        expect(new Set(batch.map((item) => item.answerKey)).size).toBe(
          batch.length,
        );
        expect(new Set(batch.map((item) => item.svg)).size).toBe(batch.length);
      }
    },
  );

  it('what the library holds is drawn last', () => {
    const first = composeBomb('word-backwards', 'j:0', 'food', {
      place: { seed: 'j', ordinal: 0 },
    });
    const again = composeBomb('word-backwards', 'j:0', 'food', {
      place: {
        seed: 'j',
        ordinal: 0,
        usedEntityIds: [`composed:bomb:${first.answerKey}`],
      },
    });
    expect(again.answerKey).not.toBe(first.answerKey);
  });

  it('وش الناقص؟: the clock shows every hour but the answer', () => {
    for (const seed of seeds) {
      const item = composeBomb('what-is-missing', seed, 'clock');
      const shown = written(item.svg)
        .map(Number)
        .sort((a, b) => a - b);
      const lost = Array.from({ length: 12 }, (_, at) => at + 1).filter(
        (hour) => !shown.includes(hour),
      );
      expect(lost.map(String)).toEqual([item.acceptedAnswers[0]]);
    }
  });

  it('وش الناقص؟: five colours of the rainbow and one hole', () => {
    for (const seed of seeds) {
      const item = composeBomb('what-is-missing', seed, 'rainbow');
      const bands = [...item.svg.matchAll(/data-band="(\w+)"/g)].map(
        ([, band]) => band,
      );
      const lost = [
        'red',
        'orange',
        'yellow',
        'green',
        'blue',
        'purple',
      ].filter((key) => !bands.includes(key));
      expect(bands.filter((band) => band === 'missing')).toHaveLength(1);
      expect(item.variant).toBe(`rainbow:${lost[0]}`);
      expect(lost).toHaveLength(1);
      // The mark is large, outside the band, and its line ends in the band.
      const hole = /data-band="missing" d="M[\d.]+ 610A([\d.]+) /.exec(
        item.svg,
      )!;
      expect(item.svg).toContain(`data-mark-to="${hole[1]}"`);
      expect(
        Number(/font-size="(\d+)"[^>]*>؟</.exec(item.svg)![1]),
      ).toBeGreaterThanOrEqual(170);
    }
  });

  it('وش الناقص؟: a run of numbers keeps one step through the hole', () => {
    for (const seed of seeds) {
      const item = composeBomb('what-is-missing', seed, 'steps');
      const run = written(item.svg).map((value) =>
        value === '؟' ? Number(item.acceptedAnswers[0]) : Number(value),
      );
      const step = run[1] - run[0];
      expect(run.every((value, at) => value === run[0] + at * step)).toBe(true);
      expect(['؟'].includes(written(item.svg)[0])).toBe(false);
      expect(['؟'].includes(written(item.svg)[4])).toBe(false);
    }
  });

  it('الكلمة المقلوبة: the tiles from the left are the word', () => {
    const words = Object.values(BACKWARD_WORDS).flat();
    expect(new Set(words.map((entry) => entry.split('|')[0])).size).toBe(
      words.length,
    );
    const known = new Set(words.flatMap((entry) => entry.split('|')));
    for (const entry of words) {
      const word = entry.split('|')[0];
      expect(word.length).toBeGreaterThanOrEqual(4);
      expect(word.length).toBeLessThanOrEqual(8);
      expect(known.has([...word].reverse().join(''))).toBe(false);
    }
    for (const key of FUN_BOMB_VARIANTS['word-backwards'])
      for (const seed of seeds) {
        const item = composeBomb('word-backwards', seed, key);
        // Tiles are laid from the right, so the last one is the leftmost.
        expect(written(item.svg).reverse().join('')).toBe(
          item.acceptedAnswers[0],
        );
      }
  });

  it('راس مين؟: one animal on another, and the answer is the head', () => {
    for (const key of FUN_BOMB_VARIANTS['whose-head'])
      for (const seed of seeds) {
        const item = composeBomb('whose-head', seed, key);
        const head = /data-head="([\w-]+)"/.exec(item.svg)![1];
        const body = /data-body="([\w-]+)"/.exec(item.svg)![1];
        expect(head).not.toBe(body);
        expect(item.acceptedAnswers[0]).toBe(namesOf(head)[0]);
        expect(item.acceptedAnswers).not.toContain(namesOf(body)[0]);
      }
    for (const animal of [
      ...Object.values(HEADS).flatMap((heads) => Object.keys(heads)),
      ...Object.keys(BODIES),
      ...HIDERS,
    ])
      expect(thing(animal).category).toBe('animal');
  });

  it('لا تقرا الكلمة: the ink is the answer and never the word', () => {
    for (const key of FUN_BOMB_VARIANTS['ink-colour'])
      for (const seed of seeds) {
        const item = composeBomb('ink-colour', seed, key);
        const words = [
          ...item.svg.matchAll(/data-ink="(#\w+)"[^>]*>([^<]+)</g),
        ].map(([, ink, word]) => ({ ink, word }));
        const asked =
          words.length === 1
            ? words[0]
            : words.find(({ word }) => item.prompt.includes(`«${word}»`))!;
        const ink = NAMED_COLOURS.find(({ colour }) => colour === asked.ink)!;
        expect(normalizeAnswer(item.acceptedAnswers[0])).toBe(
          normalizeAnswer(ink.name),
        );
        for (const { ink: colour, word } of words) {
          const own = NAMED_COLOURS.find(
            ({ name }) => normalizeAnswer(name) === normalizeAnswer(word),
          );
          expect(own?.colour).not.toBe(colour);
        }
        expect(new Set(words.map(({ ink: one }) => one)).size).toBe(
          words.length,
        );
      }
  });

  it('مين المتخبّي؟: the drawing behind the cover is the answer', () => {
    for (const key of FUN_BOMB_VARIANTS['who-is-hiding'])
      for (const seed of seeds) {
        const item = composeBomb('who-is-hiding', seed, key);
        const [, hidden] = /data-thing="([\w-]+)"/.exec(item.svg)!;
        expect(item.acceptedAnswers[0]).toBe(namesOf(hidden)[0]);
        expect(item.svg.indexOf('data-cover')).toBeGreaterThan(
          item.svg.indexOf('data-thing'),
        );
      }
  });
});
