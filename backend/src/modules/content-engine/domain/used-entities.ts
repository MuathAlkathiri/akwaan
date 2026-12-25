import { FIRST_NOTE_SLUG } from '../../world-content/domain/world-content.constants';
import { isOtherChallenge } from './duplicate-rule';
import { answerEntityIds } from './first-note-asked-songs';

/** What this reads of a Scope's history (`HistoricalContentRecord`). */
export interface UsedRecord {
  draft?: unknown;
  sourceType?: string;
  mechanicKeys?: readonly string[];
  rejectedWithoutMedia?: boolean;
  serviceDropped?: boolean;
}

/** In the library, or approved for it. */
const isKept = (record: UsedRecord): boolean =>
  /^(CANONICAL_|APPROVED_)/.test(record.sourceType ?? '');

/**
 * The entity ids `mechanicKey` already made in a Scope, whatever became of
 * them: a fixed list (a bank, a dataset, pinned songs) counts them as used.
 * Only this challenge's: the same subject in another one is another question
 * (`duplicate-rule.ts`).
 *
 * Two kinds are given back. A song turned down with no clip attached was
 * rejected for its missing audio, not for itself: it may be asked again
 * (owner, 2026-12-11; five of nineteen pins were lost so). And a question a
 * service outage dropped was never really tried: an automatic batch gets it
 * back, since it never repeats an entry and would lose it for good.
 *
 * An old published song with no id of its own is named by its answers.
 *
 * «رسالة من المسافر» decides its own: `placeHistory`.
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
        !(record.serviceDropped && options.automatic),
    )
    .flatMap((record): unknown[] => {
      const draft = record.draft as
        | {
            metadata?: { entityId?: unknown };
            answerPayload?: { acceptedAnswers?: unknown };
          }
        | undefined;
      const entityId = draft?.metadata?.entityId;
      const answers = draft?.answerPayload?.acceptedAnswers;
      return !entityId &&
        mechanicKey === FIRST_NOTE_SLUG &&
        isKept(record) &&
        Array.isArray(answers)
        ? answerEntityIds(answers.filter((entry) => typeof entry === 'string'))
        : [entityId];
    })
    .filter(
      (entityId): entityId is string =>
        typeof entityId === 'string' && entityId !== '',
    );
}
