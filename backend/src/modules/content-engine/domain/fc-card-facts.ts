import type {
  ClaimVerificationResult,
  FactVerificationResult,
  RetrievedFactEvidence,
} from './fact-verification.types';
import type { FcCardRecord } from './fc-card.policy';

const CARD_ID = /\bfc\d{2}:\d+\b/g;

/**
 * An FC card question is checked against the card set, not searched for
 * again. The engine drew the card it shows from the stored record and wrote
 * each claim from it, citing the page Data read it from; that record is the
 * evidence. A web search reads the same player's current page, which lists
 * his later cards (an 85 Gold beside an 88 upgrade) and the internal nation
 * and club numbers no page prints, so it marks a true card contradicted or
 * unsupported.
 *
 * A claim holds when every card it names is in the set and the claim cites
 * that card's recorded source. A card missing from the set, or a claim that
 * cites another page, is UNRESOLVED for a person to look at. `null` when no
 * claim names a card: the ordinary retrieval then decides.
 */
export function verifyFcCardClaims(input: {
  claims: readonly string[];
  records: ReadonlyMap<
    string,
    Pick<FcCardRecord, 'cardId' | 'name' | 'source' | 'readAt'>
  >;
}): FactVerificationResult | null {
  const claims = [...new Set(input.claims.map((claim) => claim.trim()))].filter(
    Boolean,
  );
  if (!claims.length) return null;
  const named = claims.map((claim) => [...new Set(claim.match(CARD_ID) ?? [])]);
  if (named.some((ids) => !ids.length)) return null;

  const results: ClaimVerificationResult[] = claims.map((claim, index) => {
    const ids = named[index];
    const missing = ids.filter((id) => !input.records.has(id));
    if (missing.length)
      return {
        claim,
        state: 'UNRESOLVED',
        evidence: [],
        attempts: 0,
        reason: 'FC_CARD_NOT_IN_SET',
        failure: `Not in the FC card set: ${missing.join(', ')}`,
      };
    const records = ids.map((id) => input.records.get(id)!);
    const uncited = records.filter(
      (record) => !record.source || !claim.includes(record.source),
    );
    if (uncited.length)
      return {
        claim,
        state: 'UNRESOLVED',
        evidence: [],
        attempts: 0,
        reason: 'FC_CARD_SOURCE_DIFFERS',
        failure: `The claim does not cite the recorded source of ${uncited.map((record) => record.cardId).join(', ')}`,
      };
    const evidence: RetrievedFactEvidence[] = records.map((record) => ({
      sourceId: `dataset:${record.cardId}`,
      sourceName: `FC card set — ${record.name}`,
      url: record.source,
      excerpt: `${record.cardId} (${record.name}) is a stored record of the FC card set, read from ${record.source} on ${record.readAt}. The question's card is drawn from this record.`,
      retrievedAt: record.readAt ?? '',
      relation: 'supports',
    }));
    return {
      claim,
      state: 'SUPPORTED',
      evidence,
      attempts: 0,
      reason: 'FC_CARD_SET_RECORD',
    };
  });
  const state = results.some((result) => result.state !== 'SUPPORTED')
    ? 'UNRESOLVED'
    : 'SUPPORTED';
  return { state, claims: results, automaticAdvance: state === 'SUPPORTED' };
}
