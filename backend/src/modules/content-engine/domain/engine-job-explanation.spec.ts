import { explainEngineReason, isSetupProblem } from './engine-job-explanation';

describe('why a run ended, by the code it leads with', () => {
  it.each([
    ['FAMILY_BANK_EXHAUSTED', 'خلصت أسئلة بنك العائلة.'],
    ['SOURCED_NUMBERS_EXHAUSTED', 'خلصت الأرقام الموثقة لهذي العائلة.'],
    ['SONG_LENGTH_CATALOG_EXHAUSTED', 'خلصت الأغاني اللي نقدر نسأل عن طولها.'],
    ['FIRST_NOTE_SONGS_EXHAUSTED', 'خلصت الأغاني الحقيقية في هذا النطاق.'],
    [
      'FIRST_NOTE_CATALOG_UNAVAILABLE',
      'متجر الأغاني ما رد، فما قدرنا نجيب الأغاني.',
    ],
    ['FC_CARD_PLAN_UNAVAILABLE', 'ما لقينا بطاقات تكفي للدفعة.'],
    ['SEARCH_CREDITS_EXHAUSTED', 'رصيد البحث خلص.'],
    [
      'RUN_INTERRUPTED_ATTEMPTS_EXHAUSTED',
      'انقطعت الدفعة أكثر من مرة ووصلت حد المحاولات.',
    ],
  ])('%s has its own sentence', (code, message) => {
    // «512» and «provider» read as a provider error when the code is unknown.
    for (const raw of [code, `${code}: 512 left, says the provider`]) {
      expect(explainEngineReason(raw)).toEqual({
        code,
        message,
        fix: null,
        raw,
      });
    }
    expect(isSetupProblem(code)).toBe(false);
  });
});
