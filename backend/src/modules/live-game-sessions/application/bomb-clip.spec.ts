import {
  BOMB_BEAT_MS,
  BOMB_CLIP_ECHO_MS,
  BOMB_CLIP_MAX_MS,
  BOMB_CLIP_REPORT_COMMAND,
  BOMB_CLIP_TAP_WAIT_MS,
  BOMB_CLIP_WAIT_MS,
  BOMB_GAMEPLAY_PLUGIN,
  bombTerminalSummary,
} from '../domain/bomb-gameplay.plugin';
import {
  CHALLENGE_COUNT_LEAD_MS,
  CHALLENGE_COUNT_MS,
} from '../domain/challenge-count';
import { BOMB_MAX_CLIP_SECONDS } from '../../world-content/domain/bomb-content.policy';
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
 * A question that is a sound (Music World, owner 2026-12-27). The clock starts
 * when the room's screen can play the clip, never while it is still loading.
 */
const SPOKEN = { clientJson: JSON.stringify({ src: 'final' }) };
const TYPED = { clientJson: JSON.stringify({ src: 'typed' }) };

/** Question 0 is a picture answered at 1 s; question 1 is a sound. */
async function atClip(options: { clips?: number[]; itemCount?: number } = {}) {
  const play = bombPlay({ clips: [1], ...options });
  await play.at(1_000).answer(0);
  return play;
}
const OPENS = 1_000 + BOMB_BEAT_MS;

describe('القنبلة: the clock waits for a clip', () => {
  it('holds the clock while the clip is loading', async () => {
    const play = await atClip();
    expect(play.holder()).toBe(TEAM_B);
    for (const ms of [OPENS, OPENS + 2_000, OPENS + BOMB_CLIP_WAIT_MS]) {
      expect(play.remaining(TEAM_B, ms)).toBe(45_000);
      expect(play.remaining(TEAM_A, ms)).toBe(44_000);
    }
    expect(play.snapshot().modeState).toMatchObject({ clipHold: 'loading' });
  });

  it('starts it with the new question when the clip was ready during the beat', async () => {
    const play = await atClip();
    await play.at(1_200).clip('ready');
    expect(play.remaining(TEAM_B, OPENS)).toBe(45_000);
    expect(play.remaining(TEAM_B, OPENS + 1)).toBe(44_999);
    expect(play.snapshot().modeState).toMatchObject({
      clipHold: null,
      itemVisibleFrom: new Date(BOMB_T0.getTime() + OPENS).toISOString(),
    });
  });

  it('starts it the moment a slow clip is ready', async () => {
    const play = await atClip();
    await play.at(OPENS + 2_345).clip('ready');
    expect(play.remaining(TEAM_B, OPENS + 2_345)).toBe(45_000);
    expect(play.remaining(TEAM_B, OPENS + 2_346)).toBe(44_999);
  });

  it('opens by itself when no screen answers, so the game never hangs', async () => {
    const play = await atClip();
    const at = OPENS + BOMB_CLIP_WAIT_MS;
    expect(play.remaining(TEAM_B, at + 1)).toBe(44_999);
    expect(play.armed()).toMatchObject({
      commandType: 'expire-team',
      deadlineAt: new Date(BOMB_T0.getTime() + at + 45_000).toISOString(),
    });
    await play.at(at + 500).answer(1);
    expect(play.holder()).toBe(TEAM_A);
    // Too late to change anything.
    expect(await codeOf(play.clip('ready', 1))).toBe('BOMB_ITEM_MOVED_ON');
  });

  it('takes no answer and no skip before the clip opens', async () => {
    const play = await atClip();
    play.at(OPENS + 100);
    expect(await codeOf(play.answer(1))).toBe('BOMB_ITEM_MOVED_ON');
    expect(await codeOf(play.skip())).toBe('BOMB_ITEM_MOVED_ON');
    expect((await play.hear(play.items[1].acceptedAnswers[0])).matched).toBe(
      false,
    );
  });

  it('charges a skip and still waits for the clip after it', async () => {
    const play = bombPlay({ clips: [1] });
    await play.at(1_000).skip();
    expect(play.remaining(TEAM_A, OPENS + 3_000)).toBe(41_000);
    await play.at(OPENS + 3_000).clip('ready');
    expect(play.remaining(TEAM_A, OPENS + 3_001)).toBe(40_999);
  });

  it('waits for a clip that is the first question, after the count', () => {
    const play = bombPlay({ clips: [0] });
    const activated = BOMB_GAMEPLAY_PLUGIN.activatePresentation!(
      play.state(),
      BOMB_T0,
      {
        sessionId: 's',
        runtimeId: 'r',
        activeTeamId: TEAM_A,
      },
    );
    const counted = CHALLENGE_COUNT_LEAD_MS + CHALLENGE_COUNT_MS;
    const opens = new Date(BOMB_T0.getTime() + counted + BOMB_CLIP_WAIT_MS);
    expect(activated).toMatchObject({
      runtimeState: {
        visibleFrom: new Date(BOMB_T0.getTime() + counted).toISOString(),
        itemVisibleFrom: opens.toISOString(),
        clipHold: 'loading',
      },
      effects: [{ type: 'start-team-turn', clockStartsAt: opens }],
    });
  });
});

