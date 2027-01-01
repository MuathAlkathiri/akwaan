import {
  ANSWER_ALIAS_EXPANSION_ENV,
  TOLERANT_MATCHING_ENV,
} from '../../../common/utils/answer-matching-activation';
import {
  C4_GUARDED_V1,
  fingerprintAnswers,
  isProtectedAnswer,
  matchAcceptedAnswer,
} from '../../../common/utils/answer-matching.util';
import type { GuardCatalogEntry } from '../../../common/utils/answer-collision-guard.util';
import type { MarhalaRuntimeQuestion } from '../../live-game-sessions/domain/marhala-gameplay.plugin';
import {
  ANSWER_GUARD_BUILD_BUDGET_MS,
  MarhalaQuestionSourceProvider,
} from './marhala-question-source';

/**
 * The guard a drawn question carries: built at draw time from the World's
 * READY catalog, a snapshot for that question, and absent — exact-only —
 * whenever it cannot be built safely and promptly.
 */
describe('MarhalaQuestionSourceProvider — answer guard at draw time', () => {
  const YUJI: MarhalaRuntimeQuestion = {
    contentItemId: 'yuji',
    scopeId: 'jjk',
    difficulty: 'easy',
    prompt: { ar: 'من هذا؟' },
    acceptedAnswers: ['يوجي', 'Yuji'],
  };
  const GOKU: GuardCatalogEntry = { id: 'goku', acceptedAnswers: ['غوكو'] };
  const TOJI: GuardCatalogEntry = { id: 'toji', acceptedAnswers: ['توجي'] };
  const self = (q: MarhalaRuntimeQuestion): GuardCatalogEntry => ({
    id: q.contentItemId,
    acceptedAnswers: q.acceptedAnswers ?? [],
  });

  const providerWith = (
    readyMatchAnswers: (worldId: string) => Promise<unknown>,
    forWorld: (worldId: string) => Promise<unknown> = () => Promise.resolve([]),
  ) => {
    const reader = { readyMatchAnswers: jest.fn(readyMatchAnswers) };
    const aliasReader = { forWorld: jest.fn(forWorld) };
    const provider = new (
      MarhalaQuestionSourceProvider as unknown as new (
        ...args: unknown[]
      ) => MarhalaQuestionSourceProvider
    )(...new Array<unknown>(8).fill({}), reader, aliasReader);
    const attach = (q: MarhalaRuntimeQuestion) =>
      (
        provider as unknown as {
          withAnswerGuard: (
            question: MarhalaRuntimeQuestion,
            worldId: string,
          ) => Promise<MarhalaRuntimeQuestion>;
        }
      ).withAnswerGuard(q, 'world-anime');
    return { attach, reader, aliasReader };
  };

  let previous: string | undefined;
  let previousAliases: string | undefined;
  const switchOn = () => {
    process.env[TOLERANT_MATCHING_ENV] = 'marhala';
  };
  beforeEach(() => {
    previous = process.env[TOLERANT_MATCHING_ENV];
    previousAliases = process.env[ANSWER_ALIAS_EXPANSION_ENV];
    delete process.env[TOLERANT_MATCHING_ENV];
    delete process.env[ANSWER_ALIAS_EXPANSION_ENV];
  });
  afterEach(() => {
    jest.useRealTimers();
    if (previous === undefined) delete process.env[TOLERANT_MATCHING_ENV];
    else process.env[TOLERANT_MATCHING_ENV] = previous;
    if (previousAliases === undefined)
      delete process.env[ANSWER_ALIAS_EXPANSION_ENV];
    else process.env[ANSWER_ALIAS_EXPANSION_ENV] = previousAliases;
  });

  it('reads nothing and attaches nothing while tolerance is off', async () => {
    const { attach, reader, aliasReader } = providerWith(() =>
      Promise.resolve([self(YUJI), TOJI]),
    );
    expect(await attach(YUJI)).toEqual(YUJI);
    expect(reader.readyMatchAnswers).not.toHaveBeenCalled();
    expect(aliasReader.forWorld).not.toHaveBeenCalled();
  });

  it('expands explicit aliases with typo tolerance off, without accepting a sibling exact answer', async () => {
    process.env[ANSWER_ALIAS_EXPANSION_ENV] = 'marhala';
    const hunter: MarhalaRuntimeQuestion = {
      ...YUJI,
      contentItemId: 'hunter',
      acceptedAnswers: ['hunter'],
    };
    const { attach, aliasReader } = providerWith(
      () =>
        Promise.resolve([
          self(hunter),
          { id: 'other', acceptedAnswers: ['صياد'] },
        ]),
      () =>
        Promise.resolve([
          { canonicalKey: 'hunter', forms: ['hunter', 'هنتر', 'صياد'] },
        ]),
    );
    const drawn = await attach(hunter);
    expect(aliasReader.forWorld).toHaveBeenCalledWith('world-anime');
    expect(drawn.acceptedAnswers).toEqual(['hunter', 'هنتر']);
    expect(drawn.answerGuard).toBeUndefined();
    expect(
      matchAcceptedAnswer('هنتر', drawn.acceptedAnswers ?? [], { kind: 'exact' })
        .matched,
    ).toBe(true);
    expect(
      matchAcceptedAnswer('صياد', drawn.acceptedAnswers ?? [], { kind: 'exact' })
        .matched,
    ).toBe(false);
  });

  it('builds typo protection from the expanded answer set', async () => {
    switchOn();
    process.env[ANSWER_ALIAS_EXPANSION_ENV] = 'marhala';
    const hunter: MarhalaRuntimeQuestion = {
      ...YUJI,
      contentItemId: 'hunter',
      acceptedAnswers: ['hunter'],
    };
    const { attach } = providerWith(
      () =>
        Promise.resolve([
          self(hunter),
          { id: 'other', acceptedAnswers: ['هنترا'] },
        ]),
      () =>
        Promise.resolve([
          { canonicalKey: 'hunter', forms: ['hunter', 'هنتر'] },
        ]),
    );
    const drawn = await attach(hunter);
    expect(drawn.acceptedAnswers).toContain('هنتر');
    expect(drawn.answerGuard?.blockedAnswers).toContain('هنترا');
    expect(drawn.answerGuard?.answersFingerprint).toBe(
      fingerprintAnswers(drawn.acceptedAnswers ?? []),
    );
  });

  it('keeps an exact shared alias after a fingerprint-bound human review', async () => {
    process.env[ANSWER_ALIAS_EXPANSION_ENV] = 'marhala';
    const hunter: MarhalaRuntimeQuestion = {
      ...YUJI,
      contentItemId: 'hunter',
      acceptedAnswers: ['hunter'],
    };
    const other = { id: 'other', acceptedAnswers: ['صياد'] };
    const { attach } = providerWith(
      () => Promise.resolve([self(hunter), other]),
      () =>
        Promise.resolve([
          {
            canonicalKey: 'hunter',
            forms: ['hunter', 'صياد'],
            reviewedEquivalences: [
              {
                itemIds: ['hunter', 'other'],
                answersFingerprints: [
                  fingerprintAnswers(hunter.acceptedAnswers ?? []),
                  fingerprintAnswers(other.acceptedAnswers),
                ],
              },
            ],
          },
        ]),
    );
    expect((await attach(hunter)).acceptedAnswers).toEqual(['hunter', 'صياد']);
  });

  it('expands a protected numeric abbreviation without enabling typo tolerance', async () => {
    process.env[ANSWER_ALIAS_EXPANSION_ENV] = 'marhala';
    const fifa: MarhalaRuntimeQuestion = {
      ...YUJI,
      contentItemId: 'fifa',
      acceptedAnswers: ['FIFA 23'],
    };
    const { attach } = providerWith(
      () => Promise.resolve([self(fifa)]),
      () =>
        Promise.resolve([
          { canonicalKey: 'fifa 23', forms: ['FIFA 23', 'فيفا ٢٣'] },
        ]),
    );
    const drawn = await attach(fifa);
    expect(isProtectedAnswer('FIFA 23')).toBe(true);
    expect(drawn.acceptedAnswers).toEqual(['FIFA 23', 'فيفا ٢٣']);
    expect(drawn.answerGuard).toBeUndefined();
    expect(
      matchAcceptedAnswer('فيفا 23', drawn.acceptedAnswers ?? [], { kind: 'exact' })
        .matched,
    ).toBe(true);
  });

  it('falls back to authored answers when alias reading times out', async () => {
    process.env[ANSWER_ALIAS_EXPANSION_ENV] = 'marhala';
    jest.useFakeTimers();
    const { attach } = providerWith(
      () => Promise.resolve([self(YUJI)]),
      () => new Promise(() => undefined),
    );
    const drawing = attach(YUJI);
    await jest.advanceTimersByTimeAsync(ANSWER_GUARD_BUILD_BUDGET_MS);
    expect(await drawing).toEqual(YUJI);
  });

  it('does not read aliases when only typo tolerance is enabled', async () => {
    switchOn();
    const { attach, aliasReader } = providerWith(() =>
      Promise.resolve([self(YUJI)]),
    );
    await attach(YUJI);
    expect(aliasReader.forWorld).not.toHaveBeenCalled();
  });

  it('attaches a current guard built from the World catalog', async () => {
    switchOn();
    const { attach, reader } = providerWith(() =>
      Promise.resolve([self(YUJI), GOKU, TOJI]),
    );
    const drawn = await attach(YUJI);
    expect(reader.readyMatchAnswers).toHaveBeenCalledWith('world-anime');
    expect(drawn.answerGuard).toMatchObject({
      policyId: C4_GUARDED_V1.id,
      answersFingerprint: fingerprintAnswers(YUJI.acceptedAnswers ?? []),
      blockedAnswers: ['توجي'],
    });
  });

  it('keeps a drawn question on its snapshot; the next draw sees new content', async () => {
    switchOn();
    let catalog: GuardCatalogEntry[] = [self(YUJI), GOKU];
    const { attach } = providerWith(() => Promise.resolve(catalog));

    const first = await attach(YUJI);
    expect(first.answerGuard!.blockedAnswers).toEqual([]);

    // Toji goes READY between two draws.
    catalog = [self(YUJI), GOKU, TOJI];
    const second = await attach(YUJI);

    // The open question is judged against what it was drawn with…
    expect(first.answerGuard!.blockedAnswers).toEqual([]);
    expect(first.answerGuard!.catalogFingerprint).not.toBe(
      second.answerGuard!.catalogFingerprint,
    );
    // …and the next one against the catalog as it stands now.
    expect(second.answerGuard!.blockedAnswers).toEqual(['توجي']);
    expect(
      matchAcceptedAnswer('توجي', second.acceptedAnswers ?? [], {
        kind: 'guarded-tolerant',
        config: C4_GUARDED_V1,
        guard: second.answerGuard!,
      }),
    ).toMatchObject({ matched: false, tolerance: 'guard-blocked' });
  });

  it('builds the next guard for edited answers, and drops a retired or moved item', async () => {
    switchOn();
    let catalog: GuardCatalogEntry[] = [self(YUJI), TOJI];
    const { attach } = providerWith(() => Promise.resolve(catalog));
    expect((await attach(YUJI)).answerGuard!.blockedAnswers).toContain('توجي');

    // Toji retired, or moved to another World: gone from this World's catalog.
    const edited = { ...YUJI, acceptedAnswers: ['يوجي إيتادوري'] };
    catalog = [self(edited)];
    const next = await attach(edited);
    expect(next.answerGuard).toMatchObject({
      answersFingerprint: fingerprintAnswers(edited.acceptedAnswers),
      blockedAnswers: [],
    });
  });

  it('opens the question exact-only when the World is beyond the read ceiling', async () => {
    switchOn();
    const { attach } = providerWith(() => Promise.resolve(undefined));
    expect((await attach(YUJI)).answerGuard).toBeUndefined();
  });

  it('opens the question exact-only when the read fails', async () => {
    switchOn();
    const { attach } = providerWith(() =>
      Promise.reject(new Error('connection reset')),
    );
    const drawn = await attach(YUJI);
    expect(drawn).toEqual(YUJI);
    expect(drawn.answerGuard).toBeUndefined();
  });

  it('never holds the draw past its budget for a read that does not answer', async () => {
    switchOn();
    jest.useFakeTimers();
    const { attach } = providerWith(() => new Promise(() => undefined));
    const drawing = attach(YUJI);
    await jest.advanceTimersByTimeAsync(ANSWER_GUARD_BUILD_BUDGET_MS);
    const drawn = await drawing;
    expect(drawn).toEqual(YUJI);
  });

  it('opens the question exact-only when its guard would be too large', async () => {
    switchOn();
    const crowd = Array.from(
      { length: C4_GUARDED_V1.maxGuardEntries + 1 },
      (_, i) => ({
        id: `sibling-${i}`,
        // Every one of them two edits or fewer from يوجي, and all different.
        acceptedAnswers: [
          `يو${String.fromCharCode(0x0628 + (i % 20))}${String.fromCharCode(0x0628 + Math.floor(i / 20))}`,
        ],
      }),
    );
    const { attach } = providerWith(() =>
      Promise.resolve([self(YUJI), ...crowd]),
    );
    expect((await attach(YUJI)).answerGuard).toBeUndefined();
  });
});

