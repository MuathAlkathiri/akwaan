import { TOY_STORY } from '../domain/laqatha-film.fixture';
import { filmEntityId } from '../domain/laqatha-films';
import { ContentEngineOrchestratorService } from './content-engine-orchestrator.service';
import { CandidateParseError } from './candidate-generator.service';
import { GenerationPlannerService } from './generation-planner.service';
import { EffectiveRuleSet, RuleConflict } from '../domain/effective-rules';

const completeInventory = {
  createSession: () => undefined,
  loadHistoricalScope: async () => ({ status: 'COMPLETE' }),
};

/**
 * The guard that protects spend.
 *
 * Preflight and submit also check, but a job queued before a profile changed
 * would otherwise reach the provider under a configuration nobody validated.
 * These assert that a conflicting context stops before generation — so no
 * paid call is made — and that a retry re-enters the same guard.
 */
const conflict = (): RuleConflict => ({
  code: 'RULE_BOUND_WIDENED',
  ruleId: 'm.range',
  layer: 'scope',
  source: 'SCOPE.md',
  attempted: { min: 1, max: 9 },
  parent: { min: 2, max: 4 },
  parentLayer: 'mechanic',
  parentSource: 'SKILL.md',
  policy: 'bounded',
  message: 'widens it',
});

const ruleSet = (conflicts: RuleConflict[]): EffectiveRuleSet => ({
  version: 1,
  rules: [],
  resolved: [],
  conflicts,
  digest: 'd'.repeat(64),
  structuredSources: [],
});

const context = (conflicts: RuleConflict[]) => ({
  mechanicKey: 'read-your-opponent',
  worldKey: 'w',
  scopeKey: 's',
  global: '',
  mechanic: '',
  world: '',
  scope: '',
  knowledge: '',
  exemplars: '',
  historicalExemplars: '',
  exemplarDiagnostics: [],
  contextHash: 'c'.repeat(64),
  sources: {},
  effectiveRules: ruleSet(conflicts),
});

const job = {
  jobId: 'job-1',
  leaseEpoch: 1,
  attempts: 1,
  mechanicKey: 'read-your-opponent',
  worldKey: 'w',
  scopeKey: 's',
  targetCount: 3,
};

const build = (conflicts: RuleConflict[]) => {
  const generate = jest.fn();
  const awaitReview = jest.fn(async () => undefined);
  const checkpoint = jest.fn(async () => undefined);
  const releaseForRetry = jest.fn(async () => undefined);
  const service = new ContentEngineOrchestratorService(
    {
      find: () => ({
        sort: () => ({ lean: () => ({ exec: async () => [] }) }),
      }),
    } as never,
    {
      checkpoint,
      awaitReview,
      releaseForRetry,
      isCancellationRequested: async () => false,
      holdsLease: async () => true,
    } as never,
    {
      hasLedgerEntry: async () => false,
      reservationIds: async () => [],
    } as never,
    { resolve: () => context(conflicts) } as never,
    { generate } as never,
    { ...completeInventory, beginBatch: jest.fn(), seedBatch: jest.fn(), screen: jest.fn() } as never,
    { verify: jest.fn() } as never,
    { evaluate: jest.fn() } as never,
    { judge: jest.fn() } as never,
  );
  return { service, generate, awaitReview, checkpoint, releaseForRetry };
};

describe('rule-conflict guard before any paid call', () => {
  it('preserves ambiguous provider reconciliation when inventory is unavailable', async () => {
    const { service, generate, awaitReview, checkpoint } = build([]);
    (service as any).budget = { hasLedgerEntry: async () => true };
    (service as any).screen = {
      createSession: () => ({}),
      loadHistoricalScope: async () => ({ status: 'UNAVAILABLE' }),
    };
    await service.run(job as never);
    expect(generate).not.toHaveBeenCalled();
    expect(checkpoint).not.toHaveBeenCalled();
    expect(awaitReview).toHaveBeenCalledWith(
      expect.objectContaining({
        reason: 'GENERATION_OUTCOME_REQUIRES_RECONCILIATION',
        stage: 'provider_outcome_ambiguous',
      }),
    );
  });
  it('stops a resumed job with existing candidates before provider or judge when inventory is incomplete', async () => {
    const { service, generate, awaitReview } = build([]);
    const judge = jest.fn();
    (service as any).candidates = {
      find: () => ({
        sort: () => ({
          lean: () => ({ exec: async () => [{ status: 'screened_pass' }] }),
        }),
      }),
    };
    (service as any).screen = {
      createSession: () => ({}),
      loadHistoricalScope: async () => ({ status: 'PARTIAL' }),
    };
    (service as any).quality = { judge };
    await service.run(job as never);
    expect(generate).not.toHaveBeenCalled();
    expect(judge).not.toHaveBeenCalled();
    expect(awaitReview).toHaveBeenCalledWith(
      expect.objectContaining({ reason: 'HISTORICAL_INVENTORY_INCOMPLETE' }),
    );
  });
  it('never reaches generation when the configuration conflicts', async () => {
    const { service, generate } = build([conflict()]);
    await service.run(job as never);
    expect(generate).not.toHaveBeenCalled();
  });

  it('stops before the first checkpoint, so nothing is recorded as resolved', async () => {
    const { service, checkpoint } = build([conflict()]);
    await service.run(job as never);
    expect(checkpoint).not.toHaveBeenCalled();
  });

  it('waits for a human rather than retrying a configuration error', async () => {
    const { service, awaitReview, releaseForRetry } = build([conflict()]);
    await service.run(job as never);
    expect(releaseForRetry).not.toHaveBeenCalled();
    expect(awaitReview).toHaveBeenCalledWith(
      expect.objectContaining({
        jobId: 'job-1',
        reason: expect.stringContaining('RULE_BOUND_WIDENED'),
      }),
    );
  });

  it('re-enters the guard on every attempt — a retry cannot bypass it', async () => {
    const { service, generate, awaitReview } = build([conflict()]);
    await service.run(job as never);
    await service.run({ ...job, attempts: 2 } as never);
    await service.run({ ...job, attempts: 3 } as never);
    expect(generate).not.toHaveBeenCalled();
    expect(awaitReview).toHaveBeenCalledTimes(3);
  });

  it('proceeds to generation when the configuration is clean', async () => {
    const { service, generate, checkpoint } = build([]);
    await service.run(job as never);
    expect(checkpoint).toHaveBeenCalled();
    expect(generate).toHaveBeenCalled();
  });
});

