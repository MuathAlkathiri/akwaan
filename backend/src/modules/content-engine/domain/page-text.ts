import { nameWords } from './thing-names';

/**
 * What a person reads on an HTML page, one block a line. No parser is
 * installed and none is needed: the text is only compared with sentences.
 * One pass over the page, whatever it holds.
 */
const HIDDEN = new Set([
  'script',
  'style',
  'noscript',
  'template',
  'svg',
  'iframe',
  'textarea',
  'select',
]);
/** Tags inside a line; any other ends it. */
const INLINE = new Set(
  'a abbr b bdi bdo cite code data del dfn em font i ins kbd mark q s small span strong sub sup time u var wbr'.split(
    ' ',
  ),
);
const NAMED: Readonly<Record<string, string>> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  ndash: '–',
  mdash: '—',
  lsquo: '‘',
  rsquo: '’',
  ldquo: '“',
  rdquo: '”',
  laquo: '«',
  raquo: '»',
  hellip: '…',
};

const decoded = (text: string): string =>
  text.replace(
    /&(?:#(\d{1,7})|#x([0-9a-f]{1,6})|([a-z]{2,8}));/gi,
    (entity, decimal?: string, hex?: string, name?: string) => {
      if (name) return NAMED[name.toLowerCase()] ?? entity;
      const code = decimal ? Number(decimal) : parseInt(hex!, 16);
      return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : ' ';
    },
  );

const tidy = (text: string): string =>
  decoded(text)
    .split('\n')
    .map((line) => line.replace(/\s+/gu, ' ').trim())
    .filter(Boolean)
    .join('\n');

/** Where a tag ends, past the quoted values it holds; -1 when a quote stays open. */
function tagEnd(html: string, open: number, firstClose: number): number {
  let close = firstClose;
  let at = open;
  for (;;) {
    // Only a quote that opens a value counts: «don't» in a tag is not one.
    const quote = /=\s*(["'])/g;
    quote.lastIndex = at;
    const found = quote.exec(html.slice(0, close));
    if (!found) return close;
    const end = html.indexOf(found[1], quote.lastIndex);
    if (end < 0) return -1;
    at = end + 1;
    if (end > close) {
      close = html.indexOf('>', at);
      if (close < 0) return -1;
    }
  }
}

export function pageText(html: string): { title: string; text: string } {
  const lower = html.toLowerCase();
  const out: string[] = [];
  let title = '';
  let at = 0;
  let close = -1;
  let quotesEnd = true;
  while (at < html.length) {
    const open = html.indexOf('<', at);
    if (open < 0) {
      out.push(html.slice(at));
      break;
    }
    // A line break of the source is a space on the page.
    out.push(html.slice(at, open).replace(/[\r\n]+/g, ' '));
    if (html.startsWith('<!--', open)) {
      const end = html.indexOf('-->', open + 4);
      if (end < 0) break;
      at = end + 3;
      continue;
    }
    // Looked for once, however many «<» stand before it.
    if (close < open) close = html.indexOf('>', open);
    if (close < 0) break;
    // «>» inside a quoted attribute does not end the tag. A page whose quotes
    // never close is read the plain way from there on, so it stays one pass.
    if (quotesEnd && /^<[a-z]/i.test(html.slice(open, open + 2))) {
      const end = tagEnd(html, open, close);
      if (end < 0) quotesEnd = false;
      else close = end;
    }
    const name = /^<\/?([a-z][a-z0-9-]*)/.exec(
      lower.slice(open, Math.min(close, open + 40)),
    )?.[1];
    if (!name) {
      // «5 < 6» is text; «<!doctype>» is not.
      const isText = !/[!?/]/.test(html[open + 1] ?? '');
      if (isText) out.push('<');
      at = isText ? open + 1 : close + 1;
      continue;
    }
    at = close + 1;
    if (html[open + 1] !== '/' && (HIDDEN.has(name) || name === 'title')) {
      if (html[close - 1] === '/') continue;
      const end = lower.indexOf(`</${name}`, at);
      if (end < 0) break;
      if (name === 'title' && !title) title = html.slice(at, end);
      at = end;
      continue;
    }
    if (!INLINE.has(name)) out.push('\n');
  }
  return {
    title: tidy(title.replace(/\s+/g, ' ')),
    text: tidy(out.join('')),
  };
}

/** Running text, not a menu, a table's cell or a heading. */
const isProse = (line: string): boolean =>
  line.length >= 60 && line.split(' ').length >= 9;

/** Of one page, what the reader model is shown about its subject. */
export const PAGE_CHARS = 2_500;
const MAX_LINE = 1_200;
/** Opening paragraphs kept whatever they name: they say what the page is about. */
const OPENING = 2;
const MENU = 5;

/**
 * The parts of a page worth reading about any of `names`, so a long page costs
 * a short read: what is written about it first, then the page's opening, then
 * the short lines that name it. A menu never takes the place of the text.
 * Nothing is written into them: a sentence is still the page's own.
 */
export function partsNaming(
  text: string,
  names: readonly string[],
  limit: number,
): string {
  if (text.length <= limit) return text;
  const lines = text.split('\n');
  const wanted = names.map((name) => nameWords(name).join(' ')).filter(Boolean);
  const named = lines.map((line) => {
    const words = ` ${nameWords(line).join(' ')} `;
    return wanted.some((name) => words.includes(name));
  });
  const prose = lines.map(isProse);
  const opening = new Set(
    prose.flatMap((is, index) => (is ? [index] : [])).slice(0, OPENING),
  );
  const near = (index: number) => named[index - 1] || named[index + 1];
  const rank = (index: number): number => {
    if (opening.has(index)) return 0;
    if (prose[index]) return named[index] ? 1 : near(index) ? 3 : 4;
    return named[index] || near(index) ? 2 : MENU;
  };
  const order = lines
    .map((_line, index) => index)
    .sort((a, b) => rank(a) - rank(b) || a - b);
  const kept: number[] = [];
  let size = 0;
  for (const index of order) {
    const length = Math.min(lines[index].length, MAX_LINE) + 1;
    if (rank(index) === MENU) break;
    if (size + length > limit) continue;
    size += length;
    kept.push(index);
  }
  // Nothing but bare lines: the top of the page is all there is.
  if (!kept.length) return text.slice(0, limit);
  return kept
    .sort((a, b) => a - b)
    .map((index) => lines[index].slice(0, MAX_LINE))
    .join('\n');
}
