import { readFileSync } from 'fs';
import { join } from 'path';
import { buildBombRuntimeItems } from '../../world-content/domain/bomb-content.policy';
import { matchBombAnswer } from '../../live-game-sessions/domain/bomb-gameplay.plugin';

/**
 * «علم الدولة» and «عملة الدولة» are answered with the name of a country or of
 * its money, and those are near each other when said: «كوريا الشمالية» holds
 * «كوريا», and Ireland and Iceland are two letters apart. No other country or
 * currency may win a card, whichever cards share its bomb.
 */
describe('Bomb never takes another country, or other money, for the answer', () => {
  type Listed = { accepted: string[]; scope: string; usable?: boolean };
  const listed = (name: string): Listed[] =>
    JSON.parse(
      readFileSync(
        join(__dirname, '../../../../../content-sources/world', `${name}.json`),
        'utf8',
      ),
    ).rows;
  const SCOPES = [
    'arab-countries',
    'western-europe',
    'east-asia',
    'central-south-asia',
    'north-america',
  ];
  const usable = (rows: Listed[]) =>
    rows.filter((row) => row.usable !== false && SCOPES.includes(row.scope));

  /** What each said name wins on a card launched with these answers. */
  const judge = (acceptedAnswers: string[], drawTags?: string[]) => {
    const items = buildBombRuntimeItems(
      [
        {
          id: 'card',
          prompt: { ar: 'سؤال؟' },
          media: { type: 'image', assets: [{ url: '/uploads/a.png' }] },
          answerPayload: { mode: 'match', acceptedAnswers },
          textCard: true,
          ...(drawTags ? { drawTags } : {}),
        },
      ],
      { replay: true },
    );
    const runtime = {
      questionsJson: JSON.stringify([{ id: 'q1', prompt: 'سؤال؟', items }]),
    };
    const round = {
      questionId: 'q1',
      itemIndex: 0,
      answersJson: JSON.stringify(acceptedAnswers),
    };
    return (said: string) =>
      matchBombAnswer(runtime, round, [said]) !== undefined;
  };

  const countries = listed('flags');
  const currencies = listed('currencies');
  it.each([
    ['flag', usable(countries), countries],
    ['country of a currency', usable(listed('currency-cards')), countries],
    ['currency of a country', usable(currencies), currencies],
  ])('%s', (_card, cards, everything) => {
    expect(cards.length).toBeGreaterThan(10);
    for (const { accepted } of cards) {
      const wins = judge(accepted, ['country:xx']);
      const wrong = everything
        .filter((row) => !row.accepted.some((name) => accepted.includes(name)))
        .flatMap((row) => row.accepted);
      expect([accepted[0], wrong.filter(wins)]).toEqual([accepted[0], []]);
      expect([accepted[0], accepted.filter((name) => !wins(name))]).toEqual([
        accepted[0],
        [],
      ]);
    }
  });

  it('still hears the right country in a sentence, bent, or after a wrong one', () => {
    const wins = judge(
      ['كوريا الجنوبية', 'كوريا', 'South Korea'],
      ['country:kr'],
    );
    expect(wins('كوريا الشمالية')).toBe(false);
    expect(wins('اه هذي كوريا الشماليه')).toBe(false);
    expect(wins('كوريا الشمالية لا لا كوريا الجنوبية')).toBe(true);
    expect(wins('يمكن كوريا')).toBe(true);
    expect(wins('كوريا الجنوبيا')).toBe(true);
  });

  it('judges an item with no draw tag as before', () => {
    expect(judge(['كوريا الجنوبية', 'كوريا'])('كوريا الشمالية')).toBe(true);
  });

  it('writes Oman as «عُمان» and takes it with or without the mark', () => {
    const cards = [...countries, ...listed('currency-cards')].filter((row) =>
      row.accepted.includes('Oman'),
    );
    expect(cards).toHaveLength(2);
    for (const { accepted } of cards) {
      expect(accepted).toEqual(
        expect.arrayContaining(['عُمان', 'سلطنة عُمان']),
      );
      const wins = judge(accepted, ['country:om']);
      const said = ['عمان', 'عُمان', 'سلطنة عمان', 'سلطنة عُمان'];
      expect(said.filter((name) => !wins(name))).toEqual([]);
    }
  });
});
