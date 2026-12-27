import {
  BOMB_BEAT_MS,
  BOMB_BOOM_PHASE,
  BOMB_FINISH_BEAT_COMMAND,
  BOMB_GAMEPLAY_PLUGIN,
  BOMB_LAST_BEAT_PHASE,
  BOMB_SKIP_LOCK_MS,
  BOMB_UNSPENT_MS,
} from '../domain/bomb-gameplay.plugin';
import { bombTerminalSummary } from '../domain/bomb-gameplay.plugin';
import {
  bombPlay,
  BOMB_T0,
  codeOf,
  HOST,
  phone,
  TEAM_A,
  TEAM_B,
} from './bomb-play.fixture';

/**
 * The answer beat (owner, 2026-12-27): between two questions the old picture
 * stays with its answer under it, and nobody's clock runs. The server stamps
 * the instant the next question appears and starts the clock at that instant,
 * so neither a slow timer nor a slow screen costs a team anything.
 */
const iso = (ms: number) => new Date(BOMB_T0.getTime() + ms).toISOString();

describe('the answer beat between two القنبلة questions', () => {
  it('lasts 700 ms', () => {
    expect(BOMB_BEAT_MS).toBe(700);
  });

  it("stops the answering team's clock on the answer and starts the other's when the new question appears", async () => {
    const play = bombPlay();
    await play.at(4_321).answer(0);

    expect(play.holder()).toBe(TEAM_B);
    expect(play.remaining(TEAM_A)).toBe(45_000 - 4_321);
    // Through the whole beat neither clock loses a millisecond.
    for (const into of [0, 1, 350, BOMB_BEAT_MS]) {
      expect(play.remaining(TEAM_A, 4_321 + into)).toBe(45_000 - 4_321);
      expect(play.remaining(TEAM_B, 4_321 + into)).toBe(45_000);
    }
    // And from the reveal on, exactly the receiving team's burns.
    expect(play.remaining(TEAM_B, 4_321 + BOMB_BEAT_MS + 1)).toBe(44_999);
    expect(play.armed()).toMatchObject({
      commandType: 'expire-team',
      deadlineAt: iso(4_321 + BOMB_BEAT_MS + 45_000),
    });
  });

  it('charges a skip its three seconds and holds the same clock through the beat', async () => {
    const play = bombPlay();
    await play.at(2_000).skip();

    expect(play.holder()).toBe(TEAM_A);
    expect(play.remaining(TEAM_A, 2_000)).toBe(40_000);
    expect(play.remaining(TEAM_A, 2_000 + BOMB_BEAT_MS)).toBe(40_000);
    expect(play.remaining(TEAM_A, 2_000 + BOMB_BEAT_MS + 1)).toBe(39_999);
    expect(play.remaining(TEAM_B)).toBe(45_000);
  });

  it('keeps every millisecond over a long exchange', async () => {
    const play = bombPlay({ itemCount: 6 });
    let at = 0;
    let used = { [TEAM_A]: 0, [TEAM_B]: 0 } as Record<string, number>;
    for (const [index, think] of [1_111, 2_345, 987].entries()) {
      const holder = String(play.holder());
      at += think;
      await play.at(at).answer(index);
      used = { ...used, [holder]: used[holder] + think };
      at += BOMB_BEAT_MS;
    }
    expect(play.remaining(TEAM_A, at)).toBe(45_000 - used[TEAM_A]);
    expect(play.remaining(TEAM_B, at)).toBe(45_000 - used[TEAM_B]);
  });

  it('sends the room the closed question, its answer, and when the next appears', async () => {
    const play = bombPlay();
    await play.at(3_000).answer(0);
    const state = play.snapshot().modeState;

    expect(state.itemVisibleFrom).toBe(iso(3_000 + BOMB_BEAT_MS));
    expect(JSON.parse(String(state.beatJson))).toEqual({
      until: iso(3_000 + BOMB_BEAT_MS),
      itemIndex: 0,
      teamId: TEAM_A,
      prompt: 'سؤال 0',
      mediaType: 'image',
      mediaUrl: '/pic-0.webp',
      altText: 'وصف 0',
    });
    expect(JSON.parse(String(state.lastOutcomeJson))).toMatchObject({
      outcome: 'correct',
      correctAnswer: play.items[0].acceptedAnswers[0],
    });
  });

  it('gives the answer of a skipped question too, once it is closed', async () => {
    const play = bombPlay();
    await play.at(3_000).skip();
    const state = play.snapshot().modeState;
    expect(JSON.parse(String(state.lastOutcomeJson))).toMatchObject({
      outcome: 'skipped',
      correctAnswer: play.items[0].acceptedAnswers[0],
    });
    // The question now waiting to appear stays unanswered.
    expect(JSON.stringify(play.snapshot())).not.toContain(
      play.items[1].acceptedAnswers[0],
    );
  });

  it('refuses answers and skips quietly until the new question is on screen', async () => {
    const play = bombPlay();
    await play.at(3_000).answer(0);
    const revision = play.runtime.revision;
    for (const into of [0, 300, BOMB_BEAT_MS - 1]) {
      play.at(3_000 + into);
      expect(await codeOf(play.answer(1))).toBe('BOMB_ITEM_MOVED_ON');
      expect(await codeOf(play.skip())).toBe('BOMB_ITEM_MOVED_ON');
    }
    expect(play.runtime.revision).toBe(revision);
    expect(play.remaining(TEAM_B)).toBe(45_000);

    play.at(3_000 + BOMB_BEAT_MS);
    expect(await codeOf(play.answer(1))).toBe('accepted');
    expect(play.holder()).toBe(TEAM_A);
  });

  it('a double skip skips one question and costs three seconds once', async () => {
    const play = bombPlay();
    await play.at(1_000).skip();
    expect(await codeOf(play.at(1_120).skip())).toBe('BOMB_ITEM_MOVED_ON');
    expect(play.round()).toMatchObject({ itemIndex: 1 });
    expect(play.remaining(TEAM_A)).toBe(41_000);
  });

  it('gives a page reloaded in the middle of the beat the same instants', async () => {
    const play = bombPlay();
    await play.at(3_000).answer(0);
    const first = play.snapshot(phone(TEAM_B)).modeState;
    play.at(3_400);
    const reloaded = play.snapshot(phone(TEAM_B));
    expect(reloaded.modeState).toEqual(first);
    expect(reloaded.serverTimestamp).toBe(iso(3_400));
  });

  describe('a skip that empties the clock', () => {
    it('booms at once on the question that was on screen', async () => {
      const play = bombPlay({ allocatedMs: 10_000 });
      await play.at(8_000).skip();

      expect(play.round()).toMatchObject({
        phase: BOMB_BOOM_PHASE,
        itemIndex: 0,
        prompt: 'سؤال 0',
      });
      expect(play.state()).not.toHaveProperty('beatJson');
      expect(play.state()).not.toHaveProperty('itemVisibleFrom');
      expect(JSON.parse(String(play.state().lastOutcomeJson))).toMatchObject({
        itemIndex: 0,
        outcome: 'timeout',
        boom: true,
      });
      await play.fireDeadline();
      expect(play.result()).toMatchObject({
        winnerTeamId: TEAM_B,
        endedBy: 'clock-expired',
      });
      // The question nobody saw is neither listed nor spent.
      expect(bombTerminalSummary(play.state())).toMatchObject([
        { itemIndex: 0, outcome: 'timeout', teamId: TEAM_A },
      ]);
    });

    it.each([
      [2_900, true],
      [3_000, true],
      [3_100, false],
    ])('with %i ms left booms: %s', async (left, booms) => {
      const play = bombPlay({ allocatedMs: 10_000 });
      await play.at(10_000 - left).skip();
      expect(play.round()).toMatchObject(
        booms
          ? { phase: BOMB_BOOM_PHASE, itemIndex: 0 }
          : { phase: 'presenting', itemIndex: 1 },
      );
      expect(play.remaining(TEAM_A)).toBe(Math.max(0, left - 3_000));
      // The question they gave up on is closed, so its answer shows either way.
      expect(JSON.parse(String(play.state().lastOutcomeJson))).toMatchObject({
        itemIndex: 0,
        correctAnswer: play.items[0].acceptedAnswers[0],
      });
    });

    it('booms on the last question as well', async () => {
      const play = bombPlay({ itemCount: 1, allocatedMs: 10_000 });
      await play.at(7_000).skip();
      expect(play.round()).toMatchObject({ phase: BOMB_BOOM_PHASE });
      await play.fireDeadline();
      expect(play.result()).toMatchObject({ winnerTeamId: TEAM_B });
    });
  });

  describe('the last question', () => {
    it('shows its answer for one beat with no clock running, then ends', async () => {
      const play = bombPlay({ itemCount: 2 });
      await play.at(5_000).answer(0);
      await play.at(9_000).answer(1);

      expect(play.round()).toMatchObject({
        phase: BOMB_LAST_BEAT_PHASE,
        itemIndex: 1,
        prompt: 'سؤال 1',
      });
      expect(
        play.session.serialize().teams.some((team) => team.clock.running),
      ).toBe(false);
      expect(play.armed()).toMatchObject({
        commandType: BOMB_FINISH_BEAT_COMMAND,
        deadlineAt: iso(9_000 + BOMB_BEAT_MS),
      });
      expect(await codeOf(play.at(9_100).skip())).toBe('BOMB_ITEM_MOVED_ON');
      expect(play.remaining(TEAM_B)).toBe(45_000 - 3_300);

      // A server that wakes late changes nothing: the clocks stand still.
      play.at(20_000);
      await play.send(BOMB_FINISH_BEAT_COMMAND, {}, HOST, {
        serverOwned: true,
      });
      expect(play.runtime.serialize().status).toBe('completed');
      expect(play.result()).toMatchObject({
        // A used 5000, B 9000 - 5700 = 3300.
        winnerTeamId: TEAM_B,
        endedBy: 'items-completed',
      });
      expect(play.remaining(TEAM_A)).toBe(40_000);
      expect(play.remaining(TEAM_B)).toBe(41_700);
    });

    it('is ended only by the server', async () => {
      const play = bombPlay({ itemCount: 1 });
      await play.at(5_000).answer(0);
      expect(
        await codeOf(play.send(BOMB_FINISH_BEAT_COMMAND, {}, HOST)),
      ).not.toBe('accepted');
    });
  });

  describe('what is preloaded', () => {
    it('gives the TV the next three pictures, addresses only, and a phone none', () => {
      const play = bombPlay({ itemCount: 6 });
      play.at(0);
      expect(play.snapshot(HOST).upcomingMedia).toEqual([
        { type: 'image', url: '/pic-1.webp' },
        { type: 'image', url: '/pic-2.webp' },
        { type: 'image', url: '/pic-3.webp' },
      ]);
      expect(play.snapshot(phone(TEAM_A)).upcomingMedia).toBeUndefined();
      expect(JSON.stringify(play.snapshot(phone(TEAM_B)))).not.toContain(
        '/pic-1.webp',
      );
      const text = JSON.stringify(play.snapshot(HOST));
      expect(text).not.toContain('سؤال 1');
      expect(text).not.toContain('وصف 1');
      expect(text).not.toContain('/pic-4.webp');
    });

    it('gives a watcher outside the match nothing', () => {
      const play = bombPlay();
      expect(
        play.snapshot({ kind: 'user', actorId: 'someone' }).upcomingMedia,
      ).toBeUndefined();
    });

    it('has nothing left to give on the last question', async () => {
      const play = bombPlay({ itemCount: 1 });
      expect(play.snapshot(HOST).upcomingMedia).toBeUndefined();
    });
  });
});