describe('القنبلة: a browser that refuses to sound', () => {
  it('holds the clock for a tap, then starts it', async () => {
    const play = await atClip();
    await play.at(1_300).clip('blocked');
    expect(play.snapshot().modeState).toMatchObject({ clipHold: 'blocked' });
    expect(play.remaining(TEAM_B, OPENS + 9_000)).toBe(45_000);
    await play.at(OPENS + 9_000).clip('ready');
    expect(play.remaining(TEAM_B, OPENS + 9_001)).toBe(44_999);
  });

  it('does not wait for a tap for ever', async () => {
    const play = await atClip();
    await play.at(1_300).clip('blocked');
    expect(play.remaining(TEAM_B, OPENS + BOMB_CLIP_TAP_WAIT_MS + 1)).toBe(
      44_999,
    );
    // Saying it again does not buy more.
    expect(await codeOf(play.at(5_000).clip('blocked'))).toBe(
      'BOMB_ITEM_MOVED_ON',
    );
  });

  it('stops the clock once for a screen refreshed in the middle of a question', async () => {
    const play = await atClip();
    await play.at(1_200).clip('ready');
    await play.at(OPENS + 4_000).clip('blocked');
    expect(play.remaining(TEAM_B, OPENS + 9_000)).toBe(41_000);
    await play.at(OPENS + 9_000).clip('ready');
    expect(play.remaining(TEAM_B, OPENS + 9_001)).toBe(40_999);
    expect(await codeOf(play.at(OPENS + 9_500).clip('blocked'))).toBe(
      'BOMB_ITEM_MOVED_ON',
    );
  });
});

describe('القنبلة: a clip that fails', () => {
  it('gives the same team the next question and costs nobody time', async () => {
    const play = await atClip();
    await play.at(OPENS + 2_000).clip('failed');
    expect(play.holder()).toBe(TEAM_B);
    expect(play.round()).toMatchObject({ itemIndex: 2, mediaType: 'image' });
    expect(play.remaining(TEAM_B, OPENS + 2_000)).toBe(45_000);
    expect(play.remaining(TEAM_B, OPENS + 2_001)).toBe(44_999);
    await play.at(OPENS + 3_000).answer(2);
    expect(play.holder()).toBe(TEAM_A);
    // It was never asked, so the result does not list it.
    const history = JSON.parse(String(play.state().outcomeHistoryJson)) as {
      itemIndex: number;
    }[];
    expect(history.map((entry) => entry.itemIndex)).toEqual([0, 2]);
  });

  it('waits for the next one too when it is also a clip', async () => {
    const play = await atClip({ clips: [1, 2] });
    await play.at(1_100).clip('failed');
    expect(play.round()).toMatchObject({ itemIndex: 2, mediaType: 'audio' });
    expect(play.remaining(TEAM_B, OPENS + 1_000)).toBe(45_000);
    await play.at(OPENS + 1_000).clip('ready');
    expect(play.remaining(TEAM_B, OPENS + 1_001)).toBe(44_999);
  });

  it('ends the challenge when it was the last question', async () => {
    const play = await atClip({ clips: [1], itemCount: 2 });
    await play.at(OPENS + 100).clip('failed');
    expect(play.result()).toBeDefined();
    expect(bombTerminalSummary(play.state())).toHaveLength(1);
  });
});

