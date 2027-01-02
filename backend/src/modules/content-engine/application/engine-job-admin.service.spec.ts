import { braveGateFor } from '../infrastructure/brave-rate-gate';
import { serperGateFor } from '../infrastructure/serper-http';
import { CreativePlannerError } from '../domain/creative-plan.types';
import { familyBankEntityId } from '../domain/family-bank';
import { ConfigService } from '@nestjs/config';
import {
  appendFileSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  utimesSync,
  writeFileSync,
} from 'fs';
import { tmpdir } from 'os';
import { dirname, join } from 'path';
import { TOP5_SLUG } from '../../world-content/domain/world-content.constants';
import {
  ChallengeAnswerMode,
  WorldChallengeSlotKey,
  WorldContentStatus,
} from '../../world-content/domain/world-content.constants';
import { PricingUnavailableError } from '../domain/content-engine.constants';
import {
  GENERATION_SPEC_VERSION,
  computeGenerationRequestHash,
} from '../domain/generation-specification';
import {
  AuthoringContextService,
  AuthoringContextUnavailableError,
} from './authoring-context.service';
import {
  CandidateGeneratorService,
  composeGenerationPrompt,
  estimateGenerationPromptTokens,
} from './candidate-generator.service';
import { EngineJobAdminService } from './engine-job-admin.service';
import { GenerationPlannerService } from './generation-planner.service';
import { QUALITY_JUDGE_MAX_OUTPUT_TOKENS } from './quality-judge.service';

// Other admin contract tests isolate authoring and budget behavior from MongoDB.
beforeEach(() => {
  jest
    .spyOn(EngineJobAdminService.prototype as any, 'historicalInventoryGap')
    .mockResolvedValue(null);
});
afterEach(() => jest.restoreAllMocks());

const budgetSnapshot = {
  periodKey: '2026-10',
  capMicros: 1_000_000,
  spentMicros: 0,
  reservedMicros: 0,
  availableMicros: 1_000_000,
};

const request = (mechanicKey: string) => ({
  mechanicKey,
  worldKey: 'puzzles',
  scopeKey: 'wordplay-letters',
  targetCount: 3,
});

const context = (mechanicKey: string) => ({
  mechanicKey,
  worldKey: 'puzzles',
  scopeKey: 'wordplay-letters',
  contextHash: 'c'.repeat(64),
  effectiveRules: {
    version: 1 as const,
    digest: 'r'.repeat(64),
    rules: [],
    resolved: [],
    conflicts: [],
    structuredSources: [],
  },
});

const makeConfig = (overrides: Record<string, string | undefined> = {}) =>
  ({
    get: jest.fn((key: string) => {
      const defaults: Record<string, string | undefined> = {
        CONTENT_ENGINE_ENABLED: 'true',
        ENGINE_PROVIDER_NAME: 'fake',
        ENGINE_GENERATION_MODEL: 'fake-model',
        ENGINE_QUALITY_MODEL: 'fake-model',
        ...overrides,
      };
      return defaults[key];
    }),
  }) as unknown as ConfigService;

const build = (
  mechanicKey: string,
  configOverrides: Record<string, string | undefined> = {},
) => {
  const contexts = { resolve: jest.fn(() => context(mechanicKey)) };
  const config = makeConfig(configOverrides);
  const budget = {
    snapshot: jest.fn(async () => budgetSnapshot),
    estimate: jest.fn(() => 1_000),
    batchCapMicros: jest.fn(() => 100_000),
  };
  const service = new EngineJobAdminService(
    {} as never,
    {} as never,
    budget as never,
    contexts as never,
    {} as never,
    config,
  );
  return { service, contexts, budget, config };
};

