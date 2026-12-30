import { Logger } from '@nestjs/common';
import {
  FLORENCE,
  ROME,
  TEAM_A,
  TEAM_B,
  TravelCallGame,
} from '../domain/travel-call.fixture';
import { LiveSessionDomainError } from '../domain/live-session.errors';
import { PlaceGuessUnavailableError } from './place-guess.service';
import { TravelCallReadingService } from './travel-call-reading.service';

/**
 * Lets the background work finish. In timers, because the service waits on one
 * itself: turns of the event loop can all pass before its first millisecond.
 */
const settle = async () => {
  for (let i = 0; i < 5; i += 1)
    await new Promise((resolve) => setTimeout(resolve, 4));
};

/** A room whose committed state is one game, and رائد's reading of it. */
function room(first = 'مدينة فيها حلبة', second = 'ناس تقاتل أسود') {
  const game = TravelCallGame.describing().open().bothReady();
  if (first) game.write(TEAM_A, first);
  if (second) game.write(TEAM_B, second);
  game.later(45).wake();
  const paused = { value: false };
  const refuseNext: string[] = [];
  const serialize = () => ({
    id: 'runtime-1',
    modeKey: 'travel-call',
    runtimeState: game.runtime,
    activeRound: { id: 'round-1', status: 'active' },
    ...(paused.value ? { suspendedAt: 'now' } : {}),
  });
  const guess = jest.fn();
  const submit = {
    execute: jest.fn(async (command, provenance) => {
      const refused = refuseNext.shift();
      if (refused) throw new LiveSessionDomainError(refused, 'no');
      if (paused.value)
        throw new LiveSessionDomainError('GAMEPLAY_RUNTIME_SUSPENDED', 'no');
      game.send(
        command.commandType,
        command.payload,
        undefined,
        provenance.serverOwned,
      );
    }),
  };
  const make = () => {
    const service = new TravelCallReadingService(
      {
        findById: async () => ({ revision: 1, controllerActorId: 'host' }),
      } as never,
      { findBySessionId: async () => ({ revision: 1, serialize }) } as never,
      { guess } as never,
      submit as never,
      {} as never,
    );
    service.leastMs = 0;
    return service;
  };
  const service = make();
  const tell = (to = service) =>
    to.onRuntimeMutated({
      sessionId: 's',
      runtimeState: serialize(),
    } as never);
  return { game, guess, submit, service, make, tell, paused, refuseNext };
}

describe('TravelCallReadingService', () => {
  beforeAll(() => {
    jest.spyOn(Logger.prototype, 'error').mockImplementation();
  });
  afterAll(() => jest.restoreAllMocks());

  it('reads each description on its own and hands both pins in', async () => {
    const { game, guess, tell } = room();
    guess.mockImplementation(async ({ description }) =>
      description.includes('حلبة') ? ROME : FLORENCE,
    );
    await tell();
    await settle();
    expect(guess.mock.calls.map(([input]) => input)).toEqual([
      {
        description: 'مدينة فيها حلبة',
        region: 'western-europe',
        answer: 'landmark',
      },
      {
        description: 'ناس تقاتل أسود',
        region: 'western-europe',
        answer: 'landmark',
      },
    ]);
    expect(game.graded(TEAM_A)).toMatchObject({ pin: ROME, points: 3 });
    expect(game.graded(TEAM_B)).toMatchObject({ pin: FLORENCE, points: 2 });
  });

  it('reads the same words once, for both', async () => {
    const { game, guess, tell } = room('مدينة قديمة', 'مدينة   قديمة');
    guess.mockResolvedValueOnce(ROME).mockResolvedValueOnce(FLORENCE);
    await tell();
    await settle();
    expect(guess).toHaveBeenCalledTimes(1);
    expect(game.graded(TEAM_A).pin).toEqual(game.graded(TEAM_B).pin);
  });

  it('asks nothing for a player who wrote nothing', async () => {
    const { game, guess, tell } = room('مدينة قديمة', '');
    guess.mockResolvedValue(ROME);
    await tell();
    await settle();
    expect(guess).toHaveBeenCalledTimes(1);
    expect(game.graded(TEAM_B)).toMatchObject({ pin: null, points: 0 });
  });

  it('buys one guess however often the room is read, on any server', async () => {
    const { game, guess, tell, make, service } = room();
    let answer!: (pin: typeof ROME) => void;
    guess.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    await tell();
    await tell();
    await settle();
    await service.enrich({ sessionId: 's' } as never);
    await tell(make());
    await settle();
    expect(guess).toHaveBeenCalledTimes(2);
    answer(ROME);
    await settle();
    expect(guess).toHaveBeenCalledTimes(2);
    expect(game.runtime.phase).toBe('revealed');
  });

  it('turns the round for both when one could not be read, and asks no more', async () => {
    const { game, guess, tell } = room();
    guess
      .mockResolvedValueOnce(ROME)
      .mockRejectedValueOnce(new PlaceGuessUnavailableError('HTTP 500'));
    await tell();
    await settle();
    expect(guess).toHaveBeenCalledTimes(2);
    expect(game.runtime).toMatchObject({ form: 'character', turned: true });
  });

  it('keeps the pins of a paused challenge until it goes on', async () => {
    const { game, guess, tell, paused } = room();
    let answer!: (pin: typeof ROME) => void;
    guess.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    await tell();
    await settle();
    paused.value = true;
    answer(ROME);
    await settle();
    expect(game.runtime.phase).toBe('reading');
    paused.value = false;
    await tell();
    await settle();
    expect(game.runtime.phase).toBe('revealed');
    expect(guess).toHaveBeenCalledTimes(2);
  });

  it('starts nothing in a paused challenge', async () => {
    const { guess, submit, tell, paused } = room();
    paused.value = true;
    await tell();
    await settle();
    expect(submit.execute).not.toHaveBeenCalled();
    expect(guess).not.toHaveBeenCalled();
  });

  it('commits over another command, and never pays without the claim', async () => {
    const taken = room();
    taken.refuseNext.push('TRAVEL_CALL_READING_CLAIMED');
    await taken.tell();
    await settle();
    expect(taken.guess).not.toHaveBeenCalled();

    const busy = room();
    busy.guess.mockResolvedValue(ROME);
    busy.refuseNext.push('STALE_RUNTIME_REVISION');
    await busy.tell();
    await new Promise((resolve) => setTimeout(resolve, 150));
    await settle();
    expect(busy.game.runtime.phase).toBe('revealed');
  });

  it('leaves every other phase and challenge alone', async () => {
    const { game, submit, service } = room();
    for (const state of [
      { modeKey: 'bomb', runtimeState: { phase: 'reading' } },
      {
        modeKey: 'travel-call',
        runtimeState: { ...game.runtime, phase: 'playing' },
      },
    ])
      await service.onRuntimeMutated({
        sessionId: 's',
        runtimeState: { ...state, activeRound: { id: 'r', status: 'active' } },
      } as never);
    await settle();
    expect(submit.execute).not.toHaveBeenCalled();
  });
});
