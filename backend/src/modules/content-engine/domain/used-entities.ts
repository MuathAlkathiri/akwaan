import {
  FIRST_NOTE_SLUG,
  TRAVEL_CALL_SLUG,
} from '../../world-content/domain/world-content.constants';
import { isOtherChallenge } from './duplicate-rule';

/** What this reads of a Scope's history (`HistoricalContentRecord`). */
export interface UsedRecord {
  draft?: unknown;
  mechanicKeys?: readonly string[];
  rejectedWithoutMedia?: boolean;
  serviceDropped?: boolean;
}

/**
 * The entity ids `mechanicKey` already made in a Scope, whatever became of
 * them: a fixed list (a bank, a dataset, pinned songs) counts them as used.
 * Only this challenge's: the same subject in another one is another question
 * (`duplicate-rule.ts`).
 *
 * Two kinds are given back. A song turned down with no clip attached was
 * rejected for its missing audio, not for itself: it may be asked again
 * (owner, 2026-12-11; five of nineteen pins were lost so). And a question a
 * service outage dropped was never really tried: the short list of «رسالة من
 * المسافر» gets it back always, any other list in an automatic batch, which
 * never repeats an entry and would lose it for good.
 */
export function usedEntityIds(
  mechanicKey: string,
  records: readonly UsedRecord[],
  options: { automatic?: boolean } = {},
): string[] {
  return records
    .filter(
      (record) =>
        !isOtherChallenge(mechanicKey, record.mechanicKeys) &&
        !(record.rejectedWithoutMedia && mechanicKey === FIRST_NOTE_SLUG) &&
        !(
          record.serviceDropped &&
          (options.automatic || mechanicKey === TRAVEL_CALL_SLUG)
        ),
    )
    .map(
      (record) =>
        (record.draft as { metadata?: { entityId?: unknown } } | undefined)
          ?.metadata?.entityId,
    )
    .filter(
      (entityId): entityId is string =>
        typeof entityId === 'string' && entityId !== '',
    );
}
