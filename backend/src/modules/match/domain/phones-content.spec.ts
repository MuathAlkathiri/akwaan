import {
  MatchChallengeLaunchRequirements,
  MatchSelectableContentItem,
} from '../application/challenge-launcher.registry';
import { requirementsOnScreens } from './phones-content';

const item = (
  extra: Partial<MatchSelectableContentItem>,
): MatchSelectableContentItem => ({
  id: 'item',
  worldId: 'football',
  scopeId: 'clubs',
  answerMode: 'match',
  ...extra,
});

const base: MatchChallengeLaunchRequirements = {
  contentItemCount: 10,
  requiresPhones: true,
  isPlayableItem: (candidate) => candidate.answerMode === 'match',
};

describe('the questions a Match without a TV may draw', () => {
  const onPhones = requirementsOnScreens(base, 'phones');

  it('leaves out sounds, clips and voice imitation', () => {
    expect(onPhones.isPlayableItem!(item({ media: { type: 'audio' } }))).toBe(
      false,
    );
    expect(onPhones.isPlayableItem!(item({ media: { type: 'video' } }))).toBe(
      false,
    );
    expect(
      onPhones.isPlayableItem!(item({ closestSliderMode: 'voice-mimic' })),
    ).toBe(false);
  });

  it('keeps pictures and text, and the challenge’s own rule', () => {
    expect(onPhones.isPlayableItem!(item({ media: { type: 'image' } }))).toBe(
      true,
    );
    expect(onPhones.isPlayableItem!(item({}))).toBe(true);
    expect(onPhones.isPlayableItem!(item({ answerMode: 'closest' }))).toBe(
      false,
    );
    expect(onPhones.contentItemCount).toBe(10);
  });

  it('changes nothing for a TV', () => {
    expect(requirementsOnScreens(base, 'tv')).toBe(base);
  });
});
