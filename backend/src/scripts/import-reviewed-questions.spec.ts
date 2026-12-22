import {
  parseCsv,
  buildOptions,
  rowProblems,
  ReviewedRow,
} from './import-reviewed-questions';

const row = (over: Partial<ReviewedRow> = {}): ReviewedRow => ({
  family: 'الخصم في الدور',
  mechanic: 'RYO',
  edition: 'قطر 2022',
  question_ar: 'مين واجه هولندا في دور الـ١٦ بمونديال قطر 2022؟',
  answer_ar: 'أمريكا',
  opt2: 'بولندا',
  opt3: 'البرازيل',
  opt4: 'كرواتيا',
  source: 'https://example.org/x',
  note: '',
  match_key: '2022:r16:Netherlands|United States',
  ...over,
});

describe('importing reviewed questions', () => {
  it('reads a quoted field holding a comma', () => {
    const rows = parseCsv('a,b\n"one, two",three\n');
    expect(rows).toEqual([{ a: 'one, two', b: 'three' }]);
  });

  it('reads a quoted field holding a quote', () => {
    expect(parseCsv('a\n"he said ""no"""\n')).toEqual([{ a: 'he said "no"' }]);
  });

  it('drops the byte order mark a spreadsheet writes', () => {
    expect(parseCsv('﻿a,b\n1,2\n')[0]).toEqual({ a: '1', b: '2' });
  });

  it('keeps the four options and points at the right one', () => {
    const { options, correctOptionId } = buildOptions(row());
    expect(options).toHaveLength(4);
    const correct = options.find((o) => o.id === correctOptionId);
    expect(correct?.label.ar).toBe('أمريكا');
  });

  it('does not always put the answer first', () => {
    // An answer that is always option one is a question anyone passes.
    const places = new Set(
      ['أ', 'ب', 'ج', 'د', 'ه', 'و', 'ز', 'ح'].map((q) => {
        const built = buildOptions(row({ question_ar: q }));
        return built.options.findIndex((o) => o.id === built.correctOptionId);
      }),
    );
    expect(places.size).toBeGreaterThan(1);
  });

  it('places the answer at the same spot every run', () => {
    expect(buildOptions(row()).correctOptionId).toBe(
      buildOptions(row()).correctOptionId,
    );
  });

  it('refuses a row whose answer is also one of the wrong options', () => {
    expect(rowProblems(row({ opt2: 'أمريكا' }), 'world-cup')).toContain(
      'الجواب مكرر في الخيارات',
    );
  });

  it('refuses a row with two identical options, a missing source, or an unknown family', () => {
    expect(rowProblems(row({ opt2: 'بولندا', opt3: 'بولندا' }), 'world-cup')).toContain(
      'خياران متطابقان',
    );
    expect(rowProblems(row({ source: '' }), 'world-cup')).toContain('بلا مصدر');
    expect(rowProblems(row({ family: 'شي ثاني' }), 'world-cup')[0]).toMatch(/عائلة غير معروفة/);
  });

  it('refuses a question that pins no season, which the badge cannot supply', () => {
    // The badge says «أبطال أوروبا»; it cannot say which final.
    expect(
      rowProblems(row({ question_ar: 'مين فاز بالنهائي؟' }), 'world-cup'),
    ).toContain('السؤال ما يحدد موسمه ولا سنته، والبادج ما يعطي النسخة');
    expect(
      rowProblems(row({ question_ar: 'مين فاز بنهائي 2014؟' }), 'world-cup'),
    ).not.toContain('السؤال ما يحدد موسمه ولا سنته، والبادج ما يعطي النسخة');
  });

  it('refuses a row that mentions Israel, even in a wrong option only', () => {
    expect(rowProblems(row({ opt3: 'إسرائيل' }), 'world-cup')).toContain(
      'فيه ذكر إسرائيل، وهذا ممنوع في كل العوالم',
    );
  });

  it('passes a sound row', () => {
    expect(rowProblems(row(), 'world-cup')).toEqual([]);
  });
});

describe('slider rows', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { isSlider } = require('./import-reviewed-questions');

  const tally = (over: Partial<ReviewedRow> = {}): ReviewedRow => ({
    family: 'أهداف الهداف',
    mechanic: 'مين أقرب',
    edition: 'الدوري الإنجليزي',
    question_ar: 'كم هدف سجّل هالاند في موسم 2022-2023 بالدوري الإنجليزي؟',
    answer_ar: '36',
    opt2: '',
    opt3: '',
    opt4: '',
    source: 'https://example.org/x',
    note: '',
    match_key: 'pl:2022-23',
    ...over,
  });

  it('knows a tally from a four-option question', () => {
    expect(isSlider(tally())).toBe(true);
    expect(isSlider({ ...tally(), mechanic: 'RYO' })).toBe(false);
  });

  it('accepts a tally with no options at all', () => {
    expect(rowProblems(tally(), 'premier-league')).toEqual([]);
  });

  it('refuses a tally whose answer is not a number', () => {
    expect(rowProblems(tally({ answer_ar: 'هالاند' }), 'premier-league')).toContain(
      'جواب الشريط ليس رقمًا',
    );
  });

  it('refuses a tally that carries options, which would mean nothing', () => {
    expect(rowProblems(tally({ opt2: '20' }), 'premier-league')).toContain(
      'سؤال الشريط ما له خيارات',
    );
  });
});
