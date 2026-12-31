import type {
  MatchChallengeLaunchRequirements,
  MatchSelectableContentItem,
} from '../application/challenge-launcher.registry';
import { MatchScreens } from './match.constants';

/**
 * Sounds, clips and voice imitation are played by the TV, so a Match on phones
 * alone leaves those questions out (owner, 2026-12-30). «من أول نغمة» plays its
 * songs on the phone itself, so it keeps them (`sound`).
 */
export function playsOnPhones(
  item: Pick<
    MatchSelectableContentItem,
    'media' | 'closestSliderMode' | 'soundClue'
  >,
  sound = false,
): boolean {
  const type = (item.media as { type?: unknown } | null | undefined)?.type;
  return (
    (sound || type !== 'audio') &&
    type !== 'video' &&
    !item.soundClue &&
    item.closestSliderMode !== 'voice-mimic'
  );
}

/**
 * What a challenge needs, on these screens. The launch, the board and the
 * Scope check all ask here, so none can promise a question another refuses.
 *
 * A challenge that draws in play (المرحلة, خمّن المخفي) states no count of its
 * own, so on phones it is asked for one play's worth: a game there is four
 * challenges, and none may run dry.
 */
export function requirementsOnScreens<
  T extends MatchChallengeLaunchRequirements,
>(requirements: T, screens: MatchScreens): T {
  if (screens === 'tv') return requirements;
  const {
    contentItemCount,
    minimumUsableContentItems,
    typicalContentItemCount,
  } = requirements;
  const minimum =
    minimumUsableContentItems ??
    (contentItemCount === 0 ? typicalContentItemCount : undefined);
  return {
    ...requirements,
    ...(minimum === undefined ? {} : { minimumUsableContentItems: minimum }),
    isPlayableItem: (item: MatchSelectableContentItem) =>
      playsOnPhones(item, requirements.playsSoundOnPhones) &&
      (requirements.isPlayableItem?.(item) ?? true),
  };
}
