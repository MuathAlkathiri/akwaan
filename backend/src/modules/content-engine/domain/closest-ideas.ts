import {
  SAME_IDEA_LIMITS,
  ideaKeyOf,
  sameIdeaGroupOf,
} from '../../world-content/domain/same-idea';
import { isComposedClosestFamily } from './composed-closest';
import { isComposedVisualFamily } from './composed-visuals';

/** Drawn by the engine from a seed: one look, whatever the numbers in it. */
const isDrawn = (familyKey: string): boolean =>
  isComposedClosestFamily(familyKey) || isComposedVisualFamily(familyKey);

/**
 * How many questions of a «مين أقرب» batch of `count` may share this family's
 * idea. The one family a person named is what they asked for, so only a group
 * still holds there; of several they named, none may fill the batch alone. A
 * drawn family they named keeps no limit of its own.
 */
export function closestIdeaCap(
  familyKey: string,
  count: number,
  named = 0,
): number {
  if (sameIdeaGroupOf(familyKey)) return SAME_IDEA_LIMITS.groupPerBatch;
  if (named === 1 || (named && isDrawn(familyKey)))
    return Number.POSITIVE_INFINITY;
  if (isDrawn(familyKey)) return SAME_IDEA_LIMITS.drawnFamilyPerBatch;
  return Math.max(
    SAME_IDEA_LIMITS.subjectFamilyPerBatch,
    Math.ceil(count * SAME_IDEA_LIMITS.subjectFamilyShare),
  );
}

/** The largest batch, up to `count`, in which no idea passes its cap. */
export function countThatFits(
  count: number,
  families: readonly { familyKey: string; room: number }[],
  cap: (familyKey: string, count: number) => number,
): number {
  for (let size = count; size > 0; size -= 1) {
    const byIdea = new Map<string, number>();
    for (const { familyKey, room } of families) {
      const key = ideaKeyOf(familyKey);
      byIdea.set(
        key,
        Math.min(cap(familyKey, size), (byIdea.get(key) ?? 0) + room),
      );
    }
    const held = [...byIdea.values()].reduce((sum, slots) => sum + slots, 0);
    if (held >= size) return size;
  }
  return 0;
}

/**
 * The «مين أقرب» families an automatic batch leaves alone, because the World
 * already holds enough of their idea. `held` is every family's questions that
 * wait for the owner or are published there; `onTheWay` is how many batches of
 * this World the round has started and nobody has counted yet.
 */
export function familiesOfFullIdeas(
  familyKeys: readonly string[],
  held: ReadonlyMap<string, number>,
  onTheWay = 0,
): string[] {
  const byIdea = new Map<string, number>();
  for (const [familyKey, count] of held) {
    const key = ideaKeyOf(familyKey);
    byIdea.set(key, (byIdea.get(key) ?? 0) + count);
  }
  return familyKeys.filter((familyKey) => {
    const inGroup = sameIdeaGroupOf(familyKey) !== undefined;
    if (!inGroup && !isDrawn(familyKey)) return false;
    const limit = inGroup
      ? SAME_IDEA_LIMITS.groupPerWorld
      : SAME_IDEA_LIMITS.drawnFamilyPerWorld;
    const coming = onTheWay * closestIdeaCap(familyKey, 0);
    return (byIdea.get(ideaKeyOf(familyKey)) ?? 0) + coming >= limit;
  });
}