describe('generator capability guard when preflight is bypassed', () => {
  it('fails the job without retrying an unsupported mechanic', async () => {
    const fail = jest.fn(async () => undefined);
    const releaseForRetry = jest.fn(async () => undefined);
    const generate = jest.fn(async () => {
      throw new CandidateParseError(
        'MECHANIC_NOT_GENERATABLE',
        'no authored answer mode for mechanic "moving-xo"',
      );
    });
    const service = new ContentEngineOrchestratorService(
      {
        find: () => ({
          sort: () => ({
            lean: () => ({
              exec: async () => [],
            }),
          }),
        }),
      } as never,
      {
        checkpoint: jest.fn(async () => undefined),
        awaitReview: jest.fn(async () => undefined),
        releaseForRetry,
        fail,
        isCancellationRequested: async () => false,
        holdsLease: async () => true,
      } as never,
      {
        hasLedgerEntry: async () => false,
        reservationIds: async () => [],
      } as never,
      {
        resolve: () => context([]),
      } as never,
      { generate } as never,
      {
        ...completeInventory,
        beginBatch: jest.fn(), seedBatch: jest.fn(),
        screen: jest.fn(),
      } as never,
      { verify: jest.fn() } as never,
      { evaluate: jest.fn() } as never,
      { judge: jest.fn() } as never,
    );

    await service.run(job as never);

    expect(generate).toHaveBeenCalled();
    expect(fail).toHaveBeenCalledWith(
      'job-1',
      1,
      expect.stringContaining('MECHANIC_NOT_GENERATABLE'),
    );
    expect(releaseForRetry).not.toHaveBeenCalled();
  });
});

describe('exemplar corpus wiring', () => {
  it('screens historical exemplars while generation context remains filtered', async () => {
    const beginBatch = jest.fn();
    const screen = jest.fn(() => ({ passed: true, findings: [] }));
    const context = {
      mechanicKey: 'closest',
      worldKey: 'puzzles',
      scopeKey: 'numbers-estimation',
      global: '',
      mechanic: 'MECHANIC-PROFILE',
      world: '',
      scope: '',
      knowledge: '',
      exemplars: 'APPROVED-ONLY',
      historicalExemplars: 'WITHHELD-HISTORICAL-CORPUS',
      exemplarDiagnostics: [],
      contextHash: 'c'.repeat(64),
      sources: {},
      effectiveRules: ruleSet([]),
    };
    const rows = [
      {
        _id: 'candidate-1',
        jobId: 'job-1',
        status: 'generated',
        draft: {},
        authoring: {},
      },
    ];
    const find = jest.fn(() => ({
      sort: () => ({ lean: () => ({ exec: async () => rows }) }),
    }));
    const updateOne = jest.fn(() => ({
      exec: async () => ({ matchedCount: 1 }),
    }));
    const awaitReview = jest.fn(async () => undefined);
    const service = new ContentEngineOrchestratorService(
      { find, updateOne } as never,
      {
        checkpoint: jest.fn(async () => undefined),
        awaitReview,
        releaseForRetry: jest.fn(async () => undefined),
        isCancellationRequested: async () => false,
        holdsLease: async () => true,
      } as never,
      {
        hasLedgerEntry: async () => false,
        reservationIds: async () => [],
      } as never,
      { resolve: () => context } as never,
      { generate: jest.fn() } as never,
      { ...completeInventory, beginBatch, seedBatch: jest.fn(), screen } as never,
      { verify: jest.fn() } as never,
      { evaluate: jest.fn(() => ({ preDraft: { blockers: [] } })) } as never,
      { judge: jest.fn() } as never,
    );

    await service.run({ ...job, targetCount: 1 } as never);

    expect(beginBatch).toHaveBeenCalledWith(
      'WITHHELD-HISTORICAL-CORPUS',
      'MECHANIC-PROFILE',
    );
    expect(screen).toHaveBeenCalled();
    expect(awaitReview).toHaveBeenCalled();
  });
});