describe('MarhalaQuestionSourceProvider — Scope badge', () => {
  it('carries the Scope name on the drawn question', async () => {
    const args: unknown[] = new Array<unknown>(11).fill({});
    args[5] = {
      findById: () =>
        Promise.resolve({
          scopeId: 'scope-re',
          prompt: { ar: 'من هذا؟' },
          answerPayload: { acceptedAnswers: ['ليون'] },
        }),
    };
    args[10] = {
      findById: () => Promise.resolve({ _id: 'scope-re', name: 'ريزدنت إيفل' }),
    };
    const provider = new (
      MarhalaQuestionSourceProvider as unknown as new (
        ...a: unknown[]
      ) => MarhalaQuestionSourceProvider
    )(...args);
    const question = await (
      provider as unknown as {
        hydrate: (id: string, d: string) => Promise<MarhalaRuntimeQuestion>;
      }
    ).hydrate('q-1', 'easy');

    expect(question).toMatchObject({
      contentItemId: 'q-1',
      scopeId: 'scope-re',
      scopeName: 'ريزدنت إيفل',
    });
  });
});

describe('MarhalaQuestionSourceProvider — multiple-choice options', () => {
  const choiceItem = (id: string, correctIndex = 0, count = 4) => ({
    scopeId: 'scope-re',
    prompt: { ar: 'من هذا؟' },
    answerPayload: {
      mode: 'multiple_choice',
      options: ['a', 'b', 'c', 'd'].slice(0, count).map((optionId) => ({
        id: optionId,
        label: { ar: `خيار ${optionId}` },
      })),
      correctOptionId: ['a', 'b', 'c', 'd'][correctIndex],
    },
    _id: id,
  });

  const hydrateWith = (item: unknown) => {
    const args: unknown[] = new Array<unknown>(11).fill({});
    args[5] = { findById: () => Promise.resolve(item) };
    args[10] = { findById: () => Promise.resolve({ name: 'ريزدنت إيفل' }) };
    const provider = new (
      MarhalaQuestionSourceProvider as unknown as new (
        ...a: unknown[]
      ) => MarhalaQuestionSourceProvider
    )(...args);
    return (matchId: string, id = 'q-1') =>
      (
        provider as unknown as {
          hydrate: (
            id: string,
            d: string,
            matchId: string,
          ) => Promise<MarhalaRuntimeQuestion | undefined>;
        }
      ).hydrate(id, 'easy', matchId);
  };

  it('hydrates four options and the correct id from a multiple-choice item', async () => {
    const question = await hydrateWith(choiceItem('q-1', 2))('match-1');
    expect(question?.options).toHaveLength(4);
    expect(question?.options?.map((o) => o.id).sort()).toEqual([
      'o1',
      'o2',
      'o3',
      'o4',
    ]);
    // The correct id is the projected one, and it still names the authored
    // correct option.
    const correct = question?.options?.find(
      (o) => o.id === question?.correctOptionId,
    );
    expect(correct?.label).toEqual({ ar: 'خيار c' });
    expect(question?.acceptedAnswers).toBeUndefined();
  });

  it('projected ids carry no authored order', async () => {
    // Every item is authored with the correct option as 'a'. What reaches a
    // client is an id by shuffled position, so the correct id moves around and
    // no authored id survives.
    const correctIds = new Set<string>();
    for (const matchId of ['match-1', 'match-2', 'match-3']) {
      for (let n = 0; n < 10; n += 1) {
        const question = await hydrateWith(choiceItem(`q-${n}`, 0))(
          matchId,
          `q-${n}`,
        );
        const ids = question!.options!.map((o) => o.id);
        expect(ids).toEqual(['o1', 'o2', 'o3', 'o4']);
        expect(ids).toContain(question!.correctOptionId);
        expect(
          question!.options!.find((o) => o.id === question!.correctOptionId)
            ?.label,
        ).toEqual({ ar: 'خيار a' });
        correctIds.add(question!.correctOptionId!);
      }
    }
    expect(correctIds.size).toBeGreaterThanOrEqual(3);
  });

  it('projects the same ids for the same match and item, so a reconnect lines up', async () => {
    const hydrate = hydrateWith(choiceItem('q-1', 1));
    const first = await hydrate('match-1');
    const second = await hydrate('match-1');
    expect(second?.options).toEqual(first?.options);
    expect(second?.correctOptionId).toBe(first?.correctOptionId);
  });

  it('keeps the same order for the same match and item', async () => {
    const hydrate = hydrateWith(choiceItem('q-1'));
    const first = await hydrate('match-1');
    const second = await hydrate('match-1');
    expect(second?.options).toEqual(first?.options);
  });

  it('the correct option is not always first', async () => {
    const positions = new Set<number>();
    for (let n = 0; n < 20; n += 1) {
      const question = await hydrateWith(choiceItem(`q-${n}`))(
        'match-1',
        `q-${n}`,
      );
      positions.add(
        question!.options!.findIndex((o) => o.id === question!.correctOptionId),
      );
    }
    expect(positions.size).toBeGreaterThanOrEqual(3);
  });

  it('an item with three options is not playable', async () => {
    expect(
      await hydrateWith(choiceItem('q-1', 0, 3))('match-1'),
    ).toBeUndefined();
  });

  it('a match item still hydrates as before', async () => {
    const question = await hydrateWith({
      scopeId: 'scope-re',
      prompt: { ar: 'من هذا؟' },
      answerPayload: { mode: 'match', acceptedAnswers: ['ليون'] },
    })('match-1');
    expect(question?.acceptedAnswers).toEqual(['ليون']);
    expect(question?.options).toBeUndefined();
  });
});

