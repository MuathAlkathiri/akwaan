import { challengeCountVisibleFrom } from './challenge-count';
import {
  GameplayCommandPayload,
  GameplayModeState,
} from './gameplay-mode.plugin';
import { InteractionActorProjection } from './gameplay-interaction.plugin';
import {
  buildTeamRotations,
  createTeamActionAssignmentState,
  EligibleParticipant,
  serializeTeamActionAssignments,
} from './team-action-assignment';
import {
  createTop5TrapsState,
  TOP5_PICK_SECONDS,
  TOP5_PLANT_SECONDS,
  TOP5_RESULT_MS,
  TOP5_SUSPENSE_MS,
  TOP5_TOPIC_END_MS,
  TOP5_TRAP_MOMENT_MS,
  TOP5_TRAPS_PLUGIN as PLUGIN,
  Top5Topic,
  Top5TrapsResult,
} from './top5-traps.plugin';

const START = Date.parse('2026-12-31T10:00:00.000Z');
const FOUR: EligibleParticipant[] = ['a1', 'a2', 'b1', 'b2'].map((id) => ({
  participantId: id,
  teamId: id[0],
  connected: true,
}));

/** r1..r5 are the real five, w1..w5 the wrong names. */
const topic = (n: number): Top5Topic => ({
  contentItemId: `item-${n}`,
  title: `الموضوع ${n}`,
  rankingBasis: 'الأهداف',
  sourceLabel: 'المصدر',
  asOfDate: '2026-12-01',
  entries: [
    ...[1, 2, 3, 4, 5].map((rank) => ({
      id: `r${rank}`,
      label: `صحيح-${n}-${rank}`,
      rank,
      valueLabel: `FIGURE-${n}-${rank}`,
    })),
    ...[1, 2, 3, 4, 5].map((i) => ({
      id: `w${i}`,
      label: `غلط-${n}-${i}`,
      rank: null,
    })),
  ],
});

/** Plays the reducer against a clock it owns, as the session layer does. */
class Table {
  now = START;
  participants: EligibleParticipant[];
  state: GameplayModeState;
  activeTeamId = 'a';
  events: string[] = [];

  constructor(
    options: {
      topics?: number;
      participants?: EligibleParticipant[];
      captains?: Record<string, string>;
    } = {},
  ) {
    this.participants = options.participants ?? FOUR;
    this.state = PLUGIN.validateRuntimeState(
      createTop5TrapsState({
        worldId: 'world',
        boardConfigurationId: 'config',
        topics: [1, 2, 3].slice(0, options.topics ?? 3).map(topic),
        teamIds: ['a', 'b'],
        startingTeamId: 'a',
        teamActionJson: serializeTeamActionAssignments(
          createTeamActionAssignmentState(
            buildTeamRotations({
              teams: ['a', 'b'],
              participants: this.participants,
              randomIndex: () => 0,
              captains: options.captains,
            }),
          ),
        ),
        participants: this.participants,
        now: new Date(START),
      }),
    );
    this.state = PLUGIN.activatePresentation!(
      this.state,
      new Date(START),
      {} as never,
    ) as GameplayModeState;
    this.now = Date.parse(String(this.state.visibleFrom));
  }

  send(
    type: string,
    payload: GameplayCommandPayload = {},
    by?: string,
    extra: object = {},
  ) {
    const definition = PLUGIN.command(type)!;
    const handled = PLUGIN.handleCommand(
      {
        sessionId: 's',
        runtimeId: 'r',
        activeTeamId: this.activeTeamId,
        eligibleParticipants: this.participants,
        now: new Date(this.now),
        ...(by ? { submitterParticipantId: by } : {}),
        ...extra,
      } as never,
      {
        type,
        payload: definition.validatePayload(payload),
        runtimeState: this.state,
        roundState: PLUGIN.createInitialRoundState({
          runtimeState: this.state,
        } as never),
      },
    );
    // What Mongo does to it: only what survives JSON survives.
    this.state = JSON.parse(JSON.stringify(handled.runtimeState));
    for (const effect of handled.effects)
      if (effect.type === 'switch-active-team')
        this.activeTeamId = effect.teamId;
    this.events.push(
      JSON.stringify([
        handled.eventType,
        handled.eventPayload,
        handled.effects,
      ]),
    );
    return handled;
  }

  expire() {
    this.now = Date.parse(String(this.state.deadlineAt));
    return this.send('expire-top5-phase');
  }

