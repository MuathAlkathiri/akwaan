import {
  catalogAcceptedAnswers,
  catalogDifficulty,
  matchCatalogAnswer,
  parseFamilyAnswers,
  type FamilyAnswerEntry,
} from './catalog-answers';

const VARIANTS = { variantKeys: ['adult', 'in-action'] };

const wolf: FamilyAnswerEntry = {
  answer: 'الذئب',
  accepted: ['ذئب', 'ذيب', 'الذيب', 'الذئب الرمادي', 'Wolf'],
  search: 'Grey wolf',
};
const panda: FamilyAnswerEntry = {
  answer: 'الباندا',
  accepted: ['باندا', 'دب الباندا', 'Panda', 'Giant panda'],
  search: 'Giant panda',
  veryEasy: ['adult'],
};
const bear: FamilyAnswerEntry = {
  answer: 'الدب',
  accepted: ['دب', 'Bear'],
};

describe('catalog answers', () => {
  it('keeps every spelling the owner listed, «ذيب» beside «ذئب»', () => {
    expect(catalogAcceptedAnswers(wolf)).toEqual([
      'الذئب',
      'ذئب',
      'ذيب',
      'الذيب',
      'الذئب الرمادي',
      'Wolf',
    ]);
  });

  it('finds the entry the model meant, through «ال», hamza and case', () => {
    expect(matchCatalogAnswer(['ذيب'], [wolf, panda, bear])).toEqual({
      status: 'matched',
      entry: wolf,
    });
    expect(matchCatalogAnswer(['giant PANDA'], [wolf, panda, bear])).toEqual({
      status: 'matched',
      entry: panda,
    });
  });

  it('reports an answer it does not list, and one that names two entries', () => {
    expect(matchCatalogAnswer(['كوالا'], [wolf, panda])).toEqual({
      status: 'unknown',
    });
    expect(matchCatalogAnswer(['دب', 'باندا'], [panda, bear])).toEqual({
      status: 'ambiguous',
      answers: ['الباندا', 'الدب'],
    });
  });

  it('sets easy only for a very easy template, medium for any other easy', () => {
    expect(catalogDifficulty(panda, 'adult', 'hard')).toBe('easy');
    expect(catalogDifficulty(panda, 'in-action', 'easy')).toBe('medium');
    expect(catalogDifficulty(wolf, 'in-action', 'hard')).toBe('hard');
    expect(catalogDifficulty(wolf, undefined, undefined)).toBe('medium');
  });

  describe('parseFamilyAnswers', () => {
    it('reads a valid list', () => {
      expect(parseFamilyAnswers([wolf, panda], VARIANTS)).toEqual({
        entries: [wolf, panda],
      });
    });

    it.each([
      ['an empty list', [], 'non-empty'],
      ['a missing answer', [{ accepted: ['x'] }], 'needs an answer'],
      [
        'an unknown very easy template',
        [{ ...panda, veryEasy: ['close'] }],
        'veryEasy',
      ],
      [
        'a name two answers share',
        [wolf, { answer: 'الكلب', accepted: ['ذيب'] }],
        'accepted for both',
      ],
      [
        'more names than an item carries',
        [
          {
            answer: 'x',
            accepted: Array.from({ length: 10 }, (_, i) => `n${i}`),
          },
        ],
        'more than 10',
      ],
    ])('refuses %s', (_label, raw, message) => {
      const parsed = parseFamilyAnswers(raw, VARIANTS);
      expect('error' in parsed && parsed.error).toContain(message);
    });
  });
});
