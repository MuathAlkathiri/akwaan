/**
 * القنبلة's text card (D-140): a Bomb question with no photograph is drawn by
 * the engine as the item's picture, in the owner's template «قالب القنبلة
 * النصي» (2026-12-13).
 *
 * The card holds the content only: the text the engine wrote in
 * `mechanicPayload.bombTextCard.text`. A lyric carries its missing word as
 * `____`, drawn as a yellow dashed box with «؟»; any other text (the words of
 * a song, a game question's detail) is drawn as it is. The short question is
 * `prompt.ar`, shown above the picture like every Bomb question's (owner,
 * 2026-12-13). The drawn card is an ordinary Bomb picture (D-021).
 *
 * Pure: everything here is arithmetic and markup. How wide a word is depends
 * on the font the renderer finds, so the caller measures and passes the
 * widths in — the same renderer that draws the card, so they always agree.
 */

/** Template colours, exactly as the owner's design gives them. */
const INK = '#1B173B';
const CARD = '#FEFDFB';
const PANEL = '#F6F3FC';
const BLANK = '#F6E3B4';

export const TEXT_CARD_FONT = 'Noto Kufi Arabic';

/** The missing word in a lyric, as the engine writes it. */
export const TEXT_CARD_BLANK = /_{3,}/g;

/** Longest text the template lays out (the owner's last tier). */
export const TEXT_CARD_MAX_LENGTH = 160;

/** The card's own width in CSS pixels (the template's TV preview). */
export const TEXT_CARD_WIDTH = 824;
/** Drawn at twice the CSS size, so a TV shows it sharp. */
export const TEXT_CARD_SCALE = 2;

// Geometry of the TV variant, in CSS pixels.
const BORDER = 3;
const RADIUS = 24;
const FRAME_PAD = 22;
const SHADOW_X = 6;
const SHADOW_Y = 7;
const PANEL_BORDER = 2;
const PANEL_RADIUS = 16;
// The template's 70 made room for the chip over the card's edge; with the
// chip gone (owner, 2026-12-13: the Scope badge already says where the
// question is from) the text sits evenly in its panel.
const PANEL_PAD_TOP = 44;
const PANEL_PAD_X = 40;
const PANEL_PAD_BOTTOM = 44;
const LINE_HEIGHT = 1.6;
/** Room around the card for its shadow. */
const MARGIN = 6;

/** Width the panel leaves for the text. */
export const TEXT_CARD_TEXT_WIDTH =
  TEXT_CARD_WIDTH -
  2 * BORDER -
  2 * FRAME_PAD -
  2 * PANEL_BORDER -
  2 * PANEL_PAD_X;

/** The template's font size by text length (TV). */
export function textCardFontSize(length: number): number {
  return length <= 40 ? 64 : length <= 80 ? 52 : length <= 120 ? 42 : 34;
}

export interface TextCardContent {
  kind: 'lyric' | 'question';
  /** The words before the missing word, or the whole text. */
  before: string;
  /** The words after the missing word; empty for a question. */
  after: string;
  /** Length the template sizes the text by. */
  length: number;
}

export class TextCardError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

const squash = (value: string): string => value.replace(/\s+/g, ' ').trim();

/**
 * Reads the text the engine wrote. Throws `TextCardError` for a text the
 * template cannot draw: empty, two missing words, or longer than 160.
 */
