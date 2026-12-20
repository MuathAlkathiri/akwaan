import {
  GameplayModeState,
  GameplayPluginContext,
} from './gameplay-mode.plugin';
import { challengeCountVisibleFrom } from './challenge-count';
import {
  TOP5_DECISION_ACTION,
  TOP5_KEEP_OR_GIVE_PLUGIN,
  Top5Ownership,
  Top5Result,
  top5Result,
} from './top5-keep-or-give.plugin';
import {
  assignNextTeamAction,
  buildTeamRotations,
  createTeamActionAssignmentState,
  EligibleParticipant,
  parseTeamActionAssignments,
  serializeTeamActionAssignments,
} from './team-action-assignment';

const NOW = new Date('2026-08-07T10:00:00.000Z');
const TEAMS = ['team-a', 'team-b'];

const PARTICIPANTS: EligibleParticipant[] = [
  { participantId: 'a1', teamId: 'team-a', connected: true },
  { participantId: 'a2', teamId: 'team-a', connected: true },
  { participantId: 'b1', teamId: 'team-b', connected: true },
  { participantId: 'b2', teamId: 'team-b', connected: true },
];

/** Five ranked 1..5, five traps. Ids are stable so a test can name a card. */
const ENTRIES = [
  ...[1, 2, 3, 4, 5].map((rank) => ({
    id: `real-${rank}`,
    label: `حقيقي ${rank}`,
    rank,
  })),
  ...[1, 2, 3, 4, 5].map((index) => ({
    id: `trap-${index}`,
    label: `فخ ${index}`,
    rank: null,
  })),
];
const ALL_IDS = ENTRIES.map((entry) => entry.id);

function initialState(
  overrides: Partial<GameplayModeState> = {},
  participants = PARTICIPANTS,
): GameplayModeState {
  const opened = assignNextTeamAction(
    createTeamActionAssignmentState(
      buildTeamRotations({
        teams: TEAMS,
        participants,
        randomIndex: () => 0,
      }),
    ),
    {
      teamId: 'team-a',
      action: TOP5_DECISION_ACTION,
      participants,
      now: NOW,
    },
  );
  return {
    variant: 'keep-or-give',
    contentItemId: 'item-1',
    worldId: 'world-1',
    title: 'أفضل 5',
    instruction: 'احتفظ بها أو دسّها للخصم',
    rankingBasis: 'الترتيب الرسمي',
    sourceLabel: 'المصدر',
    asOfDate: '2026-08-01',
    entriesJson: JSON.stringify(ENTRIES),
    // Deck and reveal order are two independent server decisions; pinned here so
    // the test can assert on named cards.
    deckJson: JSON.stringify(ALL_IDS),
    revealOrderJson: JSON.stringify([...ALL_IDS].reverse()),
    teamIdsJson: JSON.stringify(TEAMS),
    ownershipJson: '[]',
    teamActionJson: serializeTeamActionAssignments(opened.state),
    startingTeamId: 'team-a',
    teamPlaces: 5,
    phase: 'deciding',
    ...overrides,
  };
}

function context(
  runtimeState: GameplayModeState,
  submitterParticipantId?: string,
  participants = PARTICIPANTS,
): GameplayPluginContext {
  return {
    sessionId: 'session-1',
    runtimeId: 'runtime-1',
    roundId: 'round-1',
    runtimeState,
    eligibleParticipants: participants,
    now: NOW,
    ...(submitterParticipantId ? { submitterParticipantId } : {}),
  };
}

/** Who the server currently says may decide. */
function assigned(runtimeState: GameplayModeState): {
  teamId: string;
  participantId: string;
  sequence: number;
} {
  const assignment = parseTeamActionAssignments(
    runtimeState.teamActionJson,
  ).assignments.find((entry) => entry.action === TOP5_DECISION_ACTION)!;
  return assignment;
}

interface Played {
  runtimeState: GameplayModeState;
  roundState: GameplayModeState;
  decidedBy: string[];
}

