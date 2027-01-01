import {
  challengePlayedMs,
  matchStop,
  type MatchStopFacts,
} from './match-stop';

const NOW = new Date('2026-12-30T12:00:00Z');
const START = new Date('2026-12-29T18:00:00Z');
/** Seconds after the Match started. */
const at = (seconds: number) => new Date(START.getTime() + seconds * 1000);
const ago = (minutes: number) => new Date(NOW.getTime() - minutes * 60_000);

const facts = (patch: Partial<MatchStopFacts> = {}): MatchStopFacts => ({
  status: 'active',
  stage: 'board',
  stageEnteredAt: START,
  startedAt: START,
  stageHistory: [{ stage: 'board', enteredAt: START }],
  challengesPlayed: 0,
  lastPlayed: null,
  preparing: null,
  playing: null,
  paused: null,
  phones: { joined: 2, connected: 0, lastSeenAt: null },
  pauses: [],
  lastRefusal: null,
  ...patch,
});
const guess = { slug: 'qassa-athar', name: 'خمّن المخفي' };

describe('where a Match stopped', () => {
  it('says nothing about a finished Match or one being played', () => {
    expect(matchStop(facts({ status: 'completed' }), NOW)).toBeNull();
    expect(matchStop(facts({ stageEnteredAt: ago(5) }), NOW)).toBeNull();
    const connected = { joined: 4, connected: 3, lastSeenAt: ago(1) };
    expect(
      matchStop(facts({ stageEnteredAt: ago(40), phones: connected }), NOW),
    ).toBeNull();
  });

  it('counts a Match as stopped when everyone left, or after two idle hours', () => {
    expect(matchStop(facts({ stageEnteredAt: ago(11) }), NOW)).not.toBeNull();
    const connected = { joined: 4, connected: 1, lastSeenAt: ago(1) };
    expect(
      matchStop(facts({ stageEnteredAt: ago(121), phones: connected }), NOW),
    ).not.toBeNull();
    expect(
      matchStop(facts({ status: 'cancelled', stageEnteredAt: ago(1) }), NOW),
    ).not.toBeNull();
  });

  it('names the room only when it is known nothing was chosen', () => {
    expect(matchStop(facts(), NOW)).toMatchObject({
      place: 'room',
      phonesJoined: 2,
      challenge: null,
    });
    // No history stored: a try that was cancelled left no other trace.
    expect(matchStop(facts({ stageHistory: null }), NOW)?.place).toBe(
      'nothing_finished',
    );
    const tried = [
      { stage: 'board', enteredAt: START },
      { stage: 'preflight', enteredAt: at(10) },
      { stage: 'board', enteredAt: at(20) },
    ];
    expect(matchStop(facts({ stageHistory: tried }), NOW)?.place).toBe(
      'nothing_finished',
    );
  });

  it('says which challenge was paused and how long it had been played', () => {
    const paused = facts({
      stageEnteredAt: at(331),
      challengesPlayed: 2,
      lastPlayed: { slug: 'bomb', name: null },
      paused: { ...guess, startedAt: at(300), pausedAt: at(331) },
      stageHistory: [
        { stage: 'board', enteredAt: START },
        { stage: 'challenge', enteredAt: at(300) },
        { stage: 'board', enteredAt: at(331) },
      ],
    });
    expect(matchStop(paused, NOW)).toMatchObject({
      place: 'paused',
      challenge: guess,
      challengesPlayed: 2,
      pausedAfterSeconds: 31,
    });
    // Without history the pause record answers, and without either, nobody.
    const old = { ...paused, stageHistory: null };
    expect(matchStop(old, NOW)?.pausedAfterSeconds).toBeNull();
    const recorded = {
      ...old,
      pauses: [{ challenge: 'qassa-athar', afterMs: 31_400, at: at(331) }],
    };
    expect(matchStop(recorded, NOW)?.pausedAfterSeconds).toBe(31);
  });

  it('leaves the time on the board out of a second pause', () => {
    expect(
      challengePlayedMs(
        [
          { stage: 'challenge', enteredAt: at(0) },
          { stage: 'board', enteredAt: at(30) },
          { stage: 'challenge', enteredAt: at(500) },
          { stage: 'board', enteredAt: at(510) },
        ],
        at(0),
        at(510),
      ),
    ).toBe(40_000);
  });

  it('gives the last challenge and the minutes between challenges', () => {
    expect(
      matchStop(
        facts({
          stage: 'challenge_result',
          stageEnteredAt: at(28 * 60),
          challengesPlayed: 7,
          lastPlayed: { slug: 'bomb', name: 'القنبلة' },
        }),
        NOW,
      ),
    ).toMatchObject({
      place: 'between',
      challenge: { slug: 'bomb' },
      challengesPlayed: 7,
      minutesPlayed: 28,
    });
  });

  it('counts earlier pauses of the challenge it stopped inside', () => {
    const pause = (challenge: string) => ({ challenge, afterMs: 1, at: START });
    expect(
      matchStop(
        facts({
          stage: 'challenge',
          playing: { ...guess, key: 'qassa-athar' },
          pauses: [pause('bomb'), pause('qassa-athar'), pause('qassa-athar')],
        }),
        NOW,
      ),
    ).toMatchObject({ place: 'challenge', challenge: guess, earlierPauses: 2 });
  });

  it('shows a refusal only when it was near the stop', () => {
    const refused = (seconds: number, patch: Partial<MatchStopFacts> = {}) =>
      matchStop(
        facts({
          stageEnteredAt: at(600),
          lastRefusal: { code: 'BOMB_HOLDERS_NOT_READY', at: at(seconds) },
          ...patch,
        }),
        NOW,
      )?.refusal;
    expect(refused(620)).toMatchObject({ code: 'BOMB_HOLDERS_NOT_READY' });
    expect(refused(590)).toBeNull(); // The Match moved after it.
    expect(refused(600 + 31 * 60)).toBeNull(); // Somebody came back later.
    const inside = (lastSeen: number) => ({
      stage: 'challenge',
      playing: { ...guess, key: 'qassa-athar' },
      phones: { joined: 2, connected: 0, lastSeenAt: at(lastSeen) },
    });
    expect(refused(700, inside(760))).not.toBeNull();
    expect(refused(700, inside(1200))).toBeNull(); // They played on.
  });
});
