import { AuditedQuestion, findDuplicates } from './duplicate-questions';

const q = (over: Partial<AuditedQuestion>): AuditedQuestion => ({
  id: 'id',
  world: 'football',
  scope: 'serie-a',
  mechanic: 'bomb',
  prompt: 'سؤال',
  answer: 'جواب',
  hasMedia: false,
  ...over,
});

describe('finding what a Scope holds twice', () => {
  it('folds a repeat the way the runtime grades, not character by character', () => {
    // Punctuation and a hamza the player never types: one question.
    const groups = findDuplicates([
      q({ id: '1', prompt: 'ما اسم هذا الملعب؟', answer: 'سان سيرو' }),
      q({ id: '2', prompt: 'ما اسم هذا الملعب', answer: 'سان سيرو' }),
    ]);
    expect(groups).toHaveLength(1);
    expect(groups[0].kind).toBe('prompt');
    expect(groups[0].ids.sort()).toEqual(['1', '2']);
  });

  it('keeps the same question in two Scopes apart', () => {
    // A player meets one Scope at a time, so this is two questions.
    expect(
      findDuplicates([
        q({ id: '1', scope: 'serie-a', prompt: 'في أي سنة تأسس النادي؟' }),
        q({ id: '2', scope: 'la-liga', prompt: 'في أي سنة تأسس النادي؟' }),
      ]),
    ).toEqual([]);
  });

  it('reports a shared answer under different wording', () => {
    const groups = findDuplicates([
      q({ id: '1', prompt: 'وش اسم هذا الملعب؟', answer: 'سان سيرو' }),
      q({ id: '2', prompt: 'أي ملعب يتقاسمه ميلان وإنتر؟', answer: 'سان سيرو' }),
    ]);
    expect(groups).toHaveLength(1);
    expect(groups[0].kind).toBe('answer');
  });

  it('does not count one repeat twice', () => {
    // The same prompt is also the same answer. Reported once, as a prompt
    // repeat, which is the finding that explains it.
    const groups = findDuplicates([
      q({ id: '1', prompt: 'ما اسم هذا الملعب؟', answer: 'سان سيرو' }),
      q({ id: '2', prompt: 'ما اسم هذا الملعب؟', answer: 'سان سيرو' }),
    ]);
    expect(groups.map((group) => group.kind)).toEqual(['prompt']);
  });

  it('leaves a library with nothing repeated alone', () => {
    expect(
      findDuplicates([
        q({ id: '1', prompt: 'سؤال أول', answer: 'أ' }),
        q({ id: '2', prompt: 'سؤال ثانٍ', answer: 'ب' }),
      ]),
    ).toEqual([]);
  });

  it('ignores a question with nothing comparable in it', () => {
    expect(
      findDuplicates([
        q({ id: '1', prompt: '', answer: '' }),
        q({ id: '2', prompt: '  ', answer: '  ' }),
      ]),
    ).toEqual([]);
  });

  it('puts the biggest pile first', () => {
    const groups = findDuplicates([
      q({ id: '1', prompt: 'مكرر كثيرًا', answer: 'أ' }),
      q({ id: '2', prompt: 'مكرر كثيرًا', answer: 'أ' }),
      q({ id: '3', prompt: 'مكرر كثيرًا', answer: 'أ' }),
      q({ id: '4', prompt: 'مكرر مرة', answer: 'ب' }),
      q({ id: '5', prompt: 'مكرر مرة', answer: 'ب' }),
    ]);
    expect(groups[0].ids).toHaveLength(3);
  });
});

describe('a question whose picture is the question', () => {
  it('does not call a repeated frame a repeat', () => {
    // «من هذه الشخصية؟» over fourteen different faces is fourteen questions.
    // Counted by their words they looked like one asked fourteen times, and
    // the audit reported a library as mostly droppable when it was not.
    expect(
      findDuplicates([
        q({ id: '1', prompt: 'من هذه الشخصية؟', answer: 'غوكو', hasMedia: true }),
        q({ id: '2', prompt: 'من هذه الشخصية؟', answer: 'فيجيتا', hasMedia: true }),
      ]),
    ).toEqual([]);
  });

  it('still catches two pictures of one answer', () => {
    // Here the words say nothing and the answer says everything: the same
    // character asked twice is a repeat whatever the two pictures look like.
    const groups = findDuplicates([
      q({ id: '1', prompt: 'من هذه الشخصية؟', answer: 'غوكو', hasMedia: true }),
      q({ id: '2', prompt: 'من هذه الشخصية؟', answer: 'غوكو', hasMedia: true }),
    ]);
    expect(groups).toHaveLength(1);
    expect(groups[0].kind).toBe('answer');
  });

  it('keeps counting a text question by its words', () => {
    expect(
      findDuplicates([
        q({ id: '1', prompt: 'في أي سنة تأسس النادي؟', answer: '1957' }),
        q({ id: '2', prompt: 'في أي سنة تأسس النادي؟', answer: '1957' }),
      ]),
    ).toHaveLength(1);
  });
});
