import { PUZZLE_FONT_FAMILY, W, H, INK, PAPER, GOLD } from './composed-kit';
import { flagCircleSvg } from './country-flags';
import { drawableClubLineups } from './football/club-lineups';
import { CUP_RECORDS } from './football/cup-finals';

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

const PITCH_LINE = '#FFFFFF';
const SHIRT = '#F6F1E7';

/**
 * Akwaan's own identity, as `frontend/src/app/globals.css` sets it: a warm
 * room, a navy card with a hard unblurred shadow, and gold used sparingly.
 * The board is that card — the same sticker every game surface is, so a
 * lineup is recognisably ours and not a broadcaster's graphic.
 *
 * INK and PAPER already carry the navy and the card, so only the room, the
 * grass and the restrained gold are named here. The grass is mown in bands
 * because a flat green rectangle reads as a diagram, and this is a pitch.
 */
const ROOM = '#F3EFE7';
const BRAND_GOLD = '#D6B36B';
const GRASS = '#2F7D4F';
const GRASS_STRIPE = '#2A7149';

/** The card: a navy outline over a hard, unblurred navy shadow. */
const sticker = (
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  radius = 22,
): string =>
  `<rect x="${x + 5}" y="${y + 6}" width="${w}" height="${h}" rx="${radius}" fill="${INK}"/>` +
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${radius}" fill="${fill}" stroke="${INK}" stroke-width="3"/>`;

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
  if (
    drawing.rows.some((row) => row.cells.length !== drawing.headings.length)
  ) {
    throw new Error('every row must carry one cell per heading');
  }

  const rows = drawing.rows.length;
  const colCount = drawing.headings.length;
  const tableW = 880;
  const left = (W - tableW) / 2;
  const right = left + tableW;
  const rowH = Math.min(66, Math.floor(400 / rows));
  const nameW = tableW - colCount * 120;

  // The same card the lineup board is, so the two families read as one set:
  // a navy outline over a hard, unblurred shadow, on the warm room.
  const cardW = tableW + 56;
  const cardX = (W - cardW) / 2;
  const cardH = rows * rowH + 76;
  const cardY = Math.max(140, (H - cardH) / 2 + 26);
  const top = cardY + 62;

  const parts: string[] = [];
  // The title carries the edition, which this family may say: the answer is
  // a side in the group, not the edition the group belongs to.
  parts.push(text(drawing.title, W / 2, cardY - 34, 36, INK, 700));
  parts.push(sticker(cardX, cardY, cardW, cardH, PAPER));

  // Headings run right to left: the name column is rightmost in Arabic.
  parts.push(text('الفريق', right - nameW / 2, cardY + 36, 23, '#6B6F85', 700));
  drawing.headings.forEach((heading, index) => {
    const x = right - nameW - index * 120 - 60;
    parts.push(text(heading, x, cardY + 36, 23, '#6B6F85', 700));
  });

  drawing.rows.forEach((row, index) => {
    const y = top + index * rowH;
    const unknown = row.team === null;
    // The withheld row is the gold pill the round sits on elsewhere, filled
    // rather than outlined: on a card this busy an outline reads as a border
    // and not as the thing being asked about.
    parts.push(
      unknown
        ? `<rect x="${left}" y="${y}" width="${tableW}" height="${rowH - 8}" rx="${(rowH - 8) / 2}" fill="${BRAND_GOLD}" stroke="${INK}" stroke-width="3"/>`
        : `<rect x="${left}" y="${y}" width="${tableW}" height="${rowH - 8}" rx="10" fill="#FFFFFF" stroke="${INK}" stroke-width="1.5" opacity="0.92"/>`,
    );
    parts.push(
      text(
        row.team ?? '؟',
        right - nameW / 2,
        y + rowH / 2 + 7,
        unknown ? 34 : 28,
        INK,
        700,
      ),
    );
    row.cells.forEach((cell, cellIndex) => {
      const x = right - nameW - cellIndex * 120 - 60;
      // A signed goal difference reads "+3", not "3+": numbers are drawn
      // left-to-right whatever the surrounding text does.
      parts.push(
        text(
          String(cell),
          x,
          y + rowH / 2 + 6,
          26,
          INK,
          unknown ? 700 : 400,
          'middle',
          'ltr',
        ),
      );
    });
  });

  return frame(parts.join(''), ROOM);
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
  /**
   * A country code per player for a board that also shows names.
   *
   * A national side's eleven all carry one flag, which says nothing a reader
   * could not read off the names — but it says at a glance *whose* lineup
   * this is, and it costs nothing: the flags are already on disk, where a
   * face is a picture somebody has to find and check (owner, 2026-12-01).
   * A face still wins where one is on hand.
   */
  flags?: readonly string[];
  /**
   * A picture for each badge, in the order of `labels`, when every player has
   * one. Partly filled is not drawn: the caller passes all eleven or none.
   */
  faces?: readonly string[];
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
  if (drawing.flags && drawing.flags.length !== drawing.labels.length) {
    throw new Error('a flag per player, or none at all');
  }

  const named = drawing.kind === 'names';
  const pitchW = named ? 900 : 620;
  const pitchH = drawing.title ? 500 : 560;
  const px = (W - pitchW) / 2;
  const py = drawing.title ? 136 : 62;
  const radius = named ? 26 : 34;

  const parts: string[] = [];

  if (drawing.title) {
    // The round, on the gold pill. It is the only word on the board, and it
    // never names the year or either side.
    const pillW = Math.max(190, drawing.title.length * 19 + 72);
    parts.push(
      sticker(W / 2 - pillW / 2, 46, pillW, 52, BRAND_GOLD, 26),
      text(drawing.title, W / 2, 81, 25, INK, 700),
    );
  }

  // Mown bands as a pattern rather than stripes clipped to the card: the
  // fill follows the rounded corners on its own, and the drawing keeps one
  // clip path per badge and none of its own.
  const bandH = pitchH / 8;
  parts.push(
    `<pattern id="grass" x="${px}" y="${py}" width="${pitchW}" height="${bandH * 2}" patternUnits="userSpaceOnUse">` +
      `<rect width="${pitchW}" height="${bandH}" fill="${GRASS}"/>` +
      `<rect y="${bandH}" width="${pitchW}" height="${bandH}" fill="${GRASS_STRIPE}"/>` +
      `</pattern>`,
    sticker(px, py, pitchW, pitchH, 'url(#grass)'),
  );

  const mark = `fill="none" stroke="${PITCH_LINE}" stroke-width="2.5" opacity="0.55"`;
  const cx = px + pitchW / 2;
  parts.push(
    `<rect x="${px + 22}" y="${py + 22}" width="${pitchW - 44}" height="${pitchH - 44}" rx="8" ${mark}/>`,
    `<line x1="${px + 22}" y1="${py + pitchH / 2}" x2="${px + pitchW - 22}" y2="${py + pitchH / 2}" ${mark}/>`,
    `<circle cx="${cx}" cy="${py + pitchH / 2}" r="64" ${mark}/>`,
    `<rect x="${cx - 115}" y="${py + 22}" width="230" height="64" ${mark}/>`,
    `<rect x="${cx - 115}" y="${py + pitchH - 86}" width="230" height="64" ${mark}/>`,
  );

  // The goalkeeper stands at the bottom and the attack runs upward.
  const bands = drawing.shape.length;
  const top = py + pitchH * 0.07;
  const usable = pitchH * 0.86;
  let label = 0;
  drawing.shape.forEach((count, band) => {
    const y = top + (usable * (bands - band)) / (bands + 1);
    for (let index = 0; index < count; index += 1) {
      // Right to left across the band: the first player of a line is its
      // RIGHT back, right midfielder, right winger — the order a match report
      // lists them in, and the order the data is recorded in.
      //
      // Drawn left to right it came out mirrored, and a mirrored board is
      // worse than a plain one: a reader who knows Real Madrid sees Carvajal
      // at left back and concludes it is not Real Madrid (owner, 2026-12-01).
      const x = px + (pitchW * (count - index)) / (count + 1);
      const cy = named ? y - 8 : y;
      const value = drawing.labels[label];
      const id = `${band}${index}`;

      // What goes in the badge, in order of what it is worth: a face, then
      // the flag, then an empty shirt. The ring and the shadow are the same
      // whichever it is, so the eleven read as one set.
      const code = named ? drawing.flags?.[label] : value;
      const face = named ? drawing.faces?.[label] : undefined;
      parts.push(
        `<circle cx="${x + 2}" cy="${cy + 3}" r="${radius}" fill="${INK}" opacity="0.45"/>`,
      );
      if (face) {
        // The clip and the picture sit on different elements, as they must —
        // a clip path resolves in the coordinate system of the element
        // referencing it, and a circle written beside the scale would shrink
        // with the picture and land off the badge, which is how every flag
        // first rendered empty.
        parts.push(
          `<clipPath id="p${id}-clip"><circle cx="${x}" cy="${cy}" r="${radius}"/></clipPath>`,
          `<image href="${esc(face)}" x="${x - radius}" y="${cy - radius}" width="${radius * 2}" height="${radius * 2}" preserveAspectRatio="xMidYMid slice" clip-path="url(#p${id}-clip)"/>`,
        );
      } else {
        const flag = code ? flagCircleSvg(code, x, cy, radius, id) : null;
        if (flag) {
          parts.push(flag);
        } else {
          parts.push(
            `<circle cx="${x}" cy="${cy}" r="${radius}" fill="${SHIRT}"/>`,
          );
          // A flag this host does not carry still has to show something, or
          // the eleven would be a ten.
          if (!named && value) {
            parts.push(text(value.toUpperCase(), x, cy + 8, 20, INK, 700));
          }
        }
      }
      parts.push(
        `<circle cx="${x}" cy="${cy}" r="${radius}" fill="none" stroke="${INK}" stroke-width="3"/>`,
      );

      if (named) {
        // A circle cannot hold «ليزارازو», so the name sits on a plate under
        // the badge — dark enough to read over any part of the grass.
        const plate = Math.max(88, value.length * 11.5 + 26);
        parts.push(
          `<rect x="${x - plate / 2}" y="${cy + 25}" width="${plate}" height="26" rx="13" fill="${INK}" opacity="0.9"/>`,
          text(
            value,
            x,
            cy + 43,
            value.length > 12 ? 13 : 14.5,
            PITCH_LINE,
            700,
          ),
        );
      }
      label += 1;
    }
  });

  return frame(parts.join(''), ROOM);
}

