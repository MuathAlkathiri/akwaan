import { PUZZLE_FONT_FAMILY, W, H, INK, PAPER, GOLD } from './composed-kit';
import { flagCircleSvg } from './country-flags';

/**
 * The pictures the engine draws for football (roadmap: "مركّب الصور").
 *
 * These differ from every other composer in the engine in one decisive way.
 * A puzzle composer *invents* its item: one seed sets the drawing and the
 * answer together, so the answer is correct by construction and nothing is
 * asked of a model. Football has no such luxury — a World Cup group and a
 * final's eleven are facts about the world, and no seed can produce them.
 *
 * So this module draws only. It is handed rows or a lineup that someone has
 * already established as true, and it renders them. It never invents a team,
 * a number or a name. Where the data comes from is a separate decision
 * (owner, 2026-11-29: football takes no generated content), and until a
 * reviewed dataset exists these drawings have nothing truthful to show.
 */

const PITCH = '#1F6B3A';
const PITCH_LINE = '#FFFFFF';
const SHIRT = '#F6F1E7';

const esc = (text: string): string =>
  text.replace(/[&<>"']/g, (ch) =>
    ch === '&'
      ? '&amp;'
      : ch === '<'
        ? '&lt;'
        : ch === '>'
          ? '&gt;'
          : ch === '"'
            ? '&quot;'
            : '&#39;',
  );

const frame = (body: string, background = PAPER): string =>
  [
    // xlink is declared because some vendored flags still use xlink:href on
    // <use>, and a document without the namespace fails to parse at all.
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`,
    `<rect width="${W}" height="${H}" fill="${background}"/>`,
    body,
    '</svg>',
  ].join('');

const text = (
  value: string,
  x: number,
  y: number,
  size: number,
  colour = INK,
  weight = 400,
  anchor = 'middle',
  dir: 'rtl' | 'ltr' = 'rtl',
): string =>
  `<text x="${x}" y="${y}" font-family="${PUZZLE_FONT_FAMILY}" font-size="${size}" font-weight="${weight}" fill="${colour}" text-anchor="${anchor}" direction="${dir}">${esc(value)}</text>`;

/* ------------------------------------------------------------------ */
/* 1. A group or standings table with one row withheld                 */
/* ------------------------------------------------------------------ */

export interface TableRow {
  /** The team's name, or null for the row the player must name. */
  team: string | null;
  /** Columns right of the name, in display order. Any length, same for all rows. */
  cells: readonly (string | number)[];
}

export interface TableDrawing {
  /** Shown above the table, e.g. "المجموعة الثالثة — مونديال قطر". */
  title: string;
  /** Column headings right of the name column, e.g. ["لعب", "فرق", "نقاط"]. */
  headings: readonly string[];
  rows: readonly TableRow[];
}

/**
 * Draws the table with the withheld row marked by a question mark. Exactly one
 * row may be withheld: two unknowns make a question with two answers.
 */
export function tableSvg(drawing: TableDrawing): string {
  const withheld = drawing.rows.filter((row) => row.team === null).length;
  if (withheld !== 1) {
    throw new Error(
      `a withheld-row table needs exactly one unnamed row, got ${withheld}`,
    );
  }
  if (drawing.rows.some((row) => row.cells.length !== drawing.headings.length)) {
    throw new Error('every row must carry one cell per heading');
  }

  const rows = drawing.rows.length;
  const colCount = drawing.headings.length;
  const tableW = 880;
  const left = (W - tableW) / 2;
  const right = left + tableW;
  const rowH = Math.min(68, Math.floor(420 / rows));
  const top = Math.max(150, (H - rows * rowH) / 2 + 30);
  const nameW = tableW - colCount * 120;

  const parts: string[] = [];
  parts.push(text(drawing.title, W / 2, 96, 42, INK, 700));

  // Headings run right to left: the name column is rightmost in Arabic.
  parts.push(text('الفريق', right - nameW / 2, top - 18, 26, '#6B6F85', 700));
  drawing.headings.forEach((heading, index) => {
    const x = right - nameW - index * 120 - 60;
    parts.push(text(heading, x, top - 18, 26, '#6B6F85', 700));
  });

  drawing.rows.forEach((row, index) => {
    const y = top + index * rowH;
    const unknown = row.team === null;
    parts.push(
      `<rect x="${left}" y="${y}" width="${tableW}" height="${rowH - 6}" rx="10" fill="${unknown ? '#FFFFFF' : SHIRT}" stroke="${unknown ? GOLD : '#DCD5C6'}" stroke-width="${unknown ? 4 : 2}"/>`,
    );
    parts.push(
      text(
        row.team ?? '؟',
        right - nameW / 2,
        y + rowH / 2 + 10,
        unknown ? 40 : 30,
        unknown ? GOLD : INK,
        700,
      ),
    );
    row.cells.forEach((cell, cellIndex) => {
      const x = right - nameW - cellIndex * 120 - 60;
      // A signed goal difference reads "+3", not "3+": numbers are drawn
      // left-to-right whatever the surrounding text does.
      parts.push(
        text(String(cell), x, y + rowH / 2 + 8, 28, INK, 400, 'middle', 'ltr'),
      );
    });
  });

  return frame(parts.join(''));
}

/* ------------------------------------------------------------------ */
/* 2. A lineup on a pitch                                              */
/* ------------------------------------------------------------------ */

/**
 * A lineup on a pitch. Two kinds, because the question decides what a shirt
 * may say:
 *
 * - `flags`: each player is the circular flag of his country, and the item
 *   asks which club fields that mix of nationalities. Names would give the
 *   club away.
 * - `names`: each player carries his own name, and the item asks which
 *   tournament this eleven played in. Nationalities would not identify an
 *   edition, only a country (owner, 2026-11-29).
 */
export interface LineupDrawing {
  /** Shown above the pitch, or omitted when the title would give the answer. */
  title?: string;
  /** Rows from the goalkeeper outward, e.g. [1, 4, 3, 3] for 4-3-3. */
  shape: readonly number[];
  kind: 'flags' | 'names';
  /**
   * One per player, goalkeeper first, read in the order of `shape`.
   * For `flags`, a two-letter country code (sa, br, de). For `names`, the
   * player's name as the picture should show it.
   */
  labels: readonly string[];
}

export function lineupSvg(drawing: LineupDrawing): string {
  const total = drawing.shape.reduce((sum, count) => sum + count, 0);
  if (total !== drawing.labels.length) {
    throw new Error(
      `the shape holds ${total} players but ${drawing.labels.length} labels were given`,
    );
  }
  if (drawing.shape[0] !== 1) {
    throw new Error('a lineup starts with one goalkeeper');
  }

  const pitchW = drawing.kind === 'names' ? 760 : 520;
  const pitchH = 600;
  const px = (W - pitchW) / 2;
  const py = drawing.title ? 62 : 38;

  const parts: string[] = [];
  if (drawing.title) parts.push(text(drawing.title, W / 2, 44, 34, INK, 700));

  parts.push(
    `<rect x="${px}" y="${py}" width="${pitchW}" height="${pitchH}" rx="8" fill="${PITCH}"/>`,
    `<rect x="${px + 8}" y="${py + 8}" width="${pitchW - 16}" height="${pitchH - 16}" fill="none" stroke="${PITCH_LINE}" stroke-width="3" opacity="0.7"/>`,
    `<line x1="${px + 8}" y1="${py + pitchH / 2}" x2="${px + pitchW - 8}" y2="${py + pitchH / 2}" stroke="${PITCH_LINE}" stroke-width="3" opacity="0.7"/>`,
    `<circle cx="${px + pitchW / 2}" cy="${py + pitchH / 2}" r="62" fill="none" stroke="${PITCH_LINE}" stroke-width="3" opacity="0.7"/>`,
    `<rect x="${px + pitchW / 2 - 110}" y="${py + 8}" width="220" height="86" fill="none" stroke="${PITCH_LINE}" stroke-width="3" opacity="0.7"/>`,
    `<rect x="${px + pitchW / 2 - 110}" y="${py + pitchH - 94}" width="220" height="86" fill="none" stroke="${PITCH_LINE}" stroke-width="3" opacity="0.7"/>`,
  );

  // The goalkeeper stands at the bottom and the attack runs upward.
  const bands = drawing.shape.length;
  let label = 0;
  drawing.shape.forEach((count, band) => {
    const y = py + pitchH - 72 - (band * (pitchH - 150)) / (bands - 1 || 1);
    for (let index = 0; index < count; index += 1) {
      const x = px + (pitchW * (index + 1)) / (count + 1);
      const value = drawing.labels[label];
      if (drawing.kind === 'flags') {
        const flag = flagCircleSvg(value, x, y, 32, `${band}${index}`);
        if (flag) {
          parts.push(flag);
        } else {
          // A flag this host does not carry still has to show something, or
          // the eleven would be a ten.
          parts.push(
            `<circle cx="${x}" cy="${y}" r="32" fill="${SHIRT}" stroke="${INK}" stroke-width="3"/>`,
          );
          parts.push(text(value.toUpperCase(), x, y + 8, 20, INK, 700));
        }
      } else {
        // The same circular badge the flags use, with the name beneath it:
        // a circle cannot hold «ليزارازو», and the two lineups have to look
        // like one family (owner, 2026-11-29). The badge is also where a face
        // goes the day the pictures exist.
        parts.push(
          `<circle cx="${x}" cy="${y}" r="32" fill="${SHIRT}" stroke="${INK}" stroke-width="3"/>`,
        );
        const size = value.length > 10 ? 17 : 19;
        parts.push(text(value, x, y + 56, size, PITCH_LINE, 700));
      }
      label += 1;
    }
  });

  return frame(parts.join(''));
}
