import { readMultipleChoicePayload } from './multiple-choice-payload';

const option = (id: string, ar: string) => ({ id, label: { ar } });
const four = () => [
  option('a', 'ليون'),
  option('b', 'باريس'),
  option('c', 'مدريد'),
  option('d', 'روما'),
];

describe('readMultipleChoicePayload', () => {
  it('accepts four valid options', () => {
    const result = readMultipleChoicePayload(
      { mode: 'multiple_choice', options: four(), correctOptionId: 'c' },
      { exactCount: 4 },
    );
    expect(result).toEqual({
      ok: true,
      options: four(),
      correctOptionId: 'c',
    });
  });

  it('accepts two options when no exact count is asked for', () => {
    const result = readMultipleChoicePayload({
      options: four().slice(0, 2),
      correctOptionId: 'a',
    });
    expect(result.ok).toBe(true);
  });

  it('refuses fewer than two options when no exact count is asked for', () => {
    expect(
      readMultipleChoicePayload({
        options: four().slice(0, 1),
        correctOptionId: 'a',
      }),
    ).toEqual({ ok: false, reason: 'count' });
  });

  it.each([3, 5])('refuses %i options for exactCount 4', (count) => {
    const options = [...four(), option('e', 'برلين')].slice(0, count);
    expect(
      readMultipleChoicePayload(
        { options, correctOptionId: 'a' },
        { exactCount: 4 },
      ),
    ).toEqual({ ok: false, reason: 'count' });
  });

  it('refuses a payload with no options array', () => {
    expect(readMultipleChoicePayload({ correctOptionId: 'a' })).toEqual({
      ok: false,
      reason: 'count',
    });
    expect(readMultipleChoicePayload(null)).toEqual({
      ok: false,
      reason: 'count',
    });
  });

  it('refuses duplicate ids', () => {
    const options = four();
    options[1].id = 'a';
    expect(
      readMultipleChoicePayload(
        { options, correctOptionId: 'a' },
        { exactCount: 4 },
      ),
    ).toEqual({ ok: false, reason: 'ids' });
  });

  it('refuses a blank id', () => {
    const options = four();
    options[2].id = '  ';
    expect(
      readMultipleChoicePayload(
        { options, correctOptionId: 'a' },
        { exactCount: 4 },
      ),
    ).toEqual({ ok: false, reason: 'ids' });
  });

  it('refuses a blank label', () => {
    const options = four();
    options[3].label.ar = '   ';
    expect(
      readMultipleChoicePayload(
        { options, correctOptionId: 'a' },
        { exactCount: 4 },
      ),
    ).toEqual({ ok: false, reason: 'labels' });
  });

  it('refuses labels equal after normalisation', () => {
    // Tatweel and a trailing space: the same word to a player.
    const options = four();
    options[1].label.ar = 'ليـون ';
    expect(
      readMultipleChoicePayload(
        { options, correctOptionId: 'a' },
        { exactCount: 4 },
      ),
    ).toEqual({ ok: false, reason: 'labels' });
  });

  it('refuses a correct id that is not an option', () => {
    expect(
      readMultipleChoicePayload(
        { options: four(), correctOptionId: 'z' },
        { exactCount: 4 },
      ),
    ).toEqual({ ok: false, reason: 'correct' });
    expect(
      readMultipleChoicePayload({ options: four() }, { exactCount: 4 }),
    ).toEqual({ ok: false, reason: 'correct' });
  });

  it('accepts Latin labels in label.ar and tells them apart', () => {
    const options = [
      option('a', 'BMW'),
      option('b', 'Audi'),
      option('c', 'Kia'),
      option('d', 'Fiat'),
    ];
    expect(
      readMultipleChoicePayload(
        { options, correctOptionId: 'b' },
        { exactCount: 4 },
      ),
    ).toEqual({ ok: true, options, correctOptionId: 'b' });
  });

  it('refuses Latin labels that differ only by case', () => {
    const options = four();
    options[0].label.ar = 'BMW';
    options[1].label.ar = 'bmw';
    expect(
      readMultipleChoicePayload(
        { options, correctOptionId: 'a' },
        { exactCount: 4 },
      ),
    ).toEqual({ ok: false, reason: 'labels' });
  });

  it('does not treat symbol-only labels as equal to each other', () => {
    // The normaliser strips punctuation and symbols, so "+" and "-" both
    // normalise to an empty string. They are different answers.
    const options = four();
    options[0].label.ar = '+';
    options[1].label.ar = '-';
    expect(
      readMultipleChoicePayload(
        { options, correctOptionId: 'a' },
        { exactCount: 4 },
      ).ok,
    ).toBe(true);
  });
});