/* ------------------------------------------------------------------ */
/* 3. The composed item: a group table with one side withheld          */
/* ------------------------------------------------------------------ */

import { createHash } from 'crypto';
import {
  WORLD_CUP_GROUPS,
  WorldCupGroup,
  isHostGroup,
  isUpsetGroup,
} from './football-groups';
import {
  MATCH_LINEUPS,
  TEAM_FLAG_CODES,
  lineupNames,
  lineupShape,
} from './football/match-lineups';

export const GROUP_MISSING_VARIANTS = [
  'winner-hidden',
  'runner-hidden',
  'host-group',
  'upset-group',
] as const;

export type GroupMissingVariant = (typeof GROUP_MISSING_VARIANTS)[number];

export interface ComposedGroupItem {
  familyKey: 'group-missing-side';
  variantKey: GroupMissingVariant;
  variant: string;
  prompt: string;
  acceptedAnswers: string[];
  altText: string;
  concept: string;
  factualClaim: string;
  svg: string;
}

const pick = <T>(items: readonly T[], seed: string): T =>
  items[
    createHash('sha256').update(seed).digest().readUInt32BE(0) % items.length
  ];

/** Where in a batch an item sits, so a pool is walked rather than re-drawn. */
export interface BatchPlace {
  /** Stable across the batch — the job, not the candidate. */
  seed: string;
  /** This item's place in it, from 0. */
  ordinal: number;
  /** What the library already holds, for a family that asks each thing once. */
  usedEntityIds?: readonly string[];
}

