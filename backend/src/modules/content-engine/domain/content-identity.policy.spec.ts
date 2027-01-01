import { readFileSync } from 'fs';
import { join } from 'path';
import { ChallengeAnswerMode } from '../../world-content/domain/world-content.constants';
import {
  compareContentIdentities,
  extractContentIdentity,
} from './content-identity.policy';
import { RawContentItemInput } from './content-identity.types';
import { applyDuplicateRule } from './duplicate-rule';
import { familyBankEntityId } from './family-bank';

describe('مين أقرب items whose number says nothing (staging batch 6b15b760)', () => {
  const voice = (who: string, line: string): RawContentItemInput => ({
    prompt: `قلّد صرخة ألتمت ${who} بأقرب نبرة وإيقاع`,
    answerPayload: { mode: ChallengeAnswerMode.CLOSEST, correctValue: 100 },
    mechanicPayload: {
      closestSlider: {
        mode: 'voice-mimic',
        min: 0,
        max: 100,
        step: 1,
        unit: '%',
        clipKind: 'speech',
        characterOrSource: who,
        referenceTranscript: line,
      },
    },
    metadata: { notes: `Voice mimic: ${who}` },
  });
  const colour = (part: string, hue: number): RawContentItemInput => ({
    prompt: 'تذكّر لون القطعة في الصورة',
    answerPayload: { mode: ChallengeAnswerMode.CLOSEST, correctValue: hue },
    mechanicPayload: {
      closestSlider: { mode: 'colour-hue', min: 0, max: 360, step: 1 },
    },
    metadata: { notes: `Colour target: ${part}` },
  });
  const compare = (a: RawContentItemInput, b: RawContentItemInput) =>
    compareContentIdentities(
      extractContentIdentity(a),
      extractContentIdentity(b),
    ).result;

  it('tells two voice-mimic clips apart by who and what they imitate', () => {
    expect(compare(voice('الهلك', 'Hulk smash!'), voice('غروت', 'I am Groot'))).not.toBe(
      'DUPLICATE',
    );
    expect(
      compare(voice('الهلك', 'Hulk smash!'), voice('الشيء', "It's clobberin' time!")),
    ).not.toBe('DUPLICATE');
  });

  it('still catches the same clip asked twice', () => {
    expect(compare(voice('غروت', 'I am Groot'), voice('غروت', 'I am Groot'))).toBe(
      'DUPLICATE',
    );
  });

  it('tells two colour items apart by the part, not the hue', () => {
    expect(
      compare(colour("Spider-Man's suit", 0), colour("Scarlet Witch's cape", 0)),
    ).not.toBe('DUPLICATE');
    expect(
      compare(colour("Spider-Man's suit", 0), colour("Spider-Man's suit", 0)),
    ).toBe('DUPLICATE');
  });
});