describe('Content Engine generator capability preflight & Generation Contract Foundation', () => {
  it.each(['PARTIAL', 'UNAVAILABLE', 'NOT_CONFIGURED'])(
    'blocks preflight and direct submission for %s inventory',
    async (status) => {
      jest.restoreAllMocks();
      const { service } = build('read-your-opponent');
      const submit = jest.fn();
      const screen = {
        createSession: jest.fn(() => ({})),
        loadHistoricalScope: jest.fn().mockResolvedValue({ status }),
      };
      (service as any).historicalScreen = screen;
      (service as any).jobs = { submit };
      const result = await service.preflight(request('read-your-opponent'));
      expect(result).toMatchObject({
        submissionReady: false,
        blockedCode: 'HISTORICAL_INVENTORY_INCOMPLETE',
      });
      await expect(
        service.submit(request('read-your-opponent')),
      ).rejects.toMatchObject({
        response: { code: 'HISTORICAL_INVENTORY_INCOMPLETE' },
      });
      expect(submit).not.toHaveBeenCalled();
      expect(screen.loadHistoricalScope).toHaveBeenCalledTimes(2);
    },
  );

  it('says how many questions fit when the families have fewer answers left than asked', async () => {
    jest.restoreAllMocks();
    const { service } = build('read-your-opponent');
    (service as any).historicalScreen = {
      createSession: () => ({}),
      loadHistoricalScope: jest.fn().mockResolvedValue({ status: 'COMPLETE' }),
    };
    const fallback = jest.fn();
    (service as any).planner = {
      planWithResolvedContext: jest.fn(async () => {
        throw new CreativePlannerError(
          'BATCH_EXCEEDS_FAMILY_ROOM',
          'Only 10 more question(s) fit',
          { maxTargetCount: 10 },
        );
      }),
      // An unslotted fallback would price a batch the runtime then refuses.
      plan: fallback,
    };
    const submit = jest.fn();
    (service as any).jobs = { submit };

    expect(
      await service.preflight(request('read-your-opponent')),
    ).toMatchObject({
      submissionReady: false,
      blockedCode: 'BATCH_EXCEEDS_FAMILY_ROOM',
      maxTargetCount: 10,
    });
    await expect(
      service.submit(request('read-your-opponent')),
    ).rejects.toMatchObject({
      response: { code: 'BATCH_EXCEEDS_FAMILY_ROOM', maxTargetCount: 10 },
    });
    expect(fallback).not.toHaveBeenCalled();
    expect(submit).not.toHaveBeenCalled();
  });

  it('says in Arabic how many different ideas there are, and prices no fallback', async () => {
    jest.restoreAllMocks();
    const { service } = build('closest');
    (service as any).historicalScreen = {
      createSession: () => ({}),
      loadHistoricalScope: jest.fn().mockResolvedValue({ status: 'COMPLETE' }),
    };
    const fallback = jest.fn();
    (service as any).planner = {
      planWithResolvedContext: jest.fn(async () => {
        throw new CreativePlannerError(
          'BATCH_REPEATS_ONE_IDEA',
          'Only 3 question(s)',
          {
            maxTargetCount: 3,
            families: [{ familyKey: 'battery-level', name: 'كم الشحن؟' }],
          },
        );
      }),
      plan: fallback,
    };
    const blocked = await service.preflight(request('closest'));
    expect(blocked).toMatchObject({
      submissionReady: false,
      blockedCode: 'BATCH_REPEATS_ONE_IDEA',
      maxTargetCount: 3,
    });
    expect(blocked.blockedReason).toContain('اطلب 3');
    expect(blocked.blockedReason).toContain('كم الشحن؟');
    await expect(service.submit(request('closest'))).rejects.toMatchObject({
      response: { code: 'BATCH_REPEATS_ONE_IDEA', maxTargetCount: 3 },
    });
    expect(fallback).not.toHaveBeenCalled();
  });

  it.each([
    ['paused', { pausedFamilyKeys: ['place-and-map', 'zombies-lab'] }],
    ['full', { fullFamilyKeys: ['weapon-from-image'] }],
  ])(
    'says in Arabic before submit that every fitting family is %s, without pricing a fallback plan',
    async (_kind, details) => {
      jest.restoreAllMocks();
      const { service } = build('read-your-opponent');
      (service as any).historicalScreen = {
        createSession: () => ({}),
        loadHistoricalScope: jest
          .fn()
          .mockResolvedValue({ status: 'COMPLETE' }),
      };
      const fallback = jest.fn();
      (service as any).planner = {
        planWithResolvedContext: jest.fn(async () => {
          throw new CreativePlannerError(
            'NO_COMPATIBLE_FAMILIES_FOR_MECHANIC',
            'Every canonical family ... is paused (raw english)',
            { ...details, mechanicKey: 'read-your-opponent', scopeKey: 's' },
          );
        }),
        plan: fallback,
      };
      const submit = jest.fn();
      (service as any).jobs = { submit };

      const pre = await service.preflight(request('read-your-opponent'));
      expect(pre).toMatchObject({
        submissionReady: false,
        blockedCode:
          'pausedFamilyKeys' in details
            ? 'ALL_FAMILIES_PAUSED'
            : 'ALL_FAMILIES_FULL',
      });
      expect(pre.blockedReason).toMatch(/[؀-ۿ]/);
      expect(pre.blockedReason).not.toContain('Every canonical family');
      const keys = Object.values(details)[0] as string[];
      for (const key of keys) expect(pre.blockedReason).toContain(key);
      await expect(
        service.submit(request('read-your-opponent')),
      ).rejects.toMatchObject({
        response: {
          code:
            'pausedFamilyKeys' in details
              ? 'ALL_FAMILIES_PAUSED'
              : 'ALL_FAMILIES_FULL',
        },
      });
      expect(fallback).not.toHaveBeenCalled();
      expect(submit).not.toHaveBeenCalled();
    },
  );

  it('refuses a batch while the Serper balance is known to be spent', async () => {
    jest.restoreAllMocks();
    serperGateFor('spent-serper-key').markCreditsExhausted();
    const { service } = build('read-your-opponent', {
      ENGINE_MEDIA_DISCOVERY_SERPER_API_KEY: 'spent-serper-key',
    });
    (service as any).historicalScreen = {
      createSession: () => ({}),
      loadHistoricalScope: jest.fn().mockResolvedValue({ status: 'COMPLETE' }),
    };
    expect(
      await service.preflight(request('read-your-opponent')),
    ).toMatchObject({
      submissionReady: false,
      blockedCode: 'SEARCH_CREDITS_EXHAUSTED',
    });
  });

  it('reads the live balances: spent search refuses, low cleaning only warns', async () => {
    jest.restoreAllMocks();
    const { service } = build('read-your-opponent');
    (service as any).historicalScreen = {
      createSession: () => ({}),
      loadHistoricalScope: jest.fn().mockResolvedValue({ status: 'COMPLETE' }),
    };
    const spentSearchService = jest.fn(async () => 'serper');
    (service as any).credits = {
      spentSearchService,
      cleaningCreditLow: async () => false,
    };
    const refused = await service.preflight(request('read-your-opponent'));
    expect(refused).toMatchObject({
      submissionReady: false,
      blockedCode: 'SEARCH_CREDITS_EXHAUSTED',
      blockedReason: expect.stringContaining('Serper'),
    });
    expect(refused).not.toHaveProperty('creditNotices');
    expect(spentSearchService).toHaveBeenCalledWith(
      expect.objectContaining({ mechanicKey: 'read-your-opponent' }),
      { preview: true },
    );

    (service as any).credits = {
      spentSearchService: async () => null,
      cleaningCreditLow: async () => true,
    };
    const warned = await service.preflight(request('read-your-opponent'));
    expect(warned.blockedCode).not.toBe('SEARCH_CREDITS_EXHAUSTED');
    expect(warned.creditNotices).toEqual([
      { service: 'openrouter', state: 'low' },
    ]);
  });

  it('refuses a batch while the Brave balance is known to be spent (when Brave is enabled)', async () => {
    jest.restoreAllMocks();
    braveGateFor('spent-key').markCreditsExhausted();
    const { service } = build('read-your-opponent', {
      ENGINE_MEDIA_DISCOVERY_BRAVE_ENABLED: 'true',
      ENGINE_MEDIA_DISCOVERY_BRAVE_API_KEY: 'spent-key',
    });
    (service as any).historicalScreen = {
      createSession: () => ({}),
      loadHistoricalScope: jest.fn().mockResolvedValue({ status: 'COMPLETE' }),
    };
    expect(
      await service.preflight(request('read-your-opponent')),
    ).toMatchObject({
      submissionReady: false,
      blockedCode: 'SEARCH_CREDITS_EXHAUSTED',
    });
  });

  it('fails closed when inventory lookup throws or is not wired', async () => {
    jest.restoreAllMocks();
    const { service } = build('read-your-opponent');
    expect(
      await service.preflight(request('read-your-opponent')),
    ).toMatchObject({
      submissionReady: false,
      blockedCode: 'HISTORICAL_INVENTORY_INCOMPLETE',
    });
    (service as any).historicalScreen = {
      createSession: () => ({}),
      loadHistoricalScope: jest
        .fn()
        .mockRejectedValue(new Error('database unavailable')),
    };
    expect(
      await service.preflight(request('read-your-opponent')),
    ).toMatchObject({
      submissionReady: false,
      blockedCode: 'HISTORICAL_INVENTORY_INCOMPLETE',
    });
  });
  it.each(['read-your-opponent', 'closest', 'bomb', 'moving-xo'])(
    'marks %s as generator-supported with a deterministic planDigest and generationSpec',
    async (mechanicKey) => {
      const { service } = build(mechanicKey);

      const result = await service.preflight(request(mechanicKey));

      expect(result.resolvable).toBe(true);
      expect(result.submissionReady).toBe(true);
      expect(result.generatorSupported).toBe(true);
      expect(result.diagnostic).toBeUndefined();
      expect(result.pricingConfigured).toBe(true);
      expect(result.planDigest).toMatch(/^[a-f0-9]{64}$/);
      expect(result.generationSpec).toMatchObject({
        specVersion: GENERATION_SPEC_VERSION,
        worldKey: 'puzzles',
        scopeKey: 'wordplay-letters',
        mechanicKey,
        targetCount: 3,
        provider: 'fake',
        generationModel: 'fake-model',
        qualityModel: 'fake-model',
        temperature: 0.8,
        batchGuidance: null,
        difficulty: mechanicKey === 'read-your-opponent' ? 'mixed' : null,
      });
      expect(Object.isFrozen(result.generationSpec)).toBe(true);
    },
  );

  // توب ٥ stood here until 2026-11-30, when it became generatable: every
  // family of it is composed from a ranked table the engine holds, so the
  // mechanic needed an answer mode even though the model never authors one.
  // A mechanic with no authored answer mode at all takes its place. القطعة
  // الدخيلة held it until 2026-12-07, when the engine learned to author it;
  // اكشفني has no authored answer mode yet. لا تحرقها held it from its
  // registration until 2026-12-10, when the engine learned to compose it.
  it.each(['ekshifni'])(
    'keeps %s authoring-resolvable but blocks generation capability',
    async (mechanicKey) => {
      const { service, budget } = build(mechanicKey);

      const result = await service.preflight(request(mechanicKey));

      expect(result.resolvable).toBe(true);
      expect(result.submissionReady).toBe(false);
      expect(result.generatorSupported).toBe(false);
      expect(result.diagnostic).toEqual({
        code: 'MECHANIC_NOT_GENERATABLE',
        message: `MECHANIC_NOT_GENERATABLE: no authored answer mode for mechanic "${mechanicKey}"`,
      });
      expect(result.blockedReason).toBe(result.diagnostic?.message);
      expect(result.pricingConfigured).toBe(false);
      expect(budget.estimate).not.toHaveBeenCalled();
    },
  );

  /**
   * توب ٥ became generatable on 2026-11-30, and this is the assertion that
   * says so. It had been the example of a mechanic the engine could not
   * author, which was true while nothing could produce its payload: five
   * ranks with no repeat, five traps, an objective basis, a source and an
   * as-of date. A model asked for that invents the ranking and invents a URL
   * under it. The engine composes it from a table it holds instead.
   */
  it('authors توب ٥, because the engine composes it rather than writing it', async () => {
    const { service } = build(TOP5_SLUG);

    const result = await service.preflight(request(TOP5_SLUG));

    expect(result.resolvable).toBe(true);
    expect(result.generatorSupported).toBe(true);
    expect(result.diagnostic?.code).not.toBe('MECHANIC_NOT_GENERATABLE');
  });

  /**
   * لا تحرقها became generatable on 2026-12-10 the way توب ٥ did: composed
   * from a verified dish record, never written by a model. Whether a Scope
   * can fill a batch is then its records' business, not the mechanic's.
   */
  it('authors لا تحرقها, because the engine composes it from dish records', async () => {
    const { service } = build('la-tahriqha');

    const result = await service.preflight(request('la-tahriqha'));

    expect(result.resolvable).toBe(true);
    expect(result.generatorSupported).toBe(true);
    expect(result.diagnostic?.code).not.toBe('MECHANIC_NOT_GENERATABLE');
  });

  it('returns the resolver blocker for retained-inactive Rakkibha', async () => {
    const budget = {
      snapshot: jest.fn(async () => budgetSnapshot),
      estimate: jest.fn(() => 1_000),
    };
    const config = {
      get: jest.fn(() => undefined),
    } as unknown as ConfigService;
    const service = new EngineJobAdminService(
      {} as never,
      {} as never,
      budget as never,
      new AuthoringContextService(config),
      {} as never,
      config,
    );

    const result = await service.preflight(request('rakkibha'));

    expect(result.resolvable).toBe(false);
    expect(result.blockedReason).toContain('MECHANIC_NOT_AUTHORABLE');
    expect(result.generatorSupported).toBeUndefined();
    expect(result.diagnostic).toBeUndefined();
  });

  it('preserves authoring errors for invalid World/Scope combinations', async () => {
    const { service, contexts } = build('moving-xo');
    contexts.resolve.mockImplementation(() => {
      throw new AuthoringContextUnavailableError(
        'MECHANIC_WORLD_MISMATCH',
        'moving-xo is bound to puzzles',
      );
    });

    const result = await service.preflight(request('moving-xo'));

    expect(result.resolvable).toBe(false);
    expect(result.blockedReason).toContain('MECHANIC_WORLD_MISMATCH');
    expect(result.generatorSupported).toBeUndefined();
    expect(result.diagnostic).toBeUndefined();
  });

  it.each(['ekshifni'])(
    'rejects unsupported %s before job persistence when preflight is skipped',
    async (mechanicKey) => {
      const jobs = {
        submit: jest.fn(async () => ({
          jobId: `job-${mechanicKey}`,
          created: true,
        })),
      };
      const contexts = {
        resolve: jest.fn(() => context(mechanicKey)),
      };
      const budget = {
        snapshot: jest.fn(async () => budgetSnapshot),
      };
      const config = {
        get: jest.fn(() => undefined),
      } as unknown as ConfigService;
      const service = new EngineJobAdminService(
        {} as never,
        jobs as never,
        budget as never,
        contexts as never,
        {} as never,
        config,
      );

      await expect(service.submit(request(mechanicKey))).rejects.toMatchObject({
        response: {
          code: 'MECHANIC_NOT_GENERATABLE',
          message: `MECHANIC_NOT_GENERATABLE: no authored answer mode for mechanic "${mechanicKey}"`,
        },
      });
      expect(jobs.submit).not.toHaveBeenCalled();
      expect(budget.snapshot).not.toHaveBeenCalled();
    },
  );

  it.each(['read-your-opponent', 'closest'])(
    'preserves submission for generator-supported %s with immutable generationSpec',
    async (mechanicKey) => {
      const jobs = {
        submit: jest.fn(async (input: { generationSpec: unknown }) => ({
          jobId: `job-${mechanicKey}`,
          created: true,
          generationSpec: input.generationSpec,
        })),
      };
      const contexts = {
        resolve: jest.fn(() => context(mechanicKey)),
      };
      const config = {
        get: jest.fn(() => undefined),
      } as unknown as ConfigService;
      const service = new EngineJobAdminService(
        {} as never,
        jobs as never,
        {} as never,
        contexts as never,
        {} as never,
        config,
      );

      const result = await service.submit(request(mechanicKey));

      expect(result).toMatchObject({
        jobId: `job-${mechanicKey}`,
        created: true,
        contextHash: 'c'.repeat(64),
      });
      expect(jobs.submit).toHaveBeenCalledWith(
        expect.objectContaining({
          mechanicKey,
          worldKey: 'puzzles',
          scopeKey: 'wordplay-letters',
          targetCount: 3,
          contextRevision: 'c'.repeat(64),
          generationSpec: expect.objectContaining({
            specVersion: GENERATION_SPEC_VERSION,
            mechanicKey,
            worldKey: 'puzzles',
            scopeKey: 'wordplay-letters',
            targetCount: 3,
            contextHash: 'c'.repeat(64),
          }),
        }),
      );
    },
  );

  describe('Authoring options discovery (options())', () => {
    it('resolves aliased runtime Worlds and Scopes by the runtime alias rules', async () => {
      const config = makeConfig();
      const authoringContexts = new AuthoringContextService(config);
      const runtimeWorlds = [
        {
          _id: 'w-anime',
          slug: 'world-1785615381449',
          name: 'عالم الانمي',
          status: WorldContentStatus.ACTIVE,
        },
        {
          _id: 'w-football',
          slug: 'test',
          name: 'كرة القدم',
          status: WorldContentStatus.ACTIVE,
        },
        {
          _id: 'w-vg',
          slug: 'world-1785784447249',
          name: 'الألعاب',
          status: WorldContentStatus.ACTIVE,
        },
      ];
      const scope = (
        id: string,
        worldId: string,
        slug: string,
        name: string,
      ) => ({
        _id: id,
        worldId,
        slug,
        name,
        status: WorldContentStatus.ACTIVE,
        excludedChallengeTypeIds: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      const runtimeScopes = [
        scope('s-naruto', 'w-anime', 'scope-1785795316988', 'ناروتو'),
        scope('s-one-piece', 'w-anime', 'scope-1785880972070', 'ون بيس'),
        scope('s-saudi', 'w-football', 'scope-1785790461277', 'الدوري السعودي'),
        // Overwatch's runtime slug; GTA has its own Scope with slug `gta`.
        scope('s-ow', 'w-vg', 'scope-1785881026837', 'Overwatch'),
        scope('s-gta', 'w-vg', 'gta', 'GTA'),
      ];
      const service = new EngineJobAdminService(
        {} as never,
        {} as never,
        {
          snapshot: jest.fn(async () => budgetSnapshot),
          estimate: jest.fn(() => 1_000),
        } as never,
        authoringContexts,
        {} as never,
        config,
        { list: jest.fn(async () => runtimeWorlds) } as never,
        { list: jest.fn(async () => runtimeScopes) } as never,
        { list: jest.fn(async () => []) } as never,
        { list: jest.fn(async () => []) } as never,
      );

      const options = await service.options();
      const world = (key: string) =>
        options.worlds.find((w) => w.worldKey === key)!;
      const scopeOf = (worldKey: string, scopeKey: string) =>
        world(worldKey).scopes.find((s) => s.scopeKey === scopeKey)!;

      expect(world('anime')).toMatchObject({
        name: 'عالم الانمي',
        runtimeWorldId: 'w-anime',
        runtimeTargetResolved: true,
      });
      expect(world('football')).toMatchObject({
        name: 'كرة القدم',
        runtimeWorldId: 'w-football',
        runtimeTargetResolved: true,
      });
      expect(scopeOf('anime', 'naruto')).toMatchObject({
        name: 'ناروتو',
        runtimeScopeId: 's-naruto',
        runtimeTargetResolved: true,
      });
      expect(scopeOf('anime', 'one-piece')).toMatchObject({
        name: 'ون بيس',
        runtimeScopeId: 's-one-piece',
        runtimeTargetResolved: true,
      });
      expect(scopeOf('football', 'saudi-league')).toMatchObject({
        name: 'الدوري السعودي',
        runtimeScopeId: 's-saudi',
        runtimeTargetResolved: true,
      });
      expect(scopeOf('video-games', 'gta')).toMatchObject({
        name: 'GTA',
        runtimeScopeId: 's-gta',
        runtimeTargetResolved: true,
      });
      expect(scopeOf('video-games', 'overwatch')).toMatchObject({
        name: 'Overwatch',
        runtimeScopeId: 's-ow',
        runtimeTargetResolved: true,
      });
    });

    it('derives eligible Worlds, Scopes, and Mechanics from canonical manifest, generator capability, and runtime compatibility', async () => {
      const config = makeConfig();
      const authoringContexts = new AuthoringContextService(config);
      const runtimeWorlds = [
        {
          _id: 'w-puzzles',
          slug: 'puzzles',
          name: 'الألغاز',
          status: WorldContentStatus.ACTIVE,
        },
        {
          _id: 'w-cars',
          slug: 'cars',
          name: 'السيارات',
          status: WorldContentStatus.ARCHIVED,
        },
        {
          _id: 'w-video-games',
          slug: 'video-games',
          name: 'فيديو قيمز',
          status: WorldContentStatus.ACTIVE,
        },
      ];
      const runtimeChallengeTypes = [
        {
          _id: 'ct-ryo',
          slug: 'read-your-opponent',
          name: 'اقرأ خصمك',
          status: WorldContentStatus.ACTIVE,
          answerMode: ChallengeAnswerMode.RYO,
        },
        {
          _id: 'ct-closest',
          slug: 'closest',
          name: 'الأقرب',
          status: WorldContentStatus.ACTIVE,
          answerMode: ChallengeAnswerMode.CLOSEST,
        },
        {
          _id: 'ct-mxo',
          slug: 'moving-xo',
          name: 'XO المتحركة',
          status: WorldContentStatus.ACTIVE,
          answerMode: ChallengeAnswerMode.MOVING_XO,
        },
        {
          _id: 'ct-marhala',
          slug: 'marhala',
          name: 'المرحلة',
          status: WorldContentStatus.ACTIVE,
          answerMode: ChallengeAnswerMode.MATCH,
        },
      ];
      const runtimeScopes = [
        {
          _id: 's-wordplay',
          worldId: 'w-puzzles',
          slug: 'wordplay-letters',
          name: 'التلاعب اللفظي والحروف',
          status: WorldContentStatus.ACTIVE,
          excludedChallengeTypeIds: [],
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          _id: 's-numbers',
          worldId: 'w-puzzles',
          slug: 'numbers-estimation',
          name: 'الأرقام والتقدير',
          status: WorldContentStatus.ACTIVE,
          excludedChallengeTypeIds: ['ct-ryo'],
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          _id: 's-gta',
          worldId: 'w-video-games',
          slug: 'gta',
          name: 'جي تي إيه',
          status: WorldContentStatus.ACTIVE,
          excludedChallengeTypeIds: [],
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];
      const runtimeBoardConfigs = [
        {
          _id: 'bc-1',
          worldId: 'w-puzzles',
          slotKey: WorldChallengeSlotKey.SLOT_2,
          challengeTypeId: 'ct-ryo',
        },
        {
          _id: 'bc-marhala',
          worldId: 'w-video-games',
          slotKey: WorldChallengeSlotKey.SLOT_4,
          challengeTypeId: 'ct-marhala',
        },
      ];

      const budget = {
        snapshot: jest.fn(async () => budgetSnapshot),
        estimate: jest.fn(() => 1_000),
      };

      const service = new EngineJobAdminService(
        {} as never,
        {} as never,
        budget as never,
        authoringContexts,
        {} as never,
        config,
        { list: jest.fn(async () => runtimeWorlds) } as never,
        { list: jest.fn(async () => runtimeScopes) } as never,
        { list: jest.fn(async () => runtimeChallengeTypes) } as never,
        { list: jest.fn(async () => runtimeBoardConfigs) } as never,
      );

      const options = await service.options();

      expect(options.specVersion).toBe(GENERATION_SPEC_VERSION);
      expect(options.limits).toMatchObject({
        minTargetCount: 1,
        maxTargetCount: 40,
        maxBatchGuidanceLength: 1000,
      });

      const ryo = options.mechanics.find(
        (m) => m.mechanicKey === 'read-your-opponent',
      );
      expect(ryo).toMatchObject({
        eligible: true,
        generatorSupported: true,
        supportsDifficultySelection: true,
        supportedDifficulties: [
          'mixed',
          'easy',
          'medium',
          'relatively_difficult',
        ],
        defaultDifficulty: 'mixed',
      });
      expect(
        options.mechanics.find((m) => m.mechanicKey === 'marhala'),
      ).toMatchObject({
        experimentalDifficultyDistribution: null,
      });
      expect(
        options.worlds
          .find((w) => w.worldKey === 'video-games')
          ?.scopes.find((s) => s.scopeKey === 'gta')
          ?.mechanics.find((m) => m.mechanicKey === 'marhala'),
      ).toMatchObject({
        eligible: true,
        onBoard: true,
        generatorSupported: true,
        supportsDifficultySelection: true,
        supportedDifficulties: ['mixed', 'easy', 'medium', 'hard'],
        defaultDifficulty: 'mixed',
      });

      const closest = options.mechanics.find(
        (m) => m.mechanicKey === 'closest',
      );
      expect(closest).toMatchObject({
        eligible: true,
        generatorSupported: true,
        supportsDifficultySelection: false,
        supportedDifficulties: [],
        difficultyDeferredReason: 'CLOSEST_DIFFICULTY_DEFERRED',
      });

      const rakkibha = options.mechanics.find(
        (m) =>
          m.mechanicKey === 'distributed-information' ||
          m.aliases.includes('rakkibha'),
      );
      expect(rakkibha).toMatchObject({
        mechanicKey: 'distributed-information',
        aliases: ['rakkibha'],
        eligible: false,
        blockedCode: 'MECHANIC_NOT_AUTHORABLE',
      });

      const puzzlesWorld = options.worlds.find(
        (w) => w.worldKey === 'puzzles',
      )!;
      expect(puzzlesWorld.eligible).toBe(true);

      const wordplayScope = puzzlesWorld.scopes.find(
        (s) => s.scopeKey === 'wordplay-letters',
      )!;
      const wordplayRyo = wordplayScope.mechanics.find(
        (m) => m.mechanicKey === 'read-your-opponent',
      )!;
      expect(wordplayRyo).toMatchObject({
        eligible: true,
        onBoard: true,
        offBoardAuthoringAllowed: false,
        boardSlotKeys: [WorldChallengeSlotKey.SLOT_2],
      });

      const wordplayClosest = wordplayScope.mechanics.find(
        (m) => m.mechanicKey === 'closest',
      )!;
      expect(wordplayClosest).toMatchObject({
        eligible: true,
        onBoard: false,
        offBoardAuthoringAllowed: true,
        boardSlotKeys: [],
      });

      // numbers-estimation excludes read-your-opponent in runtime Scope config
      const numbersScope = puzzlesWorld.scopes.find(
        (s) => s.scopeKey === 'numbers-estimation',
      )!;
      const numbersRyo = numbersScope.mechanics.find(
        (m) => m.mechanicKey === 'read-your-opponent',
      )!;
      expect(numbersRyo).toMatchObject({
        eligible: false,
        runtimeCompatible: false,
        blockedCode: 'CHALLENGE_TYPE_EXCLUDED_BY_SCOPE',
      });

      // Archived cars world is blocked
      const carsWorld = options.worlds.find((w) => w.worldKey === 'cars')!;
      expect(carsWorld).toMatchObject({
        eligible: false,
        blockedCode: 'WORLD_ARCHIVED',
      });
    });

    describe('what the authoring files say is kept until they change', () => {
      const SKILLS = 'ai/.opencode/skills';
      const MANIFEST = 'ai/.opencode/authoring-manifest.json';
      const CRAFT = 'ai/.opencode/knowledge/architecture/QUESTION-CRAFT.md';
      const WORLD = `${SKILLS}/worlds/w/WORLD.md`;
      const challenge = (key: string) =>
        `${SKILLS}/challenge-types/${key}/SKILL.md`;
      const inScope = (scope: string, file: string) =>
        `${SKILLS}/worlds/w/scopes/${scope}/${file}.md`;
      /** A rule nobody owns: the resolver reports it as a conflict. */
      const RULE_CONFLICT = [
        '```akwaan-rules',
        '{"version":1,"rules":[{"id":"r","kind":"integer-range","min":1,"max":2}]}',
        '```',
      ].join('\n');

      const IN_A = ['a/closest', 'a/read-your-opponent'];
      const IN_B = ['b/closest', 'b/read-your-opponent'];
      const ALL = [...IN_A, ...IN_B];

      let root: string;
      let service: EngineJobAdminService;
      let resolve: jest.SpiedFunction<AuthoringContextService['resolve']>;
      let reallyResolve: AuthoringContextService['resolve'];
      let runtimeScopes: { slug: string; status: WorldContentStatus }[];

      const write = (path: string, text: string) => {
        mkdirSync(dirname(join(root, path)), { recursive: true });
        writeFileSync(join(root, path), text);
      };
      /** The combinations read since the last look, as `scope/challenge`. */
      const read = () => {
        const calls = resolve.mock.calls.map(
          ([one]) => `${one.scopeKey}/${one.mechanicKey}`,
        );
        resolve.mockClear();
        return calls.sort();
      };
      /** Why each combination is blocked, by the same names. */
      const blocked = async () =>
        Object.fromEntries(
          (await service.options()).scopes.flatMap((scope) =>
            scope.mechanics.map((one) => [
              `${scope.scopeKey}/${one.mechanicKey}`,
              one.blockedCode,
            ]),
          ),
        );

      beforeEach(() => {
        root = mkdtempSync(join(tmpdir(), 'akwaan-options-'));
        write(
          MANIFEST,
          JSON.stringify({
            mechanics: Object.fromEntries(
              ['read-your-opponent', 'closest'].map((key) => [
                key,
                {
                  category: 'SHARED',
                  status: 'AUTHORABLE',
                  profile: challenge(key),
                },
              ]),
            ),
            worlds: { w: { profile: WORLD, scopes: ['a', 'b'] } },
            scopes: Object.fromEntries(
              ['a', 'b'].map((key) => [
                `w/${key}`,
                {
                  world: 'w',
                  scopePath: inScope(key, 'SCOPE'),
                  knowledgePath: inScope(key, 'KNOWLEDGE'),
                  exemplarsPath: inScope(key, 'EXEMPLARS'),
                },
              ]),
            ),
          }),
        );
        for (const path of [
          CRAFT,
          WORLD,
          challenge('read-your-opponent'),
          challenge('closest'),
          ...['a', 'b'].flatMap((key) => [
            inScope(key, 'SCOPE'),
            inScope(key, 'KNOWLEDGE'),
          ]),
        ]) {
          write(path, `# ${path}`);
        }

        const config = makeConfig({ ENGINE_AUTHORING_ROOT: root });
        const contexts = new AuthoringContextService(config);
        reallyResolve = contexts.resolve.bind(contexts);
        resolve = jest.spyOn(contexts, 'resolve');
        runtimeScopes = ['a', 'b'].map((slug) => ({
          _id: `s-${slug}`,
          worldId: 'w-1',
          slug,
          name: slug,
          status: WorldContentStatus.ACTIVE,
          excludedChallengeTypeIds: [],
        }));
        const list = (rows: unknown[]) => ({ list: async () => rows }) as never;
        service = new EngineJobAdminService(
          {} as never,
          {} as never,
          {} as never,
          contexts,
          {} as never,
          config,
          list([
            {
              _id: 'w-1',
              slug: 'w',
              name: 'w',
              status: WorldContentStatus.ACTIVE,
            },
          ]),
          list(runtimeScopes),
          list([]),
          list([]),
        );
      });

      afterEach(() => rmSync(root, { recursive: true, force: true }));

      it('answers a second call the same without reading anything', async () => {
        const first = await service.options();
        expect(read()).toEqual(ALL);
        expect(first.scopes.map((scope) => scope.eligible)).toEqual([
          true,
          true,
        ]);

        expect(await service.options()).toEqual(first);
        expect(read()).toEqual([]);
      });

      it('reads again only the Scope whose KNOWLEDGE.md changed, and shows the rule conflict written there', async () => {
        await service.options();
        read();

        write(inScope('a', 'KNOWLEDGE'), RULE_CONFLICT);

        expect(await blocked()).toEqual({
          'a/closest': 'AUTHORING_RULE_CONFLICT',
          'a/read-your-opponent': 'AUTHORING_RULE_CONFLICT',
          'b/closest': null,
          'b/read-your-opponent': null,
        });
        expect(read()).toEqual(IN_A);
      });

      it.each([
        ['the manifest', MANIFEST, ALL],
        ['QUESTION-CRAFT.md', CRAFT, ALL],
        [
          "a challenge's SKILL.md",
          challenge('closest'),
          ['a/closest', 'b/closest'],
        ],
        ['WORLD.md', WORLD, ALL],
        ['SCOPE.md', inScope('b', 'SCOPE'), IN_B],
        ['KNOWLEDGE.md', inScope('b', 'KNOWLEDGE'), IN_B],
        ['a first EXEMPLARS.md', inScope('b', 'EXEMPLARS'), IN_B],
      ])('reads again what stands on %s', async (_name, path, expected) => {
        await service.options();
        read();
        await service.options();
        expect(read()).toEqual([]);

        appendFileSync(join(root, path), '\n');

        await service.options();
        expect(read()).toEqual(expected);
      });

      it.each([
        ['size', '# longer than before', 1_000],
        ['modified time', '# old', 2_000],
      ])('notices a change of %s alone', async (_what, text, seconds) => {
        const path = inScope('a', 'SCOPE');
        write(path, '# old');
        utimesSync(join(root, path), 1_000, 1_000);
        await service.options();
        read();
        await service.options();
        expect(read()).toEqual([]);

        write(path, text);
        utimesSync(join(root, path), seconds, seconds);

        await service.options();
        expect(read()).toEqual(IN_A);
      });

      it('reads again a file that changed while it was being read', async () => {
        resolve.mockImplementationOnce((...args) => {
          const before = reallyResolve(...args);
          write(inScope('a', 'KNOWLEDGE'), RULE_CONFLICT);
          return before;
        });
        await service.options();

        expect(await blocked()).toMatchObject({
          'a/closest': 'AUTHORING_RULE_CONFLICT',
          'a/read-your-opponent': 'AUTHORING_RULE_CONFLICT',
        });
      });

      it('keeps a refusal with its code and its message', async () => {
        write(
          inScope('a', 'EXEMPLARS'),
          '<!-- AKWAAN_EXEMPLAR_META {oops} -->',
        );
        const first = await service.options();
        expect(read()).toEqual(ALL);
        expect(first.scopes[0].mechanics[0]).toMatchObject({
          eligible: false,
          blockedCode: 'EXEMPLAR_METADATA_INVALID',
          blockedReason: expect.stringContaining('malformed metadata JSON'),
        });

        expect(await service.options()).toEqual(first);
        expect(read()).toEqual([]);
      });

      it('throws any other error, and does not keep it', async () => {
        resolve.mockImplementationOnce(() => {
          throw new Error('disk');
        });
        await expect(service.options()).rejects.toThrow('disk');
        read();

        const { scopes } = await service.options();
        expect(read()).toEqual(ALL);
        expect(scopes.map((scope) => scope.eligible)).toEqual([true, true]);
      });

      it('lets a timer fire before the first call finishes', async () => {
        resolve.mockImplementation((...args) => {
          const until = performance.now() + 5;
          while (performance.now() < until);
          return reallyResolve(...args);
        });
        let fired = false;
        setTimeout(() => (fired = true), 1);

        await service.options();
        expect(fired).toBe(true);
      });

      it('shares the work between two calls at once', async () => {
        const [first, second] = await Promise.all([
          service.options(),
          service.options(),
        ]);
        expect(second).toEqual(first);
        expect(read()).toEqual(ALL);
      });

      it('shows a Scope archived between two calls at once', async () => {
        await service.options();
        read();

        runtimeScopes[0].status = WorldContentStatus.ARCHIVED;

        expect(await blocked()).toEqual({
          'a/closest': 'SCOPE_ARCHIVED',
          'a/read-your-opponent': 'SCOPE_ARCHIVED',
          'b/closest': null,
          'b/read-your-opponent': null,
        });
        expect(read()).toEqual([]);
      });
    });
  });

  describe('Preflight plan digest, drift detection, and specification hashing', () => {
    it('produces distinct requestHashes and planDigests when difficulty, guidance, model, temperature, or count changes', async () => {
      const { service: s1 } = build('read-your-opponent');
      const base = await s1.preflight({
        ...request('read-your-opponent'),
        difficulty: 'mixed',
        batchGuidance: 'Focus on word roots.',
      });
      const diffEasy = await s1.preflight({
        ...request('read-your-opponent'),
        difficulty: 'easy',
        batchGuidance: 'Focus on word roots.',
      });
      const diffGuidance = await s1.preflight({
        ...request('read-your-opponent'),
        difficulty: 'mixed',
        batchGuidance: 'Focus on proverbs.',
      });
      const diffCount = await s1.preflight({
        ...request('read-your-opponent'),
        targetCount: 5,
        difficulty: 'mixed',
        batchGuidance: 'Focus on word roots.',
      });
      const { service: sModel } = build('read-your-opponent', {
        ENGINE_GENERATION_MODEL: 'fake-model-v2',
      });
      const diffModel = await sModel.preflight({
        ...request('read-your-opponent'),
        difficulty: 'mixed',
        batchGuidance: 'Focus on word roots.',
      });
      const { service: sTemp } = build('read-your-opponent', {
        ENGINE_GENERATION_TEMPERATURE: '0.4',
      });
      const diffTemp = await sTemp.preflight({
        ...request('read-your-opponent'),
        difficulty: 'mixed',
        batchGuidance: 'Focus on word roots.',
      });

      const hashes = [
        computeGenerationRequestHash(base.generationSpec!),
        computeGenerationRequestHash(diffEasy.generationSpec!),
        computeGenerationRequestHash(diffGuidance.generationSpec!),
        computeGenerationRequestHash(diffCount.generationSpec!),
        computeGenerationRequestHash(diffModel.generationSpec!),
        computeGenerationRequestHash(diffTemp.generationSpec!),
      ];
      expect(new Set(hashes).size).toBe(hashes.length);

      const digests = [
        base.planDigest,
        diffEasy.planDigest,
        diffGuidance.planDigest,
        diffCount.planDigest,
        diffModel.planDigest,
        diffTemp.planDigest,
      ];
      expect(new Set(digests).size).toBe(digests.length);
    });

    it('rejects submission when planDigest is missing or has drifted since preflight', async () => {
      const jobs = {
        submit: jest.fn(async () => ({ jobId: 'job-1', created: true })),
      };
      const contexts = {
        resolve: jest.fn(() => context('read-your-opponent')),
      };
      const config = makeConfig();
      const budget = {
        snapshot: jest.fn(async () => budgetSnapshot),
        estimate: jest.fn(() => 1_000),
      };
      const service = new EngineJobAdminService(
        {} as never,
        jobs as never,
        budget as never,
        contexts as never,
        {} as never,
        config,
      );

      const plan = await service.preflight({
        ...request('read-your-opponent'),
        difficulty: 'easy',
        batchGuidance: 'Keep stems concise.',
      });

      // Missing planDigest -> 400 PREFLIGHT_PLAN_DIGEST_REQUIRED
      await expect(
        service.submit({
          ...request('read-your-opponent'),
          difficulty: 'easy',
          batchGuidance: 'Keep stems concise.',
        }),
      ).rejects.toMatchObject({
        response: {
          code: 'PREFLIGHT_PLAN_DIGEST_REQUIRED',
        },
      });

      // Drifted guidance with old planDigest -> 409 PREFLIGHT_PLAN_DRIFT
      await expect(
        service.submit({
          ...request('read-your-opponent'),
          difficulty: 'easy',
          batchGuidance: 'Changed guidance after preflight.',
          planDigest: plan.planDigest,
        }),
      ).rejects.toMatchObject({
        response: {
          code: 'PREFLIGHT_PLAN_DRIFT',
        },
      });
      expect(jobs.submit).not.toHaveBeenCalled();

      // Exact matching planDigest succeeds and attributes authenticated Admin
      const submitted = await service.submit(
        {
          ...request('read-your-opponent'),
          difficulty: 'easy',
          batchGuidance: 'Keep stems concise.',
          planDigest: plan.planDigest,
        },
        {
          actorId: 'admin-42',
          actorEmail: 'admin42@akwaan.test',
        },
      );

      expect(submitted).toMatchObject({
        jobId: 'job-1',
        created: true,
        planDigest: plan.planDigest,
        createdBy: 'admin-42',
        createdByEmail: 'admin42@akwaan.test',
      });
      expect(jobs.submit).toHaveBeenCalledWith(
        expect.objectContaining({
          planDigest: plan.planDigest,
          createdBy: 'admin-42',
          createdByEmail: 'admin42@akwaan.test',
        }),
      );
    });
  });

  describe('Candidate count limits, difficulty, guidance, and provider fail-closed guards', () => {
    it('rejects candidate counts exceeding configured capacity rather than truncating', async () => {
      const { service } = build('read-your-opponent', {
        ENGINE_BATCH_SIZE: '10',
      });

      const preflight = await service.preflight({
        ...request('read-your-opponent'),
        targetCount: 11,
      });
      expect(preflight.resolvable).toBe(false);
      expect(preflight.blockedCode).toBe('CANDIDATE_COUNT_EXCEEDS_CAPACITY');

      await expect(
        service.submit({
          ...request('read-your-opponent'),
          targetCount: 11,
        }),
      ).rejects.toMatchObject({
        response: {
          code: 'CANDIDATE_COUNT_EXCEEDS_CAPACITY',
        },
      });
    });

    it('rejects difficulty selection for closest and rejects quality-judge "hard" for RYO', async () => {
      const { service: closestService } = build('closest');
      const closestPreflight = await closestService.preflight({
        ...request('closest'),
        difficulty: 'easy',
      });
      expect(closestPreflight.resolvable).toBe(false);
      expect(closestPreflight.blockedCode).toBe(
        'DIFFICULTY_SELECTION_NOT_SUPPORTED',
      );

      const { service: ryoService } = build('read-your-opponent');
      const ryoHardPreflight = await ryoService.preflight({
        ...request('read-your-opponent'),
        difficulty: 'hard',
      });
      expect(ryoHardPreflight.resolvable).toBe(false);
      expect(ryoHardPreflight.blockedCode).toBe('INVALID_DIFFICULTY_SELECTION');
    });

    it('rejects batchGuidance exceeding 1,000 characters', async () => {
      const { service } = build('read-your-opponent');
      const overLimit = 'أ'.repeat(1001);

      const preflight = await service.preflight({
        ...request('read-your-opponent'),
        batchGuidance: overLimit,
      });
      expect(preflight.resolvable).toBe(false);
      expect(preflight.blockedCode).toBe('BATCH_GUIDANCE_TOO_LONG');

      await expect(
        service.submit({
          ...request('read-your-opponent'),
          batchGuidance: overLimit,
        }),
      ).rejects.toMatchObject({
        response: {
          code: 'BATCH_GUIDANCE_TOO_LONG',
        },
      });
    });

    it('fails closed on submission when engine, provider, model, live flag, or pricing is incomplete', async () => {
      const jobs = { submit: jest.fn() };
      const contexts = {
        resolve: jest.fn(() => context('read-your-opponent')),
      };

      // 1. Engine disabled
      const disabledService = new EngineJobAdminService(
        {} as never,
        jobs as never,
        {
          snapshot: jest.fn(async () => budgetSnapshot),
          estimate: jest.fn(() => 1000),
        } as never,
        contexts as never,
        {} as never,
        makeConfig({ CONTENT_ENGINE_ENABLED: 'false' }),
      );
      await expect(
        disabledService.submit(request('read-your-opponent')),
      ).rejects.toMatchObject({
        response: { code: 'ENGINE_DISABLED' },
      });

      // 2. Live provider flag disabled for non-fake provider
      const liveDisabledService = new EngineJobAdminService(
        {} as never,
        jobs as never,
        {
          snapshot: jest.fn(async () => budgetSnapshot),
          estimate: jest.fn(() => 1000),
        } as never,
        contexts as never,
        {} as never,
        makeConfig({
          ENGINE_PROVIDER_NAME: 'openrouter',
          ENGINE_LIVE_PROVIDER_ENABLED: 'false',
        }),
      );
      await expect(
        liveDisabledService.submit(request('read-your-opponent')),
      ).rejects.toMatchObject({
        response: { code: 'LIVE_PROVIDER_DISABLED' },
      });

      // 3. Pricing missing
      const unpricedService = new EngineJobAdminService(
        {} as never,
        jobs as never,
        {
          snapshot: jest.fn(async () => budgetSnapshot),
          estimate: jest.fn(() => {
            throw new PricingUnavailableError('fake', 'fake-model');
          }),
        } as never,
        contexts as never,
        {} as never,
        makeConfig(),
      );
      await expect(
        unpricedService.submit(request('read-your-opponent')),
      ).rejects.toMatchObject({
        response: { code: 'PRICING_NOT_CONFIGURED' },
      });

      expect(jobs.submit).not.toHaveBeenCalled();
    });
  });

  describe('Exact-job execution and legacy job fail-closed provenance', () => {
    it('executes only the exact targeted jobId and attributes execution to the authenticated Admin', async () => {
      const { service: preflightService } = build('read-your-opponent');
      const plan = await preflightService.preflight(
        request('read-your-opponent'),
      );

      const jobs = {
        findById: jest.fn(async (id: string) =>
          id === 'job-target'
            ? {
                _id: 'job-target',
                status: 'queued',
                mechanicKey: 'read-your-opponent',
                worldKey: 'puzzles',
                scopeKey: 'wordplay-letters',
                targetCount: 3,
                cancellationRequested: false,
                generationSpec: plan.generationSpec,
              }
            : null,
        ),
      };
      const orchestrator = {
        runJob: jest.fn(async (jobId: string) => ({ jobId })),
        runNext: jest.fn(),
      };
      const service = new EngineJobAdminService(
        {} as never,
        jobs as never,
        {} as never,
        {} as never,
        orchestrator as never,
        makeConfig(),
      );

      const res = await service.runJob('job-target', {
        actorId: 'admin-99',
        actorEmail: 'admin99@akwaan.test',
      });

      expect(res).toEqual({ jobId: 'job-target', alreadyRunning: false });
      expect(orchestrator.runJob).toHaveBeenCalledWith(
        'job-target',
        'admin:admin-99',
        {
          actorId: 'admin-99',
          actorEmail: 'admin99@akwaan.test',
        },
      );
      expect(orchestrator.runNext).not.toHaveBeenCalled();
    });

    it('fails closed when attempting to execute a legacy job without complete generationSpec, while keeping status() readable', async () => {
      const legacyJob = {
        _id: 'legacy-job-1',
        status: 'queued',
        pipelineStage: 'queued',
        attempts: 0,
        mechanicKey: 'read-your-opponent',
        worldKey: 'puzzles',
        scopeKey: 'wordplay-letters',
        targetCount: 3,
        cancellationRequested: false,
        awaitingReviewReason: null,
        lastError: null,
        // No generationSpec persisted on legacy record
      };
      const candidates = {
        aggregate: jest.fn(async () => []),
      };
      const jobs = {
        findById: jest.fn(async () => legacyJob),
      };
      const budget = {
        spentForJob: jest.fn(async () => ({
          spentMicros: 0,
          reservedMicros: 0,
          calls: 0,
        })),
      };
      const orchestrator = {
        runJob: jest.fn(),
      };
      const service = new EngineJobAdminService(
        candidates as never,
        jobs as never,
        budget as never,
        {} as never,
        orchestrator as never,
        makeConfig(),
      );

      const status = await service.status('legacy-job-1');
      expect(status).toMatchObject({
        jobId: 'legacy-job-1',
        status: 'queued',
        provenanceComplete: false,
        generationSpec: null,
      });

      await expect(
        service.runJob('legacy-job-1', {
          actorId: 'admin-1',
          actorEmail: 'admin1@akwaan.test',
        }),
      ).rejects.toMatchObject({
        response: {
          code: 'JOB_PROVENANCE_INSUFFICIENT',
        },
      });
      expect(orchestrator.runJob).not.toHaveBeenCalled();
    });
  });

  describe('Cost planning parity with execution (prompt composition, token limits, conditional judge allowance)', () => {
    it('computes preflight cost from the actual composed prompt and outputTokensPerCandidate, and includes judge cost even when the fact retriever is disabled', async () => {
      const estimateCalls: Array<{
        provider: string;
        model: string;
        callsExpected: number;
        expected: { promptTokens: number; maxOutputTokens: number };
      }> = [];
      const budget = {
        snapshot: jest.fn(async () => budgetSnapshot),
        estimate: jest.fn(
          (call: {
            provider: string;
            model: string;
            callsExpected: number;
            expected: { promptTokens: number; maxOutputTokens: number };
          }) => {
            estimateCalls.push(call);
            return (
              call.callsExpected *
              (call.expected.promptTokens + call.expected.maxOutputTokens)
            );
          },
        ),
        batchCapMicros: jest.fn(() => 100_000_000),
      };
      const contexts = {
        resolve: jest.fn(() => ({
          ...context('read-your-opponent'),
          global: 'GLOBAL RULES TEXT',
          mechanic: 'RYO MECHANIC SKILL TEXT',
          world: 'WORLD PROFILE TEXT',
          scope: 'SCOPE PROFILE TEXT',
          knowledge: 'SCOPE KNOWLEDGE TEXT',
          exemplars: 'EXEMPLAR TEXT',
        })),
      };
      const config = makeConfig({
        ENGINE_OUTPUT_TOKENS_PER_CANDIDATE: '950',
        ENGINE_QUALITY_MODEL: 'quality-judge-v1',
      });

      const serviceWithoutRetriever = new EngineJobAdminService(
        {} as never,
        {} as never,
        budget as never,
        contexts as never,
        {} as never,
        config,
      );

      const preflightWithoutGuidance = await serviceWithoutRetriever.preflight({
        ...request('read-your-opponent'),
        targetCount: 4,
      });

      // Retrieval is off, so claims stay UNRESOLVED and the judge still runs.
      expect(preflightWithoutGuidance.judgeEligible).toBe(true);
      expect(preflightWithoutGuidance.conditionalJudgeEstimatedMicros).toBe(
        preflightWithoutGuidance.maxJudgeEstimatedMicros,
      );
      expect(preflightWithoutGuidance.estimatedMicros).toBe(
        preflightWithoutGuidance.generationEstimatedMicros! +
          preflightWithoutGuidance.maxJudgeEstimatedMicros!,
      );
      expect(preflightWithoutGuidance.maxJudgeEstimatedMicros).toBeGreaterThan(
        0,
      );

      // Verify exact token ceiling: 4 candidates * 950 tokens = 3800 maxOutputTokens for generation
      // and 4 candidates * QUALITY_JUDGE_MAX_OUTPUT_TOKENS for quality judge pricing validation
      const genCall = estimateCalls.find(
        (c) =>
          c.model === 'fake-model' && c.expected.maxOutputTokens === 4 * 950,
      );
      const judgeCall = estimateCalls.find(
        (c) =>
          c.model === 'quality-judge-v1' &&
          c.callsExpected === 4 &&
          c.expected.maxOutputTokens === QUALITY_JUDGE_MAX_OUTPUT_TOKENS,
      );
      expect(genCall).toBeDefined();
      expect(judgeCall).toBeDefined();

      // Adding operator batchGuidance lengthens the composed prompt and increases generationPromptTokens & estimatedMicros
      const preflightWithGuidance = await serviceWithoutRetriever.preflight({
        ...request('read-your-opponent'),
        targetCount: 4,
        batchGuidance: 'Focus on classical Arabic poetry and literary figures.',
      });
      expect(preflightWithGuidance.generationEstimatedMicros).toBeGreaterThan(
        preflightWithoutGuidance.generationEstimatedMicros!,
      );
      expect(preflightWithGuidance.planDigest).not.toBe(
        preflightWithoutGuidance.planDigest,
      );

      // The retriever changes nothing: every candidate can reach the judge (1 call per candidate)
      const serviceWithRetriever = new EngineJobAdminService(
        {} as never,
        {} as never,
        budget as never,
        contexts as never,
        {} as never,
        config,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        { retrieve: jest.fn() } as never,
      );

      const preflightWithRetriever = await serviceWithRetriever.preflight({
        ...request('read-your-opponent'),
        targetCount: 4,
      });

      expect(preflightWithRetriever.judgeEligible).toBe(true);
      expect(preflightWithRetriever.conditionalJudgeEstimatedMicros).toBe(
        preflightWithRetriever.maxJudgeEstimatedMicros,
      );
      expect(preflightWithRetriever.estimatedMicros).toBe(
        preflightWithRetriever.generationEstimatedMicros! +
          preflightWithRetriever.conditionalJudgeEstimatedMicros!,
      );
    });

    it('includes Section 7 creative slot directives in preflight and submit cost estimation to match runtime CandidateGeneratorService reservation (C-9)', async () => {
      const resolvedCtx = {
        ...context('read-your-opponent'),
        global: 'GLOBAL RULES TEXT',
        mechanic: 'RYO MECHANIC SKILL TEXT',
        world: 'WORLD PROFILE TEXT',
        scope: 'SCOPE PROFILE TEXT',
        knowledge: 'SCOPE KNOWLEDGE TEXT',
        exemplars: 'EXEMPLAR TEXT',
      };
      const canonicalCatalog = {
        version: 1 as const,
        worldKey: 'puzzles',
        scopeKey: 'wordplay-letters',
        digest: 'f'.repeat(64),
        structuredSources: ['profiles/puzzles/wordplay.md'],
        families: [
          {
            familyKey: 'anagram-rearrange',
            name: 'إعادة ترتيب الحروف',
            description: 'تكوين كلمة من حروف مبعثرة',
            playerSolve: 'إعادة ترتيب الحروف المحددة للوصول إلى الكلمة الصحيحة',
            scopeKey: 'wordplay-letters',
            worldKey: 'puzzles',
            modality: 'letter-permutation',
            source: 'profiles/puzzles/wordplay.md',
            mechanicFit: { 'read-your-opponent': 'EXCELLENT' as const },
          },
        ],
      };

      const contexts = {
        resolve: jest.fn(() => resolvedCtx),
        resolveCanonicalFamiliesForScope: jest.fn(() => canonicalCatalog),
      };
      const historicalCoverage = {
        getCoverage: jest.fn(async () => ({
          worldKey: 'puzzles',
          scopeKey: 'wordplay-letters',
          totals: {
            operationalApproved: 0,
            humanApproved: 0,
            approvalUnknown: 0,
            uniquePlayable: 0,
            uniquePending: 0,
            uniqueUnclassified: 0,
            uniqueApproved: 0,
          },
          families: {},
          warnings: [],
        })),
      };

      const config = makeConfig({
        ENGINE_OUTPUT_TOKENS_PER_CANDIDATE: '800',
        ENGINE_QUALITY_MODEL: 'quality-judge-v1',
      });

      // Price = 1 micro per expected token (promptTokens + maxOutputTokens)
      const estimateFn = (call: {
        callsExpected: number;
        expected: { promptTokens: number; maxOutputTokens: number };
      }) =>
        call.callsExpected *
        (call.expected.promptTokens + call.expected.maxOutputTokens);

      let batchCap = 100_000_000;
      const budget = {
        snapshot: jest.fn(async () => budgetSnapshot),
        estimate: jest.fn(estimateFn),
        batchCapMicros: jest.fn(() => batchCap),
        reserve: jest.fn(
          async (input: {
            expected: { promptTokens: number; maxOutputTokens: number };
          }) => ({
            reservedMicros:
              input.expected.promptTokens + input.expected.maxOutputTokens,
          }),
        ),
        settle: jest.fn(async () => undefined),
      };
      const jobs = {
        submit: jest.fn(async () => ({ jobId: 'job-c9', created: true })),
        holdsLease: jest.fn(async () => true),
      };

      const adminService = new EngineJobAdminService(
        {} as never,
        jobs as never,
        budget as never,
        contexts as never,
        {} as never,
        config,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        historicalCoverage as never,
      );

      const preflight = await adminService.preflight({
        ...request('read-your-opponent'),
        targetCount: 3,
      });

      expect(preflight.generationPlan?.slots).toHaveLength(3);

      // Compute what a slot-less V1 prompt would have estimated vs the slot-inclusive prompt
      const slotlessPrompt = composeGenerationPrompt(
        resolvedCtx as never,
        3,
        'multiple_choice',
        {
          difficulty: preflight.generationSpec!.difficulty,
          ryoDifficultyTargets: preflight.generationSpec!.ryoDifficultyTargets,
          batchGuidance: preflight.generationSpec!.batchGuidance,
        },
      );
      const slotlessGenerationMicros =
        estimateGenerationPromptTokens(slotlessPrompt) +
        preflight.generationSpec!.maxOutputTokens;

      expect(preflight.generationEstimatedMicros).toBeGreaterThan(
        slotlessGenerationMicros,
      );

      // Verify runtime CandidateGeneratorService.generate reserves the exact same promptTokens & micros
      const generator = new CandidateGeneratorService(
        {
          updateOne: jest.fn(() => ({
            exec: async () => ({}),
          })),
        } as never,
        jobs as never,
        budget as never,
        config,
        {
          generateText: jest.fn(async () => ({
            text: JSON.stringify({
              candidates: [1, 2, 3].map((idx) => ({
                slotIndex: idx - 1,
                familyKey: 'anagram-rearrange',
                difficulty: 'medium',
                prompt: `سؤال تجريبي رقم ${idx} مع نص كافٍ للتحقق؟`,
                options: [
                  { id: 'a', label: 'خيار أ' },
                  { id: 'b', label: 'خيار ب' },
                  { id: 'c', label: 'خيار ج' },
                  { id: 'd', label: 'خيار د' },
                ],
                correctOptionId: 'a',
                explanation:
                  'تفسير واضح يشرح سبب صحة الإجابة الأولى بشكل مباشر.',
                bluffHook:
                  'فخ نفسي مقنع يجعل الخيارات الأخرى تبدو جذابة للمنافس.',
                factualClaims: ['ادعاء تجريبي'],
              })),
            }),
            model: 'fake-model',
            usage: { promptTokens: 500, completionTokens: 400 },
          })),
        } as never,
      );

      await generator.generate({
        jobId: 'job-c9',
        leaseEpoch: 1,
        attempt: 1,
        context: resolvedCtx as never,
        count: 3,
        generationPlan: preflight.generationPlan,
        generationSpec: preflight.generationSpec,
      });

      expect(budget.reserve).toHaveBeenCalledTimes(1);
      const reserveInput = budget.reserve.mock.calls[0][0];
      const runtimeReservedMicros =
        reserveInput.expected.promptTokens +
        reserveInput.expected.maxOutputTokens;
      expect(runtimeReservedMicros).toBe(preflight.generationEstimatedMicros);

      // Submit with the preflight planDigest succeeds because submit() resolves the same generationPlan
      const submitted = await adminService.submit({
        ...request('read-your-opponent'),
        targetCount: 3,
        planDigest: preflight.planDigest,
      });
      expect(submitted.planDigest).toBe(preflight.planDigest);

      // If batchCap sits between the slot-less estimate and the real slot-inclusive estimate,
      // both preflight and submit must block with BATCH_CAP_EXCEEDED
      batchCap =
        slotlessGenerationMicros + preflight.maxJudgeEstimatedMicros! + 10;
      expect(batchCap).toBeLessThan(preflight.totalEstimatedMicros!);

      const cappedPreflight = await adminService.preflight({
        ...request('read-your-opponent'),
        targetCount: 3,
      });
      expect(cappedPreflight.withinBatchCap).toBe(false);
      expect(cappedPreflight.submissionReady).toBe(false);
      expect(cappedPreflight.blockedCode).toBe('BATCH_CAP_EXCEEDED');

      await expect(
        adminService.submit({
          ...request('read-your-opponent'),
          targetCount: 3,
          planDigest: cappedPreflight.planDigest,
        }),
      ).rejects.toMatchObject({
        response: { code: 'BATCH_CAP_EXCEEDED' },
      });
    });
  });

  describe('Read-only paginated job listing (listJobs)', () => {
    it('returns jobs ordered newest-first with candidate status counts, ledger spend, and nextCursor', async () => {
      const { service: preflightService } = build('read-your-opponent');
      const plan = await preflightService.preflight(
        request('read-your-opponent'),
      );

      const jobRows = [
        {
          _id: '671000000000000000000002',
          mechanicKey: 'read-your-opponent',
          worldKey: 'puzzles',
          scopeKey: 'wordplay-letters',
          targetCount: 3,
          status: 'awaiting_review',
          pipelineStage: 'awaiting_review',
          attempts: 1,
          cancellationRequested: false,
          awaitingReviewReason: '3 of 3 candidates await human review',
          lastError: null,
          specVersion: 1,
          generationSpec: plan.generationSpec,
          planDigest: plan.planDigest,
          createdBy: 'admin-1',
          createdByEmail: 'admin1@akwaan.test',
          lastExecutedBy: 'admin-1',
          lastExecutedByEmail: 'admin1@akwaan.test',
          createdAt: new Date('2026-04-20T10:05:00.000Z'),
          updatedAt: new Date('2026-04-20T10:06:00.000Z'),
        },
        {
          _id: '671000000000000000000001',
          mechanicKey: 'closest',
          worldKey: 'puzzles',
          scopeKey: 'wordplay-letters',
          targetCount: 2,
          status: 'queued',
          pipelineStage: 'pending',
          attempts: 0,
          cancellationRequested: false,
          awaitingReviewReason: null,
          lastError: null,
          specVersion: null,
          generationSpec: null,
          planDigest: null,
          createdBy: null,
          createdByEmail: null,
          lastExecutedBy: null,
          lastExecutedByEmail: null,
          createdAt: new Date('2026-04-20T10:00:00.000Z'),
          updatedAt: new Date('2026-04-20T10:00:00.000Z'),
        },
      ];

      const jobs = {
        list: jest.fn(async () => ({
          items: jobRows,
          nextCursor: '671000000000000000000001',
        })),
      };
      const candidates = {
        aggregate: jest.fn(async () => [
          {
            _id: {
              jobId: '671000000000000000000002',
              status: 'awaiting_review',
            },
            count: 3,
          },
        ]),
      };
      const budget = {
        spentForJob: jest.fn(async (jobId: string) =>
          jobId === '671000000000000000000002'
            ? { spentMicros: 250_000, reservedMicros: 0, calls: 1 }
            : { spentMicros: 0, reservedMicros: 0, calls: 0 },
        ),
      };

      const service = new EngineJobAdminService(
        candidates as never,
        jobs as never,
        budget as never,
        {} as never,
        {} as never,
        makeConfig(),
      );

      const res = await service.listJobs({ limit: 2, worldKey: 'puzzles' });

      expect(jobs.list).toHaveBeenCalledWith({ limit: 2, worldKey: 'puzzles' });
      expect(res.nextCursor).toBe('671000000000000000000001');
      expect(res.items).toHaveLength(2);
      expect(res.items[0]).toMatchObject({
        jobId: '671000000000000000000002',
        worldKey: 'puzzles',
        scopeKey: 'wordplay-letters',
        mechanicKey: 'read-your-opponent',
        targetCount: 3,
        status: 'awaiting_review',
        provenanceComplete: true,
        candidates: { awaiting_review: 3 },
        spentMicros: 250_000,
        spentSar: 0.25,
      });
      expect(res.items[1]).toMatchObject({
        jobId: '671000000000000000000001',
        mechanicKey: 'closest',
        status: 'queued',
        provenanceComplete: false,
        candidates: {},
        spentMicros: 0,
      });
    });
  });

  describe('Authoring options runtime packaging regression', () => {
    it('throws AuthoringContextUnavailableError(AUTHORING_MANIFEST_MISSING) when manifest is missing from root', () => {
      const missingContexts = new AuthoringContextService({
        get: () => '/nonexistent-docker-runtime-dir',
      } as unknown as ConfigService);
      expect(() => missingContexts.catalog()).toThrow(
        AuthoringContextUnavailableError,
      );
      try {
        missingContexts.catalog();
      } catch (error) {
        expect((error as AuthoringContextUnavailableError).code).toBe(
          'AUTHORING_MANIFEST_MISSING',
        );
      }
    });

    it('resolves catalog cleanly when authoring root is correctly pointed to repository root', () => {
      const validContexts = new AuthoringContextService({
        get: (key: string) =>
          key === 'ENGINE_AUTHORING_ROOT' ? undefined : undefined,
      } as unknown as ConfigService);
      const catalog = validContexts.catalog();
      expect(catalog.globalProfilePresent).toBe(true);
      expect(catalog.worlds.length).toBeGreaterThan(0);
      expect(catalog.mechanics.length).toBeGreaterThan(0);
    });
  });

  describe('Slice 3D: Preflight lifecycle, performance & creative plan safety', () => {
    it('preflight is strictly read-only and performs no job creation, lease acquisition, or LLM provider calls', async () => {
      const candidates = {
        create: jest.fn(),
        findOneAndUpdate: jest.fn(),
      };
      const jobs = {
        create: jest.fn(),
        findOneAndUpdate: jest.fn(),
        save: jest.fn(),
      };
      const orchestrator = {
        runJob: jest.fn(),
      };
      const aiProvider = {
        generateCandidates: jest.fn(),
      };

      const budget = {
        snapshot: jest.fn(async () => budgetSnapshot),
        estimate: jest.fn(() => 1_000),
        batchCapMicros: jest.fn(() => 100_000),
      };

      const contexts = {
        resolve: jest.fn(() => context('read-your-opponent')),
      };

      const service = new EngineJobAdminService(
        candidates as never,
        jobs as never,
        budget as never,
        contexts as never,
        orchestrator as never,
        makeConfig(),
        undefined,
        undefined,
        undefined,
        undefined,
        aiProvider as never,
      );

      const result = await service.preflight(request('read-your-opponent'));

      expect(result.resolvable).toBe(true);
      expect(result.submissionReady).toBe(true);

      // Verify ZERO writes, ZERO lease acquisition, ZERO LLM calls
      expect(candidates.create).not.toHaveBeenCalled();
      expect(candidates.findOneAndUpdate).not.toHaveBeenCalled();
      expect(jobs.create).not.toHaveBeenCalled();
      expect(jobs.findOneAndUpdate).not.toHaveBeenCalled();
      expect(jobs.save).not.toHaveBeenCalled();
      expect(orchestrator.runJob).not.toHaveBeenCalled();
      expect(aiProvider.generateCandidates).not.toHaveBeenCalled();
    });

    it('repeated preflight calls with identical source snapshots are deterministic', async () => {
      const { service } = build('read-your-opponent');

      const preflight1 = await service.preflight(request('read-your-opponent'));
      const preflight2 = await service.preflight(request('read-your-opponent'));

      expect(preflight1.planDigest).toBe(preflight2.planDigest);
      expect(preflight1.generationPlan?.digest).toBe(
        preflight2.generationPlan?.digest,
      );
      expect(preflight1.generationPlan?.slots).toEqual(
        preflight2.generationPlan?.slots,
      );
      expect(preflight1.generationSpec).toEqual(preflight2.generationSpec);
      expect(preflight1.estimatedMicros).toBe(preflight2.estimatedMicros);
    });

    it('returns supported V1 fallback plan without slots when canonical catalog is absent', async () => {
      const { service } = build('closest');

      const result = await service.preflight(request('closest'));

      expect(result.resolvable).toBe(true);
      expect(result.generationPlan).toBeDefined();
      expect(result.generationPlan?.digest).toMatch(/^[a-f0-9]{64}$/);
      // When catalog is absent for closest in this test setup, slots is undefined/empty
      expect(result.generationPlan?.slots ?? []).toHaveLength(0);
    });

    it('status returns exact persisted pinnedPlan from stageCheckpoints.context_resolved', async () => {
      const mockPinnedPlan = {
        worldKey: 'puzzles',
        scopeKey: 'wordplay-letters',
        mechanicKey: 'read-your-opponent',
        count: 3,
        difficulty: 'mixed',
        digest: 'sha256-pinned-plan-digest-1234',
        slots: [
          {
            slotIndex: 0,
            familyKey: 'letter-count',
            familyNameAr: 'عد الأحرف',
            mode: 'exploitation' as const,
            difficulty: 'easy' as const,
            cognitiveTask: 'عد الحروف',
            creativeAngle: 'سهل',
            mechanicFit: 'natural' as const,
            selectionReason: 'تغطية منخفضة',
          },
        ],
      };

      const jobs = {
        findById: jest.fn(async (id: string) => ({
          _id: id,
          jobId: id,
          worldKey: 'puzzles',
          scopeKey: 'wordplay-letters',
          mechanicKey: 'read-your-opponent',
          targetCount: 3,
          status: 'awaiting_review',
          pipelineStage: 'review',
          attempts: 1,
          stageCheckpoints: {
            context_resolved: {
              pinnedPlan: mockPinnedPlan,
            },
          },
        })),
      };

      const budget = {
        spentForJob: jest.fn(async () => ({
          spentMicros: 0,
          reservedMicros: 0,
          calls: 0,
        })),
      };

      const candidates = {
        aggregate: jest.fn(async () => []),
      };

      const service = new EngineJobAdminService(
        candidates as never,
        jobs as never,
        budget as never,
        {} as never,
        {} as never,
        makeConfig(),
      );

      const status = await service.status('job-pinned-test');
      expect(status?.pinnedPlan).toEqual(mockPinnedPlan);
    });

    it('status returns pinnedPlan: null for legacy jobs without checkpoints (no fabricated plan)', async () => {
      const jobs = {
        findById: jest.fn(async (id: string) => ({
          _id: id,
          jobId: id,
          worldKey: 'puzzles',
          scopeKey: 'wordplay-letters',
          mechanicKey: 'read-your-opponent',
          targetCount: 3,
          status: 'completed',
          pipelineStage: 'completed',
          attempts: 1,
        })),
      };

      const budget = {
        spentForJob: jest.fn(async () => ({
          spentMicros: 0,
          reservedMicros: 0,
          calls: 0,
        })),
      };

      const candidates = {
        aggregate: jest.fn(async () => []),
      };

      const service = new EngineJobAdminService(
        candidates as never,
        jobs as never,
        budget as never,
        {} as never,
        {} as never,
        makeConfig(),
      );

      const status = await service.status('job-legacy-test');
      expect(status?.pinnedPlan).toBeNull();
    });

    it('preflight response contains only necessary UI fields and excludes internal secrets/credentials', async () => {
      const { service } = build('read-your-opponent');

      const result = await service.preflight(request('read-your-opponent'));

      const resultRecord = result as unknown as Record<string, unknown>;
      expect(resultRecord.apiKey).toBeUndefined();
      expect(resultRecord.secret).toBeUndefined();
      expect(resultRecord.password).toBeUndefined();
      expect(resultRecord.systemPrompt).toBeUndefined();
      expect(resultRecord.authorizationHeader).toBeUndefined();
    });
  });
});

describe('automatic batches', () => {
  const MECHANIC = 'read-your-opponent';
  const family = (over: object = {}) => ({
    familyKey: 'f',
    name: 'عائلة لها بنك',
    description: 'خمسة أسئلة ثابتة',
    playerSolve: 'اعرف الجواب',
    scopeKey: 'wordplay-letters',
    worldKey: 'puzzles',
    modality: 'text',
    source: 'KNOWLEDGE.md',
    mechanicFit: { [MECHANIC]: 'EXCELLENT' },
    bank: ['a', 'b', 'c', 'd', 'e'].map((key) => ({ key, brief: key })),
    ...over,
  });
  const made = (key: string, over: object = {}) => ({
    draft: { metadata: { entityId: familyBankEntityId('f', key) } },
    mechanicKeys: [MECHANIC],
    ...over,
  });
  const automatic = (over: object = {}) => ({
    ...request(MECHANIC),
    automatic: { leaveOutFamilyKeys: ['x'] },
    ...over,
  });

  /** The real planner over one Scope's families and history. */
  const setUp = ({
    families = [family()] as object[],
    history = [made('a'), made('b')] as object[],
    status = 'COMPLETE',
    approved = {} as Record<string, number>,
  } = {}) => {
    const { service, contexts } = build(MECHANIC);
    Object.assign(contexts, {
      resolveCanonicalFamiliesForScope: () => ({
        version: 1,
        worldKey: 'puzzles',
        scopeKey: 'wordplay-letters',
        digest: 'f'.repeat(64),
        structuredSources: ['KNOWLEDGE.md'],
        families,
      }),
    });
    const planner = new GenerationPlannerService(
      contexts as never,
      {
        getCoverage: async () => ({
          worldKey: 'puzzles',
          scopeKey: 'wordplay-letters',
          totals: {},
          families: Object.fromEntries(
            Object.entries(approved).map(([key, humanApprovedCount]) => [
              key,
              { familyKey: key, humanApprovedCount },
            ]),
          ),
          warnings: [],
        }),
      } as never,
    );
    const planned = jest.spyOn(planner, 'planWithResolvedContext');
    const fallback = jest.spyOn(planner, 'plan');
    const submit = jest.fn(async () => ({ jobId: 'job-1', created: true }));
    Object.assign(service, {
      planner,
      jobs: { submit },
      historicalScreen: {
        createSession: () => ({ historicalRecords: history }),
        loadHistoricalScope: async () => ({ status }),
      },
    });
    return { service, contexts, planned, fallback, submit };
  };

  it('tells the planner which families the owner loves', async () => {
    const { service, planned } = setUp();
    await service.preflight(
      automatic({
        automatic: { leaveOutFamilyKeys: ['x'], favouredFamilyKeys: ['f'] },
      }),
    );
    expect(planned.mock.calls[0][0].scopeDiversityConstraints).toMatchObject({
      forbiddenFamilyKeys: ['x'],
      favouredFamilyKeys: ['f'],
    });
  });

  it('plans only what was never asked', async () => {
    const { service, planned } = setUp();
    const ready = await service.preflight(automatic());

    expect(planned.mock.calls[0][0].scopeDiversityConstraints).toEqual({
      forbiddenFamilyKeys: ['x'],
      roomLeft: { f: { total: 3 } },
    });
    expect(ready).toMatchObject({
      submissionReady: true,
      generationSpec: { automatic: { leaveOutFamilyKeys: ['x'] } },
      // Three slots, each searching for its facts.
      estimatedSearches: 6,
    });
    expect(ready.generationPlan?.slots).toHaveLength(3);

    expect(
      await service.preflight(automatic({ targetCount: 4 })),
    ).toMatchObject({
      submissionReady: false,
      blockedCode: 'BATCH_EXCEEDS_FAMILY_ROOM',
      maxTargetCount: 3,
    });
  });

  it('holds a batch a person starts to a store-fed family’s unasked facts', async () => {
    const byHand = (over: object = {}) => ({ ...request(MECHANIC), ...over });
    const fed = setUp({ families: [family({ storeFed: true })] });
    expect(
      await fed.service.preflight(byHand({ targetCount: 4 })),
    ).toMatchObject({
      submissionReady: false,
      blockedCode: 'BATCH_EXCEEDS_FAMILY_ROOM',
      maxTargetCount: 3,
    });
    expect(fed.planned.mock.calls[0][0].scopeDiversityConstraints).toEqual({
      roomLeft: { f: { total: 3 } },
    });

    const used = setUp({
      families: [family({ storeFed: true })],
      history: ['a', 'b', 'c', 'd', 'e'].map((key) => made(key)),
    });
    expect(await used.service.preflight(byHand())).toMatchObject({
      submissionReady: false,
      blockedCode: 'ALL_FAMILIES_USED_UP',
    });

    // Any other family is planned by hand exactly as before.
    const plain = setUp();
    await plain.service.preflight(byHand());
    expect(
      plain.planned.mock.calls[0][0].scopeDiversityConstraints,
    ).toBeUndefined();
  });

  // Production, 2027-01-02: «أرقام من الشاشة» chosen alone came back as «not in
  // this Scope» though it was active there, with every question approved.
  it.each([
    ['is full', { capacity: 5 }, 'ALL_FAMILIES_FULL', 'ممتلئة'],
    ['is paused', { status: 'paused' }, 'ALL_FAMILIES_PAUSED', 'موقوفة'],
  ])(
    'says a family a person chose %s, not that it is missing',
    async (_state, over, code, word) => {
      const { service, submit } = setUp({
        families: [
          family(over),
          family({ familyKey: 'other', name: 'منسية', status: 'paused' }),
        ],
        approved: { f: 5 },
      });
      const chosen = { ...request(MECHANIC), familyKeys: ['f'] };
      const refused = await service.preflight(chosen);
      expect(refused).toMatchObject({
        submissionReady: false,
        blockedCode: code,
      });
      expect(refused.blockedReason).toContain('عائلة لها بنك (f)');
      expect(refused.blockedReason).toContain(word);
      // Only what was chosen is spoken of, not every family of the Scope.
      expect(refused.blockedReason).not.toContain('منسية');
      expect(refused.blockedReason).not.toContain('كل العوائل');
      await expect(service.submit(chosen)).rejects.toMatchObject({
        response: { code },
      });
      expect(submit).not.toHaveBeenCalled();
    },
  );

  it('still says a chosen family is not in the Scope when it is not', async () => {
    const { service } = setUp({
      families: [family({ capacity: 5 })],
      approved: { f: 5 },
    });
    await expect(
      service.preflight({ ...request(MECHANIC), familyKeys: ['nowhere'] }),
    ).rejects.toMatchObject({ response: { code: 'FAMILY_KEYS_NOT_IN_SCOPE' } });
  });

  it('gives back what a service outage dropped', async () => {
    const { service, planned } = setUp({
      history: [made('a'), made('b', { serviceDropped: true })],
    });
    await service.preflight(automatic());
    expect(
      planned.mock.calls[0][0].scopeDiversityConstraints?.roomLeft,
    ).toEqual({ f: { total: 4 } });
  });

  it('counts the verified numbers a family has left', async () => {
    const { service, contexts, planned } = setUp({
      families: [{ familyKey: 'gameplay-numbers' }],
    });
    contexts.resolve.mockReturnValue({
      ...context('closest'),
      worldKey: 'games',
      scopeKey: 'gta',
    });
    planned.mockRejectedValue(new Error('seen enough'));
    const records = jest.fn(() => [
      { subject_en: 'Coquette', metric: 'store_price' },
      { subject_en: 'Pariah', metric: 'store_price' },
    ]);
    Object.assign(service, { sourcedNumbers: { records } });

    await expect(
      service.preflight(automatic({ mechanicKey: 'closest' })),
    ).rejects.toThrow('seen enough');
    expect(records).toHaveBeenCalled();
    expect(
      planned.mock.calls[0][0].scopeDiversityConstraints?.roomLeft,
    ).toEqual({ 'gameplay-numbers': { total: 2 } });
  });

  it('submits the plan it priced, and the job carries the mark', async () => {
    const { service, submit } = setUp();
    const { planDigest, generationPlan } = await service.preflight(automatic());
    await service.submit(automatic({ planDigest }), {
      actorId: 'autopilot',
      actorEmail: 'autopilot',
    });
    expect(submit).toHaveBeenCalledWith(
      expect.objectContaining({
        planDigest,
        approvedPlan: generationPlan,
        createdBy: 'autopilot',
        generationSpec: expect.objectContaining({
          automatic: { leaveOutFamilyKeys: ['x'] },
        }),
      }),
    );
  });

  it.each([
    ['says a Scope has no families', { families: [] }, 'NO_FAMILIES'],
    [
      'says its families are used up',
      { history: ['a', 'b', 'c', 'd', 'e'].map((key) => made(key)) },
      'ALL_FAMILIES_USED_UP',
    ],
    [
      'says its history could not be read',
      { status: 'PARTIAL' },
      'HISTORICAL_INVENTORY_INCOMPLETE',
    ],
  ])('%s, before a submit is refused for it', async (_name, over, code) => {
    const { service, submit } = setUp(over);
    const refused = await service.preflight(automatic());
    expect(refused).toMatchObject({
      submissionReady: false,
      blockedCode: code,
    });
    await expect(service.submit(automatic())).rejects.toMatchObject({
      response: { code },
    });
    expect(submit).not.toHaveBeenCalled();
  });

  it.each([
    [['usedUp', 'full', 'paused'], 'ALL_FAMILIES_USED_UP', 'usedUp-name'],
    [['full', 'paused'], 'ALL_FAMILIES_FULL', 'full-name'],
    [['paused'], 'ALL_FAMILIES_PAUSED', 'paused-name'],
    [[], 'NO_FAMILIES', ''],
  ])('names the first reason of %j in Arabic', async (states, code, name) => {
    const { service, planned, fallback } = setUp();
    planned.mockRejectedValue(
      new CreativePlannerError(
        'NO_COMPATIBLE_FAMILIES_FOR_MECHANIC',
        'raw english',
        Object.fromEntries(
          states.flatMap((state) => [
            [`${state}FamilyKeys`, [`${state}-key`]],
            [
              `${state}Families`,
              [{ familyKey: `${state}-key`, name: `${state}-name` }],
            ],
          ]),
        ),
      ),
    );
    const refused = await service.preflight(automatic());
    expect(refused.blockedCode).toBe(code);
    expect(refused.blockedReason).toMatch(/[؀-ۿ]/);
    expect(refused.blockedReason).toContain(name);
    expect(refused.blockedReason).not.toContain('raw english');
    expect(fallback).not.toHaveBeenCalled();
  });

  it('never prices a plan it could not resolve', async () => {
    const { service, planned, fallback } = setUp();
    planned.mockRejectedValue(
      new CreativePlannerError('HISTORICAL_COVERAGE_INCOMPLETE', 'unread'),
    );
    await expect(service.preflight(automatic())).rejects.toThrow(
      'HISTORICAL_COVERAGE_INCOMPLETE',
    );
    expect(fallback).not.toHaveBeenCalled();
  });

  it('plans a manual request as before', async () => {
    const { service, planned } = setUp();
    const ready = await service.preflight({
      ...request(MECHANIC),
      targetCount: 5,
    });
    expect(planned.mock.calls[0][0]).not.toHaveProperty(
      'scopeDiversityConstraints',
    );
    // Five asked of a bank with three unused: still the owner's to decide.
    expect(ready.submissionReady).toBe(true);
    expect(ready.generationSpec).not.toHaveProperty('automatic');
  });
});