describe('legacy job provenance guard and exact-job execution', () => {
  it('fails closed before checkpoint or generation when a persisted job has incomplete generationSpec', async () => {
    const { service, generate, awaitReview, checkpoint } = build([]);
    await service.run({
      ...job,
      generationSpec: {
        specVersion: 'generation-spec-v1',
        mechanicKey: 'read-your-opponent',
        // Missing required fields (provider, generationModel, contextHash, etc.)
      },
    } as never);

    expect(checkpoint).not.toHaveBeenCalled();
    expect(generate).not.toHaveBeenCalled();
    expect(awaitReview).toHaveBeenCalledWith(
      expect.objectContaining({
        jobId: 'job-1',
        reason: expect.stringContaining('JOB_PROVENANCE_INSUFFICIENT'),
      }),
    );
  });

  it('runJob leases only the exact requested jobId via jobs.leaseById', async () => {
    const leaseById = jest.fn(async () => null);
    const leaseNext = jest.fn(async () => null);
    const service = new ContentEngineOrchestratorService(
      {} as never,
      { leaseById, leaseNext } as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
    );

    const res = await service.runJob('job-exact-1', 'admin:admin-1', {
      actorId: 'admin-1',
      actorEmail: 'admin1@akwaan.test',
    });

    expect(res).toBeNull();
    expect(leaseById).toHaveBeenCalledWith({
      jobId: 'job-exact-1',
      owner: 'admin:admin-1',
      executedBy: 'admin-1',
      executedByEmail: 'admin1@akwaan.test',
    });
    expect(leaseNext).not.toHaveBeenCalled();
  });

  const completeSpec = (overrides: Record<string, unknown> = {}) => ({
    specVersion: 'generation-spec-v1',
    worldKey: 'w',
    scopeKey: 's',
    mechanicKey: 'read-your-opponent',
    answerMode: 'multiple_choice',
    targetCount: 3,
    difficulty: 'mixed',
    ryoDifficultyTargets: { easy: 25, medium: 50, relativelyDifficult: 25 },
    batchGuidance: null,
    promptVersion: 'mc-v4',
    provider: 'pinned-provider',
    generationModel: 'pinned-gen-model',
    qualityModel: 'pinned-quality-model',
    temperature: 0.8,
    omitTemperature: false,
    reasoningEffort: null,
    outputTokensPerCandidate: 800,
    maxOutputTokens: 2400,
    contextHash: 'c'.repeat(64),
    ruleSetDigest: 'd'.repeat(64),
    ...overrides,
  });

  it('fails closed before generation when generationSpec.promptVersion has drifted from active generator', async () => {
    const { service, generate, awaitReview, checkpoint } = build([]);
    await service.run({
      ...job,
      generationSpec: completeSpec({ promptVersion: 'mc-v1' }),
    } as never);

    expect(checkpoint).not.toHaveBeenCalled();
    expect(generate).not.toHaveBeenCalled();
    expect(awaitReview).toHaveBeenCalledWith(
      expect.objectContaining({
        jobId: 'job-1',
        reason: expect.stringContaining('JOB_PROVENANCE_DRIFT'),
      }),
    );
  });

  it('fails closed before generation when authoring contextHash has drifted since job submission', async () => {
    const { service, generate, awaitReview, checkpoint } = build([]);
    await service.run({
      ...job,
      generationSpec: completeSpec({ contextHash: 'e'.repeat(64) }),
    } as never);

    expect(checkpoint).not.toHaveBeenCalled();
    expect(generate).not.toHaveBeenCalled();
    expect(awaitReview).toHaveBeenCalledWith(
      expect.objectContaining({
        jobId: 'job-1',
        reason: expect.stringContaining('JOB_CONTEXT_DRIFT'),
      }),
    );
  });

  it('fails closed before generation when effective ruleset digest has drifted since job submission', async () => {
    const { service, generate, awaitReview, checkpoint } = build([]);
    await service.run({
      ...job,
      generationSpec: completeSpec({ ruleSetDigest: 'f'.repeat(64) }),
    } as never);

    expect(checkpoint).not.toHaveBeenCalled();
    expect(generate).not.toHaveBeenCalled();
    expect(awaitReview).toHaveBeenCalledWith(
      expect.objectContaining({
        jobId: 'job-1',
        reason: expect.stringContaining('JOB_RULESET_DRIFT'),
      }),
    );
  });

  describe('an automatic batch', () => {
    const automaticJob = (over: object = {}) =>
      ({
        ...job,
        generationSpec: completeSpec({ automatic: { leaveOutFamilyKeys: [] } }),
        ...over,
      }) as never;
    const manualJob = { ...job, generationSpec: completeSpec() } as never;
    const approved = {
      stageCheckpoints: {
        pending: {
          approvedPlan: new GenerationPlannerService().plan({
            worldKey: job.worldKey,
            scopeKey: job.scopeKey,
            mechanicKey: job.mechanicKey,
            count: job.targetCount,
          }),
        },
      },
    };
    const history = (session: object) => ({
      beginBatch: jest.fn(),
      seedBatch: jest.fn(),
      createSession: () => session,
      loadHistoricalScope: async () => ({ status: 'COMPLETE' }),
    });
    const unreadable = history({
      get historicalRecords(): never {
        throw new Error('unreadable');
      },
    });

    it('ends without its approved plan instead of planning again', async () => {
      const { service, generate, awaitReview } = build([]);
      const planWithResolvedContext = jest.fn();
      Object.assign(service, { planner: { planWithResolvedContext } });
      await service.run(automaticJob());
      expect(planWithResolvedContext).not.toHaveBeenCalled();
      expect(generate).not.toHaveBeenCalled();
      expect(awaitReview).toHaveBeenCalledWith(
        expect.objectContaining({
          reason: expect.stringMatching(
            /^PLANNER_FAILURE: automatic batch without its approved plan/,
          ),
        }),
      );
    });

    it('ends when what the Scope already asked cannot be read', async () => {
      const { service, generate, awaitReview } = build([]);
      Object.assign(service, { screen: unreadable });
      await service.run(automaticJob(approved));
      expect(generate).not.toHaveBeenCalled();
      expect(awaitReview).toHaveBeenCalledWith(
        expect.objectContaining({ reason: 'HISTORICAL_INVENTORY_INCOMPLETE' }),
      );
    });

    it('leaves the unreadable library a lost hint for a manual batch', async () => {
      const { service, generate } = build([]);
      Object.assign(service, { screen: unreadable });
      await service.run(manualJob);
      expect(generate).toHaveBeenCalledWith(
        expect.objectContaining({ existingEntityIds: [] }),
      );
    });

    it('gets back the questions a service outage dropped', async () => {
      const records = [
        {
          draft: { metadata: { entityId: 'lost' } },
          mechanicKeys: [job.mechanicKey],
          serviceDropped: true,
        },
        {
          draft: { metadata: { entityId: 'made' } },
          mechanicKeys: [job.mechanicKey],
        },
      ];
      const { service, generate } = build([]);
      Object.assign(service, {
        screen: history({ historicalRecords: records }),
      });
      await service.run(automaticJob(approved));
      await service.run(manualJob);
      expect(
        generate.mock.calls.map(([input]) => input.existingEntityIds),
      ).toEqual([['made'], ['lost', 'made']]);
    });
  });

  it('propagates pinned generationSpec to both CandidateGeneratorService and QualityJudgeService', async () => {
    const spec = completeSpec();
    const candidateRow = {
      _id: 'cand-doc-1',
      jobId: 'job-1',
      candidateId: 'cand-1',
      status: 'screened_pass',
      draft: { prompt: { ar: 'سؤال؟' } },
      factualClaims: ['claim'],
      factVerification: { state: 'SUPPORTED', claims: [] },
      compatibilityEvaluation: { preDraft: { blockers: [] } },
      qualityEvaluation: null,
    };
    let generated = false;
    const find = jest.fn(() => ({
      sort: () => ({
        lean: () => ({
          exec: async () => (generated ? [candidateRow] : []),
        }),
      }),
    }));
    const updateOne = jest.fn(() => ({
      exec: async () => ({ matchedCount: 1 }),
    }));
    const generate = jest.fn(async () => {
      generated = true;
      return [];
    });
    const judge = jest.fn(async () => ({
      scores: {},
      reasons: {},
      difficulty: 'medium',
      recommendation: 'PASS',
      rejectionFeedback: [],
    }));
    const service = new ContentEngineOrchestratorService(
      { find, updateOne } as never,
      {
        checkpoint: jest.fn(async () => undefined),
        awaitReview: jest.fn(async () => undefined),
        releaseForRetry: jest.fn(async () => undefined),
        isCancellationRequested: async () => false,
        holdsLease: async () => true,
      } as never,
      {
        hasLedgerEntry: async () => false,
        reservationIds: async () => [],
      } as never,
      { resolve: () => context([]) } as never,
      { generate } as never,
      {
        ...completeInventory,
        beginBatch: jest.fn(), seedBatch: jest.fn(),
        screen: jest.fn(() => ({ passed: true, findings: [] })),
      } as never,
      {
        verify: jest.fn(async () => ({ state: 'SUPPORTED', claims: [] })),
      } as never,
      { evaluate: jest.fn(() => ({ preDraft: { blockers: [] } })) } as never,
      { judge } as never,
    );

    await service.run({
      ...job,
      generationSpec: spec,
    } as never);

    expect(generate).toHaveBeenCalledWith(
      expect.objectContaining({
        generationSpec: spec,
        count: 3,
      }),
    );
    expect(judge).toHaveBeenCalledWith(
      expect.objectContaining({
        jobId: 'job-1',
        candidateId: 'cand-1',
        generationSpec: spec,
      }),
    );
  });

  it('executes Quality Judge when facts are UNRESOLVED (retriever disabled)', async () => {
    const spec = completeSpec();
    const candidateRow = {
      _id: 'cand-doc-unresolved',
      jobId: 'job-1',
      candidateId: 'cand-unresolved',
      status: 'screened_pass',
      draft: { prompt: { ar: 'سؤال لغوي؟' } },
      factualClaims: ['claim'],
      factVerification: { state: 'UNRESOLVED', claims: [] },
      compatibilityEvaluation: { preDraft: { blockers: [] } },
      qualityEvaluation: null,
    };
    let generated = false;
    const find = jest.fn(() => ({
      sort: () => ({
        lean: () => ({
          exec: async () => (generated ? [candidateRow] : []),
        }),
      }),
    }));
    const updateOne = jest.fn(() => ({
      exec: async () => ({ matchedCount: 1 }),
    }));
    const judge = jest.fn(async () => ({
      scores: {},
      reasons: {},
      difficulty: 'medium',
      recommendation: 'PASS',
      rejectionFeedback: [],
    }));
    const service = new ContentEngineOrchestratorService(
      { find, updateOne } as never,
      {
        checkpoint: jest.fn(async () => undefined),
        awaitReview: jest.fn(async () => undefined),
        releaseForRetry: jest.fn(async () => undefined),
        isCancellationRequested: async () => false,
        holdsLease: async () => true,
      } as never,
      {
        hasLedgerEntry: async () => false,
        reservationIds: async () => [],
      } as never,
      { resolve: () => context([]) } as never,
      {
        generate: jest.fn(async () => {
          generated = true;
          return [];
        }),
      } as never,
      {
        ...completeInventory,
        beginBatch: jest.fn(), seedBatch: jest.fn(),
        screen: jest.fn(() => ({ passed: true, findings: [] })),
      } as never,
      {
        verify: jest.fn(async () => ({ state: 'UNRESOLVED', claims: [] })),
      } as never,
      { evaluate: jest.fn(() => ({ preDraft: { blockers: [] } })) } as never,
      { judge } as never,
    );

    await service.run({
      ...job,
      generationSpec: spec,
    } as never);

    expect(judge).toHaveBeenCalledWith(
      expect.objectContaining({
        jobId: 'job-1',
        candidateId: 'cand-unresolved',
      }),
    );
  });

  it('blocks Quality Judge when facts are CONTRADICTED', async () => {
    const spec = completeSpec();
    const candidateRow = {
      _id: 'cand-doc-contradicted',
      jobId: 'job-1',
      candidateId: 'cand-contradicted',
      status: 'screened_pass',
      draft: { prompt: { ar: 'سؤال متعارض؟' } },
      factualClaims: ['claim'],
      factVerification: { state: 'CONTRADICTED', claims: [] },
      compatibilityEvaluation: { preDraft: { blockers: [] } },
      qualityEvaluation: null,
    };
    let generated = false;
    const find = jest.fn(() => ({
      sort: () => ({
        lean: () => ({
          exec: async () => (generated ? [candidateRow] : []),
        }),
      }),
    }));
    const updateOne = jest.fn(() => ({
      exec: async () => ({ matchedCount: 1 }),
    }));
    const judge = jest.fn(async () => ({
      scores: {},
      reasons: {},
      difficulty: 'medium',
      recommendation: 'PASS',
      rejectionFeedback: [],
    }));
    const service = new ContentEngineOrchestratorService(
      { find, updateOne } as never,
      {
        checkpoint: jest.fn(async () => undefined),
        awaitReview: jest.fn(async () => undefined),
        releaseForRetry: jest.fn(async () => undefined),
        isCancellationRequested: async () => false,
        holdsLease: async () => true,
      } as never,
      {
        hasLedgerEntry: async () => false,
        reservationIds: async () => [],
      } as never,
      { resolve: () => context([]) } as never,
      {
        generate: jest.fn(async () => {
          generated = true;
          return [];
        }),
      } as never,
      {
        ...completeInventory,
        beginBatch: jest.fn(), seedBatch: jest.fn(),
        screen: jest.fn(() => ({ passed: true, findings: [] })),
      } as never,
      {
        verify: jest.fn(async () => ({ state: 'CONTRADICTED', claims: [] })),
      } as never,
      { evaluate: jest.fn(() => ({ preDraft: { blockers: [] } })) } as never,
      { judge } as never,
    );

    await service.run({
      ...job,
      generationSpec: spec,
    } as never);

    expect(judge).not.toHaveBeenCalled();
  });
});