describe('ContentIdentityPolicy (Slice 2B Hardening)', () => {
  it('treats unrelated factual and subjective prompts as inconclusive, not overlapping', () => {
    const factual: RawContentItemInput = {
      prompt:
        'Which club lost a 12-point title lead in the 1995-96 Premier League season?',
      answerPayload: {
        mode: ChallengeAnswerMode.MULTIPLE_CHOICE,
        options: [{ id: 'a', label: 'Newcastle United' }],
        correctOptionId: 'a',
      },
    };
    const subjective: RawContentItemInput = {
      prompt:
        'Who among us can watch three consecutive Premier League matches without missing a goal?',
      answerPayload: {
        mode: ChallengeAnswerMode.VOTE,
        consensusRule: 'majority',
      },
    };
    const compare = (a: RawContentItemInput, b: RawContentItemInput) =>
      compareContentIdentities(
        extractContentIdentity(a),
        extractContentIdentity(b),
      );
    expect(compare(factual, subjective).result).toBe('INCONCLUSIVE');
    expect(compare(subjective, factual).result).toBe('INCONCLUSIVE');
  });

  it('detects identical specific vote questions while retaining uncertain cases', () => {
    const vote: RawContentItemInput = {
      prompt: 'من بيننا يشاهد مباريات الدوري كل أسبوع؟',
      answerPayload: {
        mode: ChallengeAnswerMode.VOTE,
        consensusRule: 'majority',
      },
    };
    expect(
      compareContentIdentities(
        extractContentIdentity(vote),
        extractContentIdentity(vote),
      ).result,
    ).toBe('DUPLICATE');
    const differentOptions: RawContentItemInput = {
      ...vote,
      answerPayload: {
        mode: ChallengeAnswerMode.VOTE,
        consensusRule: 'majority',
        options: [{ id: 'a', label: 'خيار مختلف' }],
      },
    };
    expect(
      compareContentIdentities(
        extractContentIdentity(vote),
        extractContentIdentity(differentOptions),
      ).result,
    ).toBe('POTENTIAL_OVERLAP');
    const missing = {
      ...vote,
      answerPayload: { mode: ChallengeAnswerMode.VOTE },
    };
    for (const [left, right] of [
      [missing, missing],
      [vote, missing],
      [
        vote,
        {
          ...vote,
          answerPayload: {
            mode: ChallengeAnswerMode.VOTE,
            consensusRule: 'exact',
          },
        },
      ],
    ]) {
      expect(
        compareContentIdentities(
          extractContentIdentity(left),
          extractContentIdentity(right),
        ).result,
      ).toBe('POTENTIAL_OVERLAP');
    }
    expect(
      compareContentIdentities(
        extractContentIdentity({ ...vote, metadata: { entityId: 'a' } }),
        extractContentIdentity({ ...vote, metadata: { entityId: 'b' } }),
      ).result,
    ).toBe('POTENTIAL_OVERLAP');
    const paraphrase: RawContentItemInput = {
      prompt: 'أي واحد منا لا يفوّت مباريات فريقه المفضل؟',
      answerPayload: { mode: ChallengeAnswerMode.VOTE },
    };
    expect(
      compareContentIdentities(
        extractContentIdentity(vote),
        extractContentIdentity(paraphrase),
      ).result,
    ).toBe('INCONCLUSIVE');
    const unrelated: RawContentItemInput = {
      prompt: 'من بيننا يفضل تحضير الفطور للأصدقاء؟',
      answerPayload: { mode: ChallengeAnswerMode.VOTE },
      metadata: { entityId: 'shared-topic' },
    };
    expect(
      compareContentIdentities(
        extractContentIdentity({
          ...vote,
          metadata: { entityId: 'shared-topic' },
        }),
        extractContentIdentity(unrelated),
      ).result,
    ).toBe('INCONCLUSIVE');
  });
  // 1. Identical fact, identical answer, different distractors → DUPLICATE
  it('1. classifies identical fact and answer with differing distractors as DUPLICATE', () => {
    // Section 3: "Changing distractors does not create a new core gameplay task."
    const itemA: RawContentItemInput = {
      prompt: 'ما هي عاصمة اليابان؟',
      answerPayload: {
        mode: ChallengeAnswerMode.MULTIPLE_CHOICE,
        options: [
          { id: '1', label: 'طوكيو' },
          { id: '2', label: 'أوساكا' },
          { id: '3', label: 'كيوتو' },
          { id: '4', label: 'ناغويا' },
        ],
        correctOptionId: '1',
      },
      scopeKey: 'world-capitals',
    };

    const itemB: RawContentItemInput = {
      prompt: 'ما هي عاصمة اليابان؟',
      answerPayload: {
        mode: ChallengeAnswerMode.MULTIPLE_CHOICE,
        options: [
          { id: 'a', label: 'طوكيو' },
          { id: 'b', label: 'بكين' },
          { id: 'c', label: 'سول' },
          { id: 'd', label: 'بانكوك' },
        ],
        correctOptionId: 'a',
      },
      scopeKey: 'world-capitals',
    };

    const idA = extractContentIdentity(itemA);
    const idB = extractContentIdentity(itemB);
    const comparison = compareContentIdentities(idA, idB);

    expect(comparison.result).toBe('DUPLICATE');
    expect(comparison.reasonCode).toBe('SAME_FACT_DIFFERENT_DISTRACTORS');
    expect(comparison.dimensions.semanticTarget).toBe('MATCH');
    expect(comparison.dimensions.cognitiveTask).toBe('MATCH');
    expect(comparison.dimensions.mechanicPayload).toBe('OVERLAP');
  });

  // 2. Identical fact, reordered options → DUPLICATE
  it('2. classifies identical fact with reordered options as DUPLICATE', () => {
    const itemA: RawContentItemInput = {
      prompt: 'ما هي عاصمة فرنسا؟',
      answerPayload: {
        mode: ChallengeAnswerMode.MULTIPLE_CHOICE,
        options: [
          { id: 'opt1', label: 'باريس' },
          { id: 'opt2', label: 'لندن' },
          { id: 'opt3', label: 'روما' },
        ],
        correctOptionId: 'opt1',
      },
      scopeKey: 'world-capitals',
    };

    const itemB: RawContentItemInput = {
      prompt: 'ما هي عاصمة فرنسا؟',
      answerPayload: {
        mode: ChallengeAnswerMode.MULTIPLE_CHOICE,
        options: [
          { id: 'x', label: 'روما' },
          { id: 'y', label: 'باريس' },
          { id: 'z', label: 'لندن' },
        ],
        correctOptionId: 'y',
      },
      scopeKey: 'world-capitals',
    };

    const idA = extractContentIdentity(itemA);
    const idB = extractContentIdentity(itemB);
    const comparison = compareContentIdentities(idA, idB);

    expect(comparison.result).toBe('DUPLICATE');
    expect(comparison.reasonCode).toBe('SAME_PUZZLE_REORDERED_OPTIONS');
    expect(comparison.dimensions.semanticTarget).toBe('MATCH');
    expect(comparison.dimensions.mechanicPayload).toBe('MATCH');
  });

  // 3. Same answer, different factual relationship → DISTINCT when proven
  it('3. classifies same answer with proven different factual relationships as DISTINCT', () => {
    // Both answers are "باريس", but one asks for location of Eiffel Tower and the other asks for Louvre Museum
    const itemA: RawContentItemInput = {
      prompt: 'في أي مدينة يقع برج إيفل؟',
      answerPayload: {
        mode: ChallengeAnswerMode.MULTIPLE_CHOICE,
        options: [
          { id: '1', label: 'باريس' },
          { id: '2', label: 'ليون' },
        ],
        correctOptionId: '1',
      },
      scopeKey: 'geography-landmarks',
    };

    const itemB: RawContentItemInput = {
      prompt: 'في أي مدينة يقع متحف اللوفر؟',
      answerPayload: {
        mode: ChallengeAnswerMode.MULTIPLE_CHOICE,
        options: [
          { id: 'a', label: 'باريس' },
          { id: 'b', label: 'مارسيليا' },
        ],
        correctOptionId: 'a',
      },
      scopeKey: 'geography-landmarks',
    };

    const idA = extractContentIdentity(itemA);
    const idB = extractContentIdentity(itemB);
    const comparison = compareContentIdentities(idA, idB);

    expect(comparison.result).toBe('DISTINCT');
    expect(comparison.reasonCode).toBe('DISTINCT_FACTUAL_RELATIONSHIP');
    expect(comparison.dimensions.cognitiveTask).toBe('MISMATCH');
    expect(comparison.dimensions.semanticTarget).toBe('MATCH');
  });

  // 4. Same answer, uncertain relationship → POTENTIAL_OVERLAP
  it('4. classifies same answer with uncertain factual relationship as POTENTIAL_OVERLAP', () => {
    // Both answers are "باريس", but prompts use unverified literary/descriptive cues
    const itemA: RawContentItemInput = {
      prompt: 'مدينة تشتهر ببرجها الحديدي الشهير',
      answerPayload: {
        mode: ChallengeAnswerMode.MULTIPLE_CHOICE,
        options: [
          { id: '1', label: 'باريس' },
          { id: '2', label: 'روما' },
        ],
        correctOptionId: '1',
      },
      scopeKey: 'trivia',
    };

    const itemB: RawContentItemInput = {
      prompt: 'عاصمة الموضة والأناقة العالمية',
      answerPayload: {
        mode: ChallengeAnswerMode.MULTIPLE_CHOICE,
        options: [
          { id: 'a', label: 'باريس' },
          { id: 'b', label: 'ميلانو' },
        ],
        correctOptionId: 'a',
      },
      scopeKey: 'trivia',
    };

    const idA = extractContentIdentity(itemA);
    const idB = extractContentIdentity(itemB);
    const comparison = compareContentIdentities(idA, idB);

    expect(comparison.result).toBe('POTENTIAL_OVERLAP');
    expect(comparison.reasonCode).toBe('UNCERTAIN_FACTUAL_RELATIONSHIP');
    expect(comparison.dimensions.cognitiveTask).toBe('OVERLAP');
  });

  // 5. Semantically equivalent question paraphrases → DUPLICATE when proven
  it('5. classifies proven semantically equivalent question paraphrases as DUPLICATE', () => {
    const itemA: RawContentItemInput = {
      prompt: 'ما هي عاصمة اليابان؟',
      answerPayload: {
        mode: ChallengeAnswerMode.MULTIPLE_CHOICE,
        options: [
          { id: '1', label: 'طوكيو' },
          { id: '2', label: 'كيوتو' },
        ],
        correctOptionId: '1',
      },
      scopeKey: 'world-capitals',
    };

    const itemB: RawContentItemInput = {
      prompt: 'عاصمة دولة اليابان هي:',
      answerPayload: {
        mode: ChallengeAnswerMode.MULTIPLE_CHOICE,
        options: [
          { id: 'a', label: 'طوكيو' },
          { id: 'b', label: 'كيوتو' },
        ],
        correctOptionId: 'a',
      },
      scopeKey: 'world-capitals',
    };

    const idA = extractContentIdentity(itemA);
    const idB = extractContentIdentity(itemB);
    const comparison = compareContentIdentities(idA, idB);

    expect(comparison.result).toBe('DUPLICATE');
    expect(comparison.reasonCode).toBe('SAME_TASK_REWORDED_PROMPT');
    expect(comparison.dimensions.semanticTarget).toBe('MATCH');
    expect(comparison.dimensions.cognitiveTask).toBe('MATCH');
  });

  // 6. Same clues, reordered progression → DUPLICATE
  it('6. classifies same clues with reordered progression as DUPLICATE difficulty variation', () => {
    // Section 4: "Same target, same clues, different order: normally DUPLICATE when the same underlying gameplay task is established."
    const itemA: RawContentItemInput = {
      prompt: 'من هي الشخصية؟',
      answerPayload: {
        mode: ChallengeAnswerMode.ONE_CLUE,
        acceptedAnswers: ['أحمد زويل'],
      },
      mechanicPayload: {
        clues: [
          { order: 1, value: 5, text: { ar: 'وُلد في دمنهور عام 1946' } },
          {
            order: 2,
            value: 1,
            text: { ar: 'حصل على جائزة نوبل في الكيمياء عن الفيمتو ثانية' },
          },
        ],
      },
      scopeKey: 'personalities',
    };

    const itemB: RawContentItemInput = {
      prompt: 'من هي الشخصية؟',
      answerPayload: {
        mode: ChallengeAnswerMode.ONE_CLUE,
        acceptedAnswers: ['أحمد زويل'],
      },
      mechanicPayload: {
        clues: [
          {
            order: 1,
            value: 5,
            text: { ar: 'حصل على جائزة نوبل في الكيمياء عن الفيمتو ثانية' },
          },
          { order: 2, value: 1, text: { ar: 'وُلد في دمنهور عام 1946' } },
        ],
      },
      scopeKey: 'personalities',
    };

    const idA = extractContentIdentity(itemA);
    const idB = extractContentIdentity(itemB);
    const comparison = compareContentIdentities(idA, idB);

    expect(comparison.result).toBe('DUPLICATE');
    expect(comparison.reasonCode).toBe('SAME_CLUES_REORDERED_PROGRESSION');
    expect(comparison.dimensions.semanticTarget).toBe('MATCH');
    expect(comparison.dimensions.mechanicPayload).toBe('MATCH');
  });

  // 7. Same target, partially overlapping clues → POTENTIAL_OVERLAP
  it('7. classifies same target with partially overlapping clues as POTENTIAL_OVERLAP', () => {
    // Section 4: "Same target, partially overlapping clues: POTENTIAL_OVERLAP unless stronger evidence supports another outcome."
    const itemA: RawContentItemInput = {
      prompt: 'من هو الكاتب؟',
      answerPayload: {
        mode: ChallengeAnswerMode.ONE_CLUE,
        acceptedAnswers: ['نجيب محفوظ'],
      },
      mechanicPayload: {
        clues: [
          { order: 1, text: { ar: 'وُلد في الجمالية بالقاهرة' } },
          { order: 2, text: { ar: 'صاحب الثلاثية الشهيرة' } },
        ],
      },
      scopeKey: 'literature',
    };

    const itemB: RawContentItemInput = {
      prompt: 'من هو الكاتب؟',
      answerPayload: {
        mode: ChallengeAnswerMode.ONE_CLUE,
        acceptedAnswers: ['نجيب محفوظ'],
      },
      mechanicPayload: {
        clues: [
          { order: 1, text: { ar: 'صاحب الثلاثية الشهيرة' } },
          { order: 2, text: { ar: 'نال جائزة نوبل في الأدب عام 1988' } },
        ],
      },
      scopeKey: 'literature',
    };

    const idA = extractContentIdentity(itemA);
    const idB = extractContentIdentity(itemB);
    const comparison = compareContentIdentities(idA, idB);

    expect(comparison.result).toBe('POTENTIAL_OVERLAP');
    expect(comparison.reasonCode).toBe('PARTIAL_CLUE_OVERLAP');
    expect(comparison.dimensions.semanticTarget).toBe('MATCH');
    expect(comparison.dimensions.mechanicPayload).toBe('OVERLAP');
  });

  // 8. Same target, different clues without sufficient identity evidence → POTENTIAL_OVERLAP
  it('8. classifies same target with genuinely different clues as POTENTIAL_OVERLAP', () => {
    // Section 4: "Same target, genuinely different clue sets: evaluate the underlying task and mechanic semantics; do not assume either DUPLICATE or DISTINCT from clue differences alone."
    const itemA: RawContentItemInput = {
      prompt: 'من هو الكاتب؟',
      answerPayload: {
        mode: ChallengeAnswerMode.ONE_CLUE,
        acceptedAnswers: ['نجيب محفوظ'],
      },
      mechanicPayload: {
        clues: [
          { order: 1, text: { ar: 'درس الفلسفة في جامعة القاهرة' } },
          { order: 2, text: { ar: 'عمل موظفا في وزارة الأوقاف' } },
        ],
      },
      scopeKey: 'literature',
    };

    const itemB: RawContentItemInput = {
      prompt: 'من هو الكاتب؟',
      answerPayload: {
        mode: ChallengeAnswerMode.ONE_CLUE,
        acceptedAnswers: ['نجيب محفوظ'],
      },
      mechanicPayload: {
        clues: [
          { order: 1, text: { ar: 'ألف رواية خان الخليلي' } },
          { order: 2, text: { ar: 'توفي عام 2006' } },
        ],
      },
      scopeKey: 'literature',
    };

    const idA = extractContentIdentity(itemA);
    const idB = extractContentIdentity(itemB);
    const comparison = compareContentIdentities(idA, idB);

    expect(comparison.result).toBe('POTENTIAL_OVERLAP');
    expect(comparison.reasonCode).toBe('SAME_TARGET_DIFFERENT_CLUES');
    expect(comparison.dimensions.semanticTarget).toBe('MATCH');
    expect(comparison.dimensions.mechanicPayload).toBe('MISMATCH');
  });

  // 9. Different established semantic targets → DISTINCT
  it('9. classifies different established semantic targets as DISTINCT', () => {
    const itemA: RawContentItemInput = {
      prompt: 'ما هي عاصمة فرنسا؟',
      answerPayload: {
        mode: ChallengeAnswerMode.MULTIPLE_CHOICE,
        options: [
          { id: '1', label: 'باريس' },
          { id: '2', label: 'ليون' },
        ],
        correctOptionId: '1',
      },
      scopeKey: 'world-capitals',
    };

    const itemB: RawContentItemInput = {
      prompt: 'ما هي عاصمة إنجلترا؟',
      answerPayload: {
        mode: ChallengeAnswerMode.MULTIPLE_CHOICE,
        options: [
          { id: '1', label: 'لندن' },
          { id: '2', label: 'مانشستر' },
        ],
        correctOptionId: '1',
      },
      scopeKey: 'world-capitals',
    };

    const idA = extractContentIdentity(itemA);
    const idB = extractContentIdentity(itemB);
    const comparison = compareContentIdentities(idA, idB);

    expect(comparison.result).toBe('DISTINCT');
    expect(comparison.reasonCode).toBe('DISTINCT_SEMANTIC_TARGET');
  });

  // 10. Generic prompt stems with different puzzle payloads must not falsely collide
  it('10. treats identical generic prompt stems with different option sets as DISTINCT', () => {
    const itemA: RawContentItemInput = {
      prompt: 'ما العنصر الدخيل؟',
      answerPayload: {
        mode: ChallengeAnswerMode.MULTIPLE_CHOICE,
        options: [
          { id: '1', label: 'تفاح' },
          { id: '2', label: 'برتقال' },
          { id: '3', label: 'موز' },
          { id: '4', label: 'سيارة' },
        ],
        correctOptionId: '4',
      },
      scopeKey: 'wordplay-letters',
    };

    const itemB: RawContentItemInput = {
      prompt: 'ما العنصر الدخيل؟',
      answerPayload: {
        mode: ChallengeAnswerMode.MULTIPLE_CHOICE,
        options: [
          { id: '1', label: 'الرياض' },
          { id: '2', label: 'القاهرة' },
          { id: '3', label: 'لندن' },
          { id: '4', label: 'شجرة' },
        ],
        correctOptionId: '4',
      },
      scopeKey: 'wordplay-letters',
    };

    const idA = extractContentIdentity(itemA);
    const idB = extractContentIdentity(itemB);
    const comparison = compareContentIdentities(idA, idB);

    expect(comparison.result).toBe('DISTINCT');
    expect(comparison.reasonCode).toBe('DISTINCT_PUZZLE_PAYLOAD');
  });

  // 11. Conflicting answer keys for the same puzzle must not silently pass as DISTINCT
  it('11. detects conflicting answer keys on identical options as DUPLICATE with contradiction warning', () => {
    const itemA: RawContentItemInput = {
      prompt: 'ما العنصر الدخيل؟',
      answerPayload: {
        mode: ChallengeAnswerMode.MULTIPLE_CHOICE,
        options: [
          { id: '1', label: 'حديد' },
          { id: '2', label: 'نحاس' },
          { id: '3', label: 'ألمنيوم' },
          { id: '4', label: 'خشب' },
        ],
        correctOptionId: '4', // خشب
      },
      scopeKey: 'wordplay-letters',
    };

    const itemB: RawContentItemInput = {
      prompt: 'اختر الكلمة الشاذة:',
      answerPayload: {
        mode: ChallengeAnswerMode.MULTIPLE_CHOICE,
        options: [
          { id: 'a', label: 'حديد' },
          { id: 'b', label: 'نحاس' },
          { id: 'c', label: 'ألمنيوم' },
          { id: 'd', label: 'خشب' },
        ],
        correctOptionId: 'a', // حديد (contradiction!)
      },
      scopeKey: 'wordplay-letters',
    };

    const idA = extractContentIdentity(itemA);
    const idB = extractContentIdentity(itemB);
    const comparison = compareContentIdentities(idA, idB);

    expect(comparison.result).toBe('DUPLICATE');
    expect(comparison.reasonCode).toBe('SAME_PUZZLE_CONFLICTING_ANSWER');
    expect(comparison.dimensions.mechanicPayload).toBe('MATCH');
    expect(comparison.dimensions.semanticTarget).toBe('MISMATCH');
  });

  // 12. Cross-Scope equivalent content remains advisory
  it('12. flags identical content across different Scopes as POTENTIAL_OVERLAP with CROSS_SCOPE_ADVISORY', () => {
    const itemA: RawContentItemInput = {
      prompt: 'ما هي عاصمة إيطاليا؟',
      answerPayload: {
        mode: ChallengeAnswerMode.MULTIPLE_CHOICE,
        options: [
          { id: '1', label: 'روما' },
          { id: '2', label: 'ميلانو' },
        ],
        correctOptionId: '1',
      },
      scopeKey: 'geography-europe',
    };

    const itemB: RawContentItemInput = {
      prompt: 'ما هي عاصمة إيطاليا؟',
      answerPayload: {
        mode: ChallengeAnswerMode.MULTIPLE_CHOICE,
        options: [
          { id: '1', label: 'روما' },
          { id: '2', label: 'ميلانو' },
        ],
        correctOptionId: '1',
      },
      scopeKey: 'world-capitals', // Different Scope!
    };

    const idA = extractContentIdentity(itemA);
    const idB = extractContentIdentity(itemB);
    const comparison = compareContentIdentities(idA, idB);

    expect(comparison.result).toBe('POTENTIAL_OVERLAP');
    expect(comparison.reasonCode).toBe('CROSS_SCOPE_ADVISORY');
    expect(comparison.isCrossScope).toBe(true);
  });

  // 13. Existing mechanic-specific identity behavior remains intact
  it('13. preserves mechanic-specific identity for Closest, Odd Piece, La Tahriqha, and Media', () => {
    // 13a. Closest numeric estimate with same number but different task -> DISTINCT
    const numContinents: RawContentItemInput = {
      prompt: 'كم عدد قارات العالم المعترف بها؟',
      answerPayload: { mode: ChallengeAnswerMode.CLOSEST, correctValue: 7 },
      scopeKey: 'geography',
    };
    const numDays: RawContentItemInput = {
      prompt: 'كم عدد أيام الأسبوع؟',
      answerPayload: { mode: ChallengeAnswerMode.CLOSEST, correctValue: 7 },
      scopeKey: 'general-knowledge',
    };
    const compNum = compareContentIdentities(
      extractContentIdentity(numContinents),
      extractContentIdentity(numDays),
    );
    expect(compNum.result).toBe('DISTINCT');
    expect(compNum.reasonCode).toBe('DISTINCT_COGNITIVE_TASK');

    // 13b. La Tahriqha identical ingredients -> DUPLICATE
    const dishA: RawContentItemInput = {
      prompt: 'كبسة دجاج',
      answerPayload: { mode: ChallengeAnswerMode.LA_TAHRIQHA },
      mechanicPayload: {
        ingredients: [
          { label: 'أرز', correct: true },
          { label: 'دجاج', correct: true },
          { label: 'بصل', correct: true },
          { label: 'فانيليا', correct: false },
        ],
      },
      scopeKey: 'food',
    };
    const dishB: RawContentItemInput = {
      prompt: 'كبسة دجاج سعودية',
      answerPayload: { mode: ChallengeAnswerMode.LA_TAHRIQHA },
      mechanicPayload: {
        ingredients: [
          { label: 'دجاج', correct: true },
          { label: 'أرز', correct: true },
          { label: 'بصل', correct: true },
          { label: 'فانيليا', correct: false },
        ],
      },
      scopeKey: 'food',
    };
    const compDish = compareContentIdentities(
      extractContentIdentity(dishA),
      extractContentIdentity(dishB),
    );
    expect(compDish.result).toBe('DUPLICATE');

    // 13b'. La Tahriqha (owner, Gate 1, 2026-12-10): the same dish is a new
    // question only when three or more of its eight cards differ; a
    // different dish is always a different question.
    const plate = (dish: string, cards: string[]): RawContentItemInput => ({
      prompt: 'وش مكوّنات هذا الطبق؟',
      answerPayload: { mode: ChallengeAnswerMode.LA_TAHRIQHA },
      mechanicPayload: {
        dishName: { ar: dish },
        ingredients: cards.map((label, index) => ({
          label: { ar: label },
          correct: index < 5,
        })),
      },
      scopeKey: 'arab-cuisine',
    });
    const base = ['رز', 'عدس', 'معكرونة', 'حمص حب', 'صلصة طماطم', 'لحم مفروم', 'فول', 'برغل'];
    const compare = (a: RawContentItemInput, b: RawContentItemInput) =>
      compareContentIdentities(
        extractContentIdentity(a),
        extractContentIdentity(b),
      );
    const twoChanged = [...base.slice(0, 6), 'جبن', 'بيض'];
    const threeChanged = [...base.slice(0, 5), 'جبن', 'بيض', 'زيتون'];
    expect(compare(plate('كشري', base), plate('كشري', twoChanged))).toEqual(
      expect.objectContaining({
        result: 'DUPLICATE',
        reasonCode: 'SAME_DISH_FEW_CARDS_CHANGED',
      }),
    );
    expect(compare(plate('كشري', base), plate('الكشري', base)).result).toBe(
      'DUPLICATE',
    );
    expect(compare(plate('كشري', base), plate('كشري', threeChanged))).toEqual(
      expect.objectContaining({
        result: 'DISTINCT',
        reasonCode: 'DISTINCT_DISH_CARD_SET',
      }),
    );
    expect(compare(plate('كشري', base), plate('مجدرة', base)).result).toBe(
      'DISTINCT',
    );

    // 13c. Odd piece different vehicle -> DISTINCT
    const oddA: RawContentItemInput = {
      prompt: 'القطعة الدخيلة',
      answerPayload: { mode: ChallengeAnswerMode.ODD_PIECE },
      mechanicPayload: { targetVehicleIdentity: 'camry' },
      scopeKey: 'cars',
    };
    const oddB: RawContentItemInput = {
      prompt: 'القطعة الدخيلة',
      answerPayload: { mode: ChallengeAnswerMode.ODD_PIECE },
      mechanicPayload: { targetVehicleIdentity: 'accord' },
      scopeKey: 'cars',
    };
    const compOdd = compareContentIdentities(
      extractContentIdentity(oddA),
      extractContentIdentity(oddB),
    );
    expect(compOdd.result).toBe('DISTINCT');
    expect(compOdd.reasonCode).toBe('DISTINCT_SEMANTIC_TARGET');
  });

  // 13b. A missing target is not a match by itself (owner, 2026-12-05)
  describe('an item with no resolvable target', () => {
    const halfClue = (prompt: string): RawContentItemInput => ({
      prompt,
      answerPayload: { mode: ChallengeAnswerMode.MULTIPLE_CHOICE, options: [] },
      scopeKey: 'call-of-duty',
    });
    const asked = (prompt: string, answer: string): RawContentItemInput => ({
      prompt,
      answerPayload: {
        mode: ChallengeAnswerMode.MULTIPLE_CHOICE,
        options: [{ id: '1', label: answer }],
        correctOptionId: '1',
      },
      scopeKey: 'call-of-duty',
    });
    const compare = (a: RawContentItemInput, b: RawContentItemInput) =>
      compareContentIdentities(
        extractContentIdentity(a),
        extractContentIdentity(b),
      );

    it('is distinct from a question that shares neither its words nor its answer', () => {
      const result = compare(
        halfClue(
          'اجمعوا نصفي الدليل لمعرفة الخريطة الشهيرة التي نقصدها من سلسلة كول أوف ديوتي',
        ),
        asked(
          'في Modern Warfare 2 الأصلية (2009)، كم طلقة تتسع في مخزن رشاش P90 الافتراضي قبل إعادة التعبئة؟',
          '50',
        ),
      );
      expect(result.result).toBe('DISTINCT');
      expect(result.reasonCode).toBe('NO_SHARED_EVIDENCE');
    });

    it('still goes to a person when the wording is largely the same', () => {
      const result = compare(
        halfClue('اجمعوا نصفي الدليل لمعرفة الخريطة الشهيرة في سلسلة كول أوف ديوتي'),
        asked('اجمعوا الدليل لمعرفة الخريطة الشهيرة في سلسلة كول أوف ديوتي', 'نيوكتاون'),
      );
      expect(result.result).toBe('POTENTIAL_OVERLAP');
      expect(result.reasonCode).toBe('MISSING_SEMANTIC_TARGET');
    });
  });

  // 14. Missing identity evidence never defaults to DISTINCT
  it('14. never defaults missing evidence or unsupported mechanics to DISTINCT', () => {
    // Missing semantic target -> POTENTIAL_OVERLAP
    const missingTarget: RawContentItemInput = {
      prompt: 'سؤال بدون إجابة',
      answerPayload: { mode: ChallengeAnswerMode.MULTIPLE_CHOICE, options: [] },
      scopeKey: 'test',
    };
    const validTarget: RawContentItemInput = {
      prompt: 'سؤال عادي',
      answerPayload: {
        mode: ChallengeAnswerMode.MULTIPLE_CHOICE,
        options: [{ id: '1', label: 'نعم' }],
        correctOptionId: '1',
      },
      scopeKey: 'test',
    };
    const compMissing = compareContentIdentities(
      extractContentIdentity(missingTarget),
      extractContentIdentity(validTarget),
    );
    expect(compMissing.result).toBe('POTENTIAL_OVERLAP');
    expect(compMissing.reasonCode).toBe('MISSING_SEMANTIC_TARGET');

    // Unsupported subjective consensus (VOTE) -> POTENTIAL_OVERLAP
    const voteItem: RawContentItemInput = {
      prompt: 'ما رأيك؟',
      answerPayload: {
        mode: ChallengeAnswerMode.VOTE,
        consensusRule: 'MAJORITY',
      },
      scopeKey: 'survey',
    };
    const compVote = compareContentIdentities(
      extractContentIdentity(voteItem),
      extractContentIdentity(voteItem),
    );
    expect(compVote.result).toBe('INCONCLUSIVE');
    expect(compVote.reasonCode).toBe('UNSUPPORTED_MECHANIC_COMPARISON');
  });

  // 15. Symmetrical stability
  it('15. maintains symmetrical stability regardless of argument order', () => {
    const itemA: RawContentItemInput = {
      prompt: 'ما هي عاصمة إيطاليا؟',
      answerPayload: {
        mode: ChallengeAnswerMode.MULTIPLE_CHOICE,
        options: [
          { id: '1', label: 'روما' },
          { id: '2', label: 'ميلانو' },
        ],
        correctOptionId: '1',
      },
      scopeKey: 'europe',
    };

    const itemB: RawContentItemInput = {
      prompt: 'عاصمة دولة إيطاليا هي:',
      answerPayload: {
        mode: ChallengeAnswerMode.MULTIPLE_CHOICE,
        options: [
          { id: 'x', label: 'روما' },
          { id: 'y', label: 'تورينو' },
        ],
        correctOptionId: 'x',
      },
      scopeKey: 'europe',
    };

    const idA = extractContentIdentity(itemA);
    const idB = extractContentIdentity(itemB);

    const resAB = compareContentIdentities(idA, idB);
    const resBA = compareContentIdentities(idB, idA);

    expect(resAB.result).toBe(resBA.result);
    expect(resAB.reasonCode).toBe(resBA.reasonCode);
    expect(resAB.dimensions).toEqual(resBA.dimensions);
  });

  // 16. America vs United States (same capital) → POTENTIAL_OVERLAP
  it('16. treats America vs United States with same capital as POTENTIAL_OVERLAP', () => {
    const itemA: RawContentItemInput = {
      prompt: 'ما هي عاصمة أمريكا؟',
      answerPayload: {
        mode: ChallengeAnswerMode.MULTIPLE_CHOICE,
        options: [
          { id: '1', label: 'واشنطن' },
          { id: '2', label: 'نيويورك' },
        ],
        correctOptionId: '1',
      },
      scopeKey: 'world-capitals',
    };

    const itemB: RawContentItemInput = {
      prompt: 'ما هي عاصمة الولايات المتحدة؟',
      answerPayload: {
        mode: ChallengeAnswerMode.MULTIPLE_CHOICE,
        options: [
          { id: 'a', label: 'واشنطن' },
          { id: 'b', label: 'شيكاغو' },
        ],
        correctOptionId: 'a',
      },
      scopeKey: 'world-capitals',
    };

    const comp = compareContentIdentities(
      extractContentIdentity(itemA),
      extractContentIdentity(itemB),
    );

    expect(comp.result).toBe('POTENTIAL_OVERLAP');
    expect(comp.reasonCode).toBe('UNCERTAIN_FACTUAL_RELATIONSHIP');
    expect(comp.dimensions.semanticTarget).toBe('MATCH');
    expect(comp.dimensions.cognitiveTask).toBe('MISMATCH');
  });

  // 17. Telephone vs phone (same inventor) → POTENTIAL_OVERLAP
  it('17. treats telephone vs phone with same inventor as POTENTIAL_OVERLAP', () => {
    const itemA: RawContentItemInput = {
      prompt: 'من هو مخترع الهاتف؟',
      answerPayload: {
        mode: ChallengeAnswerMode.MULTIPLE_CHOICE,
        options: [
          { id: '1', label: 'جراهام بيل' },
          { id: '2', label: 'إديسون' },
        ],
        correctOptionId: '1',
      },
      scopeKey: 'inventions',
    };

    const itemB: RawContentItemInput = {
      prompt: 'من هو مخترع التليفون؟',
      answerPayload: {
        mode: ChallengeAnswerMode.MULTIPLE_CHOICE,
        options: [
          { id: 'a', label: 'جراهام بيل' },
          { id: 'b', label: 'تيسلا' },
        ],
        correctOptionId: 'a',
      },
      scopeKey: 'inventions',
    };

    const comp = compareContentIdentities(
      extractContentIdentity(itemA),
      extractContentIdentity(itemB),
    );

    expect(comp.result).toBe('POTENTIAL_OVERLAP');
    expect(comp.reasonCode).toBe('UNCERTAIN_FACTUAL_RELATIONSHIP');
    expect(comp.dimensions.semanticTarget).toBe('MATCH');
  });

  // 18. Harry Potter vs Harry Potter novel
  it('18. handles Harry Potter book/novel variants safely without false distinct', () => {
    // 18a. Strippable prefix (رواية هاري بوتر vs هاري بوتر) -> DUPLICATE
    const itemA: RawContentItemInput = {
      prompt: 'من مؤلف هاري بوتر؟',
      answerPayload: {
        mode: ChallengeAnswerMode.MULTIPLE_CHOICE,
        options: [
          { id: '1', label: 'رولينج' },
          { id: '2', label: 'تولكين' },
        ],
        correctOptionId: '1',
      },
      scopeKey: 'literature',
    };

    const itemB: RawContentItemInput = {
      prompt: 'من كاتب رواية هاري بوتر؟',
      answerPayload: {
        mode: ChallengeAnswerMode.MULTIPLE_CHOICE,
        options: [
          { id: 'a', label: 'رولينج' },
          { id: 'b', label: 'مارتن' },
        ],
        correctOptionId: 'a',
      },
      scopeKey: 'literature',
    };

    const compEquiv = compareContentIdentities(
      extractContentIdentity(itemA),
      extractContentIdentity(itemB),
    );
    expect(compEquiv.result).toBe('DUPLICATE');
    expect(compEquiv.reasonCode).toBe('SAME_FACT_DIFFERENT_DISTRACTORS');

    // 18b. Unstrippable variation (مغامرات هاري بوتر vs هاري بوتر) -> POTENTIAL_OVERLAP
    const itemC: RawContentItemInput = {
      prompt: 'من كاتب مغامرات هاري بوتر؟',
      answerPayload: {
        mode: ChallengeAnswerMode.MULTIPLE_CHOICE,
        options: [
          { id: 'x', label: 'رولينج' },
          { id: 'y', label: 'شكسبير' },
        ],
        correctOptionId: 'x',
      },
      scopeKey: 'literature',
    };

    const compUncertain = compareContentIdentities(
      extractContentIdentity(itemA),
      extractContentIdentity(itemC),
    );
    expect(compUncertain.result).toBe('POTENTIAL_OVERLAP');
    expect(compUncertain.reasonCode).toBe('UNCERTAIN_FACTUAL_RELATIONSHIP');
  });

  // 19. Same answer with differing property labels without proven task difference
  it('19. treats differing property labels without proven task difference as POTENTIAL_OVERLAP', () => {
    const itemA: RawContentItemInput = {
      prompt: 'فرنسا',
      metadata: { subject: 'فرنسا' },
      answerPayload: {
        mode: ChallengeAnswerMode.MULTIPLE_CHOICE,
        options: [
          { id: '1', label: 'باريس' },
          { id: '2', label: 'ليون' },
        ],
        correctOptionId: '1',
      },
      scopeKey: 'geo',
    };

    const itemB: RawContentItemInput = {
      prompt: 'ما هي عاصمة فرنسا؟',
      answerPayload: {
        mode: ChallengeAnswerMode.MULTIPLE_CHOICE,
        options: [
          { id: 'a', label: 'باريس' },
          { id: 'b', label: 'مارسيليا' },
        ],
        correctOptionId: 'a',
      },
      scopeKey: 'geo',
    };

    const comp = compareContentIdentities(
      extractContentIdentity(itemA),
      extractContentIdentity(itemB),
    );

    expect(comp.result).toBe('POTENTIAL_OVERLAP');
    expect(comp.reasonCode).toBe('UNCERTAIN_FACTUAL_RELATIONSHIP');
  });

  // 20. Feminine location verbs (تقع / توجد)
  it('20. correctly extracts feminine location verbs and identifies duplicates', () => {
    const itemA: RawContentItemInput = {
      prompt: 'أين تقع الكعبة المشرفة؟',
      answerPayload: {
        mode: ChallengeAnswerMode.MULTIPLE_CHOICE,
        options: [
          { id: '1', label: 'مكة المكرمة' },
          { id: '2', label: 'المدينة المنورة' },
        ],
        correctOptionId: '1',
      },
      scopeKey: 'islamic-landmarks',
    };

    const itemB: RawContentItemInput = {
      prompt: 'في أي مدينة توجد الكعبة المشرفة؟',
      answerPayload: {
        mode: ChallengeAnswerMode.MULTIPLE_CHOICE,
        options: [
          { id: 'a', label: 'مكة المكرمة' },
          { id: 'b', label: 'جدة' },
        ],
        correctOptionId: 'a',
      },
      scopeKey: 'islamic-landmarks',
    };

    const comp = compareContentIdentities(
      extractContentIdentity(itemA),
      extractContentIdentity(itemB),
    );

    expect(comp.result).toBe('DUPLICATE');
    expect(comp.reasonCode).toBe('SAME_FACT_DIFFERENT_DISTRACTORS');
  });

  // 21. Fronted constructions and unsupported colloquial phrasing
  it('21. supports fronted location structures and keeps colloquial slang uncertain', () => {
    // 21a. Fronted pattern: "برج إيفل أين يقع؟" -> extracts location & subject
    const itemFronted: RawContentItemInput = {
      prompt: 'برج إيفل أين يقع؟',
      answerPayload: {
        mode: ChallengeAnswerMode.MULTIPLE_CHOICE,
        options: [
          { id: '1', label: 'باريس' },
          { id: '2', label: 'روما' },
        ],
        correctOptionId: '1',
      },
      scopeKey: 'landmarks',
    };

    const itemStandard: RawContentItemInput = {
      prompt: 'أين يقع برج إيفل؟',
      answerPayload: {
        mode: ChallengeAnswerMode.MULTIPLE_CHOICE,
        options: [
          { id: 'a', label: 'باريس' },
          { id: 'b', label: 'لندن' },
        ],
        correctOptionId: 'a',
      },
      scopeKey: 'landmarks',
    };

    const compFronted = compareContentIdentities(
      extractContentIdentity(itemFronted),
      extractContentIdentity(itemStandard),
    );
    expect(compFronted.result).toBe('DUPLICATE');
    expect(compFronted.reasonCode).toBe('SAME_FACT_DIFFERENT_DISTRACTORS');

    // 21b. Unsupported colloquial phrasing -> POTENTIAL_OVERLAP
    const itemColloquial: RawContentItemInput = {
      prompt: 'برج إيفل ده مكانه فين بالظبط يا شباب؟',
      answerPayload: {
        mode: ChallengeAnswerMode.MULTIPLE_CHOICE,
        options: [
          { id: '1', label: 'باريس' },
          { id: '2', label: 'برلين' },
        ],
        correctOptionId: '1',
      },
      scopeKey: 'landmarks',
    };

    const compColloquial = compareContentIdentities(
      extractContentIdentity(itemColloquial),
      extractContentIdentity(itemStandard),
    );
    expect(compColloquial.result).toBe('POTENTIAL_OVERLAP');
    expect(compColloquial.reasonCode).toBe('UNCERTAIN_FACTUAL_RELATIONSHIP');
  });

  // 22. Cross-Scope conflicting answer keys must be POTENTIAL_OVERLAP with advisory
  it('22. flags cross-Scope conflicting answer keys as POTENTIAL_OVERLAP with advisory', () => {
    const itemA: RawContentItemInput = {
      prompt: 'ما هي عاصمة فرنسا؟',
      answerPayload: {
        mode: ChallengeAnswerMode.MULTIPLE_CHOICE,
        options: [
          { id: '1', label: 'باريس' },
          { id: '2', label: 'ليون' },
        ],
        correctOptionId: '1',
      },
      scopeKey: 'scope-a',
    };

    const itemB: RawContentItemInput = {
      prompt: 'ما هي عاصمة فرنسا؟',
      answerPayload: {
        mode: ChallengeAnswerMode.MULTIPLE_CHOICE,
        options: [
          { id: '1', label: 'باريس' },
          { id: '2', label: 'ليون' },
        ],
        correctOptionId: '2',
      },
      scopeKey: 'scope-b', // Different Scope!
    };

    const comp = compareContentIdentities(
      extractContentIdentity(itemA),
      extractContentIdentity(itemB),
    );

    expect(comp.result).toBe('POTENTIAL_OVERLAP');
    expect(comp.reasonCode).toBe('CROSS_SCOPE_ADVISORY');
    expect(comp.explanation).toContain('conflicting answer key');
    expect(comp.isCrossScope).toBe(true);
  });

  // 23. Same answer with different cognitive tasks and accurate independent dimensions
  it('23. preserves accurate independent dimensions when same answer has distinct cognitive tasks', () => {
    const itemLocation: RawContentItemInput = {
      prompt: 'في أي مدينة يقع متحف اللوفر؟',
      answerPayload: {
        mode: ChallengeAnswerMode.MULTIPLE_CHOICE,
        options: [
          { id: '1', label: 'باريس' },
          { id: '2', label: 'مارسيليا' },
        ],
        correctOptionId: '1',
      },
      scopeKey: 'general-knowledge',
    };

    const itemCapital: RawContentItemInput = {
      prompt: 'ما هي عاصمة فرنسا؟',
      answerPayload: {
        mode: ChallengeAnswerMode.MULTIPLE_CHOICE,
        options: [
          { id: 'a', label: 'باريس' },
          { id: 'b', label: 'ليون' },
        ],
        correctOptionId: 'a',
      },
      scopeKey: 'general-knowledge',
    };

    const comp = compareContentIdentities(
      extractContentIdentity(itemLocation),
      extractContentIdentity(itemCapital),
    );

    expect(comp.result).toBe('DISTINCT');
    expect(comp.reasonCode).toBe('DISTINCT_FACTUAL_RELATIONSHIP');
    expect(comp.dimensions.semanticTarget).toBe('MATCH');
    expect(comp.dimensions.cognitiveTask).toBe('MISMATCH');
  });
});

