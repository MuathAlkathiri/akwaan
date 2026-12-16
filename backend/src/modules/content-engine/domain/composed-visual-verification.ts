import { isComposedFamily } from './composed-visuals';
import type { FactVerificationResult } from './fact-verification.types';

/**
 * Whether the engine composed this whole item: picture (or recorded fact),
 * question and answer. Such an item makes no paid call of any kind.
 *
 * `authoring.composedVisual` alone does not say so. It is also written on
 * items the engine only DREW while a model wrote part of them: an FC card, a
 * Bomb text card (lyrics), a crafting recipe. The family says which is which,
 * and it is the same test the generator uses to ask no model
 * (`isComposedFamily`), so an item is free at every step or at none.
 */
export function isEngineComposed(authoring: unknown): boolean {
  const composed = (
    authoring as { composedVisual?: { familyKey?: unknown } } | null | undefined
  )?.composedVisual;
  return (
    typeof composed?.familyKey === 'string' &&
    isComposedFamily(composed.familyKey)
  );
}

/**
 * The fact check of an item the engine composed: the code that drew the
 * picture, or read the record, also computed the answer, so its claims are
 * settled without a web search or a model. Null for every other item.
 */
export function verifyComposedVisualCandidate(row: {
  authoring?: unknown;
  factualClaims?: readonly string[] | null;
}): FactVerificationResult | null {
  if (!isEngineComposed(row.authoring)) return null;
  const retrievedAt = new Date().toISOString();
  return {
    state: 'SUPPORTED',
    claims: (row.factualClaims ?? [])
      .filter((claim) => typeof claim === 'string' && claim.trim())
      .map((claim) => ({
        claim,
        state: 'SUPPORTED',
        evidence: [
          {
            sourceId: 'akwaan-composer',
            sourceName: 'Akwaan deterministic composer',
            url: '',
            excerpt: claim,
            retrievedAt,
            relation: 'supports',
          },
        ],
        attempts: 0,
        reason: 'VERIFIED_BY_COMPOSED_VISUAL',
      })),
    automaticAdvance: true,
  };
}
