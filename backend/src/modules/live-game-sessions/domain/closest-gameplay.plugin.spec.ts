import {
  CLOSEST_GAMEPLAY_PLUGIN,
  CLOSEST_REVEAL_HOLD_SECONDS,
  CLOSEST_TIMER_SECONDS,
  CLOSEST_VOICE_JUDGE_WAIT_SECONDS,
  CLOSEST_VOICE_MIMIC_TIMER_SECONDS,
  closestAnswerAction,
  closestDistance,
  closestItemTimerSeconds,
  gradeClosestItem,
} from './closest-gameplay.plugin';
import {
  assignmentFor,
  assignNextTeamAction,
  createTeamActionAssignmentState,
  parseTeamActionAssignments,
  serializeTeamActionAssignments,
} from './team-action-assignment';
import { ContentMediaType } from '../../world-content/domain/world-content.constants';

const item = { id: 'item-1', prompt: 'كم؟', correctValue: 20 };

describe('Closest gameplay', () => {
  it.each([
    [19, 22, 'a', false],
    [19, 21, null, true],
    [20, 20, null, true],
    [18, 18, null, true],
    [-21.5, -18.25, 'b', false],
  ])(
    'grades %s against %s by absolute distance only',
    (answerA, answerB, winner, tie) => {
      const result = gradeClosestItem({
        item,
        teamIds: ['a', 'b'],
        answers: { a: answerA, b: answerB },
        assignedParticipantIds: { a: 'a1', b: 'b1' },
        itemIndex: 0,
        resolutionReason: 'both-submitted',
        resolvedAt: '2026-01-01T00:00:00.000Z',
      });
      expect(result.winnerTeamId).toBe(winner);
      expect(result.tie).toBe(tie);
    },
  );

  it.each([
    ['b', 18, 22],
    ['a', 20, 20],
  ])(
    'gives an equal distance to the team that answered first (%s)',
    (firstTeamId, answerA, answerB) => {
      const result = gradeClosestItem({
        item,
        teamIds: ['a', 'b'],
        answers: { a: answerA, b: answerB },
        assignedParticipantIds: { a: 'a1', b: 'b1' },
        itemIndex: 0,
        resolutionReason: 'both-submitted',
        resolvedAt: '2026-01-01T00:00:00.000Z',
        firstTeamId,
      });
      expect(result.winnerTeamId).toBe(firstTeamId);
      expect(result.tie).toBe(false);
      expect(result.decidedBy).toBe('first-answer');
    },
  );

  it('never uses who answered first when one team is actually nearer', () => {
    const result = gradeClosestItem({
      item,
      teamIds: ['a', 'b'],
      answers: { a: 25, b: 21 },
      assignedParticipantIds: { a: 'a1', b: 'b1' },
      itemIndex: 0,
      resolutionReason: 'both-submitted',
      resolvedAt: '2026-01-01T00:00:00.000Z',
      firstTeamId: 'a',
    });
    expect(result.winnerTeamId).toBe('b');
    expect(result.decidedBy).toBeUndefined();
  });

  describe('colour-hue («تذكّر اللون»)', () => {
    const hue = { mode: 'colour-hue' as const, min: 0, max: 360 };
    const colour = (correctValue: number, revealSeconds?: number) => ({
      id: 'colour-1',
      prompt: 'وش لون القميص؟',
      correctValue,
      media: {
        type: ContentMediaType.IMAGE,
        assets: [{ url: 'https://cdn/shirt.webp' }],
      },
      slider: { ...hue, ...(revealSeconds ? { revealSeconds } : {}) },
    });

    it.each([
      [10, 350, 20],
      [350, 10, 20],
      [0, 360, 0],
      [180, 0, 180],
      [200, 230, 30],
    ])('measures %s against %s around the wheel as %s', (answer, target, d) => {
      expect(closestDistance(answer, colour(target))).toBe(d);
    });

    it('still measures every other mode in a straight line', () => {
      expect(
        closestDistance(10, {
          correctValue: 350,
          slider: { mode: 'numeric-range', min: 0, max: 360 },
        }),
      ).toBe(340);
      expect(closestDistance(10, { correctValue: 350 })).toBe(340);
    });

    it('gives the point to the team nearer across the red seam', () => {
      const result = gradeClosestItem({
        item: colour(355),
        teamIds: ['a', 'b'],
        answers: { a: 5, b: 330 },
        assignedParticipantIds: { a: 'a1', b: 'b1' },
        itemIndex: 0,
        resolutionReason: 'both-submitted',
        resolvedAt: '2026-01-01T00:00:00.000Z',
      });
      expect(result.distances).toEqual({ a: 10, b: 25 });
      expect(result.winnerTeamId).toBe('a');
      // The end-of-challenge recap sees results, not items.
      expect(result.sliderMode).toBe('colour-hue');
    });

    const runtime = (first: unknown, deadlineAt?: string) => ({
      itemsJson: JSON.stringify([
        first,
        { ...item, id: 'item-2' },
        { ...item, id: 'item-3' },
      ]),
      teamIdsJson: '["a","b"]',
      currentItemIndex: 0,
      phase: 'collecting',
      answersJson: '{}',
      resultsJson: '[]',
      teamActionJson: serializeTeamActionAssignments(
        createTeamActionAssignmentState([
          { teamId: 'a', order: ['a1'], cursor: 0 },
          { teamId: 'b', order: ['b1'], cursor: 0 },
        ]),
      ),
      ...(deadlineAt ? { deadlineAt } : {}),
    });

    it('tells the screen when the picture goes grey, from the server deadline', () => {
      // 45-second timer armed to end at 00:00:45, so the item opened at 00:00:00.
      const deadline = '2026-01-01T00:00:45.000Z';
      expect(
        CLOSEST_GAMEPLAY_PLUGIN.projectRuntimeState(
          runtime(colour(210), deadline),
        ).mediaGreyAt,
      ).toBe('2026-01-01T00:00:04.000Z');
      expect(
        CLOSEST_GAMEPLAY_PLUGIN.projectRuntimeState(
          runtime(colour(210, 7), deadline),
        ).mediaGreyAt,
      ).toBe('2026-01-01T00:00:07.000Z');
    });

    it('shows no colour before the deadline is armed', () => {
      expect(
        CLOSEST_GAMEPLAY_PLUGIN.projectRuntimeState(runtime(colour(210)))
          .mediaGreyAt,
      ).toBeNull();
    });

    it('says nothing about grey for an ordinary item', () => {
      expect(
        CLOSEST_GAMEPLAY_PLUGIN.projectRuntimeState(
          runtime(item, '2026-01-01T00:00:45.000Z'),
        ),
      ).not.toHaveProperty('mediaGreyAt');
    });
  });

  it('rejects malformed, NaN, and infinite estimates', () => {
    const validate =
      CLOSEST_GAMEPLAY_PLUGIN.command('submit-estimate')!.validatePayload;
    for (const value of ['20', Number.NaN, Infinity, -Infinity]) {
      expect(() => validate({ value } as never)).toThrow(
        'finite numeric estimate',
      );
    }
  });

  it('enforces an authored slider range and step through the canonical command', () => {
    let assignments = createTeamActionAssignmentState([
      { teamId: 'a', order: ['a1'], cursor: 0 },
      { teamId: 'b', order: ['b1'], cursor: 0 },
    ]);
    assignments = assignNextTeamAction(assignments, {
      teamId: 'a',
      action: closestAnswerAction('a'),
      participants: [{ participantId: 'a1', teamId: 'a', connected: true }],
      now: new Date('2026-01-01T00:00:00.000Z'),
    }).state;
    const state = {
      itemsJson: JSON.stringify([
        {
          ...item,
          slider: { mode: 'numeric-range', min: 0, max: 100, step: 5 },
        },
        { ...item, id: 'item-2' },
        { ...item, id: 'item-3' },
      ]),
      teamIdsJson: '["a","b"]',
      currentItemIndex: 0,
      phase: 'collecting',
      answersJson: '{}',
      resultsJson: '[]',
      teamActionJson: serializeTeamActionAssignments(assignments),
      deadlineAt: '2026-01-01T00:00:45.000Z',
    };
    for (const value of [-1, 101, 12]) {
      expect(() =>
        CLOSEST_GAMEPLAY_PLUGIN.handleCommand!(
          { now: new Date(), submitterParticipantId: 'a1' } as never,
          {
            type: 'submit-estimate',
            payload: { value },
            runtimeState: state,
            roundState: { phase: 'collecting', itemIndex: 0 },
          },
        ),
      ).toThrow(/authored range|authored step/);
    }
    expect(
      CLOSEST_GAMEPLAY_PLUGIN.handleCommand!(
        { now: new Date(), submitterParticipantId: 'a1' } as never,
        {
          type: 'submit-estimate',
          payload: { value: 15 },
          runtimeState: state,
          roundState: { phase: 'collecting', itemIndex: 0 },
        },
      ).eventType,
    ).toBe('closest-estimate-submitted');
  });

  it('keeps truth and the opposing value out of pre-resolution projections', () => {
    let assignments = createTeamActionAssignmentState([
      { teamId: 'a', order: ['a1'], cursor: 0 },
      { teamId: 'b', order: ['b1'], cursor: 0 },
    ]);
    for (const [teamId, participantId] of [
      ['a', 'a1'],
      ['b', 'b1'],
    ] as const) {
      assignments = assignNextTeamAction(assignments, {
        teamId,
        action: closestAnswerAction(teamId),
        participants: [{ participantId, teamId, connected: true }],
        now: new Date('2026-01-01T00:00:00.000Z'),
      }).state;
    }
    const state = {
      itemsJson: JSON.stringify([
        item,
        { ...item, id: 'item-2' },
        { ...item, id: 'item-3' },
      ]),
      teamIdsJson: '["a","b"]',
      currentItemIndex: 0,
      phase: 'collecting',
      answersJson: '{"a":19}',
      resultsJson: '[]',
      teamActionJson: serializeTeamActionAssignments(assignments),
      deadlineAt: '2026-01-01T00:00:45.000Z',
    };
    const projected = CLOSEST_GAMEPLAY_PLUGIN.projectRuntimeStateForActor!(
      state,
      { kind: 'participant', participantId: 'b1', teamId: 'b' } as never,
    );
    expect(JSON.stringify(projected)).not.toContain('correctValue');
    expect(projected.ownSubmittedValue).toBeUndefined();
    expect(JSON.stringify(projected)).not.toContain(':19');
    expect(JSON.parse(String(projected.submissionStatusJson))).toEqual({
      a: true,
      b: false,
    });
  });

  it('carries the plural of the unit to the screens, in play and on the result', () => {
    const slider = {
      mode: 'numeric-range' as const,
      min: 0,
      max: 40,
      step: 1,
      unit: 'دولة',
      unitPlural: 'دول',
    };
    const counted = { ...item, correctValue: 7, slider };
    const result = gradeClosestItem({
      item: counted,
      teamIds: ['a', 'b'],
      answers: { a: 6, b: 11 },
      assignedParticipantIds: { a: 'a1', b: 'b1' },
      itemIndex: 0,
      resolutionReason: 'both-submitted',
      resolvedAt: '2026-01-01T00:00:00.000Z',
    });
    expect(result.slider).toEqual(slider);

    const projected = CLOSEST_GAMEPLAY_PLUGIN.projectRuntimeStateForActor!(
      {
        itemsJson: JSON.stringify([
          counted,
          { ...item, id: 'item-2' },
          { ...item, id: 'item-3' },
        ]),
        teamIdsJson: '["a","b"]',
        currentItemIndex: 0,
        phase: 'collecting',
        answersJson: '{}',
        resultsJson: '[]',
        teamActionJson: serializeTeamActionAssignments(
          createTeamActionAssignmentState([
            { teamId: 'a', order: ['a1'], cursor: 0 },
            { teamId: 'b', order: ['b1'], cursor: 0 },
          ]),
        ),
        deadlineAt: null,
      },
      { kind: 'participant', participantId: 'b1', teamId: 'b' } as never,
    );
    expect(JSON.parse(String(projected.currentItemJson)).slider).toEqual(
      slider,
    );
  });

  it('says nothing of a plural where the item has none', () => {
    const result = gradeClosestItem({
      item: {
        ...item,
        slider: { mode: 'numeric-range', min: 0, max: 40, unit: 'غرفة' },
      },
      teamIds: ['a', 'b'],
      answers: { a: 6 },
      assignedParticipantIds: { a: 'a1', b: 'b1' },
      itemIndex: 0,
      resolutionReason: 'deadline',
      resolvedAt: '2026-01-01T00:00:00.000Z',
    });
    expect(result.slider).toEqual({
      mode: 'numeric-range',
      min: 0,
      max: 40,
      unit: 'غرفة',
    });
  });

  it('closes a submitted team action without losing its answerer from the result', () => {
    let assignments = createTeamActionAssignmentState([
      { teamId: 'a', order: ['a1', 'a2'], cursor: 0 },
      { teamId: 'b', order: ['b1', 'b2'], cursor: 0 },
    ]);
    for (const [teamId, participantId] of [
      ['a', 'a1'],
      ['b', 'b1'],
    ] as const) {
      assignments = assignNextTeamAction(assignments, {
        teamId,
        action: closestAnswerAction(teamId),
        participants: [
          { participantId, teamId, connected: true },
          { participantId: `${teamId}2`, teamId, connected: true },
        ],
        now: new Date('2026-01-01T00:00:00.000Z'),
      }).state;
    }
    const base = {
      itemsJson: JSON.stringify([
        item,
        { ...item, id: 'item-2' },
        { ...item, id: 'item-3' },
      ]),
      teamIdsJson: '["a","b"]',
      currentItemIndex: 0,
      phase: 'collecting',
      answersJson: '{}',
      resultsJson: '[]',
      teamActionJson: serializeTeamActionAssignments(assignments),
      deadlineAt: '2026-01-01T00:00:45.000Z',
    };
    const first = CLOSEST_GAMEPLAY_PLUGIN.handleCommand!(
      {
        now: new Date('2026-01-01T00:00:10.000Z'),
        submitterParticipantId: 'a1',
      } as never,
      {
        type: 'submit-estimate',
        payload: { value: 19 },
        runtimeState: base,
        roundState: { phase: 'collecting', itemIndex: 0 },
      },
    );
    const afterFirst = first.runtimeState;
    expect(
      assignmentFor(
        parseTeamActionAssignments(afterFirst.teamActionJson),
        closestAnswerAction('a'),
      ),
    ).toBeUndefined();

    const second = CLOSEST_GAMEPLAY_PLUGIN.handleCommand!(
      {
        now: new Date('2026-01-01T00:00:20.000Z'),
        submitterParticipantId: 'b1',
      } as never,
      {
        type: 'submit-estimate',
        payload: { value: 22 },
        runtimeState: afterFirst,
        roundState: { phase: 'collecting', itemIndex: 0 },
      },
    );
    expect(
      JSON.parse(String(second.runtimeState.resultsJson))[0],
    ).toMatchObject({
      assignedParticipantIds: { a: 'a1', b: 'b1' },
    });
  });

  it('breaks an equal-distance item for the team whose estimate arrived first', () => {
    let assignments = createTeamActionAssignmentState([
      { teamId: 'a', order: ['a1'], cursor: 0 },
      { teamId: 'b', order: ['b1'], cursor: 0 },
    ]);
    for (const [teamId, participantId] of [
      ['a', 'a1'],
      ['b', 'b1'],
    ] as const) {
      assignments = assignNextTeamAction(assignments, {
        teamId,
        action: closestAnswerAction(teamId),
        participants: [{ participantId, teamId, connected: true }],
        now: new Date('2026-01-01T00:00:00.000Z'),
      }).state;
    }
    const base = {
      itemsJson: JSON.stringify([
        item,
        { ...item, id: 'item-2' },
        { ...item, id: 'item-3' },
      ]),
      teamIdsJson: '["a","b"]',
      currentItemIndex: 0,
      phase: 'collecting',
      answersJson: '{}',
      resultsJson: '[]',
      teamActionJson: serializeTeamActionAssignments(assignments),
      deadlineAt: '2026-01-01T00:00:45.000Z',
    };
    const submit = (
      runtimeState: Record<string, unknown>,
      participantId: string,
      value: number,
      second: number,
    ) =>
      CLOSEST_GAMEPLAY_PLUGIN.handleCommand!(
        {
          now: new Date(`2026-01-01T00:00:${second}.000Z`),
          submitterParticipantId: participantId,
        } as never,
        {
          type: 'submit-estimate',
          payload: { value },
          runtimeState: runtimeState as never,
          roundState: { phase: 'collecting', itemIndex: 0 },
        },
      );
    const afterB = submit(base, 'b1', 22, 10).runtimeState;
    const resolved = submit(afterB, 'a1', 18, 20);
    expect(resolved.eventPayload).toMatchObject({
      winnerTeamId: 'b',
      tie: false,
    });
    expect(
      JSON.parse(String(resolved.runtimeState.resultsJson))[0],
    ).toMatchObject({ winnerTeamId: 'b', decidedBy: 'first-answer' });
  });

  describe('a picture taken away, and a sound kept for the reveal', () => {
    const crowd = {
      id: 'crowd-1',
      prompt: 'كم واحد في الصورة؟',
      media: { type: 'image', assets: [{ url: 'https://cdn/crowd.webp' }] },
      correctValue: 22,
      slider: {
        mode: 'numeric-range',
        min: 0,
        max: 60,
        step: 1,
        pictureSeconds: 6,
      },
    };
    const scream = {
      id: 'scream-1',
      prompt: 'كم طوّلت الصرخة؟',
      media: {
        type: 'audio',
        assets: [{ url: 'https://cdn/scream.mp3', durationMs: 23_400 }],
      },
      correctValue: 23,
      asksSoundLength: true,
      slider: { mode: 'numeric-range', min: 1, max: 40, step: 1 },
    };
    const open = (first: Record<string, unknown>) => ({
      itemsJson: JSON.stringify([
        first,
        { ...item, id: 'item-2' },
        { ...item, id: 'item-3' },
      ]),
      teamIdsJson: '["a","b"]',
      currentItemIndex: 0,
      phase: 'collecting',
      answersJson: '{}',
      resultsJson: '[]',
      teamActionJson: serializeTeamActionAssignments(
        createTeamActionAssignmentState([
          { teamId: 'a', order: ['a1'], cursor: 0 },
          { teamId: 'b', order: ['b1'], cursor: 0 },
        ]),
      ),
      deadlineAt: '2026-01-01T00:00:45.000Z',
    });
    const project = (state: Record<string, unknown>, actor?: unknown) =>
      actor
        ? CLOSEST_GAMEPLAY_PLUGIN.projectRuntimeStateForActor!(
            state as never,
            actor as never,
          )
        : CLOSEST_GAMEPLAY_PLUGIN.projectRuntimeState(state as never);
    const expire = (state: Record<string, unknown>) =>
      CLOSEST_GAMEPLAY_PLUGIN.handleCommand(
        { now: new Date('2026-01-01T00:00:45.000Z') } as never,
        {
          type: 'expire-closest-item',
          payload: {},
          runtimeState: state,
          roundState: { phase: 'collecting', itemIndex: 0 },
        } as never,
      ).runtimeState as Record<string, unknown>;

    it('takes the picture away at the server’s own moment, and gives it back', () => {
      expect(project(open(crowd)).mediaHiddenAt).toBe(
        '2026-01-01T00:00:06.000Z',
      );
      // Not armed yet: hidden.
      expect(
        project({ ...open(crowd), deadlineAt: null }).mediaHiddenAt,
      ).toBeNull();
      const revealed = project(expire(open(crowd)));
      expect(revealed.phase).toBe('revealed');
      expect(String(revealed.currentItemJson)).toContain('crowd.webp');
    });

    it('says nothing of it for any other question', () => {
      const { pictureSeconds, ...slider } = crowd.slider;
      void pictureSeconds;
      const view = project(open({ ...crowd, slider }));
      expect(view).not.toHaveProperty('mediaHiddenAt');
    });

    it('says nothing of a sound’s length to anyone before the result', () => {
      const actor = { teamId: 'a', participantId: 'a1' };
      for (const who of [undefined, actor]) {
        const sent = JSON.stringify(project(open(scream), who));
        expect(sent).toContain('scream.mp3');
        expect(sent).not.toMatch(/23|durationMs|asksSoundLength|clipSeconds/);
      }
      expect(JSON.stringify(project(expire(open(scream))))).toContain('23');
    });

    it('opens the clock at one moment, whatever the sound', () => {
      // As far as the slider reaches, then thirty seconds that are seen.
      expect(closestItemTimerSeconds(scream as never)).toBe(70);
      const short = {
        ...scream,
        correctValue: 5,
        media: {
          type: 'audio',
          assets: [{ url: 'https://cdn/scream.mp3', durationMs: 5_200 }],
        },
      };
      expect(project(open(short))).toEqual(project(open(scream)));
      expect(project(open(scream)).clockShownAt).toBe(
        '2026-01-01T00:00:15.000Z',
      );
      expect(
        project({ ...open(scream), deadlineAt: null }).clockShownAt,
      ).toBeNull();
      expect(project(expire(open(scream))).clockShownAt).toBeNull();
      expect(project(open(crowd))).not.toHaveProperty('clockShownAt');
    });
  });

  describe('media projection', () => {
    const runtimeWithItemMedia = (media: unknown) => ({
      itemsJson: JSON.stringify([
        {
          ...item,
          media,
          revealMedia: {
            type: 'image',
            assets: [{ url: 'https://cdn/answer.webp' }],
          },
        },
        { ...item, id: 'item-2' },
        { ...item, id: 'item-3' },
      ]),
      teamIdsJson: '["a","b"]',
      currentItemIndex: 0,
      phase: 'collecting',
      answersJson: '{}',
      resultsJson: '[]',
      teamActionJson: serializeTeamActionAssignments(
        createTeamActionAssignmentState([
          { teamId: 'a', order: ['a1'], cursor: 0 },
          { teamId: 'b', order: ['b1'], cursor: 0 },
        ]),
      ),
      deadlineAt: '2026-01-01T00:00:45.000Z',
    });
    const projectedItem = (media: unknown) =>
      JSON.parse(
        String(
          CLOSEST_GAMEPLAY_PLUGIN.projectRuntimeState(
            runtimeWithItemMedia(media),
          ).currentItemJson,
        ),
      ) as { media: unknown };

    describe('a picture asked with something taken off it', () => {
      const asked = {
        type: ContentMediaType.IMAGE,
        assets: [{ url: 'https://cdn/no-rating.webp' }],
      };
      const shown = (phase: string, media: unknown = asked) => {
        const state = { ...runtimeWithItemMedia(media), phase };
        const views = [
          CLOSEST_GAMEPLAY_PLUGIN.projectRuntimeState(state),
          ...(['a', 'b'] as const).map((teamId) =>
            CLOSEST_GAMEPLAY_PLUGIN.projectRuntimeStateForActor!(state, {
              participantId: `${teamId}1`,
              teamId,
            } as never),
          ),
        ];
        return {
          all: JSON.stringify(views),
          item: JSON.parse(String(views[0].currentItemJson)) as {
            media: unknown;
            revealMedia?: unknown;
          },
        };
      };

      it('sends the whole one to nobody while the question is open', () => {
        expect(shown('collecting').all).toContain('no-rating.webp');
        expect(shown('collecting').all).not.toContain('answer.webp');
      });

      it('sends it beside the asked one at the reveal', () => {
        expect(shown('revealed').item).toMatchObject({
          media: { url: 'https://cdn/no-rating.webp' },
          revealMedia: { type: 'image', url: 'https://cdn/answer.webp' },
        });
      });

      it('has none for a question without a picture', () => {
        expect(shown('revealed', null).item).not.toHaveProperty('revealMedia');
      });
    });

    it('points the phone at the layers of a colour part, and says nothing of the colour', () => {
      const state = runtimeWithItemMedia(null);
      const items = JSON.parse(state.itemsJson) as Record<string, unknown>[];
      items[0] = {
        id: 'colour-1',
        prompt: 'وش لون القميص؟',
        correctValue: 217,
        slider: { mode: 'colour-hue', min: 0, max: 360 },
        colourPart: 'abc123',
      };
      const view = CLOSEST_GAMEPLAY_PLUGIN.projectRuntimeState({
        ...state,
        itemsJson: JSON.stringify(items),
      });
      expect(JSON.parse(String(view.currentItemJson))).toMatchObject({
        colourPart: {
          picture: '/colour-parts/colour-1/abc123/picture.webp',
          cover: '/colour-parts/colour-1/abc123/cover.webp',
        },
      });
      expect(JSON.stringify(view)).not.toContain('217');
    });

    it('projects a safe image media shape: type, playable url, no raw asset metadata', () => {
      const { media } = projectedItem({
        type: ContentMediaType.IMAGE,
        assets: [
          {
            url: 'https://cdn/closest-image.webp',
            altText: 'صورة السؤال',
            path: 'question-assets/images/closest-image.webp',
            filename: 'الإجابة-فورست-غامب.webp',
            mimetype: 'image/webp',
            size: 45210,
          },
        ],
      });
      expect(media).toEqual({
        type: 'image',
        url: 'https://cdn/closest-image.webp',
        altText: 'صورة السؤال',
      });
      const raw = JSON.stringify(media);
      expect(raw).not.toContain('path');
      expect(raw).not.toContain('filename');
      expect(raw).not.toContain('mimetype');
      expect(raw).not.toContain('answer.webp');
      expect(raw).not.toContain('size');
      expect(raw).not.toContain('45210');
    });

    it('projects a safe audio media shape: type, playable url, no raw asset metadata', () => {
      const { media } = projectedItem({
        type: ContentMediaType.AUDIO,
        assets: [
          {
            url: 'https://cdn/closest-audio.mp3',
            path: 'question-assets/audio/closest-audio.mp3',
            filename: 'answer-forty-two.mp3',
            mimetype: 'audio/mpeg',
            size: 88213,
          },
        ],
      });
      expect(media).toEqual({
        type: 'audio',
        url: 'https://cdn/closest-audio.mp3',
      });
      const raw = JSON.stringify(media);
      expect(raw).not.toContain('path');
      expect(raw).not.toContain('filename');
      expect(raw).not.toContain('mimetype');
    });

    it('never leaks the accepted correctValue through the projected item, image or audio alike', () => {
      for (const media of [
        null,
        {
          type: ContentMediaType.IMAGE,
          assets: [{ url: 'https://cdn/i.webp' }],
        },
        {
          type: ContentMediaType.AUDIO,
          assets: [{ url: 'https://cdn/a.mp3' }],
        },
      ]) {
        const raw = JSON.stringify(projectedItem(media));
        expect(raw).not.toContain('correctValue');
        expect(raw).not.toContain(':20');
      }
    });

    it('a text-only item (no media) remains valid and projects no media block', () => {
      const projected = CLOSEST_GAMEPLAY_PLUGIN.projectRuntimeState(
        runtimeWithItemMedia(undefined),
      );
      expect(JSON.parse(String(projected.currentItemJson)).media).toBeNull();
    });

    it('degrades unsupported/malformed media to no media rather than failing the projection', () => {
      for (const media of [
        {
          type: ContentMediaType.VIDEO,
          assets: [{ url: 'https://cdn/v.mp4' }],
        },
        { type: ContentMediaType.IMAGE, assets: [] },
        { type: ContentMediaType.IMAGE, assets: [{ url: '' }] },
      ]) {
        expect(() => projectedItem(media)).not.toThrow();
        expect(projectedItem(media).media).toBeNull();
      }
    });

    it('reconnect/re-projection retains the same media identity', () => {
      const media = {
        type: ContentMediaType.IMAGE,
        assets: [{ url: 'https://cdn/stable.webp', altText: 'ثابت' }],
      };
      const state = runtimeWithItemMedia(media);
      const first = projectedItem(media);
      const second = JSON.parse(
        String(
          CLOSEST_GAMEPLAY_PLUGIN.projectRuntimeStateForActor!(state, {
            kind: 'participant',
            participantId: 'a1',
            teamId: 'a',
          } as never).currentItemJson,
        ),
      ) as { media: unknown };
      expect(first.media).toEqual(second.media);
    });
  });

  describe('voice-mimic («تقليد الصوت»)', () => {
    const voiceItem = (id = 'voice-1') => ({
      id,
      prompt: 'قلّد صوت المعلّق لحظة الهدف!',
      correctValue: 100,
      media: {
        type: ContentMediaType.AUDIO,
        assets: [{ url: 'https://cdn/commentator-goal.mp3' }],
      },
      slider: {
        mode: 'voice-mimic' as const,
        min: 0,
        max: 100,
        step: 1,
        clipKind: 'speech' as const,
        maxRecordSeconds: 8,
        targetTranscript: 'جووول عالمي يا سلام!',
      },
    });

    const buildAssignedRuntime = (items: unknown[], currentItemIndex = 0) => {
      let assignments = createTeamActionAssignmentState([
        { teamId: 'a', order: ['a1'], cursor: 0 },
        { teamId: 'b', order: ['b1'], cursor: 0 },
      ]);
      for (const [teamId, participantId] of [
        ['a', 'a1'],
        ['b', 'b1'],
      ] as const) {
        assignments = assignNextTeamAction(assignments, {
          teamId,
          action: closestAnswerAction(teamId),
          participants: [{ participantId, teamId, connected: true }],
          now: new Date('2026-01-01T00:00:00.000Z'),
        }).state;
      }
      return {
        itemsJson: JSON.stringify(items),
        teamIdsJson: '["a","b"]',
        currentItemIndex,
        phase: 'collecting',
        answersJson: '{}',
        resultsJson: '[]',
        teamActionJson: serializeTeamActionAssignments(assignments),
        deadlineAt: '2026-01-01T00:00:20.000Z',
      };
    };

    it('gives forty recording seconds, after the clip', () => {
      expect(CLOSEST_VOICE_MIMIC_TIMER_SECONDS).toBe(40);
      // An unmeasured clip is given the 4 s a clip may play, plus 1 s to load it.
      expect(closestItemTimerSeconds(voiceItem())).toBe(
        5 + CLOSEST_VOICE_MIMIC_TIMER_SECONDS,
      );
      const measured = voiceItem();
      measured.slider = { ...measured.slider, clipSeconds: 3.2 } as never;
      expect(closestItemTimerSeconds(measured)).toBe(
        5 + CLOSEST_VOICE_MIMIC_TIMER_SECONDS,
      );
      // A longer clip stops at 4 s, so nobody waits for the rest of it.
      const long = voiceItem();
      long.slider = { ...long.slider, clipSeconds: 12 } as never;
      expect(closestItemTimerSeconds(long)).toBe(
        5 + CLOSEST_VOICE_MIMIC_TIMER_SECONDS,
      );
    });

    it('tells every screen when recording opens, from the server deadline', () => {
      const state = {
        ...buildAssignedRuntime([
          voiceItem('voice-0'),
          { ...item, id: 'item-2' },
          { ...item, id: 'item-3' },
        ]),
        deadlineAt: '2026-01-01T00:01:49.000Z',
      };
      expect(
        CLOSEST_GAMEPLAY_PLUGIN.projectRuntimeState(state as never)
          .recordOpensAt,
      ).toBe('2026-01-01T00:01:09.000Z');
      expect(
        CLOSEST_GAMEPLAY_PLUGIN.projectRuntimeState({
          ...state,
          deadlineAt: undefined,
        } as never).recordOpensAt,
      ).toBeNull();
    });

    it('arms the listening window plus 40 seconds on activatePresentation and advance-closest-item', () => {
      expect(closestItemTimerSeconds(item)).toBe(CLOSEST_TIMER_SECONDS);

      const activateAt = new Date('2026-01-01T00:01:00.000Z');
      const voiceFirstState = buildAssignedRuntime([
        voiceItem('voice-0'),
        { ...item, id: 'item-2' },
        { ...item, id: 'item-3' },
      ]);
      const activated = CLOSEST_GAMEPLAY_PLUGIN.activatePresentation!(
        voiceFirstState,
        activateAt,
        {} as never,
      ) as Record<string, unknown>;
      // The first question opens after the one-time count (1.2 s + 2.65 s),
      // and the clip's listening window plus 40 s start there.
      expect(activated.visibleFrom).toBe('2026-01-01T00:01:03.850Z');
      expect(activated.deadlineAt).toBe('2026-01-01T00:01:48.850Z');

      // Advancing from a numeric item (index 0) into a voice-mimic item (index 1) arms 5 + 40 s.
      const revealedNumeric = {
        ...buildAssignedRuntime(
          [{ ...item, id: 'item-1' }, voiceItem('voice-1'), { ...item, id: 'item-3' }],
          0,
        ),
        phase: 'revealed',
        deadlineAt: null,
      };
      const advancedToVoice = CLOSEST_GAMEPLAY_PLUGIN.handleCommand!(
        {
          now: new Date('2026-01-01T00:02:00.000Z'),
          eligibleParticipants: [
            { participantId: 'a1', teamId: 'a', connected: true },
            { participantId: 'b1', teamId: 'b', connected: true },
          ],
        } as never,
        {
          type: 'advance-closest-item',
          payload: {},
          runtimeState: revealedNumeric,
          roundState: { phase: 'revealed', itemIndex: 0 },
        },
      );
      expect(advancedToVoice.runtimeState.deadlineAt).toBe(
        '2026-01-01T00:02:45.000Z',
      );

      // Advancing from the voice-mimic item (index 1) back to a numeric item (index 2) arms 45s.
      const revealedVoice = {
        ...advancedToVoice.runtimeState,
        phase: 'revealed',
        deadlineAt: null,
      };
      const advancedToNumeric = CLOSEST_GAMEPLAY_PLUGIN.handleCommand!(
        {
          now: new Date('2026-01-01T00:03:00.000Z'),
          eligibleParticipants: [
            { participantId: 'a1', teamId: 'a', connected: true },
            { participantId: 'b1', teamId: 'b', connected: true },
          ],
        } as never,
        {
          type: 'advance-closest-item',
          payload: {},
          runtimeState: revealedVoice,
          roundState: { phase: 'revealed', itemIndex: 1 },
        },
      );
      expect(advancedToNumeric.runtimeState.deadlineAt).toBe(
        '2026-01-01T00:03:45.000Z',
      );
    });

    it('keeps voice metadata private before reveal and exposes it on resolution', () => {
      const base = buildAssignedRuntime([
        voiceItem(),
        { ...item, id: 'item-2' },
        { ...item, id: 'item-3' },
      ]);

      const afterTeamA = CLOSEST_GAMEPLAY_PLUGIN.handleCommand!(
        {
          now: new Date('2026-01-01T00:00:08.000Z'),
          submitterParticipantId: 'a1',
          serverOwnedCommand: true,
        } as never,
        {
          type: 'submit-estimate',
          payload: {
            value: 84,
            voiceClipId: 'clip-team-a-secret',
            voiceCommentAr: 'والله جبت النبرة صح!',
            voiceJudgeSource: 'ai',
          },
          runtimeState: base,
          roundState: { phase: 'collecting', itemIndex: 0 },
        },
      );

      // Neither opposing team nor public view sees Team A's score, clipId, comment, or source before reveal.
      const opponentProjection =
        CLOSEST_GAMEPLAY_PLUGIN.projectRuntimeStateForActor!(
          afterTeamA.runtimeState,
          { kind: 'participant', participantId: 'b1', teamId: 'b' } as never,
        );
      const publicProjection = CLOSEST_GAMEPLAY_PLUGIN.projectRuntimeState(
        afterTeamA.runtimeState,
      );
      for (const view of [opponentProjection, publicProjection]) {
        const serialized = JSON.stringify(view);
        expect(serialized).not.toContain('clip-team-a-secret');
        expect(serialized).not.toContain('والله جبت النبرة صح!');
        expect(serialized).not.toContain('voiceMetaJson');
        expect(serialized).not.toContain(':84');
      }
      expect(JSON.parse(String(opponentProjection.submissionStatusJson))).toEqual(
        { a: true, b: false },
      );

      // Team B submits lower score -> Team A wins (closer to 100) and full voice metadata is revealed.
      const resolved = CLOSEST_GAMEPLAY_PLUGIN.handleCommand!(
        {
          now: new Date('2026-01-01T00:00:14.000Z'),
          submitterParticipantId: 'b1',
          serverOwnedCommand: true,
        } as never,
        {
          type: 'submit-estimate',
          payload: {
            value: 62,
            voiceClipId: 'clip-team-b',
            voiceCommentAr: 'حماس حلو بس النبرة راحت شوي!',
            voiceJudgeSource: 'dsp-fallback',
          },
          runtimeState: afterTeamA.runtimeState,
          roundState: { phase: 'collecting', itemIndex: 0 },
        },
      );

      expect(resolved.eventType).toBe('closest-item-resolved');
      const result = JSON.parse(String(resolved.runtimeState.resultsJson))[0];
      expect(result).toMatchObject({
        sliderMode: 'voice-mimic',
        correctValue: 100,
        answers: { a: 84, b: 62 },
        distances: { a: 16, b: 38 },
        winnerTeamId: 'a',
        tie: false,
        voiceClips: { a: 'clip-team-a-secret', b: 'clip-team-b' },
        voiceComments: {
          a: 'والله جبت النبرة صح!',
          b: 'حماس حلو بس النبرة راحت شوي!',
        },
        voiceJudgeSources: { a: 'ai', b: 'dsp-fallback' },
      });

      const revealedProjection = CLOSEST_GAMEPLAY_PLUGIN.projectRuntimeState(
        resolved.runtimeState,
      );
      expect(
        JSON.parse(String(revealedProjection.revealedResultJson)),
      ).toMatchObject({
        sliderMode: 'voice-mimic',
        voiceClips: { a: 'clip-team-a-secret', b: 'clip-team-b' },
        voiceComments: {
          a: 'والله جبت النبرة صح!',
          b: 'حماس حلو بس النبرة راحت شوي!',
        },
        voiceJudgeSources: { a: 'ai', b: 'dsp-fallback' },
      });
    });

    const voiceRuntime = () =>
      buildAssignedRuntime([
        voiceItem(),
        { ...item, id: 'item-2' },
        { ...item, id: 'item-3' },
      ]);
    const at = (second: number) =>
      new Date(Date.parse('2026-01-01T00:00:00.000Z') + second * 1000);
    const run = (
      runtimeState: Record<string, unknown>,
      type: string,
      second: number,
      participantId?: string,
      payload: Record<string, unknown> = {},
    ) =>
      CLOSEST_GAMEPLAY_PLUGIN.handleCommand!(
        {
          now: at(second),
          serverOwnedCommand: true,
          ...(participantId ? { submitterParticipantId: participantId } : {}),
        } as never,
        {
          type,
          payload: payload as never,
          runtimeState: runtimeState as never,
          roundState: { phase: 'collecting', itemIndex: 0 },
        },
      );
    const scored = (value: number, clip: string) => ({
      value,
      voiceClipId: clip,
      voiceCommentAr: 'تعليق',
      voiceJudgeSource: 'ai',
    });

    it('lets one team record at a time, first team first', () => {
      const base = voiceRuntime();
      const view = CLOSEST_GAMEPLAY_PLUGIN.projectRuntimeState(base);
      expect(view.voiceTurnTeamId).toBe('a');
      expect(() =>
        run(base, 'submit-estimate', 5, 'b1', scored(70, 'clip-b')),
      ).toThrow('wait for your turn');
      expect(() => run(base, 'receive-voice-take', 5, 'b1')).toThrow(
        'wait for your turn',
      );

      // Team A is scored: the clip plays again and Team B gets a full window.
      const passed = run(base, 'submit-estimate', 6, 'a1', scored(80, 'clip-a'));
      expect(passed.eventType).toBe('closest-voice-turn-passed');
      expect(passed.runtimeState.phase).toBe('collecting');
      expect(passed.runtimeState.deadlineAt).toBe(
        at(6 + closestItemTimerSeconds(voiceItem())).toISOString(),
      );
      expect(
        CLOSEST_GAMEPLAY_PLUGIN.projectRuntimeState(passed.runtimeState)
          .voiceTurnTeamId,
      ).toBe('b');

      const resolved = run(
        passed.runtimeState,
        'submit-estimate',
        40,
        'b1',
        scored(80, 'clip-b'),
      );
      expect(resolved.runtimeState.phase).toBe('revealed');
      // Equal scores taking turns are a tie, not a win for whoever went first.
      expect(JSON.parse(String(resolved.runtimeState.resultsJson))[0]).toMatchObject({
        winnerTeamId: null,
        tie: true,
        resolutionReason: 'both-submitted',
      });
      expect(resolved.runtimeState.voiceTurnTeamId).toBeUndefined();
    });

    const take = (
      state: Record<string, unknown>,
      second: number,
      participantId: string,
      clip: string,
    ) =>
      run(state, 'receive-voice-take', second, participantId, {
        voiceClipId: clip,
      });
    const verdict = (
      state: Record<string, unknown>,
      second: number,
      teamId: string,
      clip: string,
      value: number,
      commentAr = `تعليق ${teamId}`,
    ) =>
      run(state, 'record-voice-verdict', second, undefined, {
        teamId,
        voiceClipId: clip,
        value,
        voiceCommentAr: commentAr,
        voiceJudgeSource: 'ai',
      });
    const failedVerdict = (
      state: Record<string, unknown>,
      second: number,
      teamId: string,
      clip: string,
    ) =>
      run(state, 'record-voice-verdict', second, undefined, {
        teamId,
        voiceClipId: clip,
        failed: true,
      });
    const skip = (
      state: Record<string, unknown>,
      second: number,
      participantId: string,
    ) =>
      run(state, 'submit-estimate', second, participantId, {
        value: 0,
        voiceCommentAr: 'ما سجّل محاولة هالمرة!',
        voiceJudgeSource: 'dsp-fallback',
      });
    const resultOf = (state: Record<string, unknown>) =>
      JSON.parse(String(state.resultsJson))[0];
    const views = (state: Record<string, unknown>) => [
      CLOSEST_GAMEPLAY_PLUGIN.projectRuntimeState(state as never),
      ...(['a', 'b'] as const).map((teamId) =>
        CLOSEST_GAMEPLAY_PLUGIN.projectRuntimeStateForActor!(
          state as never,
          {
            kind: 'participant',
            participantId: `${teamId}1`,
            teamId,
          } as never,
        ),
      ),
    ];

    it('hands the turn over the moment the first take is received, before any verdict', () => {
      const received = take(voiceRuntime(), 18, 'a1', 'clip-a');
      expect(received.eventType).toBe('closest-voice-turn-passed');
      expect(received.runtimeState.phase).toBe('collecting');
      expect(received.runtimeState.deadlineAt).toBe(
        at(18 + closestItemTimerSeconds(voiceItem())).toISOString(),
      );
      const view = views(received.runtimeState)[0];
      expect(view.voiceTurnTeamId).toBe('b');
      expect(view.voiceJudgingTeamId).toBeNull();
      expect(view.voiceVerdictPending).toBe(false);
      expect(JSON.parse(String(view.submissionStatusJson))).toEqual({
        a: true,
        b: false,
      });
      // Team B may record at once: nothing waits for the judge.
      expect(() =>
        take(received.runtimeState, 25, 'b1', 'clip-b'),
      ).not.toThrow();
    });

    it('shows nothing of the first verdict on any screen, the first team’s own included', () => {
      const received = take(voiceRuntime(), 18, 'a1', 'clip-a-secret');
      const before = views(received.runtimeState);
      const judged = verdict(
        received.runtimeState,
        22,
        'a',
        'clip-a-secret',
        83,
        'تعليق سري',
      );
      // Not one projected field changes when the first verdict lands.
      expect(views(judged.runtimeState)).toEqual(before);
      expect(JSON.stringify(judged.eventPayload)).not.toMatch(/83|سري/);
      expect(judged.runtimeState.deadlineAt).toBe(
        received.runtimeState.deadlineAt,
      );
      for (const view of views(judged.runtimeState)) {
        const text = JSON.stringify(view);
        expect(text).not.toContain('83');
        expect(text).not.toContain('سري');
        expect(text).not.toContain('clip-a-secret');
        expect(view.ownSubmittedValue).toBeUndefined();
      }
    });

    it('tells every screen who records, and who is next, through both turns', () => {
      const first = voiceRuntime();
      const second = take(first, 18, 'a1', 'clip-a').runtimeState;
      for (const [state, turn] of [
        [first, 'a'],
        [second, 'b'],
      ] as const) {
        for (const view of views(state)) {
          expect(view.voiceTurnTeamId).toBe(turn);
          expect(
            JSON.parse(String(view.assignedParticipantIdsJson)),
          ).toMatchObject(turn === 'a' ? { a: 'a1', b: 'b1' } : { b: 'b1' });
        }
      }
    });

    it('hides a failed first verdict too', () => {
      const received = take(voiceRuntime(), 18, 'a1', 'clip-a');
      const failed = failedVerdict(received.runtimeState, 22, 'a', 'clip-a');
      expect(views(failed.runtimeState)).toEqual(views(received.runtimeState));
    });

    describe('the staged reveal', () => {
      const takeOf = (
        state: Record<string, unknown>,
        second: number,
        teamId: string,
        voiceSeconds?: number,
      ) =>
        run(state, 'receive-voice-take', second, `${teamId}1`, {
          voiceClipId: `clip-${teamId}`,
          ...(voiceSeconds !== undefined ? { voiceSeconds } : {}),
        }).runtimeState;
      /** The stages with their seconds after the reveal opened. */
      const stagesOf = (state: Record<string, unknown>, openedAt: number) =>
        (
          JSON.parse(
            String(
              CLOSEST_GAMEPLAY_PLUGIN.projectRuntimeState(state as never)
                .voiceRevealJson ?? '[]',
            ),
          ) as Array<{ stage: string; teamId?: string; at: string }>
        ).map(({ stage, teamId, at: instant }) => [
          teamId ? `${stage}:${teamId}` : stage,
          (Date.parse(instant) - at(openedAt).getTime()) / 1000,
        ]);
      const advanceAtOf = (state: Record<string, unknown>) =>
        CLOSEST_GAMEPLAY_PLUGIN.projectRuntimeState(state as never).advanceAt;
      const bothJudged = (first = 'a', second = 'b') => {
        let state = takeOf(
          { ...voiceRuntime(), startingTeamId: first },
          10,
          first,
          2.5,
        );
        state = takeOf(state, 30, second, 3);
        state = verdict(state, 33, first, `clip-${first}`, 80).runtimeState;
        return verdict(state, 35, second, `clip-${second}`, 90).runtimeState;
      };

      it('plays the clip, then each take before its score, then the winner', () => {
        const state = bothJudged();
        expect(stagesOf(state, 35)).toEqual([
          ['original', 0],
          // An unmeasured clip gets the 4 s it may play, plus 1 s to load.
          ['take:a', 5],
          ['score:a', 8.5],
          ['take:b', 13.5],
          ['score:b', 17.5],
          ['winner', 22.5],
        ]);
        // The room moves on only after the winner has had its own time.
        expect(advanceAtOf(state)).toBe(at(35 + 34.5).toISOString());
      });

      it('starts with the team that recorded first', () => {
        expect(
          stagesOf(bothJudged('b', 'a'), 35).map(([stage]) => stage),
        ).toEqual([
          'original',
          'take:b',
          'score:b',
          'take:a',
          'score:a',
          'winner',
        ]);
      });

      it('gives a take of unknown length the longest a take may be', () => {
        let state = takeOf(voiceRuntime(), 10, 'a');
        state = takeOf(state, 30, 'b', 600);
        state = verdict(state, 33, 'a', 'clip-a', 80).runtimeState;
        state = verdict(state, 35, 'b', 'clip-b', 80).runtimeState;
        const stages = Object.fromEntries(stagesOf(state, 35));
        expect(stages['score:a'] - stages['take:a']).toBe(5);
        // A nonsense length cannot hold the room.
        expect(stages['score:b'] - stages['take:b']).toBe(11);
        // A tie is staged like any other result.
        expect(resultOf(state)).toMatchObject({ tie: true });
        expect(stages.winner).toBeDefined();
      });

      it('goes straight to the words of a team that sent no take', () => {
        let state = skip(voiceRuntime(), 10, 'a1').runtimeState;
        state = takeOf(state, 30, 'b', 3);
        state = verdict(state, 35, 'b', 'clip-b', 90).runtimeState;
        expect(stagesOf(state, 35)).toEqual([
          ['original', 0],
          ['score:a', 5],
          ['take:b', 10],
          ['score:b', 14],
          ['winner', 19],
        ]);
      });

      it('plays both takes of an item the judge could not score', () => {
        let state = takeOf(voiceRuntime(), 10, 'a', 2);
        state = takeOf(state, 30, 'b', 3);
        state = failedVerdict(state, 35, 'a', 'clip-a').runtimeState;
        expect(state.phase).toBe('revealed');
        // Nothing to read after a take, so the next one follows sooner.
        expect(stagesOf(state, 35)).toEqual([
          ['original', 0],
          ['take:a', 5],
          ['score:a', 8],
          ['take:b', 10],
          ['score:b', 14],
          ['winner', 16],
        ]);
      });

      it('shows the result at once when nobody sent a take', () => {
        let state = skip(voiceRuntime(), 10, 'a1').runtimeState;
        state = skip(state, 30, 'b1').runtimeState;
        expect(stagesOf(state, 30)).toEqual([]);
        expect(advanceAtOf(state)).toBe(
          at(30 + CLOSEST_REVEAL_HOLD_SECONDS).toISOString(),
        );
      });

      it('keeps the stage it was on through a pause', () => {
        const state = bothJudged();
        // Paused for a minute during the first take: only the deadline moves,
        // and every stage is read back from it.
        const paused = {
          ...state,
          deadlineAt: new Date(
            Date.parse(String(state.deadlineAt)) + 60_000,
          ).toISOString(),
        };
        expect(stagesOf(paused, 95)).toEqual(stagesOf(state, 35));
      });

      it('refuses the way on until the winner is up, and leaves nothing behind', () => {
        const state = bothJudged();
        // One second before each stage, and the moment before the winner.
        for (const second of [36, 39, 43, 48, 52, 57]) {
          expect(() => run(state, 'advance-closest-item', second)).toThrow(
            'The voice reveal is not over',
          );
        }
        const moved = run(state, 'advance-closest-item', 57.5);
        expect(moved.runtimeState.phase).toBe('collecting');
        const left = JSON.stringify(moved.runtimeState);
        expect(left).not.toContain('voiceReveal');
        expect(left).not.toContain('voiceTakeSeconds');
      });

      it('moves the refusal with a pause', () => {
        const state = bothJudged();
        const paused = {
          ...state,
          deadlineAt: new Date(
            Date.parse(String(state.deadlineAt)) + 60_000,
          ).toISOString(),
        };
        expect(() => run(paused, 'advance-closest-item', 100)).toThrow(
          'The voice reveal is not over',
        );
        expect(() => run(paused, 'advance-closest-item', 117.5)).not.toThrow();
      });

      it('never holds the room past its deadline, whatever was sent', () => {
        // One take and a skipped turn.
        let one = skip(voiceRuntime(), 10, 'a1').runtimeState;
        one = takeOf(one, 30, 'b', 3);
        one = verdict(one, 35, 'b', 'clip-b', 90).runtimeState;
        expect(() => run(one, 'advance-closest-item', 50)).toThrow(
          'The voice reveal is not over',
        );
        // Takes the judge could not score.
        let unjudged = takeOf(voiceRuntime(), 10, 'a', 2);
        unjudged = takeOf(unjudged, 30, 'b', 3);
        unjudged = failedVerdict(unjudged, 35, 'a', 'clip-a').runtimeState;
        for (const state of [one, unjudged, bothJudged()]) {
          const deadline =
            (Date.parse(String(state.deadlineAt)) - at(0).getTime()) / 1000;
          expect(
            run(state, 'advance-closest-item', deadline).runtimeState.phase,
          ).toBe('collecting');
        }
      });

      it('lets the room move on at once when there is nothing to hear', () => {
        let state = skip(voiceRuntime(), 10, 'a1').runtimeState;
        state = skip(state, 30, 'b1').runtimeState;
        expect(run(state, 'advance-closest-item', 31).runtimeState.phase).toBe(
          'collecting',
        );
      });

      it('stages the last question too, and its results wait for the way on', () => {
        const last = {
          ...buildAssignedRuntime(
            [{ ...item, id: 'item-1' }, { ...item, id: 'item-2' }, voiceItem()],
            2,
          ),
          startingTeamId: 'a',
        };
        let state = takeOf(last, 10, 'a', 2);
        state = takeOf(state, 30, 'b', 3);
        state = verdict(state, 33, 'a', 'clip-a', 80).runtimeState;
        state = verdict(state, 35, 'b', 'clip-b', 90).runtimeState;
        expect(state.phase).toBe('revealed');
        expect(stagesOf(state, 35).map(([stage]) => stage)).toEqual([
          'original',
          'take:a',
          'score:a',
          'take:b',
          'score:b',
          'winner',
        ]);
        expect(() => run(state, 'advance-closest-item', 40)).toThrow(
          'The voice reveal is not over',
        );
        const done = run(state, 'advance-closest-item', 57).runtimeState;
        expect(done.phase).toBe('completed');
        expect(stagesOf(done, 57)).toEqual([]);
      });

      it('leaves the other kinds with their own reveal and hold', () => {
        let state: Record<string, unknown> = buildAssignedRuntime([
          { ...item, id: 'item-1' },
          voiceItem(),
          { ...item, id: 'item-3' },
        ]);
        state = run(state, 'submit-estimate', 5, 'a1', {
          value: 10,
        }).runtimeState;
        state = run(state, 'submit-estimate', 6, 'b1', {
          value: 12,
        }).runtimeState;
        expect(state.phase).toBe('revealed');
        expect(
          CLOSEST_GAMEPLAY_PLUGIN.projectRuntimeState(state as never),
        ).not.toHaveProperty('voiceRevealJson');
        expect(advanceAtOf(state)).toBe(
          at(6 + CLOSEST_REVEAL_HOLD_SECONDS).toISOString(),
        );
      });
    });

    it('waits for the judge after the second take, then reveals both together', () => {
      let state = take(voiceRuntime(), 10, 'a1', 'clip-a').runtimeState;
      state = verdict(state, 14, 'a', 'clip-a', 80).runtimeState;
      const second = take(state, 30, 'b1', 'clip-b');
      expect(second.eventType).toBe('closest-voice-judging');
      expect(second.runtimeState.phase).toBe('collecting');
      expect(second.runtimeState.deadlineAt).toBe(
        at(30 + CLOSEST_VOICE_JUDGE_WAIT_SECONDS).toISOString(),
      );
      for (const view of views(second.runtimeState)) {
        expect(view.voiceVerdictPending).toBe(true);
        expect(view.voiceTurnTeamId).toBeNull();
        // Pages opened before this release read this field to stop their clock.
        expect(view.voiceJudgingTeamId).toBe('b');
        expect(view.deadlineAt).toBeNull();
        expect(view.recordOpensAt).toBeNull();
        expect(JSON.parse(String(view.submissionStatusJson))).toEqual({
          a: true,
          b: true,
        });
        expect(JSON.stringify(view)).not.toContain('80');
      }

      const done = verdict(second.runtimeState, 33, 'b', 'clip-b', 62);
      expect(done.eventType).toBe('closest-item-resolved');
      expect(done.runtimeState.phase).toBe('revealed');
      expect(resultOf(done.runtimeState)).toMatchObject({
        answers: { a: 80, b: 62 },
        winnerTeamId: 'a',
        voiceClips: { a: 'clip-a', b: 'clip-b' },
        voiceComments: { a: 'تعليق a', b: 'تعليق b' },
        assignedParticipantIds: { a: 'a1', b: 'b1' },
        resolutionReason: 'both-submitted',
      });
      for (const key of Object.keys(done.runtimeState)) {
        expect(['voicePendingJson', 'voiceAwaitingJudge']).not.toContain(key);
      }
    });

    it('takes the verdicts in either order', () => {
      let state = take(voiceRuntime(), 10, 'a1', 'clip-a').runtimeState;
      state = take(state, 30, 'b1', 'clip-b').runtimeState;
      const bFirst = verdict(state, 32, 'b', 'clip-b', 90);
      expect(bFirst.runtimeState.phase).toBe('collecting');
      expect(bFirst.runtimeState.deadlineAt).toBe(state.deadlineAt);
      const both = verdict(bFirst.runtimeState, 33, 'a', 'clip-a', 70);
      expect(resultOf(both.runtimeState)).toMatchObject({
        answers: { a: 70, b: 90 },
        winnerTeamId: 'b',
      });
    });

    it.each(['skipped', 'timed out'] as const)(
      'waits for the first verdict when the second team %s, then scores it as today',
      (how) => {
        const state = take(voiceRuntime(), 10, 'a1', 'clip-a').runtimeState;
        const ended =
          how === 'skipped'
            ? skip(state, 20, 'b1')
            : run(state, 'expire-closest-item', 55);
        expect(ended.eventType).toBe('closest-voice-judging');
        const done = verdict(ended.runtimeState, 57, 'a', 'clip-a', 55);
        expect(resultOf(done.runtimeState)).toMatchObject({
          answers: { a: 55, b: how === 'skipped' ? 0 : null },
          winnerTeamId: 'a',
        });
        expect(resultOf(done.runtimeState).noScoreReason).toBeUndefined();
      },
    );

    it('gives no points and shows no score when a real take cannot be judged', () => {
      let state = take(voiceRuntime(), 10, 'a1', 'clip-a').runtimeState;
      state = verdict(state, 14, 'a', 'clip-a', 88).runtimeState;
      state = take(state, 30, 'b1', 'clip-b').runtimeState;
      const done = failedVerdict(state, 34, 'b', 'clip-b');
      expect(done.runtimeState.phase).toBe('revealed');
      expect(resultOf(done.runtimeState)).toMatchObject({
        noScoreReason: 'voice-unjudged',
        winnerTeamId: null,
        tie: false,
        answers: { a: null, b: null },
        distances: { a: null, b: null },
        voiceComments: { a: null, b: null },
        voiceClips: { a: 'clip-a', b: 'clip-b' },
      });
      expect(JSON.stringify(done.runtimeState.resultsJson)).not.toContain('88');
    });

    it('never hangs: an unanswered wait ends with no points, and the challenge goes on', () => {
      let state = take(voiceRuntime(), 10, 'a1', 'clip-a').runtimeState;
      state = take(state, 30, 'b1', 'clip-b').runtimeState;
      expect(() =>
        run(
          state,
          'expire-closest-item',
          29 + CLOSEST_VOICE_JUDGE_WAIT_SECONDS,
        ),
      ).toThrow('deadline has not elapsed');
      const ended = run(
        state,
        'expire-closest-item',
        30 + CLOSEST_VOICE_JUDGE_WAIT_SECONDS,
      );
      expect(resultOf(ended.runtimeState)).toMatchObject({
        noScoreReason: 'voice-unjudged',
        winnerTeamId: null,
        resolutionReason: 'deadline',
      });
      const next = CLOSEST_GAMEPLAY_PLUGIN.handleCommand!(
        {
          now: at(100),
          eligibleParticipants: [
            { participantId: 'a1', teamId: 'a', connected: true },
            { participantId: 'b1', teamId: 'b', connected: true },
          ],
        } as never,
        {
          type: 'advance-closest-item',
          payload: {},
          runtimeState: ended.runtimeState,
          roundState: ended.roundState,
        },
      );
      expect(next.runtimeState).toMatchObject({
        phase: 'collecting',
        currentItemIndex: 1,
      });
    });

    it('refuses a late, duplicate or foreign verdict without touching the item', () => {
      let state = take(voiceRuntime(), 10, 'a1', 'clip-a').runtimeState;
      expect(() => verdict(state, 12, 'a', 'clip-old-item', 90)).toThrow(
        'no take waiting',
      );
      expect(() => verdict(state, 12, 'b', 'clip-a', 90)).toThrow(
        'no take waiting',
      );
      state = verdict(state, 13, 'a', 'clip-a', 60).runtimeState;
      expect(() => verdict(state, 14, 'a', 'clip-a', 99)).toThrow(
        'no take waiting',
      );
      const revealed = skip(state, 20, 'b1');
      expect(revealed.runtimeState.phase).toBe('revealed');
      expect(() =>
        verdict(revealed.runtimeState, 21, 'a', 'clip-a', 99),
      ).toThrow('no take waiting');
    });

    it('refuses anything more from a team whose take is in', () => {
      const state = take(voiceRuntime(), 10, 'a1', 'clip-a').runtimeState;
      expect(() => take(state, 11, 'a1', 'clip-a2')).toThrow();
      expect(() => skip(state, 11, 'a1')).toThrow();
    });

    it('lets nobody but the server score a voice question', () => {
      for (const type of ['receive-voice-take', 'record-voice-verdict']) {
        expect(CLOSEST_GAMEPLAY_PLUGIN.command(type)!.authorization).toBe(
          'internal',
        );
      }
      expect(() =>
        CLOSEST_GAMEPLAY_PLUGIN.handleCommand!(
          { now: at(5), submitterParticipantId: 'a1' } as never,
          {
            type: 'submit-estimate',
            payload: { value: 100 },
            runtimeState: voiceRuntime() as never,
            roundState: { phase: 'collecting', itemIndex: 0 },
          },
        ),
      ).toThrow('scored by the judge');
    });

    it('refuses a take that arrives after the window closed', () => {
      expect(() => take(voiceRuntime(), 21, 'a1', 'clip-a')).toThrow(
        'recording window has closed',
      );
    });

    it('carries on a question the previous release left with its judge', () => {
      const legacy = {
        ...voiceRuntime(),
        voiceTurnTeamId: 'a',
        voiceJudgingTeamId: 'a',
        voiceHeldRemainingMs: 4000,
        deadlineAt: at(60).toISOString(),
      };
      // The phone sends the lost take again…
      expect(
        take(legacy, 30, 'a1', 'clip-a').runtimeState.voiceTurnTeamId,
      ).toBe('b');
      // …or nobody does and the hold runs out.
      expect(run(legacy, 'expire-closest-item', 60).eventType).toBe(
        'closest-voice-turn-passed',
      );
    });

    it('passes the turn when the first team runs out of time', () => {
      const expired = run(voiceRuntime(), 'expire-closest-item', 20);
      expect(expired.eventType).toBe('closest-voice-turn-passed');
      expect(
        CLOSEST_GAMEPLAY_PLUGIN.projectRuntimeState(expired.runtimeState)
          .voiceTurnTeamId,
      ).toBe('b');
    });

    it('fills null voice metadata for an unsubmitted team when the deadline expires', () => {
      const base = buildAssignedRuntime([
        voiceItem(),
        { ...item, id: 'item-2' },
        { ...item, id: 'item-3' },
      ]);
      const afterA = CLOSEST_GAMEPLAY_PLUGIN.handleCommand!(
        {
          now: new Date('2026-01-01T00:00:09.000Z'),
          submitterParticipantId: 'a1',
          serverOwnedCommand: true,
        } as never,
        {
          type: 'submit-estimate',
          payload: {
            value: 71,
            voiceClipId: 'clip-a-only',
            voiceCommentAr: 'محاولة حلوة!',
            voiceJudgeSource: 'ai',
          },
          runtimeState: base,
          roundState: { phase: 'collecting', itemIndex: 0 },
        },
      );
      const expired = CLOSEST_GAMEPLAY_PLUGIN.handleCommand!(
        // Team B's own window opened when Team A's take was scored.
        { now: new Date(String(afterA.runtimeState.deadlineAt)) } as never,
        {
          type: 'expire-closest-item',
          payload: {},
          runtimeState: afterA.runtimeState,
          roundState: { phase: 'collecting', itemIndex: 0 },
        },
      );
      const result = JSON.parse(String(expired.runtimeState.resultsJson))[0];
      expect(result).toMatchObject({
        sliderMode: 'voice-mimic',
        winnerTeamId: 'a',
        resolutionReason: 'deadline',
        voiceClips: { a: 'clip-a-only', b: null },
        voiceComments: { a: 'محاولة حلوة!', b: null },
        voiceJudgeSources: { a: 'ai', b: null },
      });
    });

    it('rejects malformed optional voice metadata on submit-estimate payload', () => {
      const validate =
        CLOSEST_GAMEPLAY_PLUGIN.command('submit-estimate')!.validatePayload;
      expect(() =>
        validate({ value: 50, voiceJudgeSource: 'unknown' } as never),
      ).toThrow('finite numeric estimate');
      expect(() =>
        validate({ value: 50, voiceClipId: 12345 } as never),
      ).toThrow('finite numeric estimate');
      expect(() =>
        validate({ value: 50, voiceCommentAr: 'أ'.repeat(201) } as never),
      ).toThrow('finite numeric estimate');
      expect(
        validate({
          value: 80,
          voiceClipId: 'clip-1',
          voiceCommentAr: 'رهيب!',
          voiceJudgeSource: 'ai',
        }),
      ).toMatchObject({ value: 80, voiceClipId: 'clip-1' });
    });
  });
});