/**
 * A replay serves only what the original showed (owner, 2026-12-21): the
 * next recorded question at the chosen difficulty, in the original order,
 * with no draw and no reservation. When none is left the race ends as it
 * does when the catalogue is empty.
 */
describe('MarhalaQuestionSourceProvider — in a replay', () => {
  const difficulties: Record<string, string> = {
    'q-easy-1': 'easy',
    'q-hard-1': 'hard',
    'q-easy-2': 'easy',
  };
  const providerFor = (recorded: string[]) => {
    const selector = { select: jest.fn() };
    const exposures = { reserve: jest.fn(), selectable: jest.fn() };
    const match = {
      id: 'match-replay',
      isReplay: true,
      currentChallenge: {
        challengeKey: 'marhala',
        occurrenceIndex: 0,
        slotKey: 'slot_1',
        runtimeId: 'runtime-1',
      },
      occurrences: [{ index: 0, worldId: 'world-1' }],
      selectedScopeIds: () => ['scope-1'],
      playedContentItemIds: () => [],
      unifiedBoard: () => [
        { occurrenceIndex: 0, slotKey: 'slot_1', challengeTypeId: 'type-m' },
      ],
      replayRecordFor: () => ({ presentedContentItemIds: [...recorded] }),
    };
    const provider = new (
      MarhalaQuestionSourceProvider as unknown as new (
        ...args: unknown[]
      ) => MarhalaQuestionSourceProvider
    )(
      {},
      { findActiveBySessionId: () => Promise.resolve(match) },
      { findById: () => Promise.resolve({ controllerActorId: 'account-1' }) },
      selector,
      exposures,
      {
        findById: (id: string) =>
          Promise.resolve({
            _id: id,
            scopeId: 'scope-1',
            status: 'ready',
            prompt: { ar: id },
            answerPayload: { mode: 'match', acceptedAnswers: [id] },
            mechanicPayload: { marhalaDifficulty: difficulties[id] },
          }),
      },
      {
        findByWorldAndSlot: () => Promise.resolve({ challengeTypeId: 'type-m' }),
      },
      { now: () => new Date('2026-12-21T00:00:00.000Z') },
      {},
      {},
      { findById: () => Promise.resolve({ name: 'نطاق' }) },
    );
    return { provider, selector, exposures };
  };
  const draw = (
    provider: MarhalaQuestionSourceProvider,
    difficulty: 'easy' | 'medium' | 'hard',
    played: string[],
  ) =>
    provider.draw({
      sessionId: 'session-1',
      runtimeId: 'runtime-1',
      difficulty,
      turnNumber: played.length + 1,
      playedContentItemIds: played,
    });

  it('serves the next recorded question at the chosen difficulty, in order', async () => {
    const { provider, selector, exposures } = providerFor([
      'q-easy-1',
      'q-hard-1',
      'q-easy-2',
    ]);

    const outcome = await draw(provider, 'easy', ['q-easy-1']);

    expect(outcome).toMatchObject({
      kind: 'question',
      question: { contentItemId: 'q-easy-2', difficulty: 'easy' },
    });
    expect(selector.select).not.toHaveBeenCalled();
    expect(exposures.reserve).not.toHaveBeenCalled();
    expect(exposures.selectable).not.toHaveBeenCalled();
  });

  it('offers only the difficulties the recording still holds', async () => {
    const { provider } = providerFor(['q-easy-1', 'q-hard-1']);

    expect(await draw(provider, 'medium', [])).toEqual({
      kind: 'unavailable',
      available: ['easy', 'hard'],
    });
    expect(
      await provider.availability({
        sessionId: 'session-1',
        playedContentItemIds: ['q-easy-1'],
      }),
    ).toEqual(['hard']);
  });

  it('ends the race once every recorded question has been played', async () => {
    const { provider, selector } = providerFor(['q-easy-1', 'q-hard-1']);

    expect(await draw(provider, 'easy', ['q-easy-1', 'q-hard-1'])).toEqual({
      kind: 'exhausted',
    });
    expect(selector.select).not.toHaveBeenCalled();
  });
});