/** Sends a fixed keep/give script, and stops when nobody is asked any more. */
function decideCards(
  actions: Array<'keep' | 'give'>,
  overrides: Partial<GameplayModeState> = {},
): Played {
  let runtimeState = initialState(overrides);
  let roundState = TOP5_KEEP_OR_GIVE_PLUGIN.createInitialRoundState(
    context(runtimeState),
  );
  const decidedBy: string[] = [];
  for (const action of actions) {
    if (roundState.phase !== 'deciding') break;
    const holder = assigned(runtimeState);
    decidedBy.push(holder.participantId);
    const handled = TOP5_KEEP_OR_GIVE_PLUGIN.handleCommand(
      context(runtimeState, holder.participantId),
      {
        type: 'decide-card',
        payload: { action, assignmentSequence: holder.sequence },
        runtimeState,
        roundState,
      },
    );
    runtimeState = handled.runtimeState;
    roundState = handled.roundState;
  }
  return { runtimeState, roundState, decidedBy };
}

/** One server tick (or a host skip) while the last names place themselves. */
function placeNext(
  played: Pick<Played, 'runtimeState' | 'roundState'>,
  type: 'expire-top5-card' | 'skip-card' = 'expire-top5-card',
  now = new Date(String(played.runtimeState.deadlineAt)),
) {
  return TOP5_KEEP_OR_GIVE_PLUGIN.handleCommand(
    { ...context(played.runtimeState), now },
    { type, payload: {}, ...played },
  );
}

/** Plays the whole deck: the script, then the names that place themselves. */
function playDeck(actions: Array<'keep' | 'give'>): Played {
  const played = decideCards(actions);
  let { runtimeState, roundState } = played;
  while (roundState.phase === 'placing') {
    ({ runtimeState, roundState } = placeNext({ runtimeState, roundState }));
  }
  return { runtimeState, roundState, decidedBy: played.decidedBy };
}

const ownershipOf = (state: GameplayModeState) =>
  JSON.parse(String(state.ownershipJson)) as Top5Ownership[];
const heldBy = (state: GameplayModeState, teamId: string) =>
  ownershipOf(state).filter((record) => record.ownerTeamId === teamId).length;

