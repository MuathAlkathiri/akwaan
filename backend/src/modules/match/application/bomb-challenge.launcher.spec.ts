import { BombChallengeLauncher } from './bomb-challenge.launcher';
import { ChallengeLauncherRegistry } from './challenge-launcher.registry';
import {
  ChallengeAnswerMode,
  ContentMediaType,
} from '../../world-content/domain/world-content.constants';

/**
 * A Bomb item its own Start would refuse is not drawn — so a pool that is
 * short of playable items reads «غير متاح» on the board, instead of failing
 * at Start after the room has been sent to the preflight (playtest
 * 2026-12-18, BOMB_ITEM_ANSWER_DUPLICATE).
 */
describe('which Bomb items the draw may hand the Bomb', () => {
  const launcher = new BombChallengeLauncher(
    new ChallengeLauncherRegistry(),
    {} as never,
    {} as never,
  );
  const playable = launcher.launchRequirements.isPlayableItem;
  const item = (acceptedAnswers: string[]) => ({
    id: 'i1',
    worldId: 'w',
    scopeId: 's',
    answerMode: ChallengeAnswerMode.MATCH,
    prompt: { ar: 'مين؟' },
    media: {
      type: ContentMediaType.IMAGE,
      assets: [{ url: '/uploads/bomb/1.webp', altText: 'صورة' }],
    },
    answerPayload: { mode: ChallengeAnswerMode.MATCH, acceptedAnswers },
  });

  it('draws an item the Bomb start accepts', () => {
    expect(playable(item(['ميسي', 'ليونيل ميسي']))).toBe(true);
  });

  it('skips an item that repeats an answer, as the start would refuse it', () => {
    expect(playable(item(['ميسي', 'ميسي ']))).toBe(false);
  });
});

describe('Bomb in a replay (owner, 2026-12-21: «يوقف عند اللي ظهر»)', () => {
  const launcher = new BombChallengeLauncher(
    new ChallengeLauncherRegistry(),
    {} as never,
    {} as never,
  );
  const context = (count: number, replay?: boolean) =>
    ({
      sessionId: 's',
      actorId: 'a',
      matchId: 'm',
      occurrenceIndex: 0,
      worldId: 'w',
      slotKey: 'slot_1',
      challengeTypeId: 't',
      challengeTypeSlug: 'bomb',
      contentItemIds: Array.from({ length: count }, (_, i) => `item-${i}`),
      ...(replay ? { replay } : {}),
    }) as never;
  const code = (promise: Promise<unknown>) =>
    promise.then(
      () => undefined,
      (error: { getResponse(): { code?: string } }) => error.getResponse().code,
    );

  it('plays just the pictures the original showed, however few', async () => {
    expect(launcher.launchRequirements.replayMinimumItems).toBe(1);
    expect(await code(launcher.validateLaunch(context(2, true)))).toBe(
      undefined,
    );
  });

  it('still needs 10–15 pictures outside a replay', async () => {
    expect(await code(launcher.validateLaunch(context(2)))).toBe(
      'BOMB_REQUIRES_TEN_TO_FIFTEEN_ITEMS',
    );
  });
});