export function readTextCard(prompt: string): TextCardContent {
  const text = squash(prompt ?? '');
  if (!text) {
    throw new TextCardError(
      'BOMB_TEXT_CARD_EMPTY',
      'the text card has no text',
    );
  }
  const parts = text.split(TEXT_CARD_BLANK);
  if (parts.length > 2) {
    throw new TextCardError(
      'BOMB_TEXT_CARD_TOO_MANY_BLANKS',
      'a lyric card hides one word; this text hides more than one',
    );
  }
  const lyric = parts.length === 2;
  const before = squash(parts[0]);
  const after = lyric ? squash(parts[1]) : '';
  // As the template counts it: the box stands for four characters.
  const length = lyric ? before.length + after.length + 4 : text.length;
  if (length > TEXT_CARD_MAX_LENGTH) {
    throw new TextCardError(
      'BOMB_TEXT_CARD_TOO_LONG',
      `the text card holds up to ${TEXT_CARD_MAX_LENGTH} characters; this text has ${length}`,
    );
  }
  return lyric
    ? {
        kind: 'lyric',
        before,
        after,
        length,
      }
    : {
        kind: 'question',
        before: text,
        after: '',
        length,
      };
}

/** One run of text to measure: its words, at a size and weight. */
export interface TextCardRun {
  text: string;
  size: number;
  weight: number;
}