/**
 * The skip lock (owner, 2026-12-27): a team must look at a question before it
 * may throw it away, and a skip meant for the last one cannot land on this one.
 */
describe('the skip lock on a new القنبلة question', () => {
  it('lasts 500 ms', () => {
    expect(BOMB_SKIP_LOCK_MS).toBe(500);
  });

  it('opens half a second after the question appears, on the server clock', async () => {
    const play = bombPlay();
    await play.at(3_000).answer(0);
    const shown = 3_000 + BOMB_BEAT_MS;
    expect(play.snapshot(phone(TEAM_B)).modeState.skipOpensAt).toBe(
      iso(shown + BOMB_SKIP_LOCK_MS),
    );
    const revision = play.runtime.revision;
    for (const into of [0, 250, BOMB_SKIP_LOCK_MS - 1]) {
      expect(await codeOf(play.at(shown + into).skip())).toBe(
        'BOMB_ITEM_MOVED_ON',
      );
    }
    // Refused without a trace: no penalty, no event, the clock simply runs on.
    expect(play.runtime.revision).toBe(revision);
    expect(play.round()).toMatchObject({ itemIndex: 1 });
    expect(play.remaining(TEAM_B)).toBe(45_000 - (BOMB_SKIP_LOCK_MS - 1));

    expect(await codeOf(play.at(shown + BOMB_SKIP_LOCK_MS).skip())).toBe(
      'accepted',
    );
    expect(play.remaining(TEAM_B)).toBe(45_000 - BOMB_SKIP_LOCK_MS - 3_000);
  });

  it('refuses a spoken skip the same way', async () => {
    const play = bombPlay();
    await play.at(3_000).answer(0);
    play.at(3_000 + BOMB_BEAT_MS + 100);
    expect(await codeOf(play.send('skip', { via: 'voice' }))).toBe(
      'BOMB_ITEM_MOVED_ON',
    );
  });

  it('never locks an answer', async () => {
    const play = bombPlay();
    await play.at(3_000).answer(0);
    expect(await codeOf(play.at(3_000 + BOMB_BEAT_MS).answer(1))).toBe(
      'accepted',
    );
  });

  it('covers the first question, from when its picture appears', async () => {
    const play = bombPlay({ visibleFrom: new Date(BOMB_T0.getTime() + 3_000) });
    expect(play.snapshot().modeState.skipOpensAt).toBe(iso(3_500));
    expect(await codeOf(play.at(3_499).skip())).toBe('BOMB_ITEM_MOVED_ON');
    expect(await codeOf(play.at(3_500).skip())).toBe('accepted');
  });
});