describe('MarhalaQuestionSourceProvider — a Match without a TV', () => {
  const document = (id: string, difficulty: string, media?: string) => ({
    _id: id,
    mechanicPayload: { marhalaDifficulty: difficulty },
    ...(media ? { media: { type: media } } : {}),
  });

  const provided = (screens: 'tv' | 'phones') => {
    const select = jest.fn().mockResolvedValue([]);
    const args: unknown[] = new Array<unknown>(11).fill({});
    args[1] = {
      findActiveBySessionId: () =>
        Promise.resolve({
          id: 'match-1',
          screens,
          isReplay: false,
          currentChallenge: {
            challengeKey: 'marhala',
            occurrenceIndex: 0,
            slotKey: 'slot-3',
          },
          occurrences: [{ index: 0, worldId: 'games' }],
          selectedScopeIds: () => ['re'],
          playedContentItemIds: () => [],
        }),
    };
    args[2] = {
      findById: () => Promise.resolve({ controllerActorId: 'phone:1' }),
    };
    args[3] = { select };
    args[4] = {
      selectable: (_scope: unknown, ids: string[]) => Promise.resolve(ids),
    };
    args[5] = {
      listPlayableForOccurrence: () =>
        Promise.resolve([
          document('picture', 'easy', 'image'),
          document('sound', 'medium', 'audio'),
          document('clip', 'hard', 'video'),
        ]),
    };
    args[6] = {
      findByWorldAndSlot: () => Promise.resolve({ challengeTypeId: 'type' }),
    };
    args[7] = { now: () => new Date('2026-12-31T00:00:00.000Z') };
    const provider = new (
      MarhalaQuestionSourceProvider as unknown as new (
        ...a: unknown[]
      ) => MarhalaQuestionSourceProvider
    )(...args);
    return { provider, select };
  };

  it.each([
    ['tv', ['easy', 'medium', 'hard']],
    ['phones', ['easy']],
  ] as const)(
    'with %s screens, offers only levels it can ask: %j',
    async (screens, levels) => {
      const { provider } = provided(screens);
      await expect(
        provider.availability({ sessionId: 's', playedContentItemIds: [] }),
      ).resolves.toEqual(levels);
    },
  );

  it.each([
    ['tv', true],
    ['phones', false],
  ] as const)(
    'with %s screens, a sound question is drawn: %s',
    async (screens, drawn) => {
      const { provider, select } = provided(screens);
      await provider.draw({
        sessionId: 's',
        difficulty: 'easy',
        turnNumber: 1,
        playedContentItemIds: [],
      } as never);
      const [[{ requirements }]] = select.mock.calls as [
        [
          {
            requirements: { isPlayableItem: (item: unknown) => boolean };
          },
        ],
      ];
      const easy = (type: string) =>
        requirements.isPlayableItem({
          marhalaDifficulty: 'easy',
          media: { type },
        });
      expect(easy('image')).toBe(true);
      expect(easy('audio')).toBe(drawn);
    },
  );
});