/**
 * The next item of a pool for this place in the batch.
 *
 * `pick` hashes a seed that differs for every candidate, so two candidates
 * land on the same entry as often as chance allows: fourteen drawn from six
 * lineups came back with five distinct boards (owner, 2026-12-01). Walking
 * from one starting point gives every item a different entry until the pool
 * runs out, and gives the same job the same items when it is recovered.
 */
export const walk = <T>(
  items: readonly T[],
  place: BatchPlace | undefined,
  fallbackSeed: string,
): T => {
  if (!place) return pick(items, fallbackSeed);
  const start =
    createHash('sha256').update(place.seed).digest().readUInt32BE(0) %
    items.length;
  return items[(start + place.ordinal) % items.length];
};

/**
 * Draws a finished group with one row withheld and asks which side is missing.
 *
 * The prompt carries no year: the Bomb rule is that the picture is the
 * question, and the table's own title says which tournament it is. The answer
 * and the drawing come from the same four rows, so the item cannot disagree
 * with itself.
 */
export function composeGroupMissing(
  seed: string,
  variantKey?: string,
): ComposedGroupItem {
  const variant: GroupMissingVariant =
    variantKey &&
    (GROUP_MISSING_VARIANTS as readonly string[]).includes(variantKey)
      ? (variantKey as GroupMissingVariant)
      : pick(GROUP_MISSING_VARIANTS, `${seed}:variant`);

  const pool: readonly WorldCupGroup[] =
    variant === 'host-group'
      ? WORLD_CUP_GROUPS.filter(isHostGroup)
      : variant === 'upset-group'
        ? WORLD_CUP_GROUPS.filter(isUpsetGroup)
        : WORLD_CUP_GROUPS;
  const group = pick(pool.length ? pool : WORLD_CUP_GROUPS, `${seed}:group`);

  // Which row goes blank. The two group-flavoured variants still have to
  // withhold somebody, and the side worth asking about is one that went
  // through.
  const hidden =
    variant === 'runner-hidden'
      ? 1
      : variant === 'winner-hidden'
        ? 0
        : createHash('sha256').update(`${seed}:row`).digest()[0] % 2;

  const answer = group.table[hidden].team;
  const names: Record<GroupMissingVariant, string> = {
    'winner-hidden': 'المتصدر مخفي',
    'runner-hidden': 'الوصيف مخفي',
    'host-group': 'مجموعة المضيف',
    'upset-group': 'مجموعة المفاجأة',
  };

  return {
    familyKey: 'group-missing-side',
    variantKey: variant,
    variant: names[variant],
    prompt: 'مين المنتخب الناقص من الجدول؟',
    acceptedAnswers: [answer],
    altText: `جدول المجموعة ${group.letter} من مونديال ${group.host} ${group.year}، وصف واحد مخفي`,
    concept: `world-cup-group:${group.year}:${group.letter}`,
    factualClaim: `في مونديال ${group.host} ${group.year}، ضمت المجموعة ${group.letter} ${group.table.map((row) => row.team).join('، ')}، وأنهى ${answer} المجموعة في المركز ${hidden + 1} بـ${group.table[hidden].points} نقاط.`,
    svg: tableSvg({
      // A comma, not an em dash: the composer font has no «—», and the
      // title would render as an empty box.
      title: `مجموعة ${group.letter}، مونديال ${group.host} ${group.year}`,
      headings: ['نقاط', 'فرق', 'لعب'],
      rows: group.table.map((row, index) => ({
        team: index === hidden ? null : row.team,
        cells: [
          row.points,
          row.difference > 0 ? `+${row.difference}` : String(row.difference),
          3,
        ],
      })),
    }),
  };
}

