import { GameplayModeState } from './gameplay-mode.plugin';
import {
  RAKKIBHA_LOCK_MS,
  RAKKIBHA_PLUGIN,
  RakkibhaPuzzle,
  RakkibhaTeamPlan,
  rakkibhaTerminalSummary,
} from './rakkibha.plugin';

const START = new Date('2026-01-01T00:00:00.000Z');
const puzzle = (id: string): RakkibhaPuzzle => ({
  contentItemId: id,
  instruction: 'صفوا الأشكال ولقوا القطعة الصحيحة',
  reference: { media: { type: 'image', url: `/${id}-reference.webp` } },
  correctCanonicalIdentity: `${id}-true`,
  candidateViews: [
    {
      id: 'holder-b',
      candidates: [
        {
          localId: 'option-1',
          canonicalIdentity: `${id}-wrong-b1`,
          media: { type: 'image', url: '/b1.webp' },
        },
        {
          localId: 'option-2',
          canonicalIdentity: `${id}-true`,
          media: { type: 'image', url: '/b2.webp' },
        },
      ],
    },
    {
      id: 'holder-c',
      candidates: [
        {
          localId: 'option-1',
          canonicalIdentity: `${id}-wrong-c1`,
          media: { type: 'image', url: '/c1.webp' },
        },
        {
          localId: 'option-2',
          canonicalIdentity: `${id}-wrong-c2`,
          media: { type: 'image', url: '/c2.webp' },
        },
        {
          localId: 'c-only',
          canonicalIdentity: `${id}-wrong-c3`,
          media: { type: 'image', url: '/c3.webp' },
        },
      ],
    },
  ],
});
const puzzles = [
  puzzle('honeycomb-cluster'),
  puzzle('tangram-crystal'),
  puzzle('modular-conduit'),
];
const alphaAssignments = [
  { participantId: 'a-ref', hasReference: true },
  { participantId: 'a-b', hasReference: false, candidateViewId: 'holder-b' },
  { participantId: 'a-c', hasReference: false, candidateViewId: 'holder-c' },
];
const plans: RakkibhaTeamPlan[] = [
  {
    teamId: 'alpha',
    participantIds: ['a-ref', 'a-b', 'a-c'],
    order: [0, 1, 2],
    assignments: [alphaAssignments, alphaAssignments, alphaAssignments],
  },
  {
    teamId: 'zeta',
    participantIds: ['z-ref', 'z-b'],
    order: [0, 1, 2],
    assignments: Array.from({ length: 3 }, () => [
      { participantId: 'z-ref', hasReference: true },
      {
        participantId: 'z-b',
        hasReference: false,
        candidateViewId: 'holder-b',
      },
    ]),
  },
];
const runtime = (): GameplayModeState =>
  RAKKIBHA_PLUGIN.createInitialRuntimeState({
    sessionId: 'session',
    runtimeId: 'runtime',
    now: START,
    initialState: {
      phase: 'active',
      puzzlesJson: JSON.stringify(puzzles),
      plansJson: JSON.stringify(plans),
      progressJson: JSON.stringify(
        plans.map(({ teamId }) => ({
          teamId,
          solved: 0,
          wrongAttempts: 0,
          lastProgressAt: 0,
          lockUntil: 0,
        })),
      ),
      startedAtMs: START.getTime(),
      deadlineAt: new Date(START.getTime() + 135_000).toISOString(),
    },
  });
const submit = (
  state: GameplayModeState,
  participantId: string,
  localCandidateId: string,
  now = START,
) =>
  RAKKIBHA_PLUGIN.handleCommand(
    {
      sessionId: 'session',
      runtimeId: 'runtime',
      roundId: 'round',
      submitterParticipantId: participantId,
      now,
    },
    {
      type: 'submit-candidate',
      payload: { contentItemId: 'honeycomb-cluster', localCandidateId },
      runtimeState: state,
      roundState: { phase: 'active' },
    },
  );
const progress = (state: GameplayModeState) =>
  JSON.parse(String(state.progressJson))[0];