  plant(by: string, ids: string[]) {
    return this.send(
      'plant-top5-traps',
      { topicIndex: this.state.topicIndex, trapIds: ids.join(',') },
      by,
    );
  }

  /** Whoever the server says is choosing for the team whose turn it is. */
  holder(): string {
    return String(this.view({}).pickerParticipantId);
  }

  pick(entryId: string, by = this.holder()) {
    return this.send(
      'pick-top5-name',
      { topicIndex: this.state.topicIndex, entryId },
      by,
    );
  }

  /** One full turn: pick, suspense, result, next turn. */
  open(entryId: string) {
    this.pick(entryId);
    this.expire();
    const shown = JSON.parse(String(this.view({}).lastOpeningJson));
    this.expire();
    return shown;
  }

  planters() {
    return ['a', 'b'].map((team) =>
      String(
        this.view({ participantId: `${team}1`, teamId: team })
          .planterParticipantId,
      ),
    );
  }

  ready(a: string[] = ['w1', 'w2', 'w3'], b: string[] = ['w1', 'w2', 'w3']) {
    const [forA, forB] = this.planters();
    this.plant(forA, a);
    this.plant(forB, b);
  }

  view(actor: Partial<InteractionActorProjection>): GameplayModeState {
    return PLUGIN.projectRuntimeStateForActor!(this.state, {
      controller: false,
      ...actor,
    });
  }

  scores(): Record<string, number> {
    return JSON.parse(String(this.view({}).scoresJson));
  }

  result(): Top5TrapsResult {
    return JSON.parse(String(this.state.resultJson)) as Top5TrapsResult;
  }
}

const ALL_REAL = ['r1', 'r2', 'r3', 'r4', 'r5'];

