import * as data from './bomb-deck.data.json';
import type { BombQuestion } from './bomb-question';

/**
 * Everything «قنبلة أكوان» asks, chosen by the owner question by question. To
 * take one out, delete its line: nothing else refers to it.
 */
export const bombDeck = Array.from(
  data as ArrayLike<unknown>,
) as BombQuestion[];

export const BOMB_DECK = Symbol('BOMB_DECK');
