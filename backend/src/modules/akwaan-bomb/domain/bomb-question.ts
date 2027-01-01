import { randomInt } from 'crypto';

/**
 * What a question is about, from the topic down. Each step is an even choice:
 * a topic, then a game of it, then what is asked of that game.
 */
export const BOMB_KINDS = [
  'anime',
  'ball',
  'games/fifa/owner',
  'games/fifa/rating',
  'games/fifa/event',
  'games/cod/weapon',
  'games/cod/map',
] as const;
export type BombKind = (typeof BOMB_KINDS)[number];
export type BombTopic = BombKind extends infer K
  ? K extends `${infer T}/${string}`
    ? T
    : K
  : never;

export interface BombQuestion {
  /** The number the owner reviews it by. Never given to another question. */
  id: string;
  kind: BombKind;
  prompt: string;
  /** The right one first. */
  options: string[];
  picture: string;
  /**
   * The whole picture, when `picture` has something taken off it: a card with
   * its rating back. It shows the answer, so a phone hears of it once its
   * question is settled.
   */
  reveal?: string;
  /** Where it came from. For us, never for a player. */
  source?: string;
}

export const topicOf = ({ kind }: Pick<BombQuestion, 'kind'>): BombTopic =>
  kind.split('/')[0] as BombTopic;

const oneOf = <T>(all: readonly T[]): T => all[randomInt(all.length)];

/**
 * A topic first, whatever its size, then evenly down to one question. Nothing
 * of a topic that this phone has seen, until it has seen all of it.
 */
export function pickBombQuestion(
  deck: readonly BombQuestion[],
  seen: ReadonlySet<string>,
  {
    shown = [],
    topic,
    not,
  }: {
    /** Topics this turn has had already. */
    shown?: readonly BombTopic[];
    /** This one and no other. */
    topic?: BombTopic;
    /** The question that is there now. */
    not?: string;
  } = {},
): BombQuestion {
  const topics = [...new Set(deck.map(topicOf))];
  const others = topics.filter((one) => !shown.includes(one));
  const chosen = topic ?? oneOf(others.length ? others : topics);
  const own = deck.filter((q) => topicOf(q) === chosen && q.id !== not);
  const fresh = own.filter(({ id }) => !seen.has(id));
  let from = fresh.length ? fresh : own;
  const step = (q: BombQuestion, depth: number) => q.kind.split('/')[depth];
  for (let depth = 1; step(from[0], depth); depth += 1) {
    const way = oneOf([...new Set(from.map((q) => step(q, depth)))]);
    from = from.filter((q) => step(q, depth) === way);
  }
  return oneOf(from);
}

/** Its choices in a new order, and where the right one landed. */
export function dealBombQuestion({ options }: Pick<BombQuestion, 'options'>): {
  options: string[];
  correct: number;
} {
  const order = options.map((_, index) => index);
  for (let i = order.length - 1; i > 0; i -= 1) {
    const j = randomInt(i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  return {
    options: order.map((index) => options[index]),
    correct: order.indexOf(0),
  };
}