/* ------------------------------------------------------------------ */
/* 4. The composed item: eleven of a squad, and which edition it is    */
/* ------------------------------------------------------------------ */

/** One crest, or null when the library holds none for that club. */
export type CrestLookup = (club: string) => string | null;

const PATH_BOX = 116;
const PATH_GAP = 66;

/**
 * A career path drawn as crests: club, arrow, club, arrow, club, «؟».
 *
 * All the crests or none. Two badges and a written name reads as a picture
 * that failed to load, and the card is better off as the text question it
 * has always been — so this returns null and the slot keeps its words.
 *
 * No frame and no circle behind a crest. A crest is not a face: it has its
 * own outline, and a round mask cuts the top off a shield. Each sits inside
 * the same invisible box and is fitted whole, so a tall shield and a wide
 * oval take the same room and the row stays even. Owner, 2026-12-01.
 */
export function careerPathSvg(
  stops: readonly string[],
  crestFor: CrestLookup,
): string | null {
  if (stops.length < 2 || stops.length > 5) return null;
  const crests = stops.map((club) => crestFor(club));
  if (crests.some((url) => !url)) return null;

  const cells = stops.length + 1; // the stops, then the question mark
  const width = cells * PATH_BOX + (cells - 1) * PATH_GAP + 72;
  const height = 236;
  const mid = 136;
  const first = width - 36 - PATH_BOX / 2; // right to left

  const parts: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" direction="rtl">`,
    `<rect width="${width}" height="${height}" fill="#ffffff"/>`,
    `<text x="${width / 2}" y="48" text-anchor="middle" font-size="25" font-weight="bold" fill="${INK}" font-family="${PUZZLE_FONT_FAMILY}">من اللاعب؟</text>`,
  ];

  const centre = (index: number) => first - index * (PATH_BOX + PATH_GAP);

  crests.forEach((url, index) => {
    const x = centre(index);
    parts.push(
      `<image href="${esc(url as string)}" x="${x - PATH_BOX / 2}" y="${mid - PATH_BOX / 2}" width="${PATH_BOX}" height="${PATH_BOX}" preserveAspectRatio="xMidYMid meet"/>`,
    );
  });

  for (let index = 0; index < cells - 1; index += 1) {
    const x = centre(index) - (PATH_BOX + PATH_GAP) / 2;
    parts.push(
      `<path d="M${x + 22},${mid} L${x - 22},${mid}" stroke="#64748b" stroke-width="3" stroke-linecap="round"/>`,
      `<path d="M${x - 22},${mid} l12,-8 M${x - 22},${mid} l12,8" stroke="#64748b" stroke-width="3" fill="none" stroke-linecap="round"/>`,
    );
  }

  const last = centre(cells - 1);
  parts.push(
    `<text x="${last}" y="${mid + 20}" text-anchor="middle" font-size="54" font-weight="bold" fill="${GOLD}" font-family="${PUZZLE_FONT_FAMILY}">؟</text>`,
    '</svg>',
  );
  return parts.join('');
}