describe('أفضل 5 — «ازرعوا الفخ»', () => {
  describe('planting', () => {
    it('opens for both teams at once, after the shared count', () => {
      const table = new Table();
      expect(table.state.phase).toBe('planting');
      expect(table.state.visibleFrom).toBe(
        challengeCountVisibleFrom(new Date(START)).toISOString(),
      );
      expect(Date.parse(String(table.state.deadlineAt)) - table.now).toBe(
        TOP5_PLANT_SECONDS * 1000,
      );
      expect(table.planters()).toEqual(['a1', 'b1']);
    });

    it('refuses a trap before the names are up', () => {
      const table = new Table();
      table.now -= 1;
      expect(() => table.plant('a1', ['w1', 'w2', 'w3'])).toThrow(
        'not started',
      );
      table.now += 1;
      expect(() =>
        table.send(
          'plant-top5-traps',
          { topicIndex: 0, trapIds: 'w1,w2,w3' },
          'a1',
          { awaitingPresentationActivation: true },
        ),
      ).toThrow('not started');
    });

    it('starts the first turn the moment both have planted, either way round', () => {
      for (const order of [
        ['a1', 'b1'],
        ['b1', 'a1'],
      ]) {
        const table = new Table();
        table.plant(order[0], ['w1', 'w2', 'w3']);
        expect(table.state.phase).toBe('planting');
        expect(table.view({}).plantedTeamIdsJson).toBe(
          JSON.stringify([order[0][0]]),
        );
        table.plant(order[1], ['w3', 'w4', 'w5']);
        expect(table.state.phase).toBe('picking');
        expect(table.state.turnTeamId).toBe('a');
      }
    });

    it('takes exactly three to plant and never more than three', () => {
      const table = new Table();
      expect(() => table.plant('a1', ['w1', 'w2'])).toThrow('three names');
      expect(() => table.plant('a1', ['w1', 'w2', 'nope'])).toThrow(
        'three names',
      );
      expect(() => table.plant('a1', ['w1', 'w1', 'w2'])).toThrow();
      expect(() => table.plant('a1', ['w1', 'w2', 'w3', 'w4'])).toThrow();
    });

    it('accepts a trap on a real name without a word about it', () => {
      const table = new Table();
      const handled = table.plant('a1', ['r1', 'r2', 'w1']);
      expect(handled.eventType).toBe('top5-traps-planted');
      expect(handled.eventPayload).toEqual({ topicIndex: 0 });
    });

    it('does not let a team plant twice, or a player plant for the other', () => {
      const table = new Table();
      table.plant('a1', ['w1', 'w2', 'w3']);
      expect(() => table.plant('a1', ['w4', 'w2', 'w3'])).toThrow('already');
      expect(() => table.plant('stranger', ['w1', 'w2', 'w3'])).toThrow();
    });

    it('keeps on time-out what was chosen, never a random one', () => {
      const table = new Table();
      table.send('set-top5-traps', { topicIndex: 0, trapIds: 'w1,w2' }, 'a1');
      table.expire();
      expect(table.state.phase).toBe('picking');
      expect(JSON.parse(String(table.state.trapsJson))).toEqual({
        a: ['w1', 'w2'],
        b: [],
      });
      table.open('r1');
      expect(table.open('w1')).toMatchObject({ kind: 'trap', points: 2 });
    });
  });

  describe('a turn', () => {
    it.each([
      ['a real name', 'r2', { kind: 'real', points: 1, pointsTeamId: 'a' }],
      [
        'a wrong name the other team trapped',
        'w1',
        { kind: 'trap', points: 2, pointsTeamId: 'b' },
      ],
      [
        'a wrong name nobody trapped',
        'w5',
        { kind: 'wrong', points: 0, pointsTeamId: null },
      ],
      [
        'a wrong name only its own team trapped',
        'w4',
        { kind: 'wrong', points: 0, pointsTeamId: null },
      ],
      [
        'a real name the other team trapped',
        'r1',
        { kind: 'real', points: 1, pointsTeamId: 'a' },
      ],
    ])('pays %s correctly', (_name, entryId, expected) => {
      const table = new Table();
      table.ready(['w4', 'w2', 'w3'], ['w1', 'w2', 'r1']);
      expect(table.open(entryId)).toMatchObject({ teamId: 'a', ...expected });
      expect(table.state.turnTeamId).toBe('b');
    });

    it('says nothing of a wasted trap until the topic ends', () => {
      const table = new Table();
      table.ready(['w1', 'w2', 'w3'], ['r1', 'w2', 'w3']);
      table.pick('r1');
      table.expire();
      const seen = JSON.stringify([
        table.view({ screen: true }),
        table.view({ participantId: 'a1', teamId: 'a' }),
      ]);
      expect(seen).not.toContain('"r1","w2","w3"');
      expect(seen).not.toContain('traps":');
    });

    it('holds each beat for its own time', () => {
      const table = new Table();
      table.ready();
      const left = () => Date.parse(String(table.state.deadlineAt)) - table.now;
      expect(left()).toBe(TOP5_PICK_SECONDS * 1000);
      table.pick('r1');
      expect(left()).toBe(TOP5_SUSPENSE_MS);
      table.expire();
      expect(left()).toBe(TOP5_RESULT_MS);
      table.expire();
      table.pick('w1');
      table.expire();
      expect(left()).toBe(TOP5_TRAP_MOMENT_MS);
    });

    it('alternates teams and rotates who chooses', () => {
      const table = new Table();
      table.ready();
      const holders: string[] = [];
      for (const id of ['r1', 'w4', 'r2', 'w5']) {
        holders.push(table.holder());
        table.open(id);
      }
      expect(holders.map((id) => id[0])).toEqual(['a', 'b', 'a', 'b']);
      expect(new Set(holders).size).toBe(4);
    });

    it('refuses the other team, a teammate, an open name and a late topic', () => {
      const table = new Table();
      table.ready();
      const holder = table.holder();
      const mate = holder === 'a1' ? 'a2' : 'a1';
      expect(() => table.pick('r1', 'b1')).toThrow('assigned');
      expect(() => table.pick('r1', mate)).toThrow('assigned');
      table.open('r1');
      expect(() => table.pick('r1')).toThrow('still closed');
      expect(() =>
        table.send(
          'pick-top5-name',
          { topicIndex: 1, entryId: 'r2' },
          table.holder(),
        ),
      ).toThrow('moved on');
      table.pick('r2');
      expect(() => table.pick('r3', 'b1')).toThrow('moved on');
    });

    it('passes the turn on time-out, and frees a topic both teams left', () => {
      const table = new Table();
      table.ready();
      table.expire();
      expect(table.state).toMatchObject({ phase: 'picking', turnTeamId: 'b' });
      table.open('r1');
      for (let turn = 0; turn < 4; turn += 1) {
        expect(table.state.phase).toBe('picking');
        table.expire();
      }
      expect(table.state.phase).toBe('topic-end');
    });

    it('refuses to expire early', () => {
      const table = new Table();
      expect(() => table.send('expire-top5-phase')).toThrow('not come');
    });
  });

  describe('the topics', () => {
    /** Opens the five so that `first` (whoever starts) takes 3 and the other 2. */
    const sweep = (table: Table, extra: string[] = []) => {
      for (const id of [...extra, ...ALL_REAL]) table.open(id);
    };

    it('ends a topic when the five are open and shows every trap', () => {
      const table = new Table();
      table.ready(['w1', 'w2', 'w3'], ['w3', 'w4', 'w5']);
      sweep(table);
      expect(table.state.phase).toBe('topic-end');
      expect(Date.parse(String(table.state.deadlineAt)) - table.now).toBe(
        TOP5_TOPIC_END_MS,
      );
      const shown = JSON.parse(String(table.view({}).topicResultJson));
      expect(shown.traps).toEqual({
        a: ['w1', 'w2', 'w3'],
        b: ['w3', 'w4', 'w5'],
      });
      expect(shown.scores).toEqual({ a: 3, b: 2 });
      expect(table.scores()).toEqual({ a: 3, b: 2 });
      expect(table.view({}).lastTopic).toBe(false);
      table.expire();
      expect(table.state).toMatchObject({
        phase: 'planting',
        topicIndex: 1,
        turnTeamId: 'b',
        trapsJson: '{"a":[],"b":[]}',
      });
    });

    it('settles after two when the points differ, and leaves the third unseen', () => {
      const table = new Table();
      table.ready();
      sweep(table); // a 3, b 2
      table.expire();
      table.ready();
      // b starts; w1 costs b two points.
      sweep(table, ['w1']); // a opens r1 r3 r5
      table.expire();
      expect(table.state.phase).toBe('completed');
      expect(table.result()).toMatchObject({
        winnerTeamId: 'a',
        decidedBy: 'points',
        totals: { a: 8, b: 4 },
      });
      expect(
        PLUGIN.presentedContentItemIds!({
          runtimeState: table.state,
          roundState: {},
          orderedContentItemIds: [],
        }),
      ).toEqual(['item-1', 'item-2']);
    });

    it('plays a third when level, started by the first team', () => {
      const table = new Table();
      for (let index = 0; index < 2; index += 1) {
        table.ready();
        sweep(table); // 3-2 then 2-3
        expect(table.view({}).lastTopic).toBe(false);
        table.expire();
      }
      expect(table.state).toMatchObject({
        phase: 'planting',
        topicIndex: 2,
        turnTeamId: 'a',
      });
      table.ready();
      sweep(table);
      expect(table.view({}).winnerTeamId).toBe('a');
      table.expire();
      expect(table.result()).toMatchObject({
        winnerTeamId: 'a',
        decidedBy: 'points',
        totals: { a: 8, b: 7 },
      });
    });

    /**
     * A finished topic adds five and some twos, an odd number, so three
     * finished topics cannot be level. Only a topic nobody finished can.
     */
    const levelTopic = (table: Table) => {
      table.ready(['w1', 'w2', 'w3'], ['w4', 'w5', 'w3']);
      table.open('w4'); // the first team falls: the second has 2
      table.open('r1'); // second 3
      table.open('r2'); // first 1
      table.expire(); // second passes
      table.open('r3'); // first 2
      table.expire(); // second passes
      table.open('r4'); // first 3
      for (let pass = 0; pass < 4; pass += 1) table.expire();
      expect(table.state.phase).toBe('topic-end');
      expect(table.scores().a).toBe(table.scores().b);
    };

    it('still level after three: more of the five in the third wins', () => {
      const table = new Table();
      for (let index = 0; index < 2; index += 1) {
        table.ready();
        sweep(table);
        table.expire();
      }
      levelTopic(table);
      expect(table.view({}).winnerTeamId).toBe('a');
      table.expire();
      expect(table.result()).toMatchObject({
        totals: { a: 8, b: 8 },
        winnerTeamId: 'a',
        decidedBy: 'last-topic',
      });
    });

    it('decides a level score by the last topic it has', () => {
      const table = new Table({ topics: 1 });
      levelTopic(table);
      table.expire();
      expect(table.result()).toMatchObject({
        winnerTeamId: 'a',
        decidedBy: 'last-topic',
        totals: { a: 3, b: 3 },
      });
    });

    it('names nobody when nobody ever played', () => {
      const table = new Table();
      for (let step = 0; table.state.phase !== 'completed'; step += 1) {
        expect(step).toBeLessThan(30);
        table.expire();
      }
      expect(table.result()).toMatchObject({
        winnerTeamId: null,
        decidedBy: null,
        totals: { a: 0, b: 0 },
      });
    });

    it('credits a catch to the player who planted it', () => {
      const table = new Table({ topics: 1 });
      table.ready();
      table.open('w1');
      sweep(table);
      table.expire();
      expect(table.result().catches).toEqual([
        { participantId: 'b1', count: 1 },
      ]);
    });
  });

  describe('players who leave', () => {
    const gone = (...ids: string[]) =>
      FOUR.map((participant) => ({
        ...participant,
        connected: !ids.includes(participant.participantId),
      }));
    const roster = (table: Table) => {
      const next = PLUGIN.onRosterChanged!(table.state, {
        participants: table.participants,
        now: new Date(table.now),
      });
      if (next) table.state = next;
      return next;
    };

    it('hands planting and picking to a teammate, keeping the choice', () => {
      const table = new Table();
      table.send('set-top5-traps', { topicIndex: 0, trapIds: 'w1' }, 'a1');
      table.participants = gone('a1');
      expect(roster(table)).not.toBeNull();
      expect(roster(table)).toBeNull();
      expect(table.planters()).toEqual(['a2', 'b1']);
      expect(
        table.view({ participantId: 'a2', teamId: 'a' }).ownTrapsJson,
      ).toBe('["w1"]');
      table.ready();
      table.participants = gone(table.holder());
      roster(table);
      expect(() => table.pick('r1')).not.toThrow();
    });

    it('plays on when a whole team is away', () => {
      const table = new Table();
      table.participants = gone('b1', 'b2');
      roster(table);
      table.plant('a1', ['w1', 'w2', 'w3']);
      table.expire();
      for (const id of ALL_REAL) {
        table.open(id);
        if (table.state.phase === 'picking') table.expire();
      }
      expect(table.state.phase).toBe('topic-end');
    });

    it('follows a captain the host names', () => {
      const table = new Table();
      const next = PLUGIN.onRosterChanged!(table.state, {
        participants: FOUR,
        now: new Date(table.now),
        captain: { teamId: 'b', captainId: 'b2' },
      });
      table.state = next!;
      expect(table.planters()).toEqual(['a1', 'b2']);
    });

    it('lets a teammate act once the holder has had their time', () => {
      const table = new Table();
      expect(() => table.plant('a2', ['w1', 'w2', 'w3'])).toThrow('assigned');
      table.now += 20_000;
      expect(() => table.plant('a2', ['w1', 'w2', 'w3'])).not.toThrow();
    });

    it('works with one player a team', () => {
      const table = new Table({
        participants: FOUR.filter(({ participantId }) =>
          participantId.endsWith('1'),
        ),
      });
      table.ready();
      for (const id of ALL_REAL) table.open(id);
      expect(table.state.phase).toBe('topic-end');
    });
  });

  /**
   * Read off the serialized payload of every audience, at every step of a whole
   * challenge: what may be known is listed, and everything else is a leak.
   */
  describe('secrecy', () => {
    const AUDIENCES: Array<
      [string, Partial<InteractionActorProjection>, string | null]
    > = [
      ['host and TV', { controller: true, screen: true }, null],
      [
        'a host who also plays',
        { controller: true, screen: true, participantId: 'a1', teamId: 'a' },
        null,
      ],
      ['a far copy', { screen: true }, null],
      ['somebody with no team', { participantId: 'x' }, null],
      ['a phone of team a', { participantId: 'a2', teamId: 'a' }, 'a'],
      ['a phone of team b', { participantId: 'b2', teamId: 'b' }, 'b'],
      [
        'mini game, team a',
        { participantId: 'a1', teamId: 'a', phonesOnly: true },
        'a',
      ],
      [
        'mini game, team b',
        { participantId: 'b1', teamId: 'b', phonesOnly: true },
        'b',
      ],
    ];
    const TRAPS = { a: ['w1', 'r2', 'w3'], b: ['w2', 'r4', 'w5'] };

    const check = (table: Table) => {
      const over = ['topic-end', 'completed'].includes(
        String(table.state.phase),
      );
      const opened = new Set(
        (
          JSON.parse(String(table.state.openedJson)) as Array<{
            entryId: string;
          }>
        ).map((opening) => opening.entryId),
      );
      for (const [name, actor, team] of AUDIENCES) {
        const view = table.view(actor);
        const payload = JSON.stringify(view);
        const { ownTrapsJson, ...shared } = view;
        const planted = (id: 'a' | 'b') =>
          (
            JSON.parse(String(table.state.trapsJson)) as Record<
              string,
              string[]
            >
          )[id];
        // Own traps go to the team's own phones, and to nobody else.
        expect([name, ownTrapsJson]).toEqual([
          name,
          team ? JSON.stringify(planted(team as 'a' | 'b')) : undefined,
        ]);
        if (over) continue;
        // With its own traps aside, a phone knows exactly what the TV knows.
        expect(JSON.stringify(shared)).not.toMatch(
          /traps?(Ids|Json|\\?":)|catches/i,
        );
        expect(view.topicResultJson).toBeNull();
        expect(view.winnerTeamId).toBeNull();
        expect(payload).not.toContain('resultJson');
        const index = Number(table.state.topicIndex) + 1;
        const entries = JSON.parse(String(view.entriesJson)) as Array<
          Record<string, unknown>
        >;
        for (const entry of entries) {
          if (opened.has(String(entry.id))) continue;
          expect([name, Object.keys(entry)]).toEqual([name, ['id', 'label']]);
        }
        for (const rank of [1, 2, 3, 4, 5]) {
          if (!opened.has(`r${rank}`)) {
            expect(payload).not.toContain(`FIGURE-${index}-${rank}`);
          }
        }
        // Nothing of a topic that has not come up yet.
        expect(payload).not.toContain(`الموضوع ${index + 1}`);
        expect(payload).not.toContain(`FIGURE-${index + 1}`);
      }
    };

    it('never tells anybody early, from the first name to the last', () => {
      const table = new Table();
      check(table);
      for (let index = 0; index < 3; index += 1) {
        const [forA, forB] = table.planters();
        table.send(
          'set-top5-traps',
          { topicIndex: index, trapIds: 'w1,r2' },
          forA,
        );
        check(table);
        table.plant(forA, TRAPS.a);
        check(table);
        table.plant(forB, TRAPS.b);
        check(table);
        for (const id of ALL_REAL) {
          table.pick(id);
          check(table);
          expect(table.view({ screen: true }).pendingEntryId).toBe(id);
          table.expire();
          check(table);
          table.expire();
          check(table);
        }
        table.expire();
        check(table);
      }
      expect(table.state.phase).toBe('completed');
      // Events and the round go to everybody too.
      const events = table.events.join('\n');
      expect(events).not.toMatch(/[rw][1-5]"|real|"wrong"|FIGURE/);
      expect(
        PLUGIN.projectRoundState({ phase: 'picking', topicIndex: 0 }),
      ).toEqual({ phase: 'picking', topicIndex: 0 });
    });

    it('refuses in the same words whether or not a name is real', () => {
      const words = (ids: string[]) => {
        try {
          new Table().plant('a1', ids);
        } catch (error) {
          return (error as Error).message;
        }
        return 'accepted';
      };
      expect(words(['r1', 'r2', 'r3'])).toBe(words(['w1', 'w2', 'w3']));
      expect(words(['r1', 'r2'])).toBe(words(['w1', 'w2']));
    });
  });

  it('moves its one flat deadline when a pause is lifted', () => {
    // The runtime shifts top-level instants; a nested one would be missed.
    const table = new Table();
    const nested = Object.entries(table.state).filter(
      ([key, value]) =>
        key.endsWith('Json') &&
        key !== 'teamActionJson' &&
        /\d{4}-\d\d-\d\dT/.test(String(value)),
    );
    expect(nested).toEqual([]);
    expect(table.state.deadlineAt).toEqual(expect.any(String));
  });

  it('refuses a state it could not finish', () => {
    const { state } = new Table();
    const broken: Array<Record<string, string | number | null>> = [
      { topicsJson: '[]' },
      { topicIndex: 3 },
      { phase: 'deciding' },
      { trapsJson: '{"a":["w1","w1"],"b":[]}' },
      { teamIdsJson: '["a","a"]' },
      { teamActionJson: null },
    ];
    for (const change of broken) {
      expect(() =>
        PLUGIN.validateRuntimeState({ ...state, ...change }),
      ).toThrow();
    }
  });
});