describe('القنبلة: who may report, and about what', () => {
  it('is the room’s screen alone', async () => {
    const play = await atClip();
    expect(
      await codeOf(
        play.send(
          BOMB_CLIP_REPORT_COMMAND,
          { itemIndex: 1, state: 'ready' },
          phone(TEAM_B),
        ),
      ),
    ).not.toBe('accepted');
  });

  it('refuses a picture, another question and an unknown state', async () => {
    const play = bombPlay({ clips: [1] });
    play.at(100);
    expect(await codeOf(play.clip('failed', 0))).toBe('BOMB_ITEM_MOVED_ON');
    expect(await codeOf(play.clip('failed', 1))).toBe('BOMB_ITEM_MOVED_ON');
    expect(
      await codeOf(
        play.send(
          BOMB_CLIP_REPORT_COMMAND,
          { itemIndex: 1, state: 'loud' },
          HOST,
        ),
      ),
    ).toBe('INVALID_GAMEPLAY_COMMAND');
  });
});

describe('القنبلة: the mic hears the song too', () => {
  it('counts a right answer said over the clip at once', async () => {
    const play = await atClip();
    await play.at(1_200).clip('ready');
    await play.at(OPENS + 400).send('submit-answer', {
      answer: play.items[1].acceptedAnswers[0],
      ...SPOKEN,
    });
    expect(play.holder()).toBe(TEAM_A);
  });

  it('never calls the song a wrong answer, but does judge the keyboard', async () => {
    const play = await atClip();
    await play.at(1_200).clip('ready');
    const wrong = (extra: Record<string, string>) =>
      codeOf(play.send('submit-answer', { answer: 'كلام الأغنية', ...extra }));
    const echoEnds = OPENS + BOMB_CLIP_MAX_MS + BOMB_CLIP_ECHO_MS;
    play.at(echoEnds - 1);
    expect(await wrong(SPOKEN)).toBe('BOMB_ITEM_MOVED_ON');
    expect(await wrong(TYPED)).toBe('accepted');
    play.at(echoEnds);
    expect(await wrong(SPOKEN)).toBe('accepted');
  });

  it('takes no time for a skip word sung in the clip, and still skips by the button', async () => {
    const play = await atClip();
    await play.at(1_200).clip('ready');
    play.at(OPENS + 1_000);
    expect(await codeOf(play.send('skip', { via: 'voice' }))).toBe(
      'BOMB_ITEM_MOVED_ON',
    );
    expect(await codeOf(play.send('skip', { via: 'button' }))).toBe('accepted');
  });

  it('leaves picture questions exactly as they were', async () => {
    const play = bombPlay();
    play.at(1_000);
    expect(
      await codeOf(play.send('submit-answer', { answer: 'غلط', ...SPOKEN })),
    ).toBe('accepted');
    expect(await codeOf(play.send('skip', { via: 'voice' }))).toBe('accepted');
  });
});

it('agrees with the authoring policy about the longest clip', () => {
  expect(BOMB_CLIP_MAX_MS).toBe(BOMB_MAX_CLIP_SECONDS * 1_000);
});
