import { checkNotesOf } from './check-notes';
import { searchContradictionOf } from './search-contradiction';

const choice = (prompt: string) => ({
  prompt: { ar: prompt },
  answerPayload: {
    options: [
      { id: 'a', label: { ar: 'ملابس داخلية' } },
      { id: 'b', label: { ar: 'أحذية رياضية' } },
      { id: 'c', label: { ar: 'عطر رجالي' } },
      { id: 'd', label: { ar: 'حقائب سفر' } },
    ],
    correctOptionId: 'a',
  },
});
const facts = (...claims: object[]) => ({ claims });

// The questions of the kashkool trial of 2026-12-29 that looked clean.
describe('checkNotesOf', () => {
  it('says which wrong option is right too: Bic sold perfume', () => {
    expect(
      checkNotesOf({
        draft: choice('بيك باعت مرة وش؟'),
        qualityEvaluation: { alsoCorrectOptionIds: ['c', 'a', 'zzz'] },
      }),
    ).toEqual([{ text: 'ممكن فيه جواب ثاني صح: «عطر رجالي»', alone: true }]);
  });

  it.each(['UNSUPPORTED', 'UNRESOLVED'])(
    'an unproven «never» (%s) is never clean',
    (state) => {
      const [note] = checkNotesOf({
        draft: choice('وش اللي ما باعته هارلي ديفيدسون؟'),
        factVerification: facts({ state, reason: 'x' }),
      });
      expect(note).toMatchObject({ alone: true });
      expect(note.text).toContain('ما صار أبدًا');
    },
  );

  it.each([
    ['RETRIEVED_EVIDENCE_CONFLICTS', 'المصادر مختلفة على المعلومة', true],
    [
      'CHANGING_VALUE_WITHOUT_CURRENT_SOURCE',
      'معلومة تتغير، وما لقينا لها مصدر رسمي أو حديث',
      true,
    ],
    ['EVIDENCE_ONLY_MENTIONS_CLAIM', 'ما لقينا مصدر يثبت المعلومة', false],
    ['RETRIEVAL_FAILED', 'ما قدرنا نفحص المعلومة', false],
  ])('%s', (reason, text, alone) => {
    expect(
      checkNotesOf({
        draft: choice('كولغيت نزّلت وش وفشل؟'),
        factVerification: facts(
          { state: 'SUPPORTED' },
          { state: 'UNRESOLVED', reason },
        ),
      }),
    ).toEqual([{ text, alone }]);
  });

  it('says a «never» rests on social posts only: Lamborghini', () => {
    const notes = checkNotesOf({
      draft: choice('وش اللي ما باعته لامبورغيني؟'),
      factVerification: facts(
        { state: 'UNRESOLVED', reason: 'ONLY_SOCIAL_SOURCES' },
        { state: 'UNRESOLVED', reason: 'WRITER_DOUBTS_CLAIM' },
      ),
    });
    expect(notes.map((note) => note.text)).toEqual([
      expect.stringContaining('ما صار أبدًا'),
      expect.stringContaining('ما كان متأكد'),
      expect.stringContaining('مواقع التواصل'),
    ]);
    expect(notes.every((note) => note.alone)).toBe(true);
  });

  it('tells a wrong side detail as one, not as a contradicted answer', () => {
    const candidate = {
      draft: { prompt: { ar: 'وش هالبرنامج؟' } },
      factVerification: facts({
        claim: 'MSN Messenger was discontinued in 2014.',
        state: 'CONTRADICTED',
        critical: false,
        evidence: [{ relation: 'contradicts', excerpt: 'closed in 2013' }],
      }),
    };
    expect(searchContradictionOf(candidate)).toBeNull();
    expect(checkNotesOf(candidate)).toEqual([
      { text: expect.stringContaining('معلومة جانبية'), alone: false },
    ]);
  });

  describe('a clue of «خمّن المخفي» the old check called a side detail', () => {
    const animal = (claim: string, excerpt: string) => ({
      draft: {
        prompt: { ar: 'الموظ' },
        mechanicPayload: {
          variant: 'qassa-athar-animal',
          values: { weightKg: 500 },
        },
      },
      factVerification: facts({
        claim,
        state: 'CONTRADICTED',
        critical: false,
        evidence: [{ relation: 'contradicts', excerpt }],
      }),
    });
    const WEIGHT = 'وزن الموظ (Moose) البالغ النموذجي حوالي 500 كجم';

    it('is told as one the players see, and accepted alone', () => {
      for (const candidate of [
        animal(WEIGHT, 'Adults weigh 50 to 60 kg.'),
        animal('الموظ حيوان ياكل لحم (carnivore)', 'Moose eat plants.'),
      ])
        expect(checkNotesOf(candidate)).toEqual([
          { text: expect.stringContaining('تظهر للاعبين'), alone: true },
        ]);
    });

    it('is not told when the weight is inside what the source says', () => {
      expect(
        checkNotesOf(animal(WEIGHT, 'Adults weigh 380 to 720 kg.')),
      ).toEqual([]);
    });
  });

  it('says nothing of a proven question, one the picture settles, or one not checked yet', () => {
    expect(
      checkNotesOf({
        draft: choice('س؟'),
        factVerification: facts(
          { state: 'SUPPORTED' },
          { state: 'UNRESOLVED', reason: 'SETTLED_BY_PICTURE_CHECK' },
        ),
        qualityEvaluation: { alsoCorrectOptionIds: [] },
      }),
    ).toEqual([]);
    expect(checkNotesOf({ draft: choice('س؟') })).toEqual([]);
  });
});