/**
 * Animals/wild round 2: «the animal pictured is a kangaroo» was searched on
 * the web before the picture existed, came back CONTRADICTED, and blocked a
 * good question that never reached its picture. A retrieved picture's
 * identity is the vision check's to settle, so that claim stays off the web.
 */
describe('the fact stage and a retrieved picture', () => {
  const completeSpec = () => ({
    specVersion: 'generation-spec-v1',
    worldKey: 'w',
    scopeKey: 's',
    mechanicKey: 'read-your-opponent',
    answerMode: 'multiple_choice',
    targetCount: 3,
    difficulty: 'mixed',
    ryoDifficultyTargets: { easy: 25, medium: 50, relativelyDifficult: 25 },
    batchGuidance: null,
    promptVersion: 'mc-v4',
    provider: 'pinned-provider',
    generationModel: 'pinned-gen-model',
    qualityModel: 'pinned-quality-model',
    temperature: 0.8,
    omitTemperature: false,
    reasoningEffort: null,
    outputTokensPerCandidate: 800,
    maxOutputTokens: 2400,
    contextHash: 'c'.repeat(64),
    ruleSetDigest: 'd'.repeat(64),
  });
  const runWith = async (
    row: Record<string, unknown>,
    jobOver: Record<string, unknown> = {},
  ) => {
    let generated = false;
    const find = jest.fn(() => ({
      sort: () => ({
        lean: () => ({
          exec: async () => (generated ? [row] : []),
        }),
      }),
    }));
    const updateOne = jest.fn(() => ({
      exec: async () => ({ matchedCount: 1 }),
    }));
    const verify = jest.fn(async (claims: string[]) => ({
      state: 'SUPPORTED',
      automaticAdvance: true,
      claims: claims.map((claim) => ({
        claim,
        state: 'SUPPORTED',
        evidence: [],
        attempts: 1,
        reason: 'ok',
      })),
    }));
    const service = new ContentEngineOrchestratorService(
      { find, updateOne } as never,
      {
        checkpoint: jest.fn(async () => undefined),
        awaitReview: jest.fn(async () => undefined),
        releaseForRetry: jest.fn(async () => undefined),
        isCancellationRequested: async () => false,
        holdsLease: async () => true,
      } as never,
      {
        hasLedgerEntry: async () => false,
        reservationIds: async () => [],
      } as never,
      { resolve: () => context([]) } as never,
      {
        generate: jest.fn(async () => {
          generated = true;
          return [];
        }),
      } as never,
      {
        ...completeInventory,
        beginBatch: jest.fn(), seedBatch: jest.fn(),
        screen: jest.fn(() => ({ passed: true, findings: [] })),
      } as never,
      { verify } as never,
      { evaluate: jest.fn(() => ({ preDraft: { blockers: [] } })) } as never,
      {
        judge: jest.fn(async () => ({
          scores: {},
          reasons: {},
          difficulty: 'medium',
          recommendation: 'PASS',
          rejectionFeedback: [],
        })),
      } as never,
    );
    await service.run({
      ...job,
      ...jobOver,
      generationSpec: { ...completeSpec(), ...jobOver },
    } as never);
    const stored = (
      updateOne.mock.calls as unknown as [
        unknown,
        { $set: Record<string, unknown> },
      ][]
    )
      .map(([, update]) => update.$set)
      .find((set) => set.factVerification) as
      | {
          factVerification: {
            state: string;
            claims: { claim: string; reason: string }[];
          };
          status?: string;
        }
      | undefined;
    return { verify, stored };
  };

  const kangaroo = (over: Record<string, unknown> = {}) => ({
    _id: 'cand-doc-kangaroo',
    jobId: 'job-1',
    candidateId: 'cand-kangaroo',
    status: 'screened_pass',
    draft: {
      prompt: { ar: 'وش هذا الحيوان؟' },
      answerPayload: { mode: 'match', acceptedAnswers: ['الكنغر'] },
    },
    authoring: {
      assignedSlot: { evidenceType: 'image', imageAcquisition: 'retrieve' },
    },
    factualClaims: [
      'The animal pictured is a kangaroo, shown whole in frame.',
      'Red kangaroos can hop at over 60 km/h.',
    ],
    compatibilityEvaluation: { preDraft: { blockers: [] } },
    qualityEvaluation: null,
    ...over,
  });

  it('sends the web only the fact about the animal and records the other as settled', async () => {
    const { verify, stored } = await runWith(kangaroo());
    expect(verify).toHaveBeenCalledTimes(1);
    expect(verify.mock.calls[0][0]).toEqual([
      'Red kangaroos can hop at over 60 km/h.',
    ]);
    expect(stored?.factVerification.state).toBe('SUPPORTED');
    expect(stored?.factVerification.claims.map((c) => c.reason)).toEqual([
      'ok',
      'SETTLED_BY_PICTURE_CHECK',
    ]);
    expect(stored?.status).toBeUndefined();
  });

  // A mixed claim is cut into clauses only for the animals World; elsewhere
  // it is settled whole, as before the cut existed.
  const chiron = 'The pictured car, the Chiron, makes 1,500 hp';
  it('settles a mixed claim whole outside animals (World of the job)', async () => {
    const { verify, stored } = await runWith(
      kangaroo({ factualClaims: [chiron] }),
    );
    expect(verify).toHaveBeenCalledTimes(1);
    expect(verify.mock.calls[0][0]).toEqual([]);
    expect(stored?.factVerification.claims.map((c) => c.claim)).toEqual([
      chiron,
    ]);
  });

  it('cuts a mixed claim for animals without breaking its number', async () => {
    const { verify } = await runWith(kangaroo({ factualClaims: [chiron] }), {
      worldKey: 'animals',
    });
    expect(verify.mock.calls[0][0]).toEqual(['the Chiron, makes 1,500 hp']);
  });

  it('sends every claim of a text question, as before', async () => {
    const { verify } = await runWith(
      kangaroo({ authoring: { assignedSlot: { evidenceType: 'none' } } }),
    );
    expect(verify.mock.calls[0][0]).toHaveLength(2);
  });
});

