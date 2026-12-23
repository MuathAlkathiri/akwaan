import type { CandidateMediaSlot } from './candidate-media-plan';
import type {
  MediaSlotMediaType,
  MediaSlotRequirement,
} from './media-requirements';

/**
 * What happens to a question whose required picture or sound was not found
 * (ENGINE-OWNER-FLOW, Phase B): the engine parks it with the slot's reason.
 * On production every question that reached the owner without its media was
 * rejected, so it is not a question to ask them.
 */

/** A required sound was not found: the question has nothing to play. */
export const AUDIO_REQUIRED_NOT_FOUND = 'AUDIO_REQUIRED_NOT_FOUND';

export const MEDIA_AWAITING_LOCAL_FETCH = 'AWAITING_LOCAL_FETCH';
const AUDIO_PICK_REQUIRED = 'AUDIO_PICK_REQUIRED';

/** The search ran and came back short: the next results deserve one look. */
const WORTH_A_SECOND_TRY: ReadonlySet<string> = new Set([
  'MEDIA_DISCOVERY_NO_RESULT',
  'MEDIA_DISCOVERY_NO_CONFIDENT_MATCH',
  'MEDIA_DISCOVERY_UNAVAILABLE',
  'MEDIA_ANSWER_VISIBLE_IN_ALL',
  'MEDIA_LICENCE_NOT_STATED',
  'MEDIA_RETRIEVAL_FAILED',
  'AUDIO_NOT_FOUND',
  'AUDIO_SEARCH_FAILED',
  'SONG_PART_NOT_FOUND',
]);

/** Not the question's fault: another question would meet the same wall. */
const SERVICE_DOWN: ReadonlySet<string> = new Set([
  'MEDIA_DISCOVERY_UNAVAILABLE',
  'MEDIA_ENRICHMENT_DISABLED',
  'MEDIA_RETRIEVAL_NOT_CONFIGURED',
  'MEDIA_DISCOVERY_FAILED',
  'STORAGE_NOT_DURABLE',
  'SONG_AUDIO_UNAVAILABLE',
  'AUDIO_SEARCH_FAILED',
  'ODD_PIECE_PHOTO_CHECK_UNAVAILABLE',
  'MEDIA_EDITING_DISABLED',
  'MEDIA_EDITING_NOT_CONFIGURED',
  'MEDIA_BUDGET_UNAVAILABLE',
  'MEDIA_PRICING_UNAVAILABLE',
]);

export const isWorthSecondTry = (reason: string): boolean =>
  WORTH_A_SECOND_TRY.has(reason);

export const isServiceFailure = (reason: string): boolean =>
  SERVICE_DOWN.has(reason);

export interface MissingRequiredMedia {
  slotKey: string;
  mediaType: MediaSlotMediaType;
  failureReason: string;
}

/**
 * Whether an empty slot is the owner's to fill, so the question still reaches
 * them: a clip on its way from their machine, a clip they must choose, or a
 * slot this family leaves to an upload by design.
 *
 * An audio family's slot is upload-only on paper, but the engine searches for
 * its sound (D-130): once a search came back empty it is a failed search.
 */
const ownerFills = (
  slot: CandidateMediaSlot,
  requirement: MediaSlotRequirement,
): boolean => {
  const reason = slot.failureReason ?? '';
  if (
    slot.pendingFetch ||
    reason === MEDIA_AWAITING_LOCAL_FETCH ||
    reason === AUDIO_PICK_REQUIRED
  )
    return true;
  const engineCanFill = requirement.acquisition.some(
    (route) => route === 'retrieve' || route === 'edit',
  );
  return !engineCanFill && !/^(AUDIO|SONG)_/.test(reason);
};

/** The first required slot left empty that nobody is going to fill, or null. */
export function missingRequiredMedia(
  plan: readonly CandidateMediaSlot[],
  requirements: readonly MediaSlotRequirement[],
): MissingRequiredMedia | null {
  for (const requirement of requirements) {
    if (!requirement.required) continue;
    const slot = plan.find(({ slotKey }) => slotKey === requirement.slotKey);
    if (!slot || slot.asset?.url || ownerFills(slot, requirement)) continue;
    return {
      slotKey: slot.slotKey,
      mediaType: requirement.mediaType,
      failureReason: slot.failureReason ?? slot.status,
    };
  }
  return null;
}
