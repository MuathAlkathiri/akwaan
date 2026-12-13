import { GameplayRuntimeSnapshotMapper } from './gameplay-runtime.snapshot';
import { GameplayAuthorization } from './gameplay-authorization';
import { GameplayModeRegistry } from '../domain/gameplay-mode.registry';
import { BOMB_GAMEPLAY_PLUGIN } from '../domain/bomb-gameplay.plugin';

/**
 * D-140: the shared screen and the phones learn that a Bomb picture is the
 * question drawn as a card from `currentItem.media.textCard`, and from
 * nothing else. A photo item is projected exactly as before.
 */
describe('the Bomb snapshot and the text card mark', () => {
  const NOW = new Date('2026-01-01T00:00:00.000Z');
  const item = (media: Record<string, unknown>) => ({
    prompt: 'وش اسم سلاح كريتوس الأول؟',
    media,
    acceptedAnswers: ['سيوف الفوضى'],
  });
  const snapshotOf = (media: Record<string, unknown>) => {
    const runtimeState = {
      phase: 'ready',
      questionIndex: 0,
      questionsJson: JSON.stringify([
        { id: 'q1', prompt: 'x', items: [item(media), item(media)] },
      ]),
    };
    const modeState = BOMB_GAMEPLAY_PLUGIN.createInitialRoundState!({
      runtimeState,
    } as never);
    const runtime = {
      serialize: () => ({
        id: 'runtime-1',
        sessionId: 'session-1',
        status: 'round-active',
        revision: 1,
        modeKey: 'bomb',
        modeVersion: 1,
        stateSchemaVersion: 1,
        runtimeState,
        activeRound: {
          id: 'round-1',
          sequence: 1,
          status: 'active',
          activeTeamId: 'team-a',
          createdAt: NOW,
          startedAt: NOW,
          modeState,
        },
        completedRounds: [],
        transitions: [],
      }),
    };
    const session = {
      serialize: () => ({
        participants: [],
        teams: [],
        controllerActorId: 'controller',
      }),
    };
    return new GameplayRuntimeSnapshotMapper(
      new GameplayModeRegistry(),
      new GameplayAuthorization(),
    ).toSnapshot(
      runtime as never,
      session as never,
      { kind: 'user', actorId: 'controller' } as never,
      NOW,
    );
  };

  it('tells the game a picture is a text card', () => {
    const snap = snapshotOf({
      type: 'image',
      url: '/uploads/card.png',
      altText: 'سؤال لعبة: وش اسم سلاح كريتوس الأول؟',
      textCard: true,
    });
    expect(snap.currentItem).toMatchObject({
      media: {
        type: 'image',
        url: '/uploads/card.png',
        altText: 'سؤال لعبة: وش اسم سلاح كريتوس الأول؟',
        textCard: true,
      },
    });
    // The prompt is still sent: only the panel decides not to show it.
    expect(JSON.stringify(snap)).toContain('وش اسم سلاح كريتوس الأول؟');
  });

  it('projects a photo exactly as before', () => {
    const snap = snapshotOf({
      type: 'image',
      url: '/uploads/a.webp',
      altText: 'a',
    });
    expect(
      (snap.currentItem as { media?: unknown } | undefined)?.media,
    ).toEqual({ type: 'image', url: '/uploads/a.webp', altText: 'a' });
    expect(JSON.stringify(snap)).not.toContain('extCard');
  });
});
