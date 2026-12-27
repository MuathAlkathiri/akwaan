import {
  composeGenerationPrompt,
  formatExistingContent,
} from '../application/candidate-generator.service';
import { avoidLineOf, libraryAvoidList } from './library-avoid-list';
import { formatOwnerRejections, type OwnerRejection } from './owner-rejections';

const item = (
  question: string,
  answer: string,
  mechanicKey: string,
  over: Record<string, unknown> = {},
) => ({
  draft: {
    prompt: { ar: question },
    answerPayload: { mode: 'match', acceptedAnswers: [answer] },
  },
  mechanicKeys: [mechanicKey],
  ...over,
});

describe('the «do not repeat» list', () => {
  const library = [
    item('وش هذا الطير؟', 'الصقر', 'bomb'),
    item('وش اسم الطير؟', 'الهدهد', 'bomb', { ownerRejected: true }),
    item('مين ذا؟', 'البومة', 'bomb', { engineDropped: true }),
    item('كم سرعة الصقر؟', '390', 'closest'),
    item('طير يقدر يطير للخلف؟', 'الطنان', 'read-your-opponent'),
  ];

  it('gives a recognition challenge its own used answers, never another’s', () => {
    expect(libraryAvoidList('bomb', library)).toEqual(['الصقر']);
  });

  it('gives a question challenge its own questions, never another’s', () => {
    expect(libraryAvoidList('closest', library)).toEqual(['كم سرعة الصقر؟']);
    expect(libraryAvoidList('read-your-opponent', library)).toEqual([
      'طير يقدر يطير للخلف؟',
    ]);
  });

  it('names the kind of picture that used an answer up, and says who may ask again', () => {
    const shadow = {
      ...item('ظل مين هذا؟', 'وودي', 'bomb'),
      identity: { metadata: { familyKey: 'whose-shadow' } },
    };
    const lines = libraryAvoidList('bomb', [...library, shadow]);
    expect(lines).toEqual(['الصقر', 'وودي (shadow)']);
    expect(avoidLineOf('bomb', shadow.draft, 'whose-shadow')).toBe(
      'وودي (shadow)',
    );
    const prompt = (familyKey: string) =>
      formatExistingContent(lines, 'subjects', [familyKey]);
    expect(prompt('whose-shadow')).toContain(
      'For whose-shadow: only a line that ends in (shadow)',
    );
    expect(prompt('character-face')).not.toContain('only a line that ends in');
  });

  it('reaches the prompt named for what it is', () => {
    const prompt = (mechanicKey: string) =>
      composeGenerationPrompt(
        { mechanicKey, worldKey: 'animals', scopeKey: 'birds' },
        2,
        mechanicKey === 'bomb' ? 'match' : 'closest',
        { existingPrompts: libraryAvoidList(mechanicKey, library) },
      );
    expect(prompt('bomb')).toContain('These answer subjects are already used');
    expect(prompt('bomb')).toContain('  - الصقر');
    expect(prompt('bomb')).not.toContain('كم سرعة الصقر؟');
    expect(prompt('closest')).toContain('  - كم سرعة الصقر؟');
    expect(prompt('closest')).not.toContain('  - الصقر');
  });
});

describe('what the owner turned down', () => {
  it('teaches «سهل» with the owner note', () => {
    const text = formatOwnerRejections(
      [
        {
          familyKey: 'f',
          question: 'كم رجل للعنكبوت؟',
          reason: 'سهل',
          note: 'الكل\n يعرفها',
        },
      ],
      new Set(['f']),
    );
    expect(text).toContain('  - كم رجل للعنكبوت؟ — سهل: الكل يعرفها');
  });

  it('keeps the old line when there is no note', () => {
    const text = formatOwnerRejections(
      [
        { familyKey: 'f', question: 'سؤال', reason: 'ممل' },
        { familyKey: 'f', question: 'سؤال ثاني', reason: 'ممل', note: '  ' },
      ],
      new Set(['f']),
    );
    expect(text).toContain('  - سؤال — ممل');
    expect(text).not.toContain('ممل:');
  });

  it('cuts a long note', () => {
    const text = formatOwnerRejections(
      [{ familyKey: 'f', question: 'س', reason: 'ممل', note: 'ن'.repeat(200) }],
      new Set(['f']),
    );
    expect(text).toContain(`ممل: ${'ن'.repeat(160)}…`);
    expect(text).not.toContain('ن'.repeat(161));
  });

  const rejected = (
    familyKey: string,
    n: number,
    reason: OwnerRejection['reason'] = 'ممل',
  ): OwnerRejection => ({
    familyKey,
    question: `${familyKey} سؤال ${n}`,
    reason,
  });

  it('reaches the prompt of its own family and no other', () => {
    const slot = {
      slotIndex: 0,
      familyKey: 'bird-calls',
      familyNameAr: 'أصوات',
      mode: 'exploitation',
      difficulty: 'easy',
      cognitiveTask: 't',
      creativeAngle: 'a',
    };
    const prompt = composeGenerationPrompt(
      { mechanicKey: 'closest', worldKey: 'animals', scopeKey: 'birds' },
      1,
      'closest',
      {
        ownerRejections: [
          rejected('bird-calls', 1, 'غامض'),
          rejected('bird-nests', 2),
        ],
        generationPlan: {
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
          slots: [slot],
        } as never,
      },
    );
    expect(prompt).toContain('## رفضها صاحب اللعبة — لا تكتب مثلها');
    expect(prompt).toContain('  - bird-calls سؤال 1 — غامض');
    expect(prompt).not.toContain('bird-nests');
  });

  it('keeps the newest eight of a family, one line each', () => {
    const section = formatOwnerRejections(
      Array.from({ length: 12 }, (_, n) => rejected('f', n)),
      new Set(['f']),
    )!;
    const lines = section.split('\n').filter((line) => line.startsWith('  - '));
    expect(lines).toHaveLength(8);
    expect(lines[0]).toContain('سؤال 0');
    expect(
      formatOwnerRejections([rejected('f', 1)], new Set(['g'])),
    ).toBeUndefined();
  });
});