/** Up to thirty questions in one run (owner, 2026-12-27). */
describe('a القنبلة run of thirty questions', () => {
  const presented = (play: ReturnType<typeof bombPlay>) => {
    const state = play.runtime.serialize();
    return BOMB_GAMEPLAY_PLUGIN.presentedContentItemIds!({
      runtimeState: state.runtimeState,
      roundState: state.activeRound?.modeState ?? {},
      orderedContentItemIds: play.items.map((_, index) => `item-${index}`),
    });
  };

  it('plays to the last one, keeps every outcome, and stays small to save', async () => {
    const play = bombPlay({ itemCount: 30 });
    let at = 0;
    for (let index = 0; index < 30; index += 1) {
      at += 1_000;
      await play.at(at).answer(index);
      at += BOMB_BEAT_MS;
    }
    expect(play.round()).toMatchObject({ phase: BOMB_LAST_BEAT_PHASE });
    await play.fireDeadline();
    const { runtimeState, status } = play.runtime.serialize();
    expect(status).toBe('completed');
    expect(bombTerminalSummary(runtimeState)).toHaveLength(30);
    expect(play.remaining(TEAM_A)).toBe(30_000);
    expect(play.remaining(TEAM_B)).toBe(30_000);
    expect(presented(play)).toHaveLength(30);
    expect(JSON.stringify(runtimeState).length).toBeLessThan(64_000);
  });

  it('leaves the questions nobody saw unspent when a clock ends it early', async () => {
    const play = bombPlay({ itemCount: 30 });
    await play.at(1_000).answer(0);
    await play.at(3_000).answer(1);
    await play.fireDeadline();
    await play.fireDeadline();
    expect(play.runtime.serialize().status).toBe('completed');
    expect(presented(play)).toEqual(['item-0', 'item-1', 'item-2']);
  });
});

