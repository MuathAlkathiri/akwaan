import {
  ComposedPuzzleDrawing,
  INK,
  PAPER,
  RED,
  asOptions,
  frame,
  sameReason,
  seededRandom,
  shuffled,
} from './composed-kit';
import {
  BLUE,
  DrawPlace,
  GREEN,
  WHITE,
  label,
  nextOf,
  onceEntityId,
} from './composed-fun-kit';

/**
 * «خريطة المترو» (owner, 2026-12-26): a small map with the start marked, and
 * one question about changing lines. The answer is found by search on the
 * same map that is drawn.
 */
export const METRO_VARIANTS = ['where-to-change', 'how-many-changes'] as const;

const ORANGE = '#F08A24';
const PURPLE = '#7D2BC9';
const LINES = [BLUE, GREEN, ORANGE, PURPLE] as const;
const STOPS = ['السوق', 'الجامعة', 'الحديقة', 'المتحف', 'المستشفى', 'المكتبة'];
const GOALS = ['المطار', 'الملعب', 'البحر', 'السينما', 'الفندق', 'المطعم'];

/** `المطار` after «ل»: للمطار. */
const to = (place: string): string => `لل${place.slice(2)}`;

const track = (d: string, colour: string): string =>
  // A gap of paper under each line: a crossing is not a station.
  `<path d="${d}" fill="none" stroke="${PAPER}" stroke-width="36"/>` +
  `<path d="${d}" fill="none" stroke="${colour}" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/>`;
const station = (x: number, y: number): string =>
  `<circle cx="${x}" cy="${y}" r="19" fill="${WHITE}" stroke="${INK}" stroke-width="8"/>`;
const start = (x: number, y: number): string =>
  `<circle cx="${x}" cy="${y}" r="26" fill="${INK}"/><circle cx="${x}" cy="${y}" r="10" fill="${WHITE}"/>`;

// ---------------------------------------------------------------------------
// «وين نبدّل الخط عشان نوصل المطار؟»
// ---------------------------------------------------------------------------

/** Which goal each line ends at: every line leaves its own column. */
export function tangles(): number[][] {
  const all: number[][] = [];
  const walk = (rest: number[], taken: number[]) => {
    if (!rest.length) all.push(taken);
    rest.forEach((one) =>
      walk(
        rest.filter((other) => other !== one),
        [...taken, one],
      ),
    );
  };
  walk([0, 1, 2, 3], []);
  return all.filter((ends) => ends.every((end, at) => end !== at));
}

interface Change {
  ends: readonly number[];
  line: number;
}

const CHANGES: Change[] = tangles().flatMap((ends) =>
  [0, 1, 2, 3].map((line) => ({ ends, line })),
);

function composeWhereToChange(
  seed: string,
  place?: DrawPlace,
): ComposedPuzzleDrawing {
  const random = seededRandom(`metro:where:${seed}`);
  const change = nextOf(CHANGES, 'metro-where', seed, place, (one) =>
    onceEntityId('metro-map', `where:${one.ends.join('')}:${one.line}`),
  );
  const stops = shuffled(STOPS, random).slice(0, 4);
  const goals = shuffled(GOALS, random).slice(0, 4);
  const x = (at: number) => 930 - at * 235;
  // Beside the stop above it, so a line going down never covers another.
  const goalX = (at: number) => x(at) - 75;
  const colours = shuffled(LINES, random);
  const goal = goals[change.ends[change.line]];
  const { options, correctOptionId } = asOptions(
    stops,
    stops[change.line],
    random,
  );
  const itemKey = `where:${change.ends.join('')}:${change.line}`;
  return {
    familyKey: 'metro-map',
    variantKey: 'where-to-change',
    variant: `${itemKey}:${goal}`,
    itemKey,
    prompt: `وين نبدّل الخط عشان نروح ${to(goal)}؟`,
    options,
    correctOptionId,
    distractorRationale: sameReason(
      options,
      correctOptionId,
      'الخط اللي يطلع من هالمحطة يوصل لمكان ثاني.',
    ),
    altText: 'خريطة مترو: خط أحمر وأربع محطات، يطلع من كل محطة خط',
    concept: 'Follow the lines of a metro map back to the right change.',
    factualClaim: `The line from stop ${change.line + 1} ends at goal ${change.ends[change.line] + 1}.`,
    svg: frame(
      change.ends
        .map((end, at) => {
          // Each line runs level at its own height, so none lie on another.
          const level = 285 + at * 62;
          return `<g data-from="${at}" data-to="${end}">${track(
            `M${x(at)} 150V${level}H${goalX(end)}V548`,
            colours[at],
          )}</g>`;
        })
        .join('') +
        track('M1120 150H130', RED) +
        start(1120, 150) +
        label('إحنا هنا', 1100, 80, 44) +
        stops
          .map((stop, at) => station(x(at), 150) + label(stop, x(at), 80, 44))
          .join('') +
        goals
          .map(
            (one, at) =>
              station(goalX(at), 552) + label(one, goalX(at), 622, 46),
          )
          .join(''),
    ),
  };
}