describe('Top 5 keep-or-give plugin', () => {
  describe('content invariants', () => {
    it('accepts exactly ten entries with ranks 1..5 and five traps', () => {
      expect(() =>
        TOP5_KEEP_OR_GIVE_PLUGIN.validateRuntimeState(initialState()),
      ).not.toThrow();
    });

    it('refuses a deck that is not every entry exactly once', () => {
      expect(() =>
        TOP5_KEEP_OR_GIVE_PLUGIN.validateRuntimeState(
          initialState({ deckJson: JSON.stringify(ALL_IDS.slice(0, 9)) }),
        ),
      ).toThrow('every entry exactly once');
      expect(() =>
        TOP5_KEEP_OR_GIVE_PLUGIN.validateRuntimeState(
          initialState({
            deckJson: JSON.stringify([...ALL_IDS.slice(0, 9), 'real-1']),
          }),
        ),
      ).toThrow('every entry exactly once');
    });

    it('refuses a rank set that is not exactly 1..5', () => {
      expect(() =>
        TOP5_KEEP_OR_GIVE_PLUGIN.validateRuntimeState(
          initialState({
            entriesJson: JSON.stringify(
              ENTRIES.map((entry) =>
                entry.id === 'real-5' ? { ...entry, rank: 6 } : entry,
              ),
            ),
          }),
        ),
      ).toThrow('5 ranked');
    });

    it('refuses duplicate labels', () => {
      expect(() =>
        TOP5_KEEP_OR_GIVE_PLUGIN.validateRuntimeState(
          initialState({
            entriesJson: JSON.stringify(
              ENTRIES.map((entry) =>
                entry.id === 'trap-1' ? { ...entry, label: 'حقيقي 1' } : entry,
              ),
            ),
          }),
        ),
      ).toThrow('unique');
    });
  });

  describe('correctness never leaks before the result', () => {
    it('keeps ranks, the deck, and the reveal order out of every projection', () => {
      const runtimeState = initialState();
      const projected =
        TOP5_KEEP_OR_GIVE_PLUGIN.projectRuntimeState(runtimeState);
      const serialised = JSON.stringify(projected);
      expect(projected.entriesJson).toBeUndefined();
      expect(projected.deckJson).toBeUndefined();
      expect(projected.revealOrderJson).toBeUndefined();
      expect(projected.resultJson).toBeUndefined();
      // `rankingBasis` is authored prose the players are meant to read; what
      // must never appear is a per-entry rank or a trap's identity.
      expect(serialised).not.toContain('"rank"');
      expect(serialised).not.toContain('trap-');
      expect(serialised).not.toContain('real-');
    });

    it('shows the current card without its rank', () => {
      const roundState = TOP5_KEEP_OR_GIVE_PLUGIN.createInitialRoundState(
        context(initialState()),
      );
      const card = JSON.parse(
        String(
          TOP5_KEEP_OR_GIVE_PLUGIN.projectRoundState(roundState)
            .currentCardJson,
        ),
      ) as Record<string, unknown>;
      expect(card).toEqual({ id: 'real-1', label: 'حقيقي 1' });
      expect(card.rank).toBeUndefined();
    });

    it('publishes the result only once every card is decided', () => {
      const ninth = decideCards(Array<'keep'>(9).fill('keep'));
      expect(
        TOP5_KEEP_OR_GIVE_PLUGIN.projectRuntimeState(ninth.runtimeState)
          .resultJson,
      ).toBeUndefined();
      const tenth = playDeck(Array<'keep'>(10).fill('keep'));
      expect(
        TOP5_KEEP_OR_GIVE_PLUGIN.projectRuntimeState(tenth.runtimeState)
          .resultJson,
      ).toBeDefined();
    });
  });

  describe('gameplay', () => {
    it('alternates the acting team A, B, A, B and rotates each team internally', () => {
      const { decidedBy } = playDeck(Array<'keep'>(10).fill('keep'));
      // Two players per team, so each team's two players take turns.
      expect(decidedBy).toEqual([
        'a1',
        'b1',
        'a2',
        'b2',
        'a1',
        'b1',
        'a2',
        'b2',
        'a1',
      ]);
    });

    it('gives ownership to the acting team on keep and the opponent on give', () => {
      const { runtimeState } = playDeck(['keep', 'give']);
      const ownership = JSON.parse(
        String(runtimeState.ownershipJson),
      ) as Top5Ownership[];
      expect(ownership[0]).toMatchObject({
        entryId: 'real-1',
        actingTeamId: 'team-a',
        ownerTeamId: 'team-a',
        action: 'keep',
        decidedByParticipantId: 'a1',
      });
      expect(ownership[1]).toMatchObject({
        entryId: 'real-2',
        actingTeamId: 'team-b',
        ownerTeamId: 'team-a',
        action: 'give',
        decidedByParticipantId: 'b1',
      });
    });

    it('ends with all ten entries owned exactly once', () => {
      const { runtimeState } = playDeck([
        'keep',
        'give',
        'keep',
        'give',
        'keep',
        'give',
        'keep',
        'give',
        'keep',
        'give',
      ]);
      const result = JSON.parse(String(runtimeState.resultJson)) as Top5Result;
      expect(result.ownership).toHaveLength(10);
      expect(
        new Set(result.ownership.map((record) => record.entryId)).size,
      ).toBe(10);
      expect(new Set(ALL_IDS)).toEqual(
        new Set(result.ownership.map((record) => record.entryId)),
      );
    });

    it('refuses an eleventh decision', () => {
      const played = playDeck(Array<'keep'>(10).fill('keep'));
      expect(() =>
        TOP5_KEEP_OR_GIVE_PLUGIN.handleCommand(
          context(played.runtimeState, 'a1'),
          {
            type: 'decide-card',
            payload: { action: 'keep' },
            runtimeState: played.runtimeState,
            roundState: played.roundState,
          },
        ),
      ).toThrow('already been decided');
    });
  });

  describe('five places per team', () => {
    // A keeps, B gives: A is full after five names, the fifth one kept by A.
    const FILL_A: Array<'keep' | 'give'> = [
      'keep',
      'give',
      'keep',
      'give',
      'keep',
    ];

    it('asks for a decision until a team holds five', () => {
      const { runtimeState, roundState } = decideCards(FILL_A.slice(0, 4));
      expect(heldBy(runtimeState, 'team-a')).toBe(4);
      expect(roundState.phase).toBe('deciding');
    });

    it('stops asking the moment a team is full, and names who takes the rest', () => {
      const { runtimeState, roundState } = decideCards(FILL_A);
      expect(heldBy(runtimeState, 'team-a')).toBe(5);
      expect(roundState).toMatchObject({
        phase: 'placing',
        turnIndex: 5,
        activeTeamId: null,
        activeParticipantId: null,
        assignmentSequence: null,
      });
      const projected =
        TOP5_KEEP_OR_GIVE_PLUGIN.projectRuntimeState(runtimeState);
      expect(projected).toMatchObject({
        phase: 'placing',
        teamPlaces: 5,
        placingTeamId: 'team-b',
        // No 15-second style clock: nobody is being waited for.
        deadlineAt: null,
      });
    });

    it('is also filled by a name the other team gives', () => {
      // A keeps, B gives, A keeps, B gives, A gives, B gives: A fills on B's turn.
      const { runtimeState, roundState } = decideCards([
        'keep',
        'give',
        'keep',
        'give',
        'give',
        'give',
      ]);
      expect(roundState.phase).toBe('placing');
      expect(heldBy(runtimeState, 'team-a')).toBe(5);
      expect(heldBy(runtimeState, 'team-b')).toBe(1);
    });

    it('tells the session nobody holds the decision', () => {
      const before = decideCards(FILL_A.slice(0, 4));
      const holder = assigned(before.runtimeState);
      const handled = TOP5_KEEP_OR_GIVE_PLUGIN.handleCommand(
        context(before.runtimeState, holder.participantId),
        {
          type: 'decide-card',
          payload: { action: 'keep' },
          runtimeState: before.runtimeState,
          roundState: before.roundState,
        },
      );
      expect(handled.assignment).toBeNull();
      expect(handled.effects).toEqual([
        {
          type: 'switch-active-team',
          teamId: 'team-b',
          reason: 'top5-next-card',
        },
      ]);
    });

    it('shows the team-is-full notice first, then one name at a time', () => {
      const played = decideCards(FILL_A);
      const from = new Date(NOW.getTime() + 2600).toISOString();
      expect(played.runtimeState.placingFrom).toBe(from);
      expect(played.runtimeState.deadlineAt).toBe(
        new Date(NOW.getTime() + 2600 + 2600).toISOString(),
      );
      const next = placeNext(played);
      expect(ownershipOf(next.runtimeState)[5]).toEqual({
        turn: 6,
        entryId: 'trap-1',
        actingTeamId: 'team-b',
        ownerTeamId: 'team-b',
        action: 'keep',
        decidedByParticipantId: null,
        resolutionReason: 'auto-placed',
        decidedAt: played.runtimeState.deadlineAt,
      });
      expect(next.roundState).toMatchObject({ phase: 'placing', turnIndex: 6 });
      // The next name is up at once, for its own full moment.
      expect(next.runtimeState.placingFrom).toBe(
        played.runtimeState.deadlineAt,
      );
      expect(next.effects).toEqual([]);
      expect(next.assignment).toBeNull();
    });

    it('refuses to place a name before its moment has passed', () => {
      const played = decideCards(FILL_A);
      expect(() =>
        placeNext(played, 'expire-top5-card', new Date(NOW.getTime() + 5000)),
      ).toThrow('has not elapsed');
    });

    it('refuses a decision while the last names place themselves', () => {
      const played = decideCards(FILL_A);
      expect(() =>
        TOP5_KEEP_OR_GIVE_PLUGIN.handleCommand(
          context(played.runtimeState, 'b1'),
          { type: 'decide-card', payload: { action: 'give' }, ...played },
        ),
      ).toThrow('No Top 5 decision is open');
    });

    it('lets the host skip move the placing on, never to the full team', () => {
      const next = placeNext(decideCards(FILL_A), 'skip-card', NOW);
      expect(ownershipOf(next.runtimeState)[5]).toMatchObject({
        ownerTeamId: 'team-b',
        resolutionReason: 'auto-placed',
      });
    });

    it('never asks about the tenth name, however the nine went', () => {
      for (let mask = 0; mask < 2 ** 9; mask += 1) {
        const actions = Array.from({ length: 9 }, (_, index) =>
          mask & (1 << index) ? 'give' : 'keep',
        ) as Array<'keep' | 'give'>;
        expect(decideCards(actions).roundState.phase).toBe('placing');
        const { runtimeState } = playDeck(actions);
        expect(heldBy(runtimeState, 'team-a')).toBe(5);
        expect(heldBy(runtimeState, 'team-b')).toBe(5);
        expect(
          ownershipOf(runtimeState).map((record) => record.entryId),
        ).toEqual(ALL_IDS);
      }
    });

    it('keeps the truth out of everything sent while names are placed', () => {
      let played: Pick<Played, 'runtimeState' | 'roundState'> =
        decideCards(FILL_A);
      while (played.roundState.phase === 'placing') {
        const sent = JSON.stringify([
          TOP5_KEEP_OR_GIVE_PLUGIN.projectRuntimeState(played.runtimeState),
          TOP5_KEEP_OR_GIVE_PLUGIN.projectRoundState(played.roundState),
        ]);
        expect(sent).not.toMatch(/"rank\\?"|result|reveal|deck|trapCounts/);
        // Nothing beyond the name on screen: the next ones stay unsent.
        const shown = Number(played.roundState.turnIndex);
        for (const id of ALL_IDS.slice(shown + 1)) {
          expect(sent).not.toContain(id);
        }
        played = placeNext(played);
      }
    });

    it('carries on from a reload in the middle of placing', () => {
      const first = placeNext(decideCards(FILL_A));
      const reloaded = {
        runtimeState: TOP5_KEEP_OR_GIVE_PLUGIN.validateRuntimeState(
          JSON.parse(JSON.stringify(first.runtimeState)) as GameplayModeState,
        ),
        roundState: TOP5_KEEP_OR_GIVE_PLUGIN.validateRoundState(
          JSON.parse(JSON.stringify(first.roundState)) as GameplayModeState,
        ),
      };
      expect(reloaded.runtimeState).toEqual(first.runtimeState);
      // A server that was away comes back late: the name lands once and the
      // next one still gets its whole moment.
      const late = new Date(
        Date.parse(String(first.runtimeState.deadlineAt)) + 60_000,
      );
      const next = placeNext(reloaded, 'expire-top5-card', late);
      expect(ownershipOf(next.runtimeState)).toHaveLength(7);
      expect(next.runtimeState.deadlineAt).toBe(
        new Date(late.getTime() + 2600).toISOString(),
      );
    });

    it('is expired by the same server clock in both phases', () => {
      expect(TOP5_KEEP_OR_GIVE_PLUGIN.deadline).toMatchObject({
        activePhases: ['deciding', 'placing'],
        commandType: 'expire-top5-card',
      });
    });

    it('finishes a challenge that began before the rule under the old one', () => {
      // No `teamPlaces` in its state: seven names go to one team, as before.
      const legacy = decideCards(
        [
          'keep',
          'give',
          'keep',
          'give',
          'keep',
          'give',
          'keep',
          'keep',
          'give',
          'keep',
        ],
        { teamPlaces: null },
      );
      expect(legacy.decidedBy).toHaveLength(10);
      expect(heldBy(legacy.runtimeState, 'team-a')).toBe(7);
      expect(legacy.roundState.phase).toBe('completed');
      expect(top5Result(legacy.runtimeState).winnerTeamId).toBe('team-a');
      expect(
        TOP5_KEEP_OR_GIVE_PLUGIN.projectRuntimeState(legacy.runtimeState)
          .teamPlaces,
      ).toBeNull();
    });

    it('refuses a state in which a team holds more than its places', () => {
      const { runtimeState } = playDeck(Array(9).fill('keep'));
      const records = ownershipOf(runtimeState).map((record) => ({
        ...record,
        ownerTeamId: 'team-a',
      }));
      expect(() =>
        TOP5_KEEP_OR_GIVE_PLUGIN.validateRuntimeState({
          ...runtimeState,
          ownershipJson: JSON.stringify(records),
        }),
      ).toThrow('places');
    });
  });

  describe('scoring', () => {
    it('splits exactly five scoring entries and cannot tie', () => {
      const { runtimeState } = playDeck([
        'keep',
        'keep',
        'keep',
        'keep',
        'keep',
        'keep',
        'keep',
        'keep',
        'keep',
        'keep',
      ]);
      const result = top5Result(runtimeState);
      expect(result.top5Counts['team-a'] + result.top5Counts['team-b']).toBe(5);
      expect(result.top5Counts['team-a']).not.toBe(result.top5Counts['team-b']);
      expect(result.winnerTeamId).toBe(
        result.top5Counts['team-a'] > result.top5Counts['team-b']
          ? 'team-a'
          : 'team-b',
      );
    });

    it('counts traps as ownership but never as points', () => {
      // Deck order is real-1..real-5 then trap-1..trap-5, alternating teams, so
      // team A takes the odd cards and team B the even ones on all-keep.
      const { runtimeState } = playDeck(Array<'keep'>(10).fill('keep'));
      const result = top5Result(runtimeState);
      expect(result.top5Counts).toEqual({ 'team-a': 3, 'team-b': 2 });
      expect(result.trapCounts).toEqual({ 'team-a': 2, 'team-b': 3 });
      expect(result.trapCounts['team-a'] + result.trapCounts['team-b']).toBe(5);
      expect(result.winnerTeamId).toBe('team-a');
    });

    it('refuses to produce a result before every card is owned', () => {
      const { runtimeState } = playDeck(['keep', 'keep']);
      expect(() => top5Result(runtimeState)).toThrow('before the result');
    });
  });

  describe('reveal order', () => {
    it('carries every entry exactly once and does not disturb the factual order', () => {
      const { runtimeState } = playDeck(Array<'keep'>(10).fill('keep'));
      const result = top5Result(runtimeState);
      expect(result.revealOrder).toHaveLength(10);
      expect(new Set(result.revealOrder)).toEqual(new Set(ALL_IDS));
      // The ranked list is still 1..5 in order; only the colour reveal is shuffled.
      expect(
        result.entries
          .filter((entry) => entry.rank !== null)
          .map((e) => e.rank),
      ).toEqual([1, 2, 3, 4, 5]);
      expect(result.entries.map((entry) => entry.id)).toEqual(ALL_IDS);
    });

    it('survives a reload unchanged', () => {
      const { runtimeState } = playDeck(Array<'keep'>(10).fill('keep'));
      const restored =
        TOP5_KEEP_OR_GIVE_PLUGIN.validateRuntimeState(runtimeState);
      expect(top5Result(restored).revealOrder).toEqual(
        top5Result(runtimeState).revealOrder,
      );
    });
  });

  describe('authority', () => {
    const runtimeState = initialState();
    const roundState = TOP5_KEEP_OR_GIVE_PLUGIN.createInitialRoundState(
      context(runtimeState),
    );
    const decide = (participantId?: string, sequence?: number) =>
      TOP5_KEEP_OR_GIVE_PLUGIN.handleCommand(
        context(runtimeState, participantId),
        {
          type: 'decide-card',
          payload: {
            action: 'keep',
            ...(sequence !== undefined ? { assignmentSequence: sequence } : {}),
          },
          runtimeState,
          roundState,
        },
      );

    it('authorises the decision as active-participant, not active-team-player', () => {
      // A teammate of the decision-maker is on the active team; the mechanic
      // must still refuse them, so team-level authorisation is not enough.
      expect(
        TOP5_KEEP_OR_GIVE_PLUGIN.command('decide-card')?.authorization,
      ).toBe('active-participant');
    });

    it('accepts the assigned participant', () => {
      expect(decide('a1').eventType).toBe('top5-card-decided');
    });

    it('refuses a teammate, the opposing team, and an anonymous caller', () => {
      expect(() => decide('a2')).toThrow('assigned player');
      expect(() => decide('b1')).toThrow('assigned player');
      expect(() => decide(undefined)).toThrow('assigned player');
    });

    it('refuses a decision made against a superseded assignment', () => {
      expect(() => decide('a1', 99)).toThrow('moved past');
    });

    it('publishes who decides so teammates can be told, and names the next one', () => {
      const projected = TOP5_KEEP_OR_GIVE_PLUGIN.projectRoundState(roundState);
      expect(projected.activeTeamId).toBe('team-a');
      expect(projected.activeParticipantId).toBe('a1');
      const handled = decide('a1');
      expect(handled.assignment).toEqual({
        teamId: 'team-b',
        participantId: 'b1',
      });
      expect(
        TOP5_KEEP_OR_GIVE_PLUGIN.projectRoundState(handled.roundState)
          .activeParticipantId,
      ).toBe('b1');
    });
  });

  describe('disconnect', () => {
    it('hands the next card to a connected player when the rotation turn holder is gone', () => {
      const runtimeState = initialState();
      const roundState = TOP5_KEEP_OR_GIVE_PLUGIN.createInitialRoundState(
        context(runtimeState),
      );
      // b1 has dropped out. Team B's card must still be decidable.
      const withoutB1 = PARTICIPANTS.map((participant) =>
        participant.participantId === 'b1'
          ? { ...participant, connected: false }
          : participant,
      );
      const handled = TOP5_KEEP_OR_GIVE_PLUGIN.handleCommand(
        context(runtimeState, 'a1', withoutB1),
        {
          type: 'decide-card',
          payload: { action: 'keep' },
          runtimeState,
          roundState,
        },
      );
      expect(handled.assignment).toEqual({
        teamId: 'team-b',
        participantId: 'b2',
      });
    });
  });

  describe('host escape hatch', () => {
    it('resolves a stuck card as a keep without a participant', () => {
      const runtimeState = initialState();
      const roundState = TOP5_KEEP_OR_GIVE_PLUGIN.createInitialRoundState(
        context(runtimeState),
      );
      expect(TOP5_KEEP_OR_GIVE_PLUGIN.command('skip-card')?.authorization).toBe(
        'controller',
      );
      const handled = TOP5_KEEP_OR_GIVE_PLUGIN.handleCommand(
        context(runtimeState),
        {
          type: 'skip-card',
          payload: {},
          runtimeState,
          roundState,
        },
      );
      const ownership = JSON.parse(
        String(handled.runtimeState.ownershipJson),
      ) as Top5Ownership[];
      expect(ownership[0]).toMatchObject({
        ownerTeamId: 'team-a',
        action: 'keep',
        decidedByParticipantId: null,
        resolutionReason: 'host-skipped',
      });
    });
  });

  describe('card clock', () => {
    const SECONDS_LATER = (seconds: number) =>
      new Date(NOW.getTime() + seconds * 1000);

    it('opens the first card after the 3-2-1 count and starts its clock there', () => {
      const activated = TOP5_KEEP_OR_GIVE_PLUGIN.activatePresentation!(
        initialState(),
        NOW,
        context(initialState()),
      ) as GameplayModeState;
      // Activation + the quiet lead (1.2 s) + the count (2.65 s).
      const opensAt = challengeCountVisibleFrom(NOW);
      expect(activated.visibleFrom).toBe(opensAt.toISOString());
      expect(activated.visibleFrom).toBe('2026-08-07T10:00:03.850Z');
      expect(activated.deadlineAt).toBe(
        new Date(opensAt.getTime() + 30_000).toISOString(),
      );
      expect(
        TOP5_KEEP_OR_GIVE_PLUGIN.projectRuntimeState(activated).visibleFrom,
      ).toBe(opensAt.toISOString());
      expect(TOP5_KEEP_OR_GIVE_PLUGIN.deadline).toMatchObject({
        source: 'runtime-state',
        commandType: 'expire-top5-card',
        activePhases: ['deciding', 'placing'],
      });
    });

    it('refuses a decision sent during the count, and takes it once the card is up', () => {
      const runtimeState = TOP5_KEEP_OR_GIVE_PLUGIN.activatePresentation!(
        initialState(),
        NOW,
        context(initialState()),
      ) as GameplayModeState;
      const roundState = TOP5_KEEP_OR_GIVE_PLUGIN.createInitialRoundState(
        context(runtimeState),
      );
      const decider = String(roundState.activeParticipantId);
      const send = (at: Date) =>
        TOP5_KEEP_OR_GIVE_PLUGIN.handleCommand(
          { ...context(runtimeState, decider), now: at },
          {
            type: 'decide-card',
            payload: { action: 'give' },
            runtimeState,
            roundState,
          },
        );
      expect(() => send(SECONDS_LATER(2))).toThrow(
        expect.objectContaining({ code: 'CHALLENGE_ITEM_NOT_STARTED' }),
      );
      expect(send(SECONDS_LATER(4)).roundState.turnIndex).toBe(1);
    });

    it('keeps a card nobody decided with the team it was handed to', () => {
      const runtimeState = {
        ...initialState(),
        deadlineAt: NOW.toISOString(),
      };
      const roundState = TOP5_KEEP_OR_GIVE_PLUGIN.createInitialRoundState(
        context(runtimeState),
      );
      expect(
        TOP5_KEEP_OR_GIVE_PLUGIN.command('expire-top5-card')?.authorization,
      ).toBe('internal');
      const handled = TOP5_KEEP_OR_GIVE_PLUGIN.handleCommand(
        context(runtimeState),
        { type: 'expire-top5-card', payload: {}, runtimeState, roundState },
      );
      const ownership = JSON.parse(
        String(handled.runtimeState.ownershipJson),
      ) as Top5Ownership[];
      expect(ownership[0]).toMatchObject({
        ownerTeamId: 'team-a',
        action: 'keep',
        decidedByParticipantId: null,
        resolutionReason: 'timed-out',
      });
      // The next card gets its own full window.
      expect(handled.runtimeState.deadlineAt).toBe(
        SECONDS_LATER(30).toISOString(),
      );
    });

    it('refuses to expire a card whose window is still open', () => {
      const runtimeState = {
        ...initialState(),
        deadlineAt: SECONDS_LATER(5).toISOString(),
      };
      const roundState = TOP5_KEEP_OR_GIVE_PLUGIN.createInitialRoundState(
        context(runtimeState),
      );
      expect(() =>
        TOP5_KEEP_OR_GIVE_PLUGIN.handleCommand(context(runtimeState), {
          type: 'expire-top5-card',
          payload: {},
          runtimeState,
          roundState,
        }),
      ).toThrow('has not elapsed');
    });

    it('publishes the live deadline and clears it once every card is decided', () => {
      const live = TOP5_KEEP_OR_GIVE_PLUGIN.projectRuntimeState({
        ...initialState(),
        deadlineAt: SECONDS_LATER(30).toISOString(),
      });
      expect(live.deadlineAt).toBe(SECONDS_LATER(30).toISOString());
      const { runtimeState } = playDeck(Array(10).fill('keep'));
      expect(runtimeState.deadlineAt).toBeNull();
    });
  });

  describe('refresh', () => {
    it('preserves card order, ownership, rotation, current card, and assignment', () => {
      const played = playDeck(['keep', 'give', 'keep']);
      const restored = TOP5_KEEP_OR_GIVE_PLUGIN.validateRuntimeState(
        JSON.parse(JSON.stringify(played.runtimeState)) as GameplayModeState,
      );
      const restoredRound = TOP5_KEEP_OR_GIVE_PLUGIN.validateRoundState(
        JSON.parse(JSON.stringify(played.roundState)) as GameplayModeState,
      );
      expect(restored.deckJson).toBe(played.runtimeState.deckJson);
      expect(restored.revealOrderJson).toBe(
        played.runtimeState.revealOrderJson,
      );
      expect(restored.ownershipJson).toBe(played.runtimeState.ownershipJson);
      expect(parseTeamActionAssignments(restored.teamActionJson)).toEqual(
        parseTeamActionAssignments(played.runtimeState.teamActionJson),
      );
      expect(restoredRound.turnIndex).toBe(3);
      expect(restoredRound.currentCardJson).toBe(
        played.roundState.currentCardJson,
      );
      expect(restoredRound.activeParticipantId).toBe(
        played.roundState.activeParticipantId,
      );
    });
  });
});