describe('Rakkibha plugin', () => {
  it("keeps selections private during the race and reveals only each team's encountered puzzles at terminal", () => {
    const initial = runtime();
    const wrong = submit(initial, 'a-c', 'option-2').runtimeState;
    const solved = submit(
      wrong,
      'a-b',
      'option-2',
      new Date(START.getTime() + 5000),
    ).runtimeState;
    expect(solved.deadlineAt).toBe(initial.deadlineAt);
    expect(progress(solved).solved).toBe(1);
    expect(rakkibhaTerminalSummary(solved)).toEqual([]);
    expect(RAKKIBHA_PLUGIN.projectRuntimeState(solved)).not.toHaveProperty(
      'selectionHistoryJson',
    );
    expect(RAKKIBHA_PLUGIN.projectRuntimeState(solved)).not.toHaveProperty(
      'terminalSummaryJson',
    );
    const terminal = RAKKIBHA_PLUGIN.handleCommand(
      {
        sessionId: 'session',
        runtimeId: 'runtime',
        now: new Date(START.getTime() + 135000),
      },
      {
        type: 'expire-race',
        payload: {},
        runtimeState: solved,
        roundState: { phase: 'active' },
      },
    ).runtimeState;
    const summary = rakkibhaTerminalSummary(terminal);
    expect(
      summary.map(({ teamId, contentItemId }) => [teamId, contentItemId]),
    ).toEqual([
      ['alpha', 'honeycomb-cluster'],
      ['alpha', 'tangram-crystal'],
      ['zeta', 'honeycomb-cluster'],
    ]);
    expect(summary[0].selections.map((selection) => selection.correct)).toEqual(
      [false, true],
    );
    expect(summary[0].correctSelection.media.url).toBe('/b2.webp');
    expect(summary[1]).toMatchObject({ selections: [], outcome: 'unfinished' });
    expect(JSON.stringify(summary)).not.toContain('canonicalIdentity');
    const restored = RAKKIBHA_PLUGIN.validateRuntimeState(
      JSON.parse(JSON.stringify(terminal)),
    );
    expect(rakkibhaTerminalSummary(restored)).toEqual(summary);
  });
  it('resolves the same local option number against its owning holder', () => {
    expect(
      progress(submit(runtime(), 'a-c', 'option-2').runtimeState),
    ).toMatchObject({ solved: 0, wrongAttempts: 1 });
    expect(
      progress(submit(runtime(), 'a-b', 'option-2').runtimeState),
    ).toMatchObject({ solved: 1, wrongAttempts: 0 });
  });
  it('prevents a reference-only holder from submitting', () => {
    expect(() => submit(runtime(), 'a-ref', 'option-2')).toThrow(
      /reference holder/i,
    );
  });
  it('rejects candidates outside the actor private view', () => {
    expect(() => submit(runtime(), 'a-b', 'c-only')).toThrow(
      /not in your private view/i,
    );
  });
  it('applies the existing five-second lock', () => {
    const wrong = submit(runtime(), 'a-c', 'option-2');
    expect(progress(wrong.runtimeState).lockUntil).toBe(
      START.getTime() + RAKKIBHA_LOCK_MS,
    );
    expect(() =>
      submit(
        wrong.runtimeState,
        'a-b',
        'option-2',
        new Date(START.getTime() + 1_000),
      ),
    ).toThrow(/locked/i);
  });
  it('projects only the actor view and no server identities', () => {
    const reference = RAKKIBHA_PLUGIN.projectRuntimeStateForActor!(runtime(), {
      controller: false,
      participantId: 'a-ref',
    });
    const holder = RAKKIBHA_PLUGIN.projectRuntimeStateForActor!(runtime(), {
      controller: false,
      participantId: 'a-b',
    });
    const distractor = RAKKIBHA_PLUGIN.projectRuntimeStateForActor!(runtime(), {
      controller: false,
      participantId: 'a-c',
    });
    expect(reference.myReferenceJson).toContain('reference.webp');
    expect(reference.myCandidatesJson).toBeUndefined();
    expect(holder.myCandidatesJson).toContain('option-2');
    expect(distractor.myCandidatesJson).toContain('option-1');
    expect(distractor.myCandidatesJson).not.toContain('/b2.webp');
    expect(JSON.stringify(holder)).not.toContain('canonicalIdentity');
    expect(JSON.stringify(holder)).not.toContain('correctCanonicalIdentity');
  });
  it('keeps host and unassigned opponents on the public projection only', () => {
    for (const actor of [
      { controller: true, participantId: undefined },
      { controller: false, participantId: 'outsider' },
    ]) {
      const projected = RAKKIBHA_PLUGIN.projectRuntimeStateForActor!(
        runtime(),
        actor,
      );
      expect(projected).not.toHaveProperty('myReferenceJson');
      expect(projected).not.toHaveProperty('myCandidatesJson');
      expect(JSON.stringify(projected)).not.toContain('.webp');
      expect(JSON.stringify(projected)).not.toContain(
        'correctCanonicalIdentity',
      );
    }
  });
  it('reprojects the identical private assignment for the same participant', () => {
    const first = RAKKIBHA_PLUGIN.projectRuntimeStateForActor!(runtime(), {
      controller: false,
      participantId: 'a-c',
    });
    const reconnect = RAKKIBHA_PLUGIN.projectRuntimeStateForActor!(runtime(), {
      controller: false,
      participantId: 'a-c',
    });
    expect(reconnect).toEqual(first);
    expect(reconnect.myCandidatesJson).toContain('holder-c');
    expect(reconnect.myCandidatesJson).toContain('/c1.webp');
    expect(reconnect.myCandidatesJson).not.toContain('/b2.webp');
  });
  it('advances puzzles inside one continuous authoritative race', () => {
    const initial = runtime();
    const result = submit(initial, 'a-b', 'option-2');
    expect(result.runtimeState.deadlineAt).toBe(initial.deadlineAt);
    expect(result).not.toHaveProperty('prepareNextPresentation');
    expect(result.runtimeState.phase).toBe('active');
  });
  it("a team's lock publishes only its verdict", () => {
    const at = new Date(START.getTime() + 2_000);
    const afterLock = new Date(at.getTime() + RAKKIBHA_LOCK_MS);
    const wrong = submit(runtime(), 'a-c', 'option-2', at).runtimeState;
    for (const projected of [
      RAKKIBHA_PLUGIN.projectRuntimeState(wrong),
      RAKKIBHA_PLUGIN.projectRuntimeStateForActor!(wrong, {
        controller: false,
        participantId: 'a-b',
      }),
    ]) {
      const last = JSON.parse(String(projected.lastTeamResultJson));
      expect(last).toEqual({
        teamId: 'alpha',
        correct: false,
        resolvedAt: at.toISOString(),
      });
    }
    const solved = submit(wrong, 'a-b', 'option-2', afterLock).runtimeState;
    expect(
      JSON.parse(
        String(RAKKIBHA_PLUGIN.projectRuntimeState(solved).lastTeamResultJson),
      ),
    ).toEqual({
      teamId: 'alpha',
      correct: true,
      resolvedAt: afterLock.toISOString(),
    });
  });
  it("the other team's projection carries no selection or answer", () => {
    const solved = submit(runtime(), 'a-b', 'option-2').runtimeState;
    const other = RAKKIBHA_PLUGIN.projectRuntimeStateForActor!(solved, {
      controller: false,
      participantId: 'z-b',
    });
    expect(JSON.parse(String(other.lastTeamResultJson))).toEqual({
      teamId: 'alpha',
      correct: true,
      resolvedAt: START.toISOString(),
    });
    // Beyond the verdict and the race counters, the opponent's view is exactly
    // what it was before alpha's lock: none of alpha's pieces reach it.
    const before = RAKKIBHA_PLUGIN.projectRuntimeStateForActor!(runtime(), {
      controller: false,
      participantId: 'z-b',
    });
    const withoutRace = (state: GameplayModeState) => {
      const rest = { ...state };
      delete rest.lastTeamResultJson;
      delete rest.progressJson;
      return rest;
    };
    expect(withoutRace(other)).toEqual(withoutRace(before));
    const stage = JSON.stringify(RAKKIBHA_PLUGIN.projectRuntimeState(solved));
    expect(stage).not.toContain('selectionHistoryJson');
    expect(stage).not.toContain('.webp');
    expect(stage).not.toContain('honeycomb-cluster');
  });
  it('keeps the two-player reference away from every candidate set', () => {
    const twoPlayer = (
      JSON.parse(String(runtime().plansJson)) as RakkibhaTeamPlan[]
    )[1].assignments[0];
    expect(
      twoPlayer.find((entry) => entry.hasReference)?.candidateViewId,
    ).toBeUndefined();
    expect(
      twoPlayer.find((entry) => entry.candidateViewId === 'holder-b')
        ?.hasReference,
    ).toBe(false);
  });
});