/** Everything the layout needs measured, deduplicated. */
export function textCardRuns(content: TextCardContent): TextCardRun[] {
  const size = textCardFontSize(content.length);
  const words = [...words_(content.before), ...words_(content.after)];
  const runs: TextCardRun[] = [
    ...words.map((text) => ({ text, size, weight: 800 })),
    // The space between two words, read as the difference of a pair.
    { text: 'ـ ـ', size, weight: 800 },
    { text: 'ـ', size, weight: 800 },
  ];
  const seen = new Set<string>();
  return runs.filter((run) => {
    const key = runKey(run);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export const runKey = (run: TextCardRun): string =>
  `${run.weight}|${run.size}|${run.text}`;

const words_ = (text: string): string[] =>
  text ? text.split(' ').filter(Boolean) : [];

/** A token on a line: a word, or the missing-word box. */
type Token = { word: string; width: number } | { blank: true; width: number };

export interface TextCardLine {
  tokens: Token[];
  width: number;
}

/**
 * Breaks the tokens into the fewest lines that fit, then evens them out:
 * among the breaks with that many lines, the one whose longest line is
 * shortest (CSS `text-wrap: balance`). A word wider than the panel stands
 * on a line of its own.
 */
export function balanceLines(
  tokens: Token[],
  space: number,
  maxWidth: number,
): TextCardLine[] {
  const n = tokens.length;
  if (!n) return [];
  const widthOf = (from: number, to: number) => {
    let total = 0;
    for (let i = from; i < to; i += 1) total += tokens[i].width;
    return total + space * (to - from - 1);
  };
  const fits = (from: number, to: number) =>
    to - from === 1 || widthOf(from, to) <= maxWidth;
  // Fewest lines, greedily.
  let lines = 0;
  for (let i = 0; i < n;) {
    let j = i + 1;
    while (j < n && fits(i, j + 1)) j += 1;
    lines += 1;
    i = j;
  }
  // best[k][i]: the smallest possible longest line when tokens i… use k lines.
  const best: number[][] = Array.from({ length: lines + 1 }, () =>
    new Array<number>(n + 1).fill(Infinity),
  );
  const cut: number[][] = Array.from({ length: lines + 1 }, () =>
    new Array<number>(n + 1).fill(-1),
  );
  best[0][n] = 0;
  for (let k = 1; k <= lines; k += 1) {
    for (let i = n - 1; i >= 0; i -= 1) {
      for (let j = i + 1; j <= n; j += 1) {
        if (!fits(i, j)) break;
        const rest = best[k - 1][j];
        if (rest === Infinity) continue;
        const worst = Math.max(widthOf(i, j), rest);
        if (worst < best[k][i]) {
          best[k][i] = worst;
          cut[k][i] = j;
        }
      }
    }
  }
  const result: TextCardLine[] = [];
  for (let k = lines, i = 0; k > 0 && i < n; k -= 1) {
    const j = cut[k][i] > i ? cut[k][i] : n;
    result.push({ tokens: tokens.slice(i, j), width: widthOf(i, j) });
    i = j;
  }
  return result;
}

const escapeXml = (value: string): string =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const r = (value: number): number => Math.round(value * 100) / 100;

export type TextCardDirection = 'rtl' | 'ltr';

const ARABIC_CHAR =
  /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
const LATIN_CHAR = /[A-Za-z\u00C0-\u024F]/;

/**
 * Picks the line direction from the card's own script: any Arabic letter keeps
 * the card right-to-left; Latin-only lines (English, French) lay out left-to-right
 * so a blank box sits between the words before it (left) and after it (right).
 */
export function textCardDirection(
  content: Pick<TextCardContent, 'before' | 'after'>,
): TextCardDirection {
  const text = `${content.before} ${content.after}`;
  if (ARABIC_CHAR.test(text)) return 'rtl';
  if (LATIN_CHAR.test(text)) return 'ltr';
  return 'rtl';
}

/** A text run centred on (cx, baseline). */
const textAt = (
  text: string,
  cx: number,
  baseline: number,
  size: number,
  weight: number,
  fill = INK,
  direction: TextCardDirection = 'rtl',
): string =>
  `<text x="${r(cx)}" y="${r(baseline)}" text-anchor="middle" direction="${direction}" font-family="${TEXT_CARD_FONT}" font-weight="${weight}" font-size="${size}" fill="${fill}">${escapeXml(text)}</text>`;

/**
 * Where a glyph's baseline sits in a line box of the given height: the
 * centre of the box, lowered by a third of the font size. Noto Kufi's
 * letters sit on that line with their dots and marks above and below.
 */
const baselineIn = (top: number, boxHeight: number, size: number): number =>
  top + boxHeight / 2 + size * 0.33;

export interface TextCardDrawing {
  svg: string;
  /** Pixel size of the drawing (already scaled). */
  width: number;
  height: number;
  /** For a player who cannot see it: what the card says. */
  altText: string;
  size: number;
  lines: number;
}

/**
 * The card as SVG. `measure` gives a run's width in CSS pixels, from the
 * renderer that will draw it; every run `textCardRuns` lists is asked for.
 */
export function textCardSvg(
  content: TextCardContent,
  measure: (run: TextCardRun) => number,
): TextCardDrawing {
  const size = textCardFontSize(content.length);
  const tatweel = measure({ text: 'ـ', size, weight: 800 });
  const space = Math.max(
    size * 0.15,
    measure({ text: 'ـ ـ', size, weight: 800 }) - 2 * tatweel,
  );
  // The box: min-width 2.2em, and a margin of 0.15em on each side.
  const blankWidth = 2.2 * size;
  const blankMargin = 0.15 * size;
  const tokens: Token[] = [
    ...words_(content.before).map((word) => ({
      word,
      width: measure({ text: word, size, weight: 800 }),
    })),
    ...(content.kind === 'lyric'
      ? [{ blank: true as const, width: blankWidth + 2 * blankMargin }]
      : []),
    ...words_(content.after).map((word) => ({
      word,
      width: measure({ text: word, size, weight: 800 }),
    })),
  ];
  const lines = balanceLines(tokens, space, TEXT_CARD_TEXT_WIDTH);
  const lineBox = size * LINE_HEIGHT;

  const cardX = MARGIN;
  const cardY = MARGIN;
  const innerX = cardX + BORDER + FRAME_PAD;
  const innerWidth = TEXT_CARD_WIDTH - 2 * (BORDER + FRAME_PAD);
  const panelY = cardY + BORDER + FRAME_PAD;
  const panelHeight =
    2 * PANEL_BORDER +
    PANEL_PAD_TOP +
    lines.length * lineBox +
    PANEL_PAD_BOTTOM;
  const cardHeight = 2 * (BORDER + FRAME_PAD) + panelHeight;
  const width = MARGIN + TEXT_CARD_WIDTH + SHADOW_X + MARGIN;
  const height = cardY + cardHeight + SHADOW_Y + MARGIN;
  const centre = innerX + innerWidth / 2;

  const parts: string[] = [];
  // The card, its hard shadow first.
  parts.push(
    `<rect x="${cardX + SHADOW_X}" y="${cardY + SHADOW_Y}" width="${TEXT_CARD_WIDTH}" height="${r(cardHeight)}" rx="${RADIUS}" fill="${INK}"/>`,
    `<rect x="${cardX + BORDER / 2}" y="${cardY + BORDER / 2}" width="${TEXT_CARD_WIDTH - BORDER}" height="${r(cardHeight - BORDER)}" rx="${RADIUS - BORDER / 2}" fill="${CARD}" stroke="${INK}" stroke-width="${BORDER}"/>`,
    `<rect x="${innerX + PANEL_BORDER / 2}" y="${panelY + PANEL_BORDER / 2}" width="${innerWidth - PANEL_BORDER}" height="${r(panelHeight - PANEL_BORDER)}" rx="${PANEL_RADIUS - PANEL_BORDER / 2}" fill="${PANEL}" stroke="${INK}" stroke-width="${PANEL_BORDER}"/>`,
  );

  // The text, line by line, in the card's own script direction.
  const direction = textCardDirection(content);
  const rtl = direction === 'rtl';
  const blankMark = rtl ? '؟' : '?';
  const textTop = panelY + PANEL_BORDER + PANEL_PAD_TOP;
  lines.forEach((line, index) => {
    const top = textTop + index * lineBox;
    const baseline = baselineIn(top, lineBox, size);
    let cursor = rtl ? centre + line.width / 2 : centre - line.width / 2;
    // Consecutive words are drawn as one run, so the shaper joins them as
    // it would in a sentence; only the box splits a line.
    let run: string[] = [];
    let runWidth = 0;
    const flush = () => {
      if (!run.length) return;
      const cx = rtl ? cursor - runWidth / 2 : cursor + runWidth / 2;
      parts.push(
        textAt(run.join(' '), cx, baseline, size, 800, INK, direction),
      );
      cursor = rtl ? cursor - (runWidth + space) : cursor + (runWidth + space);
      run = [];
      runWidth = 0;
    };
    for (const token of line.tokens) {
      if ('blank' in token) {
        flush();
        const boxX = rtl
          ? cursor - blankMargin - blankWidth
          : cursor + blankMargin;
        const boxHeight = size * 1.2;
        const boxY = top + (lineBox - boxHeight) / 2;
        const stroke = Math.max(2, 0.06 * size);
        parts.push(
          `<rect x="${r(boxX + stroke / 2)}" y="${r(boxY + stroke / 2)}" width="${r(blankWidth - stroke)}" height="${r(boxHeight - stroke)}" rx="${r(0.3 * size)}" fill="${BLANK}" stroke="${INK}" stroke-width="${r(stroke)}" stroke-dasharray="${r(stroke * 3)} ${r(stroke * 2)}"/>`,
          textAt(
            blankMark,
            boxX + blankWidth / 2,
            baselineIn(boxY, boxHeight, size),
            size,
            900,
            INK,
            direction,
          ),
        );
        cursor = rtl
          ? cursor - (token.width + space)
          : cursor + (token.width + space);
      } else {
        runWidth += (run.length ? space : 0) + token.width;
        run.push(token.word);
      }
    }
    flush();
  });

  const scaledWidth = Math.round(width * TEXT_CARD_SCALE);
  const scaledHeight = Math.round(height * TEXT_CARD_SCALE);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${scaledWidth}" height="${scaledHeight}" viewBox="0 0 ${r(width)} ${r(height)}">${parts.join('')}</svg>`;
  const spoken =
    content.kind === 'lyric'
      ? `${content.before} … ${content.after}`.trim()
      : content.before;
  return {
    svg,
    width: scaledWidth,
    height: scaledHeight,
    altText: spoken,
    size,
    lines: lines.length,
  };
}
