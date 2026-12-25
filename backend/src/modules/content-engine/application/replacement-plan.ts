import type { ReplacementRound } from '../domain/replacement-rounds';
import {
  computeGenerationPlanDigest,
  type GenerationPlan,
} from './generation-planner.service';

/**
 * The job's own plan, cut down to the round's slots. Renumbered from zero,
 * because the model answers by position; the generator stores each candidate
 * under the slot it stands in for.
 */
export function replacementPlan(
  plan: GenerationPlan,
  round: Pick<ReplacementRound, 'count' | 'slotIndexes'>,
): GenerationPlan {
  const slots = round.slotIndexes.flatMap((slotIndex, position) => {
    const slot = plan.slots?.find((entry) => entry.slotIndex === slotIndex);
    return slot ? [{ ...structuredClone(slot), slotIndex: position }] : [];
  });
  const tiers = slots.length
    ? slots.map((slot) => slot.difficulty)
    : Array<string>(round.count).fill(plan.difficulty);
  const difficultyQuotas: Record<string, number> = {};
  for (const tier of tiers)
    difficultyQuotas[tier] = (difficultyQuotas[tier] ?? 0) + 1;
  const cut: GenerationPlan = {
    ...plan,
    count: round.count,
    difficultyQuotas,
    ...(plan.slots ? { slots } : {}),
  };
  return { ...cut, digest: computeGenerationPlanDigest(cut) };
}