/**
 * Staging job 6b12d060… flagged 20 sourced «مين أقرب» prices as overlapping
 * one another: one template wording, twenty different records. For these
 * items the identity is the dataset record, not the wording.
 */
describe('ContentIdentityPolicy: sourced-number items are their record', () => {
  const sourced = (
    subject: string,
    value: number,
    prompt = 'كم سعر هذي السيارة في متجر اللعبة؟',
  ): RawContentItemInput => ({
    prompt: `${prompt} (${subject})`,
    familyKey: 'gameplay-numbers',
    scopeKey: 'gta',
    answerPayload: { mode: ChallengeAnswerMode.CLOSEST, correctValue: value },
    metadata: {
      entityId: `composed:numbers:gta:gta-online:store_price:${subject.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    },
  } as RawContentItemInput);
  const compare = (a: RawContentItemInput, b: RawContentItemInput) =>
    compareContentIdentities(extractContentIdentity(a), extractContentIdentity(b));

  it('different records under one template are distinct, with nothing to acknowledge', () => {
    const result = compare(sourced('Coquette', 138_000), sourced('Massacro', 275_000));
    expect(result.result).toBe('DISTINCT');
    expect(result.reasonCode).toBe('DISTINCT_SOURCED_RECORD');
    // Same value, different vehicle is still a different question.
    expect(compare(sourced('Coquette', 138_000), sourced('Banshee', 138_000)).result).toBe('DISTINCT');
  });

  it('the same record, reworded, is a duplicate', () => {
    const result = compare(
      sourced('Coquette', 138_000),
      sourced('Coquette', 138_000, 'بكم تشتري هالسيارة من Legendary Motorsport؟'),
    );
    expect(result.result).toBe('DUPLICATE');
    expect(result.reasonCode).toBe('SAME_SOURCED_RECORD');
  });

  it('an older model-written item about another vehicle is distinct; one naming the same vehicle is not', () => {
    const old = (prompt: string): RawContentItemInput => ({
      prompt,
      familyKey: 'gameplay-numbers',
      scopeKey: 'gta',
      answerPayload: { mode: ChallengeAnswerMode.CLOSEST, correctValue: 138_000 },
    } as RawContentItemInput);
    const other = compare(sourced('Coquette', 138_000), old('كم سعر Banshee في GTA Online؟'));
    expect(other.result).toBe('DISTINCT');
    expect(other.reasonCode).toBe('DISTINCT_SOURCED_RECORD');
    // Naming the same vehicle hands it back to the ordinary comparison.
    const same = compare(
      sourced('Coquette', 138_000),
      old('كم سعر هذي السيارة في متجر اللعبة؟ (Coquette)'),
    );
    expect(same.reasonCode).not.toBe('DISTINCT_SOURCED_RECORD');
    expect(same.result).toBe('DUPLICATE');
  });
});

/**
 * Production job 6b157787… (2026-12-06): five FC «هالبطاقة لمين؟» cards held
 * as possible repeats of three published «اجمعوا نصفي الدليل» game-mode
 * questions. A two-word prompt over a picture cannot be read for overlap;
 * the card is the question.
 */
describe('ContentIdentityPolicy: an FC card question is its card', () => {
  const card = (cardId: string, player: string): RawContentItemInput =>
    ({
      prompt: 'هالبطاقة لمين؟',
      familyKey: 'masked-player-card',
      scopeKey: 'fifa',
      answerPayload: {
        mode: ChallengeAnswerMode.MULTIPLE_CHOICE,
        options: [
          { id: 'a', label: player },
          { id: 'b', label: 'Kane' },
        ],
        correctOptionId: 'a',
      },
      metadata: { entityId: `composed:fc:card-profile:${cardId}` },
    }) as RawContentItemInput;
  const halfClue = (prompt: string, answer?: string): RawContentItemInput =>
    ({
      prompt,
      scopeKey: 'fifa',
      answerPayload: answer
        ? {
            mode: ChallengeAnswerMode.MULTIPLE_CHOICE,
            options: [{ id: '1', label: answer }],
            correctOptionId: '1',
          }
        : { mode: ChallengeAnswerMode.MULTIPLE_CHOICE, options: [] },
    }) as RawContentItemInput;
  const compare = (a: RawContentItemInput, b: RawContentItemInput) =>
    compareContentIdentities(extractContentIdentity(a), extractContentIdentity(b));

  it('is distinct from a question with no resolvable target that shares no answer', () => {
    const result = compare(
      card('fc27:227203', 'Putellas'),
      halfClue('اجمعوا نصفَي الدليل لتخمين الوضعية المقصودة في لعبة فيفا'),
    );
    expect(result.result).toBe('DISTINCT');
    expect(result.reasonCode).toBe('DISTINCT_FC_CARD');
    expect(
      compare(halfClue('شاركوا نصفَي الدليل معًا', 'فولتا'), card('fc27:1', 'McTominay'))
        .reasonCode,
    ).toBe('DISTINCT_FC_CARD');
  });

  it('two different cards are distinct; the same card twice is a duplicate', () => {
    expect(compare(card('fc27:1', 'Kimmich'), card('fc27:2', 'Saliba')).result).toBe('DISTINCT');
    const same = compare(card('fc27:1', 'Kimmich'), card('fc27:1', 'Kimmich'));
    expect(same.result).toBe('DUPLICATE');
    expect(same.reasonCode).toBe('SAME_FC_CARD_QUESTION');
  });

  it('the same player on another card or question still goes to the ordinary checks', () => {
    const twoCards = compare(card('fc27:1', 'Olise'), card('fc27:2', 'Olise'));
    // Handed on: the drawing rule below decides two cards (DISTINCT_COMPOSED_DRAWING).
    expect(twoCards.reasonCode).not.toBe('DISTINCT_FC_CARD');
    expect(
      compare(card('fc27:1', 'Olise'), halfClue('مين لاعب بايرن الفرنسي؟', 'Olise')).reasonCode,
    ).not.toBe('DISTINCT_FC_CARD');
  });
});

describe('ContentIdentityPolicy: a question the engine drew is its drawing', () => {
  const drawn = (
    drawing: string,
    correctValue: number,
    prompt = 'في الصف حرف واحد مختلف عن الباقي. وين مكانه؟',
    scopeKey = 'wordplay-letters',
  ) =>
    extractContentIdentity({
      prompt,
      familyKey: 'odd-letter-spot',
      scopeKey,
      answerPayload: { mode: ChallengeAnswerMode.CLOSEST, correctValue },
      metadata: { entityId: `composed:odd-letter-spot:${drawing}` },
    } as RawContentItemInput);

  it('is the same question when its place is stored under another number', () => {
    // One letter, counted from the right in cells and from the left in halves.
    const same = compareContentIdentities(drawn('9c1f', 16), drawn('9c1f', 3));
    expect(same.result).toBe('DUPLICATE');
    expect(same.reasonCode).toBe('SAME_COMPOSED_DRAWING');
  });

  it('is only worth a word when the drawing is in another Scope', () => {
    const elsewhere = drawn('9c1f', 3, undefined, 'visual-observation');
    for (const place of [3, 16]) {
      const match = compareContentIdentities(drawn('9c1f', place), elsewhere);
      expect(match.result).toBe('POTENTIAL_OVERLAP');
      expect(match.reasonCode).toBe('CROSS_SCOPE_ADVISORY');
    }
  });

  it('is another question over another drawing, or with other words', () => {
    expect(
      compareContentIdentities(drawn('9c1f', 16), drawn('07ab', 16)).reasonCode,
    ).toBe('DISTINCT_COMPOSED_DRAWING');
    expect(
      compareContentIdentities(
        drawn('9c1f', 16),
        drawn('9c1f', 18, 'كم حرف في الصف؟'),
      ).result,
    ).toBe('DISTINCT');
  });
});

describe('Odd Piece V2 shared neutral prompt deduplication', () => {
  const sharedPrompt = 'في هالصورة قطعة دخيلة من سيارة ثانية، حدّدها.';
  const oddPiece = (
    targetVehicleIdentity: string,
    intruderVehicleIdentity: string,
    intruderPartIdentity: string,
    prompt = sharedPrompt,
  ): RawContentItemInput => ({
    prompt,
    scopeKey: 'cars',
    answerPayload: { mode: ChallengeAnswerMode.ODD_PIECE },
    mechanicPayload: {
      variant: 'odd-piece',
      version: 2,
      targetVehicleIdentity,
      intruderVehicleIdentity,
      intruderPartIdentity,
    },
  });

  const compare = (a: RawContentItemInput, b: RawContentItemInput) =>
    compareContentIdentities(
      extractContentIdentity(a),
      extractContentIdentity(b),
    );

  it('marks two items with the same fixed prompt and different host vehicles as DISTINCT', () => {
    const res = compare(
      oddPiece('ford-mustang-s550', 'tesla-model-3', 'center-screen'),
      oddPiece('porsche-911-992', 'tesla-model-3', 'center-screen'),
    );
    expect(res.result).toBe('DISTINCT');
    expect(res.reasonCode).toBe('DISTINCT_SEMANTIC_TARGET');
  });

  it('marks two items with the same fixed prompt and same host vehicle but different intruder/part as DISTINCT', () => {
    const diffPart = compare(
      oddPiece('ford-mustang-s550', 'tesla-model-3', 'center-screen'),
      oddPiece('ford-mustang-s550', 'porsche-911-992', 'steering-wheel'),
    );
    expect(diffPart.result).toBe('DISTINCT');
    expect(diffPart.reasonCode).toBe('DISTINCT_PUZZLE_PAYLOAD');
  });

  it('marks two items with identical host + intruder + part as DUPLICATE even if fixed prompts differ', () => {
    const dup = compare(
      oddPiece(
        'ford-mustang-s550',
        'tesla-model-3',
        'center-screen',
        'في هالصورة قطعة دخيلة من سيارة ثانية، حدّدها.',
      ),
      oddPiece(
        'ford-mustang-s550',
        'tesla-model-3',
        'center-screen',
        'فيه قطعة في الصورة ما تنتمي لهالسيارة، حدّدها.',
      ),
    );
    expect(dup.result).toBe('DUPLICATE');
  });
});

/**
 * Owner, animals/wild, 2026-12-11: a close-up and a full photo of the same
 * animal are two bomb questions. Only items whose family declared a
 * presentation in the catalog carry one (the engine writes it), and only
 * those of one Scope with different presentations are held distinct.
 */
describe('declared subject presentations (animals/wild)', () => {
  const picture = (
    url: string,
    acceptedAnswers: string[],
    over: Partial<RawContentItemInput> & { presentation?: string } = {},
  ): RawContentItemInput => {
    const { presentation, ...rest } = over;
    return {
      scopeKey: 'wild',
      worldKey: 'animals',
      prompt: 'وش هذا الحيوان؟',
      answerPayload: { mode: ChallengeAnswerMode.MATCH, acceptedAnswers },
      media: { type: 'image', assets: [{ url, subject: url }] },
      ...(presentation
        ? { mechanicPayload: { subjectPresentation: presentation } }
        : {}),
      ...rest,
    };
  };
  const compare = (a: RawContentItemInput, b: RawContentItemInput) =>
    compareContentIdentities(
      extractContentIdentity(a),
      extractContentIdentity(b),
    );

  it('reads the presentation into the payload identity, and only when there is one', () => {
    expect(
      extractContentIdentity(
        picture('a.jpg', ['الأسد'], { presentation: 'close-up' }),
      ).mechanicPayload.subjectPresentation,
    ).toBe('close-up');
    expect(
      extractContentIdentity(picture('a.jpg', ['الأسد'])).mechanicPayload,
    ).not.toHaveProperty('subjectPresentation');
  });

  it('holds a close-up and a full photo of the same animal to be two questions', () => {
    const result = compare(
      picture('lion-eye.jpg', ['الأسد', 'Lion'], { presentation: 'close-up' }),
      picture('lion-whole.jpg', ['الأسد', 'أسد', 'Lion'], {
        presentation: 'full-photo',
      }),
    );
    expect(result.result).toBe('DISTINCT');
    expect(result.reasonCode).toBe('DISTINCT_SUBJECT_PRESENTATION');
  });

  it('still calls two pictures of one animal in the same presentation a repeat', () => {
    const result = compare(
      picture('lion-eye.jpg', ['الأسد'], { presentation: 'close-up' }),
      picture('lion-mane.jpg', ['الأسد'], { presentation: 'close-up' }),
    );
    expect(result.result).toBe('DUPLICATE');
  });

  it('does not let one declared presentation free an item with none', () => {
    const result = compare(
      picture('lion-eye.jpg', ['الأسد'], { presentation: 'close-up' }),
      picture('lion-whole.jpg', ['الأسد']),
    );
    expect(result.reasonCode).not.toBe('DISTINCT_SUBJECT_PRESENTATION');
    expect(result.result).toBe('DUPLICATE');
  });

  it('decides nothing across Scopes, or without a Scope', () => {
    const across = compare(
      picture('lion-eye.jpg', ['الأسد'], { presentation: 'close-up' }),
      picture('lion-whole.jpg', ['الأسد'], {
        presentation: 'full-photo',
        scopeKey: 'jungle',
      }),
    );
    expect(across.reasonCode).not.toBe('DISTINCT_SUBJECT_PRESENTATION');
    const unscoped = compare(
      picture('lion-eye.jpg', ['الأسد'], {
        presentation: 'close-up',
        scopeKey: undefined,
      }),
      picture('lion-whole.jpg', ['الأسد'], {
        presentation: 'full-photo',
        scopeKey: undefined,
      }),
    );
    expect(unscoped.result).toBe('DUPLICATE');
  });

  it('leaves two undeclared pictures with one answer exactly as before', () => {
    // Every other World: the same answer under the same question is a repeat.
    const result = compare(
      picture('wenger-1.jpg', ['فينغر'], {
        scopeKey: 'premier-league',
        worldKey: 'football',
        prompt: 'من هذا المدرب؟',
      }),
      picture('wenger-2.jpg', ['فينغر'], {
        scopeKey: 'premier-league',
        worldKey: 'football',
        prompt: 'من هذا المدرب؟',
      }),
    );
    expect(result.result).toBe('DUPLICATE');
  });
});

describe('owner-picked Bomb pictures (bomb-pictures.json)', () => {
  // Prod job 6b2471897481bd04a989fe28 (2026-12-18): two different RE6 HUD
  // shots, both answered «Resident Evil 6», were dropped as DUPLICATE_IN_BATCH.
  const shot = (key: string, metadata: Record<string, unknown> = {}) =>
    extractContentIdentity({
      scopeKey: 'resident-evil',
      worldKey: 'video-games',
      prompt: 'هذي الواجهة من أي جزء؟',
      answerPayload: {
        mode: ChallengeAnswerMode.MATCH,
        acceptedAnswers: ['Resident Evil 6', 'ريزدنت إيفل 6', 'RE6', '6'],
      },
      media: {
        type: 'image',
        assets: [{ url: `https://cdn.example/${key}.jpg` }],
      },
      metadata: {
        entityId: `bomb-picture:video-games:resident-evil:${key}`,
        ...metadata,
      },
    } as RawContentItemInput);

  it('holds two different owner pictures with one answer to be two questions', () => {
    const a = shot('hud-re6-1');
    const b = shot('hud-re6-2');
    const compared = compareContentIdentities(a, b);
    expect(compared.result).toBe('DISTINCT');
    expect(compared.reasonCode).toBe('DISTINCT_OWNER_PICTURE');
    expect(applyDuplicateRule('bomb', a, b, compared).result).toBe('DISTINCT');
  });

  it('still calls the same owner picture twice a repeat', () => {
    const a = shot('hud-re6-1');
    const compared = compareContentIdentities(a, shot('hud-re6-1'));
    expect(applyDuplicateRule('bomb', a, a, compared).result).toBe('DUPLICATE');
  });

  it('frees nothing when only one item is an owner picture', () => {
    const a = shot('hud-re6-1');
    const b = shot('x', { entityId: undefined });
    const compared = compareContentIdentities(a, b);
    expect(compared.reasonCode).not.toBe('DISTINCT_OWNER_PICTURE');
    expect(applyDuplicateRule('bomb', a, b, compared).result).toBe('DUPLICATE');
  });
});

