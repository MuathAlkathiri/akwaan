import { newWords, readDrawingWords } from './import-drawing-words';

const word = (over: object = {}) => ({
  word: 'مدفع الإفطار',
  accepted: ['مدفع رمضان'],
  family: 'ارسم من رمضان',
  difficulty: 'easy',
  ...over,
});
const file = (...words: object[]) => ({
  scope: 'kashkool.ramadan',
  challenge: 'رسمسح',
  words,
});

describe('importing words for «رسمسح»', () => {
  it('makes one item for each word, and says the word nowhere public', () => {
    const { items, problems, world, scope } = readDrawingWords(file(word()));
    expect(problems).toEqual([]);
    expect({ world, scope }).toEqual({ world: 'kashkool', scope: 'ramadan' });
    expect(items).toEqual([
      {
        prompt: { ar: 'ارسموا الكلمة' },
        answerPayload: { mode: 'eraser' },
        mechanicPayload: {
          variant: 'eraser',
          word: 'مدفع الإفطار',
          accepted: ['مدفع رمضان'],
          difficulty: 'easy',
        },
        isReusableAcrossSessions: false,
        isFallback: false,
        status: 'draft',
        metadata: {
          source: 'kashkool.ramadan/drawing-words',
          subject: 'مدفع الإفطار',
          notes: 'ارسم من رمضان',
          tags: ['imported', 'drawing-word'],
        },
      },
    ]);
  });

  it('refuses what the game could not play, and says which word', () => {
    expect(readDrawingWords(file(word({ word: 'Nike' }))).problems).toEqual([
      expect.stringContaining('Nike'),
    ]);
    expect(
      readDrawingWords(file(word({ difficulty: 'crazy' }))).problems,
    ).toHaveLength(1);
  });

  it('refuses two words one guess could answer', () => {
    expect(
      readDrawingWords(file(word(), word({ word: 'مدفع رمضان', accepted: [] })))
        .problems,
    ).toEqual([expect.stringContaining('مدفع رمضان')]);
  });

  it('refuses a file made for something else', () => {
    expect(
      readDrawingWords({ ...file(word()), challenge: 'أفضل 5' }).problems,
    ).toHaveLength(1);
    expect(
      readDrawingWords({ ...file(word()), scope: 'x' }).problems,
    ).toHaveLength(1);
    expect(readDrawingWords({}).problems.length).toBeGreaterThan(0);
  });

  it('leaves out the words the World already has, in any spelling', () => {
    const { items } = readDrawingWords(
      file(word(), word({ word: 'فانوس', accepted: [] })),
    );
    expect(
      newWords(items, ['مدفع الافطار']).map(
        ({ mechanicPayload }) => mechanicPayload.word,
      ),
    ).toEqual(['فانوس']);
  });
});
