import { randomInt } from 'crypto';
import {
  mentionsIsrael,
  playerVisibleTextsOf,
} from '../../world-content/domain/banned-mentions.policy';
import { readMultipleChoicePayload } from '../../world-content/domain/multiple-choice-payload';

/** What a stranger can read and tap in seven seconds. */
export const BOMB_PROMPT_MAX = 45;
export const BOMB_OPTION_MAX = 18;
export const BOMB_OPTIONS_MAX = 4;
/** Phones on a mobile network load it while the bomb waits. */
export const BOMB_PICTURE_MAX_BYTES = 1_500_000;

export interface BombQuestion {
  id: string;
  worldId: string;
  prompt: string;
  options: string[];
  /** The right option's place in `options`. */
  correct: number;
  picture?: string;
}

/** A stored item as the pool reads it: lean, and only these fields. */
export interface BombQuestionSource {
  _id: unknown;
  worldId: unknown;
  prompt?: { ar?: string };
  media?: {
    type?: string;
    assets?: { url?: string; size?: number }[];
  };
  answerPayload?: unknown;
}

const length = (text: string) => [...text].length;

/** The item as the bomb asks it, or nothing when it does not fit. */
export function readBombQuestion(
  item: BombQuestionSource,
): BombQuestion | undefined {
  const prompt = item.prompt?.ar?.trim() ?? '';
  if (!prompt || length(prompt) > BOMB_PROMPT_MAX) return undefined;
  const choices = readMultipleChoicePayload(item.answerPayload);
  if (!choices.ok || choices.options.length > BOMB_OPTIONS_MAX)
    return undefined;
  const options = choices.options.map(({ label }) => label.ar.trim());
  if (options.some((label) => length(label) > BOMB_OPTION_MAX))
    return undefined;
  const picture = onePicture(item.media);
  if (picture === false) return undefined;
  if (playerVisibleTextsOf(item).some(mentionsIsrael)) return undefined;
  return {
    id: String(item._id),
    worldId: String(item.worldId),
    prompt,
    options,
    correct: choices.options.findIndex(
      ({ id }) => id.trim() === choices.correctOptionId,
    ),
    ...(picture ? { picture } : {}),
  };
}

/** Its address, nothing for a question without one, `false` when unfit. */
function onePicture(
  media: BombQuestionSource['media'],
): string | undefined | false {
  const type = media?.type ?? 'none';
  if (type === 'none') return undefined;
  const assets = media?.assets ?? [];
  const url = assets[0]?.url;
  if (type !== 'image' || assets.length !== 1 || !url) return false;
  if ((assets[0].size ?? 0) > BOMB_PICTURE_MAX_BYTES) return false;
  return url;
}

/**
 * The World first, evenly, and then one of its questions, so that the World
 * with the most questions does not take over. Nothing this phone has seen,
 * until it has seen everything.
 */
export function pickBombQuestion(
  pool: readonly BombQuestion[],
  seen: ReadonlySet<string>,
  { withoutPicture = false }: { withoutPicture?: boolean } = {},
): BombQuestion | undefined {
  const usable = withoutPicture ? pool.filter((q) => !q.picture) : pool;
  const fresh = usable.filter(({ id }) => !seen.has(id));
  const from = fresh.length ? fresh : usable;
  if (!from.length) return undefined;
  const worlds = [...new Set(from.map(({ worldId }) => worldId))];
  const world = worlds[randomInt(worlds.length)];
  const own = from.filter(({ worldId }) => worldId === world);
  return own[randomInt(own.length)];
}

/** Its choices in a new order, and where the right one landed. */
export function dealBombQuestion({ options, correct }: BombQuestion): {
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
    correct: order.indexOf(correct),
  };
}