describe('مين أقرب questions of one family with one number', () => {
  // Production, 2026-12-22: 11 approved Movies questions were refused as
  // duplicates of a published one because both came from the Scope's
  // «أرقام من الشاشة» family and both answers were the same number.
  const banks = {
    'dp-numbers': 'disney-pixar',
    'fan-numbers': 'fantasy',
    'mix-numbers': 'movies-mix',
    'hero-numbers': 'superheroes',
  } as const;
  type Bank = keyof typeof banks;
  type Row = { key: string; prompt: string; value: number };
  const rowsOf = (bank: Bank): Row[] =>
    (
      JSON.parse(
        readFileSync(
          join(
            __dirname,
            '../../../../../content-sources/movies',
            banks[bank],
            `${bank}.json`,
          ),
          'utf8',
        ),
      ) as { rows: Row[] }
    ).rows;
  // The production case in its own words. The owner's note of 2026-12-26 took
  // six of these rows out of the banks and shortened the other two.
  const asPublished: Array<Row & { bank: Bank }> = [
    {
      bank: 'dp-numbers',
      key: 'dp-d-helium',
      prompt: 'في Up («فوق»)، كم يوم قال كارل إن الهيليوم بيصمد؟',
      value: 3,
    },
    {
      bank: 'dp-numbers',
      key: 'dp-y-supers',
      prompt:
        'في The Incredibles («الخارقون»)، كم سنة مرّت بين منع الأبطال وشغل بوب بالتأمين؟',
      value: 15,
    },
    {
      bank: 'dp-numbers',
      key: 'dp-d-final',
      prompt:
        'في «سيارات» (Cars)، كم يوم بين سباق التعادل والسباق الفاصل بكاليفورنيا؟',
      value: 7,
    },
    {
      bank: 'dp-numbers',
      key: 'dp-h-bob',
      prompt:
        'في Incredibles 2 («الخارقون 2»)، كم ساعة نام بوب بعد ما ترك الرضيع عند إيدنا المصممة؟',
      value: 17,
    },
    {
      bank: 'dp-numbers',
      key: 'dp-y-andy',
      prompt: 'في «حكاية لعبة 3» (Toy Story 3)، كم عمر آندي وهو يجهز للجامعة؟',
      value: 17,
    },
    {
      bank: 'fan-numbers',
      key: 'car-witnesses',
      prompt:
        'كم واحد من الناس العاديين شاف السيارة الطايرة في «هاري بوتر 2» (Chamber of Secrets) حسب كلام سنيب؟',
      value: 7,
    },
    {
      bank: 'fan-numbers',
      key: 'jones-deadline',
      prompt:
        "في «قراصنة الكاريبي 2» (Dead Man's Chest)، كم يوم عطى ديفي جونز جاك يجمع له 100 روح؟",
      value: 3,
    },
    {
      bank: 'fan-numbers',
      key: 'jack-island',
      prompt:
        'كم يوم قعد جاك فعلاً على الجزيرة المهجورة أول مرة حسب اعترافه في «قراصنة الكاريبي 1» (The Curse of the Black Pearl)؟',
      value: 3,
    },
  ];
  const row = (bank: Bank, key: string): Row => {
    const found =
      asPublished.find((entry) => entry.bank === bank && entry.key === key) ??
      rowsOf(bank).find((entry) => entry.key === key);
    if (!found) throw new Error(`no ${key} in ${bank}`);
    return found;
  };
  const item = (
    familyKey: string,
    prompt: string,
    value: number,
    key?: string,
  ) =>
    extractContentIdentity({
      scopeKey: 'one-scope',
      worldKey: 'movies',
      prompt: { ar: prompt },
      answerPayload: {
        mode: ChallengeAnswerMode.CLOSEST,
        correctValue: value,
      },
      metadata: {
        familyKey,
        ...(key ? { entityId: familyBankEntityId(familyKey, key) } : {}),
      },
    });
  const verdict = (a: ReturnType<typeof item>, b: ReturnType<typeof item>) => {
    const forward = applyDuplicateRule(
      'closest',
      a,
      b,
      compareContentIdentities(a, b),
    ).result;
    const backward = applyDuplicateRule(
      'closest',
      b,
      a,
      compareContentIdentities(b, a),
    ).result;
    expect(backward).toBe(forward);
    return forward;
  };

  const pairs: Array<[Bank, string, string]> = [
    ['dp-numbers', 'dp-d-ariel', 'dp-d-helium'],
    ['dp-numbers', 'dp-y-supers', 'dp-m-pups'],
    ['dp-numbers', 'dp-m-king', 'dp-d-final'],
    ['dp-numbers', 'dp-h-bob', 'dp-y-andy'],
    ['fan-numbers', 'lost-lords', 'car-witnesses'],
    ['fan-numbers', 'jones-deadline', 'jack-island'],
    ['fan-numbers', 'narnia-winter', 'jones-service'],
    ['mix-numbers', 'mix-home-people', 'mix-gump-sodas'],
    [
      'hero-numbers',
      'strange-grand-canyon-hours',
      'deadpool-bullets-on-bridge',
    ],
    ['hero-numbers', 'peter-b-years-as-spider-man', 'rocket-prison-escapes'],
    ['hero-numbers', 'superman-years-on-earth', 'loki-falling-minutes'],
  ];

  describe.each(pairs)('%s: %s and %s', (bank, left, right) => {
    const a = row(bank, left);
    const b = row(bank, right);

    it('share their number', () => expect(a.value).toBe(b.value));

    it('are two questions by their bank entries', () => {
      expect(
        verdict(
          item(bank, a.prompt, a.value, a.key),
          item(bank, b.prompt, b.value, b.key),
        ),
      ).toBe('DISTINCT');
    });

    it('are two questions by their wording when an entry is not named', () => {
      expect(
        verdict(item(bank, a.prompt, a.value), item(bank, b.prompt, b.value)),
      ).toBe('DISTINCT');
      expect(
        verdict(
          item(bank, a.prompt, a.value, a.key),
          item(bank, b.prompt, b.value),
        ),
      ).toBe('DISTINCT');
    });
  });

  it.each(Object.keys(banks) as Bank[])(
    'reads no two entries of today’s %s as one question',
    (bank) => {
      const rows = rowsOf(bank);
      const repeats = rows.flatMap((a, index) =>
        rows
          .slice(index + 1)
          .filter(
            (b) =>
              verdict(
                item(bank, a.prompt, a.value, a.key),
                item(bank, b.prompt, b.value, b.key),
              ) === 'DUPLICATE',
          )
          .map((b) => `${a.key} + ${b.key}`),
      );
      expect(rows.length).toBeGreaterThan(10);
      expect(repeats).toEqual([]);
    },
  );

  it('tells two entries apart even when one template words them both', () => {
    expect(
      verdict(
        item('fame', 'كم كان تقييم ديبالا أول ما نزلت FIFA 15؟', 70, 'dybala'),
        item('fame', 'كم كان تقييم غنابري أول ما نزلت FIFA 15؟', 70, 'gnabry'),
      ),
    ).toBe('DISTINCT');
  });

  const king = row('dp-numbers', 'dp-m-king');
  const kingReworded = 'كم بطولة فاز فيها الملك قبل ما يعتزل في فيلم «كارز»؟';

  it('keeps the same bank entry a repeat, however it is worded', () => {
    const drawn = item('dp-numbers', king.prompt, king.value, king.key);
    expect(verdict(drawn, drawn)).toBe('DUPLICATE');
    expect(
      verdict(
        drawn,
        item('dp-numbers', 'الملك بطل كم مرة؟', king.value, king.key),
      ),
    ).toBe('DUPLICATE');
  });

  it('keeps the same words a repeat, whatever the entries say', () => {
    for (const [left, right] of [
      [undefined, undefined],
      [king.key, undefined],
      [king.key, 'another-key'],
    ])
      expect(
        verdict(
          item('dp-numbers', king.prompt, king.value, left),
          item('dp-numbers', king.prompt, king.value, right),
        ),
      ).toBe('DUPLICATE');
  });

  it('keeps one fact in other words a repeat when an entry is not named', () => {
    for (const key of [undefined, king.key])
      expect(
        verdict(
          item('dp-numbers', king.prompt, king.value, key),
          item('dp-numbers', kingReworded, king.value),
        ),
      ).toBe('DUPLICATE');
    const helium = row('dp-numbers', 'dp-d-helium');
    expect(
      verdict(
        item('dp-numbers', helium.prompt, helium.value),
        item(
          'dp-numbers',
          'كارل قال الهيليوم يصمد كم يوم في فيلم «فوق»؟',
          helium.value,
        ),
      ),
    ).toBe('DUPLICATE');
  });

  it('frees no other challenge by its bank entries', () => {
    const recall = (key: string) =>
      extractContentIdentity({
        scopeKey: 'one-scope',
        prompt: { ar: 'مين هذا؟' },
        answerPayload: {
          mode: ChallengeAnswerMode.MATCH,
          acceptedAnswers: ['الملك'],
        },
        metadata: {
          familyKey: 'faces',
          entityId: familyBankEntityId('faces', key),
        },
      });
    const a = recall('one');
    const b = recall('two');
    expect(
      applyDuplicateRule('bomb', a, b, compareContentIdentities(a, b)).result,
    ).toBe('DUPLICATE');
  });
});