// ---------------------------------------------------------------------------
// «أقل كم تبديلة توصلنا للملعب؟»
// ---------------------------------------------------------------------------

/** Lines 0–2 run across, 3–5 run down. `joins[row][column]` is a station. */
export type Joins = ReadonlyArray<readonly boolean[]>;

/** The fewest changes from one line to another, or -1 if there is no way. */
export function fewestChanges(joins: Joins, from: number, goal: number) {
  const far = new Map([[from, 0]]);
  const queue = [from];
  while (queue.length) {
    const line = queue.shift()!;
    if (line === goal) return far.get(line)!;
    for (let other = 0; other < 6; other += 1) {
      const joined =
        line < 3 && other >= 3
          ? joins[line][other - 3]
          : line >= 3 && other < 3
            ? joins[other][line - 3]
            : false;
      if (joined && !far.has(other)) {
        far.set(other, far.get(line)! + 1);
        queue.push(other);
      }
    }
  }
  return -1;
}

interface Trip {
  joins: Joins;
  goal: number;
  changes: number;
}

/** Maps of four to six stations, from the top line, one to four changes. */
export const trips = (() => {
  let made: Trip[] | undefined;
  return (): Trip[] => {
    if (made) return made;
    made = [];
    for (let bits = 0; bits < 512; bits += 1) {
      const joins = [0, 1, 2].map((row) =>
        [0, 1, 2].map((column) => Boolean(bits & (1 << (row * 3 + column)))),
      );
      const count = joins.flat().filter(Boolean).length;
      if (count < 4 || count > 6) continue;
      for (let goal = 1; goal < 6; goal += 1) {
        const changes = fewestChanges(joins, 0, goal);
        if (changes >= 1 && changes <= 4) made.push({ joins, goal, changes });
      }
    }
    return made;
  };
})();

const TIMES = ['مرة وحدة', 'مرتين', 'ثلاث مرات', 'أربع مرات'];

function composeHowManyChanges(
  seed: string,
  place?: DrawPlace,
): ComposedPuzzleDrawing {
  const random = seededRandom(`metro:many:${seed}`);
  const keyOf = (trip: Trip) =>
    `many:${trip.joins.flat().map(Number).join('')}:${trip.goal}`;
  const trip = nextOf(
    trips(),
    'metro-many',
    seed,
    place,
    (one) => onceEntityId('metro-map', keyOf(one)),
    (one) => String(one.changes),
  );
  const goal = shuffled(GOALS, random)[0];
  const colours = shuffled([RED, ...LINES, '#5A6472'], random);
  const row = (at: number) => 175 + at * 170;
  const column = (at: number) => 860 - at * 260;
  // The goal is at the far end of its line, past the last crossing.
  const [goalX, goalY] =
    trip.goal < 3 ? [150, row(trip.goal)] : [column(trip.goal - 3), 612];
  const options = TIMES.map((time, at) => ({
    id: ['a', 'b', 'c', 'd'][at],
    label: time,
  }));
  const correctOptionId = options[trip.changes - 1].id;
  return {
    familyKey: 'metro-map',
    variantKey: 'how-many-changes',
    variant: `${keyOf(trip)}:${trip.changes}`,
    itemKey: keyOf(trip),
    prompt: `أقل كم مرة نبدّل الخط عشان نروح ${to(goal)}؟`,
    options,
    correctOptionId,
    distractorRationale: sameReason(
      options,
      correctOptionId,
      'مو أقل عدد يوصل.',
    ),
    altText: 'خريطة مترو فيها ستة خطوط، والدائرة البيضا محطة تبديل',
    concept: 'Find the way with the fewest changes on a small metro map.',
    factualClaim: `The fewest changes is ${trip.changes}.`,
    svg: frame(
      [0, 1, 2]
        .map((at) => track(`M${column(at)} 105V612`, colours[3 + at]))
        .join('') +
        [0, 1, 2]
          .map((at) => track(`M1010 ${row(at)}H150`, colours[at]))
          .join('') +
        trip.joins
          .flatMap((joined, r) =>
            joined.map((yes, c) => (yes ? station(column(c), row(r)) : '')),
          )
          .join('') +
        start(1010, row(0)) +
        label('إحنا هنا', 1100, row(0) - 58, 44) +
        `<circle cx="${goalX}" cy="${goalY}" r="26" fill="${RED}" stroke="${INK}" stroke-width="7"/>` +
        (trip.goal < 3
          ? label(goal, goalX, goalY - 62, 48)
          : label(goal, goalX - 118, goalY + 6, 48)) +
        station(1085, 470) +
        label('محطة', 1085, 525, 36) +
        label('تبديل', 1085, 570, 36),
    ),
  };
}

export function composeMetro(
  seed: string,
  variantKey: string,
  place?: DrawPlace,
): ComposedPuzzleDrawing {
  return variantKey === 'how-many-changes'
    ? composeHowManyChanges(seed, place)
    : composeWhereToChange(seed, place);
}
