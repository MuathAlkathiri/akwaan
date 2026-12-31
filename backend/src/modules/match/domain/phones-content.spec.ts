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

  // Its song sounds on the phone of whoever bought the seconds.
  it('keeps the songs of a challenge that plays its sound on the phone', () => {
    const songs = requirementsOnScreens(
      { ...base, playsSoundOnPhones: true },
      'phones',
    );
    expect(songs.isPlayableItem!(item({ media: { type: 'audio' } }))).toBe(
      true,
    );
    expect(songs.isPlayableItem!(item({ media: { type: 'video' } }))).toBe(
      false,
    );
  });

  it('leaves out a film whose clue is a sound', () => {
    expect(onPhones.isPlayableItem!(item({ soundClue: true }))).toBe(false);
  });

  // المرحلة draws each question in its turn, so a launch counted nothing; on
  // phones four Scopes that cannot fill one race are not offered.
  it('asks a challenge that draws in play for one play’s questions', () => {
    const onDemand = {
      contentItemCount: 0,
      typicalContentItemCount: 10,
      requiresPhones: true,
    };
    expect(requirementsOnScreens(onDemand, 'phones')).toMatchObject({
      contentItemCount: 0,
      minimumUsableContentItems: 10,
    });
    expect(
      requirementsOnScreens(
        { ...onDemand, minimumUsableContentItems: 24 },
        'phones',
      ).minimumUsableContentItems,
    ).toBe(24);
    expect(onPhones.minimumUsableContentItems).toBeUndefined();
  });

  it('changes nothing for a TV', () => {
    expect(requirementsOnScreens(base, 'tv')).toBe(base);
  });
});