/**
 * A clock can run out on a question that has only just appeared (owner,
 * 2026-12-27). The boom is fair; the question is not used up by it.
 */
describe('a boom on a question that has only just appeared', () => {
  const ids = (play: ReturnType<typeof bombPlay>) =>
    play.items.map((_, index) => `item-${index}`);
  const presented = (play: ReturnType<typeof bombPlay>, now?: Date) => {
    const state = play.runtime.serialize();
    return BOMB_GAMEPLAY_PLUGIN.presentedContentItemIds!({
      runtimeState: state.runtimeState,
      roundState: state.activeRound?.modeState ?? {},
      orderedContentItemIds: ids(play),
      ...(now ? { now } : {}),
    });
  };
  /** The first team answers, comes back with `left` ms, and runs out. */
  const boomAfter = async (left: number) => {
    const play = bombPlay({ allocatedMs: 10_000 });
    await play.at(10_000 - left).answer(0);
    await play.at(10_000 - left + BOMB_BEAT_MS + 1_000).answer(1);
    await play.fireDeadline();
    return play;
  };
  const outcome = (play: ReturnType<typeof bombPlay>) =>
    JSON.parse(String(play.state().lastOutcomeJson));

  it('counts as just appeared for 2 seconds', () => {
    expect(BOMB_UNSPENT_MS).toBe(2_000);
  });

  it('at 1.9 s keeps the answer, the list and the question', async () => {
    const play = await boomAfter(1_900);
    expect(play.round()).toMatchObject({
      phase: BOMB_BOOM_PHASE,
      itemIndex: 2,
      endedBy: 'clock-expired',
    });
    expect(outcome(play)).toMatchObject({
      itemIndex: 2,
      teamId: TEAM_A,
      outcome: 'timeout',
      boom: true,
    });
    expect(outcome(play)).not.toHaveProperty('correctAnswer');
    expect(JSON.stringify(play.snapshot())).not.toContain(
      play.items[2].acceptedAnswers[0],
    );
    expect(presented(play)).toEqual(['item-0', 'item-1']);

    await play.fireDeadline();
    expect(play.result()).toEqual({
      winnerTeamId: TEAM_B,
      endedBy: 'clock-expired',
      remainingMsByTeam: { [TEAM_A]: 0, [TEAM_B]: 9_000 },
    });
    expect(bombTerminalSummary(play.state())).toHaveLength(2);
    expect(presented(play)).toEqual(['item-0', 'item-1']);
  });

  it.each([2_000, 2_100])('at %i ms is spent as before', async (left) => {
    const play = await boomAfter(left);
    expect(outcome(play)).toMatchObject({
      correctAnswer: play.items[2].acceptedAnswers[0],
    });
    await play.fireDeadline();
    expect(bombTerminalSummary(play.state())).toMatchObject([
      { itemIndex: 0 },
      { itemIndex: 1 },
      { itemIndex: 2, outcome: 'timeout', teamId: TEAM_A },
    ]);
    expect(presented(play)).toEqual(['item-0', 'item-1', 'item-2']);
  });

  it('goes by when the clock ran out, not by how late the server got to it', async () => {
    const play = bombPlay({ allocatedMs: 10_000 });
    await play.at(8_100).answer(0);
    await play.at(9_800).answer(1);
    // 1.9 s of clock from 10.5 s; the answer lands 300 ms after it ran out.
    await play.at(12_700).answer(2);
    expect(play.round()).toMatchObject({ phase: BOMB_BOOM_PHASE });
    expect(outcome(play)).not.toHaveProperty('correctAnswer');
    expect(presented(play)).toEqual(['item-0', 'item-1']);
  });

  it('is not spent while it is new on screen, and is after two seconds', async () => {
    const play = bombPlay();
    await play.at(5_000).answer(0);
    const shownAt = BOMB_T0.getTime() + 5_000 + BOMB_BEAT_MS;
    const after = (ms: number) => presented(play, new Date(shownAt + ms));
    expect(after(-300)).toEqual(['item-0']);
    expect(after(1_999)).toEqual(['item-0']);
    expect(after(2_000)).toEqual(['item-0', 'item-1']);
  });
});