describe('أفضل 5: the ranking is the question, not the names on the card', () => {
  const FIVE = ['الهلال', 'النصر', 'الاتحاد', 'الأهلي', 'الشباب'];
  const card = (
    title: string,
    over: { names?: string[]; entityId?: string } = {},
  ): RawContentItemInput => ({
    scopeKey: 'saudi-league',
    // Older items ask something else here. Players read the title.
    prompt: 'أيٌّ من هذه الأندية يقع ضمن المراكز الأولى؟',
    answerPayload: { mode: ChallengeAnswerMode.TOP_5 },
    mechanicPayload: {
      variant: 'keep-or-give',
      title,
      entries: [
        ...(over.names ?? FIVE),
        'ضمك',
        'أبها',
        'الحزم',
        'الرائد',
        'الفتح',
      ].map((label, index) => ({
        id: `e${index}`,
        label,
        rank: index < 5 ? index + 1 : null,
      })),
    },
    ...(over.entityId ? { metadata: { entityId: over.entityId } } : {}),
  });
  const verdict = (a: RawContentItemInput, b: RawContentItemInput) => {
    const left = extractContentIdentity(a);
    const right = extractContentIdentity(b);
    const read = (x: typeof left, y: typeof left) =>
      applyDuplicateRule('top-5', x, y, compareContentIdentities(x, y)).result;
    expect(read(left, right)).toBe(read(right, left));
    return read(left, right);
  };
  const answer = (item: RawContentItemInput) =>
    extractContentIdentity(item).semanticTarget.normalizedValue;
  const POINTS = 'أفضل 5 أندية في تاريخ دوري المحترفين السعودي (مجموع النقاط)';

  it('reads the five names from `label`, where every card keeps them', () => {
    expect(answer(card(POINTS))).toBe('هلال > نصر > اتحاد > اهلي > شباب');
    // A card nobody can read has no answer, not four separators.
    expect(answer(card(POINTS, { names: ['', '', '', '', ''] }))).toBe('');
  });

  it('lets the same five answer another measure or another season', () => {
    expect(
      verdict(
        card(POINTS),
        card('أفضل 5 أندية في تاريخ دوري المحترفين السعودي (عدد الانتصارات)'),
      ),
    ).toBe('DISTINCT');
    expect(
      verdict(
        card('أكثر ٥ أندية تسجيلًا للأهداف في الدوري السعودي موسم ٢٠١٧/١٨'),
        card('أكثر ٥ أندية تسجيلًا للأهداف في الدوري السعودي موسم ٢٠١٨/١٩'),
      ),
    ).toBe('DISTINCT');
  });

  it('calls the same ranking a repeat, whatever the digits or the order now', () => {
    expect(
      verdict(
        card('أكثر ٥ أندية تسجيلًا للأهداف في الدوري السعودي موسم ٢٠١٨/١٩'),
        card('أكثر 5 أندية تسجيلًا للأهداف في الدوري السعودي موسم 2018/19', {
          names: ['الهلال', 'النصر', 'الاتحاد', 'الشباب', 'الأهلي'],
        }),
      ),
    ).toBe('DUPLICATE');
  });

  it('knows an engine table by its key, not by the day it was read', () => {
    const table = (key: string, title: string, day = '2026-11-30') =>
      card(title, { entityId: `composed:top5:${key}:${day}` });
    const GOALS = 'أكثر ٥ أندية تسجيلًا للأهداف في الدوري السعودي موسم ٢٠١٨/١٩';
    expect(
      verdict(
        table('saudi-2018-19-gf', GOALS),
        // The engine's wording of a table may change; its question does not.
        table('saudi-2018-19-gf', 'الأندية الأكثر تهديفًا', '2027-05-01'),
      ),
    ).toBe('DUPLICATE');
    expect(
      verdict(
        table('saudi-2018-19-gf', GOALS),
        table(
          'saudi-2017-18-gf',
          'أكثر ٥ أندية تسجيلًا للأهداف في الدوري السعودي موسم ٢٠١٧/١٨',
        ),
      ),
    ).toBe('DISTINCT');
    // Two tables that read as one question to a player are one question.
    expect(
      verdict(table('saudi-2018-19-gf', GOALS), table('another-key', GOALS)),
    ).toBe('DUPLICATE');
  });

  it('reads «في تاريخ …» as no season, and any other word as another ranking', () => {
    expect(
      verdict(
        card('أكثر المنتخبات تسجيلًا للأهداف في تاريخ كأس العالم', {
          entityId: 'composed:top5:wc-team-goals:2026-12-15',
        }),
        card('أكثر منتخبات كأس العالم تسجيلًا للأهداف'),
      ),
    ).toBe('DUPLICATE');
    expect(
      verdict(
        card('أكثر اللاعبين حصولًا على البطاقات الحمراء'),
        card('أكثر اللاعبين حصولًا للبطاقات الحمراء تاريخيًا'),
      ),
    ).toBe('DUPLICATE');
    expect(
      verdict(
        card('اللاعبون الأكثر خوضًا للمباريات في السيريا أي'),
        card('اللاعبون الأجانب الأكثر خوضًا للمباريات في السيريا أي'),
      ),
    ).toBe('DISTINCT');
  });

  it('never reads a card without a title as a ranking', () => {
    const compare = (a: RawContentItemInput, b: RawContentItemInput) =>
      compareContentIdentities(
        extractContentIdentity(a),
        extractContentIdentity(b),
      );
    const OTHER_FIVE = ['ميسي', 'رونالدو', 'نيمار', 'مبابي', 'هالاند'];
    // No title, or one that names nothing: «5», «في تاريخ».
    for (const title of ['', '  ', '٥', 'في تاريخ']) {
      const untitled = card(title);
      expect(
        extractContentIdentity(untitled).mechanicPayload.structureKey,
      ).toBe('generic:top_5');
      for (const other of [
        card(title, { names: OTHER_FIVE }),
        card(POINTS, { names: OTHER_FIVE }),
      ]) {
        for (const [a, b] of [
          [untitled, other],
          [other, untitled],
        ]) {
          const { result, reasonCode } = compare(a, b);
          expect(result).not.toBe('DUPLICATE');
          expect(['SAME_RANKING', 'DISTINCT_RANKING']).not.toContain(
            reasonCode,
          );
        }
      }
      // The same card twice is still a repeat, by its names.
      expect(verdict(untitled, card(title))).toBe('DUPLICATE');
    }
  });

  it('compares a card with no entries without failing, by its title', () => {
    const empty = (title: string): RawContentItemInput => ({
      ...card(title),
      mechanicPayload: { variant: 'keep-or-give', title },
    });
    expect(answer(empty(POINTS))).toBe('');
    expect(verdict(empty(POINTS), card(POINTS))).toBe('DUPLICATE');
    expect(
      verdict(empty(''), { ...empty(''), prompt: 'مين هدافين كأس آسيا؟' }),
    ).not.toBe('DUPLICATE');
  });
});

