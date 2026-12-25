import { ConfigService } from '@nestjs/config';
import {
  MOVING_XO_DEFAULT_MIN_USABLE_ITEMS,
  movingXoMinimumUsableItems,
  readMovingXoQuestion,
} from './moving-xo-content.policy';

const candidate = (overrides: Record<string, unknown> = {}) => ({
  id: 'item-1',
  scopeId: 'scope-1',
  scopeSlug: 'wordplay-letters',
  prompt: { ar: 'ما الكلمة؟' },
  answerPayload: { mode: 'match', acceptedAnswers: ['مثلث'] },
  ...overrides,
});

describe('Moving XO runtime content policy', () => {
  it('defaults the usable inventory floor to 24 and accepts an override', () => {
    expect(movingXoMinimumUsableItems(new ConfigService())).toBe(
      MOVING_XO_DEFAULT_MIN_USABLE_ITEMS,
    );
    expect(
      movingXoMinimumUsableItems(
        new ConfigService({ MOVING_XO_MIN_USABLE_ITEMS: '12' }),
      ),
    ).toBe(12);
  });

  it.each(['0', '-1', '1.5', 'many'])(
    'rejects invalid inventory configuration %s',
    (value) => {
      expect(() =>
        movingXoMinimumUsableItems(
          new ConfigService({ MOVING_XO_MIN_USABLE_ITEMS: value }),
        ),
      ).toThrow(/positive integer/);
    },
  );

  it('carries a proverb its key words, and drops unusable ones', () => {
    const read = (keyWords?: unknown) =>
      readMovingXoQuestion(
        candidate({
          answerPayload: {
            mode: 'match',
            acceptedAnswers: ['القرد في عين أمه غزال'],
            ...(keyWords === undefined ? {} : { keyWords }),
          },
        }),
      );
    expect(read(['قرد', 'غزال'])).toMatchObject({
      ok: true,
      question: { keyWords: ['قرد', 'غزال'] },
    });
    for (const unusable of [undefined, null, [], ['قرد'], ['قرد', '']]) {
      const result = read(unusable);
      expect(result.ok && 'keyWords' in result.question).toBe(false);
    }
  });

  it('accepts match and multiple_choice only', () => {
    expect(readMovingXoQuestion(candidate()).ok).toBe(true);
    expect(
      readMovingXoQuestion(
        candidate({
          answerPayload: {
            mode: 'multiple_choice',
            options: [
              { id: 'a', label: { ar: 'أ' } },
              { id: 'b', label: { ar: 'ب' } },
            ],
            correctOptionId: 'a',
          },
        }),
      ).ok,
    ).toBe(true);
    expect(
      readMovingXoQuestion(candidate({ answerPayload: { mode: 'closest' } })),
    ).toEqual({ ok: false, code: 'MOVING_XO_ANSWER_MODE_UNSUPPORTED' });
  });

  it.each([
    [
      'numeric match answer',
      { answerPayload: { mode: 'match', acceptedAnswers: ['42'] } },
      'MOVING_XO_MATCH_ANSWER_NUMERIC',
    ],
    ['blank prompt', { prompt: { ar: '' } }, 'MOVING_XO_PROMPT_INVALID'],
    [
      'legacy scope',
      { scopeSlug: 'legacy-scope' },
      'MOVING_XO_SCOPE_NOT_FORWARD',
    ],
    [
      'incomplete choices',
      {
        answerPayload: {
          mode: 'multiple_choice',
          options: [{ id: 'a', label: { ar: 'أ' } }],
          correctOptionId: 'a',
        },
      },
      'MOVING_XO_MULTIPLE_CHOICE_INVALID',
    ],
    [
      'missing choice answer key',
      {
        answerPayload: {
          mode: 'multiple_choice',
          options: [
            { id: 'a', label: { ar: 'أ' } },
            { id: 'b', label: { ar: 'ب' } },
          ],
        },
      },
      'MOVING_XO_MULTIPLE_CHOICE_INVALID',
    ],
    [
      'invalid match payload',
      { answerPayload: { mode: 'match', acceptedAnswers: [' ', 'جواب'] } },
      'MOVING_XO_MATCH_ANSWER_INVALID',
    ],
  ])('rejects %s', (_label, overrides, code) => {
    expect(readMovingXoQuestion(candidate(overrides))).toEqual({
      ok: false,
      code,
    });
  });

  /**
   * Accepted behaviour change (المرحلة multiple choice, 2026-12-04): Moving XO
   * now reads its choices through the shared multiple-choice reader, which
   * compares labels through the answer normaliser. An item whose labels are the
   * same word to a player is refused when it is drawn, where it used to play.
   */
  it.each([
    ['tatweel and a trailing space', 'ليون', 'ليـون '],
    ['Latin case', 'BMW', 'bmw'],
  ])(
    'refuses at draw time choices whose labels collide after normalisation (%s)',
    (_label, first, second) => {
      const choices = (a: string, b: string) =>
        candidate({
          answerPayload: {
            mode: 'multiple_choice',
            options: [
              { id: 'a', label: { ar: a } },
              { id: 'b', label: { ar: b } },
              { id: 'c', label: { ar: 'مرسيليا' } },
            ],
            correctOptionId: 'a',
          },
        });
      expect(readMovingXoQuestion(choices(first, second))).toEqual({
        ok: false,
        code: 'MOVING_XO_MULTIPLE_CHOICE_INVALID',
      });
      // The same item with distinct labels still plays, ids untouched.
      const read = readMovingXoQuestion(choices(first, 'باريس'));
      expect(read.ok).toBe(true);
      expect(read).toMatchObject({
        question: {
          answerMode: 'multiple_choice',
          correctOptionId: 'a',
          options: [{ id: 'a' }, { id: 'b' }, { id: 'c' }],
        },
      });
    },
  );

  it.each(['observation-illusions', 'assembly-rotation', 'paths-motion'])(
    'requires resolved media for visual scope %s',
    (scopeSlug) => {
      expect(readMovingXoQuestion(candidate({ scopeSlug }))).toEqual({
        ok: false,
        code: 'PUZZLE_SCOPE_REQUIRES_MEDIA',
      });
      expect(
        readMovingXoQuestion(
          candidate({
            scopeSlug,
            media: {
              type: 'image',
              assets: [{ url: 'https://assets.example/puzzle.png' }],
            },
          }),
        ).ok,
      ).toBe(true);
    },
  );
});
