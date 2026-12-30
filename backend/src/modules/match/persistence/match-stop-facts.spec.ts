import { matchStop } from '../../admin-overview/domain/match-stop';
import { matchStopFacts, type StoredMatchStop } from './match-stop-facts';

const START = new Date('2026-12-29T18:00:00Z');
const NOW = new Date('2026-12-30T12:00:00Z');
const at = (seconds: number) => new Date(START.getTime() + seconds * 1000);
const position = { occurrenceIndex: 0, slotKey: 'signature' };
const board = [
  { ...position, challengeTypeSlug: 'qassa-athar', displayName: 'خمّن المخفي' },
];
const row = (patch: Partial<StoredMatchStop> = {}): StoredMatchStop => ({
  status: 'active',
  stage: 'board',
  stageEnteredAt: START,
  startedAt: START,
  configuredBoardPositions: board,
  ...patch,
});
const player = (id: string, extra = {}) => ({
  id,
  role: 'team-player',
  ...extra,
});

describe('matchStopFacts', () => {
  it('counts the players in a team, not the TV or a removed player', () => {
    const facts = matchStopFacts(
      row(),
      [
        { id: 'tv', role: 'controller' },
        player('a'),
        player('b'),
        player('c', { removedAt: at(5) }),
      ],
      [
        { participantId: 'tv', connections: ['x'], lastSeenAt: at(900) },
        { participantId: 'a', connections: ['y'], lastSeenAt: at(60) },
        { participantId: 'b', connections: [], lastSeenAt: at(80) },
      ],
      undefined,
    );
    expect(facts?.phones).toEqual({
      joined: 2,
      connected: 1,
      lastSeenAt: at(80),
    });
  });

  it('names a paused challenge from its place on the board', () => {
    const facts = matchStopFacts(
      row({
        stageEnteredAt: at(41),
        stageHistory: [
          { stage: 'board', enteredAt: START },
          { stage: 'challenge', enteredAt: at(10) },
          { stage: 'board', enteredAt: at(41) },
        ],
        pausedChallenge: { ...position, startedAt: at(10), pausedAt: at(41) },
      }),
      [],
      [],
      undefined,
    );
    expect(facts && matchStop(facts, NOW)).toMatchObject({
      place: 'paused',
      challenge: { slug: 'qassa-athar', name: 'خمّن المخفي' },
      pausedAfterSeconds: 31,
    });
  });

  it('finds the challenge a cancelled Match was in from its open slot', () => {
    const facts = matchStopFacts(
      row({
        status: 'cancelled',
        stage: 'challenge',
        occurrences: [
          {
            index: 0,
            slots: {
              'shared-1': { status: 'completed' },
              signature: { status: 'in_progress', challengeKey: 'qassa' },
            },
          },
        ],
      }),
      null,
      [],
      undefined,
    );
    expect(facts?.playing).toEqual({
      slug: 'qassa-athar',
      name: 'خمّن المخفي',
      key: 'qassa',
    });
  });

  it('says only what is known when an old Match has almost nothing', () => {
    const facts = matchStopFacts(
      { status: 'active', stage: 'board', challengeResults: [{}, {}, {}] },
      null,
      [],
      undefined,
    );
    expect(facts).toMatchObject({
      stageHistory: null,
      challengesPlayed: 3,
      lastPlayed: { slug: null, name: null },
      phones: { joined: null },
      pauses: [],
      lastRefusal: null,
    });
    expect(facts && matchStop(facts, NOW)).toMatchObject({
      place: 'between',
      minutesPlayed: null,
      refusal: null,
    });
  });

  it('has nothing to say about a completed Match', () => {
    expect(
      matchStopFacts(row({ status: 'completed' }), [], [], undefined),
    ).toBeNull();
  });
});
