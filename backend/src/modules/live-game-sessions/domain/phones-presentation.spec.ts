import { bombItems } from '../application/bomb-play.fixture';
import { BOMB_GAMEPLAY_PLUGIN } from './bomb-gameplay.plugin';
import { GameplayRuntime } from './gameplay-runtime';
import { phonesPresentationSurfaces } from './phones-presentation';

/**
 * «أكوان مصغّر» has no TV (owner, 2026-12-30). A challenge that waits for the
 * TV would wait out its whole 45 seconds, so the two phones stand in for it.
 */
const NOW = new Date('2026-12-30T18:00:00.000Z');
const PHONES = ['phone-a', 'phone-b'];

function bomb(phones?: string[]): GameplayRuntime {
  const runtime = GameplayRuntime.create({
    id: 'runtime-1',
    sessionId: 'session-1',
    plugin: BOMB_GAMEPLAY_PLUGIN,
    commandId: 'create',
    actorId: 'host',
    now: NOW,
    expiresAt: new Date(NOW.getTime() + 3_600_000),
    initialState: {
      phase: 'ready',
      questionIndex: 0,
      questionsJson: JSON.stringify([
        { id: 'q1', prompt: 'سؤال', items: bombItems(4) },
      ]),
    },
    ...(phones ? { phones } : {}),
  });
  return runtime;
}

const ready = (runtime: GameplayRuntime, participantId?: string) =>
  runtime.recordSurfaceReady(
    'shared',
    `socket-of-${participantId ?? 'tv'}`,
    `ready-${participantId ?? 'tv'}`,
    participantId ?? 'host',
    NOW,
    participantId,
  );

describe('presenting without a TV', () => {
  it('waits for both phones when the challenge waits for the TV alone', () => {
    const runtime = bomb(PHONES);
    ready(runtime, 'phone-a');
    expect(runtime.areAllRequiredSurfacesReady()).toBe(false);
    ready(runtime, 'phone-a');
    expect(runtime.areAllRequiredSurfacesReady()).toBe(false);
    ready(runtime, 'phone-b');
    expect(runtime.areAllRequiredSurfacesReady()).toBe(true);
  });

  it('keeps waiting for the TV in a Match that has one', () => {
    const runtime = bomb();
    expect(runtime.requiredPresentationSurfaces()).toEqual([
      { capability: 'shared' },
    ]);
    ready(runtime);
    expect(runtime.areAllRequiredSurfacesReady()).toBe(true);
  });

  it('drops only the TV when the players are asked already', () => {
    const players = [
      { capability: 'answering' as const, participantId: 'phone-a' },
      { capability: 'decision' as const, participantId: 'phone-b' },
    ];
    expect(
      phonesPresentationSurfaces(
        [{ capability: 'shared' }, ...players],
        PHONES,
      ),
    ).toEqual(players);
  });

  it('adds nothing to a challenge that waits for nobody', () => {
    expect(phonesPresentationSurfaces(undefined, PHONES)).toBeUndefined();
  });
});