/** The result shows time, so the verdict keeps it (owner, 2026-12-27). */
describe('the time each team had left, on the verdict', () => {
  it('is what the clocks say when the questions run out', async () => {
    const play = bombPlay({ itemCount: 2 });
    await play.at(4_321).answer(0);
    await play.at(4_321 + BOMB_BEAT_MS + 2_100).answer(1);
    await play.fireDeadline();
    expect(play.result()).toEqual({
      winnerTeamId: TEAM_B,
      endedBy: 'items-completed',
      remainingMsByTeam: { [TEAM_A]: 40_679, [TEAM_B]: 42_900 },
    });
  });

  it('is nothing for the team the bomb went off on', async () => {
    const play = bombPlay();
    await play.at(5_000).answer(0);
    await play.fireDeadline();
    await play.fireDeadline();
    expect(play.result()).toEqual({
      winnerTeamId: TEAM_A,
      endedBy: 'clock-expired',
      remainingMsByTeam: { [TEAM_A]: 40_000, [TEAM_B]: 0 },
    });
  });

  it('is the same for both in a draw', async () => {
    const play = bombPlay({ itemCount: 2 });
    await play.at(3_000).answer(0);
    await play.at(6_000 + BOMB_BEAT_MS).answer(1);
    await play.fireDeadline();
    expect(play.result()).toMatchObject({
      winnerTeamId: null,
      remainingMsByTeam: { [TEAM_A]: 42_000, [TEAM_B]: 42_000 },
    });
  });
});