describe('مين أقرب about a picture: the picture is the question', () => {
  const shirt = (
    over: { ar?: string; file?: string; subject?: string; value?: number } = {},
  ): RawContentItemInput => ({
    scopeKey: 'saudi-league',
    prompt: {
      ar: over.ar ?? 'هذا القميص الاحتياطي لُبس في أي موسم؟ (سنة بداية الموسم)',
    },
    answerPayload: {
      mode: ChallengeAnswerMode.CLOSEST,
      correctValue: over.value ?? 2019,
    },
    mechanicPayload: {
      closestSlider: { mode: 'numeric-range', min: 2008, max: 2024, step: 1 },
    },
    ...(over.file
      ? { media: { type: 'image', assets: [{ url: `/uploads/${over.file}` }] } }
      : {}),
    ...(over.subject ? { pictureSubject: over.subject } : {}),
    metadata: { familyKey: 'kit-season' },
  });
  const verdict = (a: RawContentItemInput, b: RawContentItemInput) => {
    const [left, right] = [
      extractContentIdentity(a),
      extractContentIdentity(b),
    ];
    const both = [
      [left, right],
      [right, left],
    ].map(
      ([x, y]) =>
        applyDuplicateRule('closest', x, y, compareContentIdentities(x, y))
          .result,
    );
    expect(both[0]).toBe(both[1]);
    return both[0];
  };
  const HOME = 'هذا القميص الأساسي لُبس في أي موسم؟ (سنة بداية الموسم)';

  it('tells two shirts of one season apart by their pictures', () => {
    // Production, 2026-12-23: الهلال's home and away shirts of 2019. The owner
    // accepted the second and the rule refused it.
    expect(
      verdict(
        shirt({ ar: HOME, file: 'home.jpg' }),
        shirt({ file: 'away.jpg' }),
      ),
    ).toBe('DISTINCT');
    // Two clubs, one wording.
    expect(
      verdict(shirt({ file: 'hilal.jpg' }), shirt({ file: 'nassr.jpg' })),
    ).toBe('DISTINCT');
  });

  it('does not call a shirt a repeat before its picture is found', () => {
    expect(
      verdict(
        shirt({ subject: 'Al-Nassr FC 2019–20 away kit' }),
        shirt({ file: 'hilal.jpg' }),
      ),
    ).toBe('DISTINCT');
    expect(
      verdict(
        shirt({ subject: 'Al-Nassr FC 2019–20 away kit' }),
        shirt({ subject: 'Al-Hilal SFC 2019–20 away kit' }),
      ),
    ).toBe('DISTINCT');
  });

  it('still calls one picture, or one subject asked for twice, a repeat', () => {
    expect(
      verdict(shirt({ ar: HOME, file: 'one.jpg' }), shirt({ file: 'one.jpg' })),
    ).toBe('DUPLICATE');
    expect(
      verdict(
        shirt({ subject: 'Al-Hilal SFC 2019–20 away kit' }),
        shirt({ subject: 'Al-Hilal SFC 2019-20 away kit', file: 'x.jpg' }),
      ),
    ).toBe('DUPLICATE');
  });

  it('changes nothing for a question its picture only decorates', () => {
    const seats = (file?: string) =>
      shirt({ ar: 'كم تبلغ سعة ملعب الجوهرة في جدة؟', value: 62000, file });
    expect(verdict(seats('a.jpg'), seats('b.jpg'))).toBe('DUPLICATE');
    expect(verdict(seats(), seats())).toBe('DUPLICATE');
    // A name that opens with «هال», and «هذا» before a time, point at nothing.
    const missed = [
      'كم هدفًا سجل إيرلينغ هالاند في موسمه الأول؟',
      'كم فيلمًا أنتجت هاليوود في عام 2019؟',
      'كم هدفًا سجل الهلال هذا الموسم؟',
      'كم بطولة أقيمت في جدة هذه السنة؟',
      'كم مباراة لعب النصر في هذا الأسبوع؟',
    ].filter(
      (ar) =>
        verdict(shirt({ ar, file: 'a.jpg' }), shirt({ ar, file: 'b.jpg' })) !==
        'DUPLICATE',
    );
    expect(missed).toEqual([]);
    // Pointing at something in the words, with no picture at all.
    const words = shirt({ ar: 'فاز الهلال بالدوري، كم لقب له بعد هذا الفوز؟' });
    expect(verdict(words, words)).toBe('DUPLICATE');
  });

  it('does not read a picture shown with the answer as the question', () => {
    // «هذا الفوز» is in the words; the picture only comes with the answer.
    const words = (file: string): RawContentItemInput => ({
      ...shirt({ ar: 'فاز الهلال بالدوري، كم لقب له بعد هذا الفوز؟' }),
      revealMedia: { type: 'image', assets: [{ url: `/uploads/${file}` }] },
    });
    expect(verdict(words('a.jpg'), words('b.jpg'))).toBe('DUPLICATE');
    // Two shirts stay two questions when one picture closes both.
    const closing = (file: string): RawContentItemInput => ({
      ...shirt({ file }),
      revealMedia: { type: 'image', assets: [{ url: '/uploads/end.jpg' }] },
    });
    expect(verdict(closing('home.jpg'), closing('away.jpg'))).toBe('DISTINCT');
  });

  it('leaves questions with a key of their own to their own checks', () => {
    const reason = (a: RawContentItemInput, b: RawContentItemInput) =>
      compareContentIdentities(
        extractContentIdentity(a),
        extractContentIdentity(b),
      ).reasonCode;
    const marked = (entityId: string, file: string): RawContentItemInput => ({
      ...shirt({ file, subject: file }),
      metadata: { familyKey: 'kit-season', entityId },
    });
    const slid = (
      closestSlider: Record<string, unknown>,
      file: string,
      notes?: string,
    ): RawContentItemInput => ({
      ...shirt({ file, subject: file }),
      mechanicPayload: { closestSlider },
      metadata: { familyKey: 'kit-season', ...(notes ? { notes } : {}) },
    });
    const voice = {
      mode: 'voice-mimic',
      characterOrSource: 'أبو سالم',
      referenceTranscript: 'يا هلا والله',
    };
    const pairs = [
      ['family-bank:kit-season:one', 'family-bank:kit-season:one'],
      ['family-bank:kit-season:one', 'family-bank:kit-season:two'],
      ['composed:fc:one', 'composed:fc:two'],
      ['composed:one', 'composed:one'],
      ['composed:one', 'composed:two'],
    ].map(([one, two]) => [marked(one, 'a.jpg'), marked(two, 'b.jpg')]);
    pairs.push(
      [slid(voice, 'a.jpg'), slid(voice, 'b.jpg')],
      [
        slid({ mode: 'colour-hue' }, 'a.jpg', 'Colour target: شعار الهلال'),
        slid({ mode: 'colour-hue' }, 'b.jpg', 'Colour target: شعار الهلال'),
      ],
      // One side alone is enough to stay out of the picture rule.
      [marked('family-bank:kit-season:one', 'a.jpg'), shirt({ file: 'b.jpg' })],
    );
    for (const [a, b] of pairs) {
      expect(reason(a, b)).not.toBe('DISTINCT_PICTURE');
      expect(reason(b, a)).not.toBe('DISTINCT_PICTURE');
    }
  });
});

