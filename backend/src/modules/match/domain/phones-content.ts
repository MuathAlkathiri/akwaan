import type {
  MatchChallengeLaunchRequirements,
  MatchSelectableContentItem,
} from '../application/challenge-launcher.registry';
import { MatchScreens } from './match.constants';

/**
 * Sounds, clips and voice imitation are played by the TV, so a Match on phones
 * alone leaves those questions out (owner, 2026-12-30).
 */
function playsOnPhones(item: MatchSelectableContentItem): boolean {
  const type = (item.media as { type?: unknown } | null | undefined)?.type;
  return (
    type !== 'audio' &&
    type !== 'video' &&
    item.closestSliderMode !== 'voice-mimic'
  );
}

/**
 * What a challenge needs, on these screens. The launch, the board and the
 * Scope check all ask here, so none can promise a question another refuses.
 */
export function requirementsOnScreens<
  T extends MatchChallengeLaunchRequirements,
>(requirements: T, screens: MatchScreens): T {
  if (screens === 'tv') return requirements;
  return {
    ...requirements,
    isPlayableItem: (item: MatchSelectableContentItem) =>
      playsOnPhones(item) && (requirements.isPlayableItem?.(item) ?? true),
  };
}
