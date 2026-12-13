import {
  balanceLines,
  readTextCard,
  textCardFontSize,
  textCardRuns,
  textCardSvg,
  TextCardError,
  TEXT_CARD_ASK_LYRIC,
  TEXT_CARD_CHIP_LYRIC,
  TEXT_CARD_CHIP_QUESTION,
  TEXT_CARD_MAX_LENGTH,
  TEXT_CARD_TEXT_WIDTH,
  TextCardRun,
} from './bomb-text-card';
import { TEXT_CARD_SAMPLES } from './bomb-text-card.fixtures';

/**
 * The Bomb text card (D-140), as the owner's template draws it: a chip, the
 * text in a panel, and for a song lyric the missing word as a yellow dashed
 * box with ؟ and the line «وش الكلمة الناقصة؟» under the panel.
 */
describe('the Bomb text card drawing (D-140)', () => {
  // A stand-in for the renderer: every character is 0.3 of the font size.
  const measure = (run: TextCardRun) => run.text.length * run.size * 0.3;
  const codeOf = (fn: () => unknown) => {
    try {
      fn();
    } catch (error) {
      return (error as TextCardError).code;
    }
    return undefined;
  };

  it('sizes the text by the template’s four length tiers', () => {
    expect([1, 40, 41, 80, 81, 120, 121, 160].map(textCardFontSize)).toEqual([
      64, 64, 52, 52, 42, 42, 34, 34,
    ]);
  });

  it('reads a lyric around its one missing word, counting the box as four', () => {
    const card = readTextCard('  أنا وأخي ____   في الطريق ');
    expect(card).toEqual({
      kind: 'lyric',
      before: 'أنا وأخي',
      after: 'في الطريق',
      length: 'أنا وأخي'.length + 'في الطريق'.length + 4,
      chip: TEXT_CARD_CHIP_LYRIC,
      ask: TEXT_CARD_ASK_LYRIC,
    });
    // Three underscores or more are the box; the missing word may open or
    // close the line.
    expect(readTextCard('___ في الطريق')).toMatchObject({
      before: '',
      after: 'في الطريق',
    });
    expect(readTextCard('أنا وأخي ______')).toMatchObject({
      before: 'أنا وأخي',
      after: '',
    });
  });

  it('reads a text with no box as a question, with no ask line', () => {
    const card = readTextCard('وش اسم سلاح كريتوس الأول؟');
    expect(card.kind).toBe('question');
    expect(card.chip).toBe(TEXT_CARD_CHIP_QUESTION);
    expect(card.ask).toBeUndefined();
    expect(card.after).toBe('');
  });

  it('refuses what the template cannot draw', () => {
    expect(codeOf(() => readTextCard('   '))).toBe('BOMB_TEXT_CARD_EMPTY');
    expect(codeOf(() => readTextCard('أ ____ ب ____ ج'))).toBe(
      'BOMB_TEXT_CARD_TOO_MANY_BLANKS',
    );
    expect(
      codeOf(() => readTextCard('ك'.repeat(TEXT_CARD_MAX_LENGTH + 1))),
    ).toBe('BOMB_TEXT_CARD_TOO_LONG');
    expect(
      codeOf(() => readTextCard('ك'.repeat(TEXT_CARD_MAX_LENGTH))),
    ).toBeUndefined();
    // The box counts as four, so 157 letters around it is one too many.
    expect(
      codeOf(() => readTextCard(`${'ك'.repeat(150)} ____ ${'ك'.repeat(7)}`)),
    ).toBe('BOMB_TEXT_CARD_TOO_LONG');
  });

  it('places each sample in its tier', () => {
    for (const sample of TEXT_CARD_SAMPLES) {
      const card = readTextCard(sample.text);
      expect([sample.name, card.kind, textCardFontSize(card.length)]).toEqual([
        sample.name,
        sample.kind,
        sample.size,
      ]);
    }
  });

  it('asks the renderer for every word, the space and the chip, once each', () => {
    const runs = textCardRuns(readTextCard('يا يا ____ يا'));
    expect(runs.map((run) => run.text)).toEqual([
      'يا',
      'ـ ـ',
      'ـ',
      TEXT_CARD_CHIP_LYRIC,
    ]);
    expect(runs[0]).toEqual({ text: 'يا', size: 64, weight: 800 });
  });

  it('breaks into the fewest lines, then evens them out', () => {
    const word = (width: number) => ({ word: 'x', width });
    // Greedy would put 4 on the first line and 1 on the second.
    const lines = balanceLines(
      [word(10), word(10), word(10), word(10), word(10)],
      0,
      40,
    );
    expect(lines.map((line) => line.tokens.length).sort()).toEqual([2, 3]);
    expect(Math.max(...lines.map((line) => line.width))).toBe(30);
    // A word wider than the panel stands alone.
    expect(balanceLines([word(10), word(99), word(10)], 0, 40)).toHaveLength(3);
    expect(balanceLines([], 5, 40)).toEqual([]);
  });

  it('draws a lyric with its box, its ؟ and its ask line', () => {
    const drawing = textCardSvg(
      readTextCard('أنا وأخي ____ في الطريق'),
      measure,
    );
    expect(drawing.svg).toContain('stroke-dasharray');
    expect(drawing.svg).toContain('fill="#F6E3B4"');
    expect(drawing.svg).toContain('>؟</text>');
    expect(drawing.svg).toContain(`>${TEXT_CARD_ASK_LYRIC}</text>`);
    expect(drawing.svg).toContain(`>${TEXT_CARD_CHIP_LYRIC}</text>`);
    expect(drawing.svg).toContain('>أنا وأخي</text>');
    expect(drawing.svg).toContain('>في الطريق</text>');
    expect(drawing.svg).toContain('rotate(-3 ');
    expect(drawing.size).toBe(64);
    expect(drawing.lines).toBe(1);
    expect(drawing.altText).toBe(
      `${TEXT_CARD_CHIP_LYRIC}: أنا وأخي … في الطريق`,
    );
  });

  it('draws a question with no box and no ask line', () => {
    const drawing = textCardSvg(
      readTextCard('وش اسم سلاح كريتوس الأول؟'),
      measure,
    );
    expect(drawing.svg).not.toContain('stroke-dasharray');
    expect(drawing.svg).not.toContain(TEXT_CARD_ASK_LYRIC);
    expect(drawing.svg).toContain(`>${TEXT_CARD_CHIP_QUESTION}</text>`);
    expect(drawing.svg).toContain('>وش اسم سلاح كريتوس الأول؟</text>');
  });

  it('grows with its lines, at twice the template’s size', () => {
    const short = textCardSvg(
      readTextCard('وش اسم سلاح كريتوس الأول؟'),
      measure,
    );
    const long = textCardSvg(readTextCard(TEXT_CARD_SAMPLES[7].text), measure);
    expect(short.width).toBe(long.width);
    expect(long.lines).toBeGreaterThan(short.lines);
    expect(long.height).toBeGreaterThan(short.height);
    expect(short.svg).toMatch(/^<svg [^>]*width="(\d+)"/);
    // Each line fits the panel.
    expect(long.lines).toBeGreaterThanOrEqual(
      Math.ceil(
        (TEXT_CARD_SAMPLES[7].text.length * 34 * 0.3) / TEXT_CARD_TEXT_WIDTH,
      ),
    );
  });

  it('escapes the text it draws', () => {
    const drawing = textCardSvg(readTextCard('Tom & Jerry <3 "x"؟'), measure);
    expect(drawing.svg).toContain('Tom &amp; Jerry &lt;3 &quot;x&quot;؟');
    expect(drawing.svg).not.toContain('<3');
  });
});