/**
 * kk1230c-earth-or-mars (2026-12-30): «الكثبان الرملية هذي وين؟» → المريخ was
 * refused beside the same words over a dune on Earth.
 */
describe('a choice asked of a picture, with fixed options', () => {
  const PLACES = ['الأرض', 'المريخ', 'القمر', 'الزهرة'];
  const dune = (
    answer: string,
    subject?: string,
    file?: string,
    ar = 'الكثبان الرملية هذي وين؟',
  ): RawContentItemInput => ({
    worldKey: 'kashkool',
    scopeKey: 'space-nature',
    prompt: { ar },
    answerPayload: {
      mode: ChallengeAnswerMode.MULTIPLE_CHOICE,
      options: PLACES.map((label) => ({ id: label, label })),
      correctOptionId: answer,
    },
    ...(file
      ? { media: { type: 'image', assets: [{ url: `/uploads/${file}` }] } }
      : {}),
    ...(subject ? { pictureSubject: subject } : {}),
    metadata: { familyKey: 'earth-or-mars' },
  });
  const verdict = (a: RawContentItemInput, b: RawContentItemInput) => {
    const [x, y] = [extractContentIdentity(a), extractContentIdentity(b)];
    const [one, two] = [
      [x, y],
      [y, x],
    ].map(([l, r]) =>
      applyDuplicateRule(
        'read-your-opponent',
        l,
        r,
        compareContentIdentities(l, r),
      ),
    );
    expect(one.result).toBe(two.result);
    return `${one.result}:${one.reasonCode}`;
  };
  const NAMIB = 'Namib Desert dunes';
  const BAGNOLD = 'Bagnold Dunes Mars';
  const CONFLICT = 'DUPLICATE:SAME_PUZZLE_CONFLICTING_ANSWER';

  it('tells two pictures apart, with two answers or with one', () => {
    expect(verdict(dune('الأرض', NAMIB), dune('المريخ', BAGNOLD))).toBe(
      'DISTINCT:DISTINCT_PICTURE',
    );
    expect(verdict(dune('الأرض', NAMIB), dune('الأرض', 'Sahara dunes'))).toBe(
      'DISTINCT:DISTINCT_PICTURE',
    );
    // Against a live item, which has its file too.
    expect(
      verdict(dune('الأرض', NAMIB, 'a.jpg'), dune('المريخ', BAGNOLD)),
    ).toBe('DISTINCT:DISTINCT_PICTURE');
  });

  it('still refuses one picture, or one subject, twice', () => {
    expect(verdict(dune('الأرض', BAGNOLD), dune('المريخ', BAGNOLD))).toBe(
      CONFLICT,
    );
    expect(
      verdict(dune('الأرض', 'Bagnold Dunes'), dune('المريخ', BAGNOLD)),
    ).toBe(CONFLICT);
    expect(
      verdict(dune('الأرض', NAMIB, 'a.jpg'), dune('المريخ', BAGNOLD, 'a.jpg')),
    ).toBe(CONFLICT);
    expect(verdict(dune('المريخ', BAGNOLD), dune('المريخ', BAGNOLD))).toMatch(
      /^DUPLICATE/,
    );
    // Nothing to compare: silence proves no difference.
    expect(
      verdict(dune('الأرض', undefined, 'a.jpg'), dune('المريخ', BAGNOLD)),
    ).toBe(CONFLICT);
  });

  it('still refuses a written question with two answers, picture or not', () => {
    const hot = 'وش أسخن كوكب في المجموعة؟';
    expect(verdict(dune('الأرض'), dune('المريخ'))).toBe(CONFLICT);
    expect(
      verdict(
        dune('الزهرة', NAMIB, 'a.jpg', hot),
        dune('المريخ', BAGNOLD, 'b.jpg', hot),
      ),
    ).toBe(CONFLICT);
  });
});