describe('Bank-Direct fast path in orchestrator (fact-check and judge bypass)', () => {
  it('skips web fact-check and paid quality judge for bankDirect candidates while keeping screen, compatibility, and review handoff', async () => {
    const bankDirectRow = {
      _id: 'cand-bank-direct-1',
      jobId: 'job-1',
      candidateId: 'cand-bd-1',
      status: 'generated',
      draft: {
        prompt: { ar: 'وش الكلمة الناقصة؟' },
        answerPayload: { mode: 'match', acceptedAnswers: ['مستحيل'] },
        mechanicPayload: { bombTextCard: { text: 'فليس هنالك ____' } },
      },
      authoring: {
        bankDirect: true,
        familyBankEntry: 'slam-dunk-mustaheel',
        assignedSlot: {
          familyKey: 'lyric-missing-word',
          evidenceType: 'none',
        },
      },
      factualClaims: [
        'kalimat.anghami.com (https://kalimat.anghami.com/lyrics/38992177): «فليس هنالك مستحيل»',
        'aghanilyrics.com (https://aghanilyrics.com/songlyrics.php?lyrics=47522): «فليس هنالك مستحيل»',
      ],
      factVerification: null,
      compatibilityEvaluation: null,
      qualityEvaluation: null,
    };
    const normalRow = {
      _id: 'cand-normal-1',
      jobId: 'job-1',
      candidateId: 'cand-n-1',
      status: 'generated',
      draft: {
        prompt: { ar: 'سؤال عادي؟' },
        answerPayload: { mode: 'match', acceptedAnswers: ['جواب'] },
      },
      authoring: {
        assignedSlot: { familyKey: 'other-family', evidenceType: 'none' },
      },
      factualClaims: ['A model-authored claim.'],
      factVerification: null,
      compatibilityEvaluation: null,
      qualityEvaluation: null,
    };
    const rowsById = new Map<string, Record<string, unknown>>([
      [bankDirectRow._id, { ...bankDirectRow }],
      [normalRow._id, { ...normalRow }],
    ]);
    const updateOne = jest.fn(
      (
        filter: { _id: string },
        update: { $set: Record<string, unknown> },
      ) => {
        const current = rowsById.get(filter._id);
        if (current) Object.assign(current, update.$set);
        return { exec: async () => ({ matchedCount: 1 }) };
      },
    );
    const verify = jest.fn(async (claims: string[]) => ({
      state: 'SUPPORTED' as const,
      claims: claims.map((claim) => ({
        claim,
        state: 'SUPPORTED' as const,
        evidence: [],
        attempts: 1,
        reason: 'ok',
      })),
      automaticAdvance: true,
    }));
    const screen = jest.fn(() => ({ passed: true, findings: [] }));
    const evaluate = jest.fn(() => ({ preDraft: { blockers: [] } }));
    const judge = jest.fn(async () => ({
      scores: {},
      reasons: {},
      difficulty: 'medium',
      recommendation: 'PASS',
      rejectionFeedback: [],
    }));
    const checkpoint = jest.fn(async () => undefined);
    const awaitReview = jest.fn(async () => undefined);
    const ctx = {
      ...context([]),
      mechanicKey: 'bomb',
      worldKey: 'music',
      scopeKey: 'spacetoon',
      canonicalFamilies: {
        families: [
          {
            familyKey: 'lyric-missing-word',
            bank: [
              {
                key: 'slam-dunk-mustaheel',
                brief:
                  '«سلام دانك» (شارة سبيستون). نص البطاقة (cardText) حرفيًا: «فليس هنالك ____».',
                readings: [
                  {
                    source: 'kalimat.anghami.com',
                    url: 'https://kalimat.anghami.com/lyrics/38992177',
                    quote: 'فليس هنالك مستحيل',
                  },
                  {
                    source: 'aghanilyrics.com',
                    url: 'https://aghanilyrics.com/songlyrics.php?lyrics=47522',
                    quote: 'فليس هنالك مستحيل',
                  },
                ],
              },
            ],
          },
        ],
      },
    };
    const service = new ContentEngineOrchestratorService(
      {
        find: () => ({
          sort: () => ({
            lean: () => ({
              exec: async () =>
                [...rowsById.values()].map((row) => ({ ...row })),
            }),
          }),
        }),
        updateOne,
      } as never,
      {
        checkpoint,
        awaitReview,
        releaseForRetry: jest.fn(async () => undefined),
        renew: jest.fn(async () => undefined),
        isCancellationRequested: async () => false,
        holdsLease: async () => true,
      } as never,
      {
        hasLedgerEntry: async () => false,
        reservationIds: async () => [],
      } as never,
      { resolve: () => ctx } as never,
      { generate: jest.fn() } as never,
      { ...completeInventory, beginBatch: jest.fn(), seedBatch: jest.fn(), screen } as never,
      { verify } as never,
      { evaluate } as never,
      { judge } as never,
    );

    await service.run({
      ...job,
      mechanicKey: 'bomb',
      worldKey: 'music',
      scopeKey: 'spacetoon',
      targetCount: 2,
    } as never);

    // Screen and compatibility ran for BOTH candidates.
    expect(screen).toHaveBeenCalledTimes(2);
    expect(evaluate).toHaveBeenCalledTimes(2);

    // Web fact-check ran ONLY for the normal candidate, never for bankDirect.
    expect(verify).toHaveBeenCalledTimes(1);
    expect(verify.mock.calls[0][0]).toEqual(['A model-authored claim.']);

    // Paid quality judge ran ONLY for the normal candidate, never for bankDirect.
    expect(judge).toHaveBeenCalledTimes(1);
    expect(judge).toHaveBeenCalledWith(
      expect.objectContaining({ candidateId: 'cand-n-1' }),
    );

    // bankDirect candidate received SUPPORTED factVerification from bank readings
    // and transitioned to awaiting_review with all checkpoints intact.
    const bd = rowsById.get(bankDirectRow._id) as {
      status: string;
      factVerification: {
        state: string;
        automaticAdvance: boolean;
        claims: Array<{ reason: string }>;
      };
      qualityEvaluation: unknown;
    };
    expect(bd.factVerification.state).toBe('SUPPORTED');
    expect(bd.factVerification.automaticAdvance).toBe(true);
    expect(bd.factVerification.claims.map((c) => c.reason)).toEqual([
      'FACT_SOURCE_VERIFIED_BANK',
      'FACT_SOURCE_VERIFIED_BANK',
    ]);
    expect(bd.qualityEvaluation).toBeNull();
    expect(bd.status).toBe('awaiting_review');
    expect(awaitReview).toHaveBeenCalledTimes(1);
  });
});