/** The one variant: eleven flags, and the club is the answer. */
export const LINEUP_FLAGS_VARIANTS = ['by-nationalities'] as const;

export type LineupFlagsVariant = (typeof LINEUP_FLAGS_VARIANTS)[number];

export interface ComposedLineupFlagsItem {
  familyKey: 'lineup-flags';
  variantKey: LineupFlagsVariant;
  variant: string;
  prompt: string;
  /** For القنبلة, which takes a typed or spoken club name. */
  acceptedAnswers: string[];
  /**
   * For اقرأ خصمك, which resolves a chosen option and cannot read a typed
   * answer. Absent when the Scope has too few real clubs to offer a choice:
   * the card then suits القنبلة only, and a slot asking for options gets
   * nothing rather than a card its mechanic will refuse.
   */
  options?: { id: string; label: string }[];
  correctOptionId?: string;
  altText: string;
  concept: string;
  factualClaim: string;
  svg: string;
}

/**
 * Three other clubs that really contested a final in this Scope.
 *
 * Distractors are never invented. A club that never reached a final is a
 * wrong answer a knowledgeable player can dismiss without looking at the
 * picture, which costs the question its whole point.
 */
function rivalClubs(
  scopeKey: string | undefined,
  answer: string,
  seed: string,
): string[] {
  const record = CUP_RECORDS.find((entry) => entry.scopeKey === scopeKey);
  const names = new Set<string>();
  for (const final of record?.finals ?? []) {
    if (final.winner !== answer) names.add(final.winner);
    if (final.opponent !== answer) names.add(final.opponent);
  }
  const pool = [...names].sort();
  const chosen: string[] = [];
  for (let index = 0; index < 3 && pool.length; index += 1) {
    const at =
      createHash('sha256')
        .update(`${seed}:rival:${index}`)
        .digest()
        .readUInt32BE(0) % pool.length;
    chosen.push(pool.splice(at, 1)[0]);
  }
  return chosen;
}