describe('the Music World asked by ear (production job 6b367d9f, 2026-12-31)', () => {
  const RYO = 'read-your-opponent';
  const choice = (input: {
    prompt: string;
    labels: string[];
    entityId?: string;
    url?: string;
    scopeKey?: string;
  }) =>
    extractContentIdentity({
      scopeKey: input.scopeKey ?? 'saudi-music',
      worldKey: 'music',
      prompt: { ar: input.prompt },
      answerPayload: {
        mode: 'ryo',
        options: input.labels.map((ar, index) => ({
          id: `opt_${index + 1}`,
          label: { ar },
        })),
        correctOptionId: 'opt_1',
      },
      ...(input.url
        ? { media: { type: 'audio', assets: [{ url: input.url }] } }
        : {}),
      ...(input.entityId ? { metadata: { entityId: input.entityId } } : {}),
    } as unknown as RawContentItemInput);
  const heard = (family: string, song: string, prompt: string, url: string) =>
    choice({
      prompt,
      labels: ['تفاصيل', 'لمحته', 'خلاص', 'صاحي لهم'],
      entityId: `composed:song-sound:${family}:${song}`,
      url,
    });
  const reversed = (song = 'lib-1', url = '/a.mp3') =>
    heard('song-in-reverse', song, 'وش هالأغنية بالمقلوب؟', url);
  const mixed = (song = 'lib-1', url = '/b.mp3') =>
    heard('mixed-songs', song, 'ثلاث أغاني مخلوطة، أي وحدة ما اشتغلت؟', url);
  const verdict = (
    a: ReturnType<typeof choice>,
    b: ReturnType<typeof choice>,
  ) => applyDuplicateRule(RYO, a, b, compareContentIdentities(a, b)).result;

  // The three live questions, as they were written in September: the song is
  // named nowhere, so nothing said what they are about.
  const older = [
    choice({
      prompt: 'أي فنان يغني هذه الأغنية؟',
      labels: ['راشد الماجد', 'عبدالمجيد عبدالله', 'رابح صقر', 'راشد الفارس'],
      url: '/uploads/question-assets/audio/music-ryo-001.mp3',
    }),
    choice({
      prompt: 'من هو الفنان صاحب هذه الأغنية الحديثة؟',
      labels: ['متعب الشعلان', 'عايض', 'سلطان المرشد', 'فهد الكبيسي'],
      url: '/uploads/question-assets/audio/music-ryo-002-v2.mp3',
    }),
    choice({
      prompt:
        'في عام 2024، أطلق عبدالمجيد عبدالله ميني ألبوم (EP). كم كان عدد أغاني هذا الإصدار؟',
      labels: ['6 أغانٍ', '4 أغانٍ', '8 أغانٍ', '10 أغانٍ'],
    }),
  ];

  it('is no repeat of an older question that asks something else', () => {
    for (const old of older)
      for (const sound of [reversed(), mixed()]) {
        expect(verdict(sound, old)).toBe('DISTINCT');
        expect(verdict(old, sound)).toBe('DISTINCT');
      }
  });

  it('may ask one song reversed, mixed, by its place and by its opening', () => {
    const place = heard(
      'where-is-the-song',
      'lib-1',
      'أي مقطع من تفاصيل؟',
      '/c',
    );
    const opening = extractContentIdentity({
      scopeKey: 'saudi-music',
      worldKey: 'music',
      prompt: { ar: 'وش هالأغنية؟' },
      answerPayload: {
        mode: ChallengeAnswerMode.MATCH,
        acceptedAnswers: ['تفاصيل'],
      },
      media: { type: 'audio', assets: [{ url: '/d.mp3' }] },
    } as unknown as RawContentItemInput);
    const ways = [reversed(), mixed(), place, opening];
    for (const a of ways)
      for (const b of ways) if (a !== b) expect(verdict(a, b)).toBe('DISTINCT');
  });

  it('is a repeat when one song is asked in the same way again', () => {
    expect(
      verdict(reversed('lib-1', '/a.mp3'), reversed('lib-1', '/z.mp3')),
    ).toBe('DUPLICATE');
    expect(verdict(mixed('lib-1', '/b.mp3'), mixed('lib-1', '/y.mp3'))).toBe(
      'DUPLICATE',
    );
    expect(verdict(reversed('lib-1'), reversed('lib-2', '/z.mp3'))).toBe(
      'DISTINCT',
    );
  });

  it('changes nothing for two questions no ear family wrote', () => {
    const [singer, recent] = older;
    expect(compareContentIdentities(singer, recent).reasonCode).toBe(
      'MISSING_SEMANTIC_TARGET',
    );
    const year = heard('song-duration', 'lib-1', 'كم مدة الأغنية؟', '/e.mp3');
    expect(compareContentIdentities(year, singer).reasonCode).not.toBe(
      'DISTINCT_SONG_SOUND',
    );
  });
});
