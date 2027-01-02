import { FactEvidenceRetriever } from '../domain/fact-verification.types';
import { FactEvidenceAssessorService } from './fact-evidence-assessor.service';
import { FactVerificationService } from './fact-verification.service';

describe('FactVerificationService', () => {
  const config = {
    get: (key: string) =>
      ({
        ENGINE_VERIFICATION_MAX_ATTEMPTS: '2',
        ENGINE_VERIFICATION_MAX_RESULTS: '5',
        ENGINE_VERIFICATION_MAX_CLAIMS: '8',
      })[key],
  } as never;
  const evidence = (
    relation: 'supports' | 'contradicts' | 'mentions',
    overrides: Record<string, unknown> = {},
  ) => ({
    sourceId: 'official:1',
    sourceName: 'Official source',
    url: 'https://example.test/source',
    excerpt: 'The retrieved source text.',
    retrievedAt: '2026-10-15T00:00:00.000Z',
    relation,
    ...overrides,
  });
  const service = (retrieve: FactEvidenceRetriever['retrieve']) =>
    new FactVerificationService(config, { retrieve });

  it.each([
    ['supports', 'SUPPORTED'],
    ['contradicts', 'CONTRADICTED'],
    ['mentions', 'UNSUPPORTED'],
  ] as const)('maps retrieved %s evidence to %s', async (relation, state) => {
    const result = await service(async () => [evidence(relation)]).verify([
      'answer-critical claim',
    ]);
    expect(result.state).toBe(state);
    expect(result.claims[0].evidence[0].url).toBe(
      'https://example.test/source',
    );
  });

  it('returns UNRESOLVED after bounded retrieval failures', async () => {
    const retrieve = jest.fn(async () => {
      throw new Error('network unavailable');
    });
    const result = await service(retrieve).verify(['claim']);
    expect(result.state).toBe('UNRESOLVED');
    expect(result.claims[0].attempts).toBe(2);
    expect(retrieve).toHaveBeenCalledTimes(2);
    // What the search said is kept, so a rate limit is told from a missing key.
    expect(result.claims[0]).toMatchObject({
      reason: 'RETRIEVAL_FAILED',
      failure: 'network unavailable',
    });
  });

  it('rejects fabricated or malformed citations instead of trusting them', async () => {
    const result = await service(async () => [
      evidence('supports', { sourceId: '', url: 'not-a-retrieved-url' }),
    ]).verify(['claim with https://invented.example citation']);
    expect(result.state).toBe('UNSUPPORTED');
    expect(result.claims[0].evidence).toEqual([]);
  });

  it('fails closed when no retrieval adapter is bound', async () => {
    const result = await new FactVerificationService(config).verify(['claim']);
    expect(result.state).toBe('UNRESOLVED');
    expect(result.automaticAdvance).toBe(false);
  });

  // Staging job 6b12f977a5c86bd1e5052ac3: three wrong claims about which game
  // and which kind went to review, because nothing read what was retrieved.
  describe('with an assessor reading the sources', () => {
    const assessorWith = (
      relate: (url: string) => 'supports' | 'contradicts' | 'mentions',
    ) => ({
      isAvailable: () => true,
      assess: jest.fn(async (input: { evidence: Array<{ url: string }> }) =>
        input.evidence.map((row) => ({ ...row, relation: relate(row.url) })),
      ),
    });
    const CLAIM =
      'Stealth Chopper is a killstreak helicopter in Call of Duty: Modern Warfare 2.';

    it('contradicts a claim the second search disproves, after a first search that only mentions it', async () => {
      const retrieve = jest.fn(async ({ attempt }: { attempt: number }) =>
        attempt === 1
          ? [
              evidence('mentions', {
                url: 'https://example.test/mw2-killstreaks',
              }),
            ]
          : [
              // Seen already: not read again.
              evidence('mentions', {
                url: 'https://example.test/mw2-killstreaks',
              }),
              evidence('mentions', {
                url: 'https://wiki.test/Stealth_Chopper',
              }),
            ],
      );
      const assessor = assessorWith((url) =>
        url.includes('wiki.test') ? 'contradicts' : 'mentions',
      );
      const result = await new FactVerificationService(
        config,
        { retrieve },
        assessor as never,
      ).verify([CLAIM], { jobId: 'job-1', candidateId: 'cand-1' });
      expect(result.state).toBe('CONTRADICTED');
      expect(result.claims[0].attempts).toBe(2);
      expect(result.claims[0].evidence.map((row) => row.url)).toEqual([
        'https://example.test/mw2-killstreaks',
        'https://wiki.test/Stealth_Chopper',
      ]);
      expect(assessor.assess).toHaveBeenNthCalledWith(
        2,
        expect.objectContaining({
          jobId: 'job-1',
          reservationKey: 'cand-1:0:2',
          claim: CLAIM,
          evidence: [
            expect.objectContaining({
              url: 'https://wiki.test/Stealth_Chopper',
            }),
          ],
        }),
      );
    });

    it('holds a claim the sources disagree on for a person, never SUPPORTED', async () => {
      const assessor = assessorWith((url) =>
        url.includes('cold-war') ? 'contradicts' : 'supports',
      );
      const result = await new FactVerificationService(
        config,
        {
          retrieve: async () => [
            evidence('mentions', { url: 'https://wiki.test/Stoner_63' }),
            evidence('mentions', { url: 'https://guide.test/cold-war/stoner' }),
          ],
        },
        assessor as never,
      ).verify(
        ['The Stoner 63 is a light machine gun in Call of Duty: Black Ops.'],
        {
          jobId: 'job-1',
          candidateId: 'cand-2',
        },
      );
      expect(result.state).toBe('UNRESOLVED');
      expect(result.claims[0].reason).toBe('RETRIEVED_EVIDENCE_CONFLICTS');
      expect(result.automaticAdvance).toBe(false);
    });

    it('does not pay to read without a candidate to charge it to', async () => {
      const assessor = assessorWith(() => 'supports');
      const result = await new FactVerificationService(
        config,
        { retrieve: async () => [evidence('mentions')] },
        assessor as never,
      ).verify([CLAIM]);
      expect(assessor.assess).not.toHaveBeenCalled();
      expect(result.state).toBe('UNSUPPORTED');
    });
  });

  // The real questions of the kashkool trial of 2026-12-29.
  describe('a check that goes on after a restart', () => {
    const parts = () => {
      const retrieve = jest.fn(async () => [evidence('mentions')]);
      const generateText = jest.fn(async () => ({
        text: JSON.stringify({ sources: [] }),
        usage: {},
      }));
      const budget = {
        reserve: jest.fn(async () => ({ reservedMicros: 1 })),
        settle: jest.fn(async () => null),
      };
      const assessor = new FactEvidenceAssessorService(
        budget as never,
        { get: () => 'model' } as never,
        { generateText } as never,
      );
      const service = new FactVerificationService(
        config,
        { retrieve } as never,
        assessor,
      );
      return { service, retrieve, generateText, budget };
    };
    const base = { jobId: 'job-1', candidateId: 'cand-1' };

    it('neither searches nor pays again for a claim it had checked', async () => {
      const { service, retrieve } = parts();
      const first = {
        claim: 'first',
        state: 'SUPPORTED' as const,
        evidence: [],
        attempts: 1,
        reason: 'known',
      };
      const told: string[][] = [];
      const result = await service.verify(['first', 'second'], {
        ...base,
        checked: [first],
        onChecked: async (results) => {
          told.push(results.map((row) => row.claim));
        },
      });
      expect(result.claims.map((row) => row.claim)).toEqual([
        'first',
        'second',
      ]);
      expect(result.claims[0]).toBe(first);
      for (const [asked] of retrieve.mock.calls as unknown as Array<
        [{ claim: string }]
      >)
        expect(asked.claim).toBe('second');
      expect(told).toEqual([['first', 'second']]);
    });

    it('never sends a paid read twice, and reads the next search', async () => {
      const { service, retrieve, generateText, budget } = parts();
      let page = 0;
      retrieve.mockImplementation(async () => [
        { ...evidence('mentions'), url: `https://source.test/${++page}` },
      ]);
      await service.verify(['claim'], {
        ...base,
        startedReads: new Set(['job-1:fact-assessment:cand-1:0:1']),
      });
      expect(generateText).toHaveBeenCalledTimes(1);
      expect(budget.reserve).toHaveBeenCalledWith(
        expect.objectContaining({
          reservationId: 'job-1:fact-assessment:cand-1:0:2',
        }),
      );
    });

    it('ends when a result cannot be stored', async () => {
      const { service, retrieve } = parts();
      await expect(
        service.verify(['first', 'second'], {
          ...base,
          onChecked: async () => {
            throw new Error('lease lost');
          },
        }),
      ).rejects.toThrow('lease lost');
      for (const [asked] of retrieve.mock.calls as unknown as Array<
        [{ claim: string }]
      >)
        expect(asked.claim).toBe('first');
    });
  });

  describe('what the answer rests on', () => {
    const run = async (input: {
      question: {
        prompt: string;
        answers: string[];
        options?: string[];
        everyClaimShown?: boolean;
      };
      claims: string[];
      /** Per search: the sources found and what the reader says of them. */
      searches: Array<Array<Record<string, unknown>>>;
    }) => {
      const retrieve = jest.fn(async ({ attempt }: { attempt: number }) =>
        (input.searches[attempt - 1] ?? []).map((row, index) =>
          evidence('mentions', {
            url: `https://source.test/${attempt}/${index}`,
            retrievedAt: '2026-12-29T00:00:00.000Z',
            reads: row,
          }),
        ),
      );
      const assessor = {
        isAvailable: () => true,
        assess: jest.fn(async (given: { evidence: Array<{ reads: object }> }) =>
          given.evidence.map((row) => ({ ...row, ...row.reads })),
        ),
      };
      const result = await new FactVerificationService(
        config,
        { retrieve } as never,
        assessor as never,
      ).verify(input.claims, {
        jobId: 'job-1',
        candidateId: 'cand-1',
        question: input.question,
      });
      return { result, retrieve, assessor };
    };
    const whatsapp = {
      question: {
        prompt: 'كم أقصى مدة لمقطع حالة واتساب بالثواني؟',
        answers: ['30'],
      },
      claims: ['WhatsApp Status videos can be up to 30 seconds long.'],
    };
    const old = {
      relation: 'supports',
      claimChanges: true,
      publishedAt: '2023-05-01',
    };

    it('does not support WhatsApp’s 30 seconds on old pages, and searches again without the number', async () => {
      const { result, retrieve } = await run({
        ...whatsapp,
        searches: [[old, { ...old, publishedAt: undefined }], []],
      });
      expect(result.state).toBe('UNRESOLVED');
      expect(result.claims[0].reason).toBe(
        'CHANGING_VALUE_WITHOUT_CURRENT_SOURCE',
      );
      expect(retrieve).toHaveBeenCalledTimes(2);
      expect(retrieve.mock.calls[1][0]).toMatchObject({ current: true });
    });

    it('never ends SUPPORTED when the help page says 90', async () => {
      const { result } = await run({
        ...whatsapp,
        searches: [
          [old],
          [{ relation: 'contradicts', claimChanges: true, official: true }],
        ],
      });
      expect(result.state).toBe('UNRESOLVED');
      expect(result.claims[0].reason).toBe('RETRIEVED_EVIDENCE_CONFLICTS');
    });

    it.each([
      ['the official page', { official: true }],
      ['a page of this year', { publishedAt: '2026-08-01' }],
    ])('supports a changing value on %s, in one search', async (_n, over) => {
      const { result, retrieve } = await run({
        ...whatsapp,
        searches: [[{ relation: 'supports', claimChanges: true, ...over }]],
      });
      expect(result.state).toBe('SUPPORTED');
      expect(retrieve).toHaveBeenCalledTimes(1);
    });

    it('does not block a right value because old pages give the former one', async () => {
      const { result } = await run({
        ...whatsapp,
        searches: [[{ ...old, relation: 'contradicts' }]],
      });
      expect(result.state).toBe('UNRESOLVED');
    });

    it('does not block the MSN picture for the year the program closed', async () => {
      const { result, assessor } = await run({
        question: { prompt: 'وش هالبرنامج؟', answers: ['ماسنجر'] },
        claims: ['MSN Messenger was discontinued in 2014.'],
        searches: [[{ relation: 'contradicts', claimIsSide: true }]],
      });
      expect(assessor.assess).toHaveBeenCalledWith(
        expect.objectContaining({
          question: { prompt: 'وش هالبرنامج؟', answers: ['ماسنجر'] },
        }),
      );
      expect(result.claims[0]).toMatchObject({
        state: 'CONTRADICTED',
        critical: false,
      });
      // Nothing proved the answer either.
      expect(result.state).toBe('UNRESOLVED');
      expect(result.automaticAdvance).toBe(false);
    });

    it('still blocks the glove for the wrong year in its prompt, whatever the reader calls it', async () => {
      const { result } = await run({
        question: {
          prompt: 'بكم انباع قفاز مايكل جاكسون المرصّع بمزاد ٢٠١٠؟',
          answers: ['350'],
        },
        claims: ["Michael Jackson's glove was sold at auction in 2010."],
        searches: [[{ relation: 'contradicts', claimIsSide: true }]],
      });
      expect(result.state).toBe('CONTRADICTED');
    });

    it('never calls a value a side detail when the game shows every value', async () => {
      const { result } = await run({
        question: {
          prompt: 'خمّن المخفي',
          answers: ['اللاما'],
          everyClaimShown: true,
        },
        claims: ['وزن اللاما النموذجي حوالي 150 كجم'],
        searches: [[{ relation: 'contradicts', claimIsSide: true }]],
      });
      expect(result.claims[0]).toMatchObject({ state: 'CONTRADICTED' });
      expect(result.claims[0].critical).not.toBe(false);
      expect(result.state).toBe('CONTRADICTED');
    });

    it('still blocks when one of two reads did not call it a side detail', async () => {
      const { result } = await run({
        question: { prompt: 'وش هالبرنامج؟', answers: ['ماسنجر'] },
        claims: ['MSN Messenger was discontinued in 2014.'],
        searches: [
          [{ relation: 'mentions', claimIsSide: true }],
          [{ relation: 'contradicts' }],
        ],
      });
      expect(result.state).toBe('CONTRADICTED');
    });

    it('leaves «which one did they never sell» open until every other option has its claim', async () => {
      const question = {
        prompt: 'وش اللي ما باعته هارلي ديفيدسون؟',
        answers: ['طائرة شراعية'],
        options: ['عطر رجالي', 'دراجة هوائية', 'طائرة شراعية', 'ملابس أطفال'],
      };
      const supported = [[{ relation: 'supports', claimIsSide: true }]];
      const real = [
        'Harley-Davidson sold a cologne.',
        'Harley-Davidson sold bicycles.',
        'Harley-Davidson sells kids clothing.',
      ];
      const never = 'Harley-Davidson never sold a glider.';
      const short = await run({
        question,
        claims: [never],
        searches: supported,
      });
      expect(short.result.state).toBe('UNRESOLVED');
      expect(short.result.claims.at(-1)?.reason).toBe('OPTIONS_WITHOUT_CLAIMS');
      const full = await run({
        question,
        claims: [...real, never],
        searches: supported,
      });
      expect(full.result.state).toBe('SUPPORTED');
      const unproven = await run({
        question,
        claims: [...real, never],
        searches: [[{ relation: 'mentions', claimIsSide: true }]],
      });
      expect(unproven.result.state).toBe('UNSUPPORTED');
    });
  });

  // «وش اللي ما باعته لامبورغيني؟» was blocked by one Instagram post.
  describe('a post on a social site', () => {
    const post = (relation: 'supports' | 'contradicts') =>
      evidence(relation, {
        url: 'https://www.instagram.com/p/luxury-aircraft/',
        official: true,
      });
    const claim = 'Lamborghini never sold passenger airliners.';

    it.each(['supports', 'contradicts'] as const)(
      '%s: decides nothing alone, and says so',
      async (relation) => {
        const retrieve = jest.fn(async () => [post(relation)]);
        const result = await service(retrieve).verify([claim]);
        expect(result.state).toBe('UNRESOLVED');
        expect(result.claims[0]).toMatchObject({
          reason: 'ONLY_SOCIAL_SOURCES',
          evidence: [expect.objectContaining({ relation })],
        });
        expect(retrieve).toHaveBeenCalledTimes(2);
      },
    );

    it('leaves the verdict to a real source beside it', async () => {
      const both = (relation: 'supports' | 'contradicts') =>
        service(async () => [post('contradicts'), evidence(relation)]).verify([
          claim,
        ]);
      expect((await both('supports')).state).toBe('SUPPORTED');
      expect((await both('contradicts')).state).toBe('CONTRADICTED');
    });
  });

  it('pays for no search of a claim its writer doubted', async () => {
    const retrieve = jest.fn(async () => [evidence('supports')]);
    const result = await service(retrieve).verify([
      'Crocs has produced soccer-style cleats?? unverified',
    ]);
    expect(result.state).toBe('UNRESOLVED');
    expect(result.claims[0].reason).toBe('WRITER_DOUBTS_CLAIM');
    expect(retrieve).not.toHaveBeenCalled();
  });

  it('does not treat an omitted answer-critical claim as verified', async () => {
    const result = await service(async () => [evidence('supports')]).verify([]);
    expect(result.state).toBe('UNRESOLVED');
    expect(result.automaticAdvance).toBe(false);
  });
});