/**
 * Eleven flags on a pitch, and the club that fielded them.
 *
 * Declines when the Scope holds no eleven that can be read from its flags —
 * see `clubLineupProblems`. The occasion is printed because it narrows
 * nothing on its own: dozens of clubs have played a Champions League final,
 * and the flags are what pick one.
 */
export function composeLineupFlags(
  seed: string,
  scopeKey?: string,
  variantKey?: string,
  place?: BatchPlace,
): ComposedLineupFlagsItem | null {
  const pool = drawableClubLineups(scopeKey);
  if (!pool.length) return null;

  const lineup = walk(pool, place, `${seed}:club-lineup`);
  const variant: LineupFlagsVariant =
    variantKey &&
    (LINEUP_FLAGS_VARIANTS as readonly string[]).includes(variantKey)
      ? (variantKey as LineupFlagsVariant)
      : 'by-nationalities';

  const rivals = rivalClubs(scopeKey, lineup.club, `${seed}:${lineup.club}`);
  const options =
    rivals.length === 3
      ? [lineup.club, ...rivals]
          .map((label, index) => ({
            label,
            order: createHash('sha256')
              .update(`${seed}:order:${index}`)
              .digest()
              .readUInt32BE(0),
          }))
          .sort((left, right) => left.order - right.order)
          .map((entry, index) => ({ id: `o${index + 1}`, label: entry.label }))
      : undefined;

  return {
    familyKey: 'lineup-flags',
    variantKey: variant,
    variant: 'من الجنسيات',
    // The house phrasing, which the Bomb guidance already uses for a place:
    // «وش النادي صاحب هذا الملعب؟» (owner, 2026-12-01). The earlier wording
    // broke on a dash the ear does not hear, and spent a word explaining the
    // picture to someone who is looking at it.
    prompt: 'وش النادي صاحب هذي التشكيلة؟',
    acceptedAnswers: [lineup.club],
    ...(options
      ? {
          options,
          correctOptionId: options.find(
            (option) => option.label === lineup.club,
          )!.id,
        }
      : {}),
    altText: `أحد عشر علمًا على ملعب، تشكيلة نادٍ في ${lineup.occasion}`,
    concept: `club-lineup-flags:${lineup.club}:${lineup.occasion}`,
    factualClaim: `جنسيات تشكيلة ${lineup.club} في ${lineup.occasion} كانت ${lineup.countries.join('، ')} بترتيب المراكز من الحارس إلى الهجوم.`,
    svg: lineupSvg({
      // Never the club, and never the two sides: either would be the answer
      // printed on the picture.
      title: lineup.occasion,
      shape: lineup.bands,
      kind: 'flags',
      labels: lineup.countries,
    }),
  };
}

/**
 * One question, one template.
 *
 * There were two — one answered by the year, one by the host country — and a
 * batch showed the same eleven twice under «في أي مونديال؟» and «في مونديال
 * أي بلد؟» (owner, 2026-12-01). They are the same fact said two ways: a
 * player who answers «أمريكا» to the year question is right, and was being
 * marked wrong. The two readings are now two accepted answers to one
 * question, not two questions.
 */