describe('places an earlier رسالة من المسافر batch refused', () => {
  const ask = async (mechanicKey: string) => {
    const { service, generate } = build([]);
    const record = (key: string, over: Record<string, unknown> = {}) => ({
      draft: { metadata: { entityId: key } },
      mechanicKeys: [mechanicKey],
      ...over,
    });
    (service as any).screen = {
      createSession: () => ({
        historicalRecords: [
          record('shown'),
          record('refused', { engineDropped: true }),
          record('unchecked', { engineDropped: true, serviceDropped: true }),
        ],
      }),
      loadHistoricalScope: async () => ({ status: 'COMPLETE' }),
    };
    generate.mockRejectedValue(new Error('stop here'));
    await service.run({ ...job, mechanicKey } as never);
    return generate.mock.calls[0][0] as Record<string, unknown>;
  };

  it('are open to the next batch, after the fresh ones', async () => {
    expect(await ask('travel-call')).toMatchObject({
      existingEntityIds: ['shown'],
      triedEntityIds: ['refused'],
    });
  });

  it('changes nothing for another challenge', async () => {
    const asked = await ask('read-your-opponent');
    expect(asked.existingEntityIds).toEqual(['shown', 'refused', 'unchecked']);
    expect(asked).not.toHaveProperty('triedEntityIds');
  });
});

describe('films a «القطها» batch already holds', () => {
  it('are named to the round that replaces a refused one', async () => {
    const { service, generate } = build([]);
    const record = (key: string, jobId: string, engineDropped = false) => ({
      jobId,
      engineDropped,
      draft: { metadata: { entityId: filmEntityId(key) } },
      mechanicKeys: ['laqatha'],
    });
    (service as any).laqathaFilms = {
      records: () =>
        ['kept', 'refused', 'older'].map((key) => ({
          ...TOY_STORY,
          key,
          titleEn: key,
          accepted: [],
          series: undefined,
        })),
    };
    (service as any).screen = {
      createSession: () => ({
        historicalRecords: [
          record('kept', job.jobId),
          record('refused', job.jobId, true),
          record('older', 'another-job'),
        ],
      }),
      loadHistoricalScope: async () => ({ status: 'COMPLETE' }),
    };
    generate.mockRejectedValue(new Error('stop here'));
    await service.run({ ...job, mechanicKey: 'laqatha' } as never);
    expect(generate.mock.calls[0][0]).toMatchObject({
      existingEntityIds: [filmEntityId('kept'), filmEntityId('older')],
      batchEntityIds: [filmEntityId('kept')],
    });
  });
});
