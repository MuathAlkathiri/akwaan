import { composeGenerationPromptParts } from '../application/candidate-generator.service';
import { mentionsIsrael } from '../../world-content/domain/banned-mentions.policy';
import { formatOwnerExamples, type OwnerExample } from './owner-favourites';
import { formatOwnerRejections, type OwnerRejection } from './owner-rejections';
import {
  FIRST_TASTE_NOTES,
  MAX_TASTE_NOTE_LENGTH,
  formatTasteNotes,
} from './owner-taste-notes';

const example = (familyKey: string, n: number): OwnerExample => ({
  familyKey,
  question: `${familyKey} سؤال ${n}`,
});
const many = (familyKey: string, count: number) =>
  Array.from({ length: count }, (_, n) => example(familyKey, n));
const linesOf = (text: string | undefined) =>
  (text ?? '').split('\n').filter((line) => line.startsWith('  - '));

describe('what the owner loved, as examples', () => {
  it('keeps the newest five of a family, then three of the others', () => {
    const text = formatOwnerExamples(
      { favourites: [...many('f', 7), ...many('g', 5)], approvals: [] },
      new Set(['f']),
    );
    expect(text).toContain('## أعجبت صاحب اللعبة: خذ روحها ولا تكررها');
    expect(linesOf(text)).toEqual([
      ...[0, 1, 2, 3, 4].map((n) => `  - f سؤال ${n}`),
      ...[0, 1, 2].map((n) => `  - g سؤال ${n}`),
    ]);
  });

  it('shows three plain approvals, under a weaker heading, only where nothing was loved', () => {
    const text = formatOwnerExamples(
      {
        favourites: many('f', 1),
        approvals: [...many('f', 4), ...many('h', 4), ...many('other', 2)],
      },
      new Set(['f', 'h']),
    )!;
    const [loved, accepted] = text.split('## قبلها صاحب اللعبة');
    expect(linesOf(loved)).toEqual(['  - f سؤال 0']);
    expect(linesOf(accepted)).toEqual([0, 1, 2].map((n) => `  - h سؤال ${n}`));
  });

  it('says nothing when there is nothing to show', () => {
    expect(formatOwnerExamples(undefined, new Set(['f']))).toBeUndefined();
    expect(
      formatOwnerExamples(
        { favourites: [], approvals: many('g', 2) },
        new Set(['f']),
      ),
    ).toBeUndefined();
  });
});

describe('rejections of other families', () => {
  const rejected = (familyKey: string, n: number): OwnerRejection => ({
    ...example(familyKey, n),
    reason: 'ممل',
  });

  it('adds three at most, after the family’s own', () => {
    const own = [rejected('f', 0)];
    const alone = formatOwnerRejections(own, new Set(['f']))!;
    const text = formatOwnerRejections(own, new Set(['f']), [
      rejected('f', 9),
      ...[0, 1, 2, 3].map((n) => rejected('g', n)),
    ])!;
    expect(text.startsWith(alone)).toBe(true);
    expect(linesOf(text)).toEqual([
      '  - f سؤال 0 — ممل',
      ...[0, 1, 2].map((n) => `  - g سؤال ${n} — ممل`),
    ]);
  });
});

describe('the taste notes', () => {
  it('puts the note of every World before the World’s own', () => {
    const text = formatTasteNotes(['بدون قصة', 'اسأل عن الأكل'])!;
    expect(text).toContain('ذوق صاحب اللعبة');
    expect(text).toContain('SUBORDINATE TO CANONICAL RULES');
    expect(text.indexOf('بدون قصة')).toBeLessThan(
      text.indexOf('اسأل عن الأكل'),
    );
    expect(formatTasteNotes(['  ', ''])).toBeUndefined();
  });

  it('starts from the owner’s own words, short enough and allowed', () => {
    expect(Object.keys(FIRST_TASTE_NOTES).sort()).toEqual(
      [
        'all',
        'animals',
        'food',
        'football',
        'movies',
        'music',
        'puzzles',
        'video-games',
        'world',
      ].sort(),
    );
    for (const text of Object.values(FIRST_TASTE_NOTES)) {
      expect(text.length).toBeLessThanOrEqual(MAX_TASTE_NOTE_LENGTH);
      expect(mentionsIsrael(text)).toBe(false);
    }
  });
});

describe('the taste sections of the prompt', () => {
  const context = {
    mechanicKey: 'closest',
    worldKey: 'animals',
    scopeKey: 'birds',
    global: 'G',
    mechanic: 'M',
    world: 'W',
    scope: 'S',
    knowledge: 'K',
  };
  const generationPlan = {
    worldKey: 'animals',
    scopeKey: 'birds',
    mechanicKey: 'closest',
    count: 1,
    difficulty: 'easy',
    difficultyQuotas: { easy: 1 },
    archetypes: [],
    decisionLoopGuidelines: [],
    antiPatterns: [],
    correctnessRequirements: [],
    mediaIntent: { allowedAspectRatios: [] },
    digest: 'd',
    slots: [
      {
        slotIndex: 0,
        familyKey: 'f',
        familyNameAr: 'ع',
        mode: 'exploitation',
        difficulty: 'easy',
        cognitiveTask: 't',
        creativeAngle: 'a',
      },
    ],
  } as never;
  const parts = (over: object = {}) =>
    composeGenerationPromptParts(context, 1, 'closest', {
      generationPlan,
      ownerRejections: [{ ...example('f', 1), reason: 'سهل' }],
      ...over,
    });

  it('leaves the cached part byte-identical and adds only to the batch part', () => {
    const before = parts();
    const after = parts({
      ownerTaste: {
        notes: ['لا أرقام جافة'],
        favourites: many('f', 1),
        approvals: [],
        otherRejections: [{ ...example('g', 1), reason: 'ممل' }],
      },
    });
    expect(after.stable).toBe(before.stable);
    expect(after.cacheablePrefixLengths).toEqual(before.cacheablePrefixLengths);
    for (const added of [
      'لا أرقام جافة',
      'أعجبت صاحب اللعبة',
      '  - g سؤال 1 — ممل',
    ]) {
      expect(before.prompt).not.toContain(added);
      expect(after.prompt.slice(after.stable.length)).toContain(added);
    }
  });

  it('is today’s prompt when there is no taste to show', () => {
    const empty = {
      notes: [],
      favourites: [],
      approvals: [],
      otherRejections: [],
    };
    expect(parts({ ownerTaste: empty }).prompt).toBe(parts().prompt);
  });
});