export const SQUAD_EDITION_VARIANTS = ['edition'] as const;

export type SquadEditionVariant = (typeof SQUAD_EDITION_VARIANTS)[number];

export interface ComposedSquadItem {
  familyKey: 'squad-edition';
  variantKey: SquadEditionVariant;
  variant: string;
  prompt: string;
  acceptedAnswers: string[];
  altText: string;
  concept: string;
  factualClaim: string;
  svg: string;
}

/**
 * The eleven that started a World Cup match, and the player names the edition.
 *
 * The owner's reference is the lineup graphic a fan knows on sight: eleven on
 * a pitch in their positions. An earlier build drew eleven from the squad list
 * instead, which was wrong twice over — it was not the picture he asked for,
 * and eleven squad members in a formation claim a shape nobody played
 * (2026-11-30).
 *
 * The card shows the round and nothing else: the year, the two sides or the
 * side's own name would each hand the answer over.
 *
 * The answer is the edition, and an edition has two names. Both are accepted
 * — except where the host would be guessable without knowing the edition at
 * all: a co-hosted one has no single country to name, and when a side played
 * at home its own names say which country it is. There the year stands alone.
 */
/**
 * A lookup for one player's face, or null.
 *
 * Injected rather than imported: the composer is a pure function and the
 * faces live in the library, behind the database. The composer still owns the
 * all-eleven-or-none decision, because it is the only place that knows which
 * lineup the seed picked.
 */
export type FaceLookup = (name: string) => string | null;

export function composeSquadEdition(
  seed: string,
  variantKey?: string,
  faceFor?: FaceLookup,
  place?: BatchPlace,
): ComposedSquadItem | null {
  const variant: SquadEditionVariant =
    variantKey &&
    (SQUAD_EDITION_VARIANTS as readonly string[]).includes(variantKey)
      ? (variantKey as SquadEditionVariant)
      : pick(SQUAD_EDITION_VARIANTS, `${seed}:variant`);

  if (!MATCH_LINEUPS.length) return null;

  const lineup = walk(MATCH_LINEUPS, place, `${seed}:lineup`);
  // Naming the host is naming the edition — unless the host is no secret.
  const hostIsAnAnswer = lineup.singleHost && lineup.host !== lineup.team;
  const answers = [
    String(lineup.year),
    ...(hostIsAnAnswer ? [lineup.host] : []),
  ];

  const names = lineupNames(lineup);
  const looked = faceFor ? names.map((name) => faceFor(name)) : [];
  const faces =
    looked.length === names.length &&
    looked.every((url): url is string => !!url)
      ? looked
      : undefined;

  return {
    familyKey: 'squad-edition',
    variantKey: variant,
    variant: 'المونديال',
    prompt: 'هذي التشكيلة من أي مونديال؟',
    acceptedAnswers: answers,
    altText: `تشكيلة منتخب على الملعب بمراكزها، من ${lineup.round} في مونديال`,
    concept: `world-cup-lineup:${lineup.year}:${lineup.team}:${lineup.opponent}:${lineup.round}`,
    factualClaim: `${lineupNames(lineup).join('، ')} بدأوا مباراة ${lineup.team} ضد ${lineup.opponent} في ${lineup.round} بمونديال ${lineup.host} ${lineup.year}.`,
    svg: lineupSvg({
      // The round alone: it narrows nothing by itself, and the two sides or
      // the year would be the answer printed on the picture.
      title: lineup.round,
      shape: lineupShape(lineup),
      kind: 'names',
      labels: names,
      // One flag, eleven times: it names the side at a glance and costs
      // nothing, where a face is a picture somebody has to find and check.
      ...(TEAM_FLAG_CODES[lineup.team]
        ? { flags: names.map(() => TEAM_FLAG_CODES[lineup.team]) }
        : {}),
      // All eleven or none. Ten faces and a blank reads as a broken board, so
      // a single missing face drops the whole set and the badge shows the
      // flag instead.
      ...(faces ? { faces } : {}),
    }),
  };
}
