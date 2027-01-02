import { ContentEngineOrchestratorService } from './content-engine-orchestrator.service';
import { EffectiveRuleSet } from '../domain/effective-rules';
import type { FactVerificationResult } from '../domain/fact-verification.types';

/**
 * The fact stage for an item whose answer came from a dataset record
 * (staging job 6b12d060…: twenty correct GTA prices left «غير محسوم» because
 * web retrieval failed on claims that already carried their two sources).
 * The record decides; the web check is for everything else.
 */
const ruleSet = (): EffectiveRuleSet => ({
  version: 1,
  rules: [],
  resolved: [],
  conflicts: [],
  digest: 'd'.repeat(64),
  structuredSources: [],
});

const context = {
  mechanicKey: 'closest',
  worldKey: 'video-games',
  scopeKey: 'gta',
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
  effectiveRules: ruleSet(),
};

const supported: FactVerificationResult = {
  state: 'SUPPORTED',
  claims: [
    {
      claim: 'record',
      state: 'SUPPORTED',
      evidence: [],
      attempts: 0,
      reason: 'SOURCED_DATASET_VERIFIED_RECORD',
    },
  ],
  automaticAdvance: true,
};
const unresolved: FactVerificationResult = {
  state: 'UNRESOLVED',
  claims: [
    {
      claim: 'web',
      state: 'UNRESOLVED',
      evidence: [],
      attempts: 1,
      reason: 'RETRIEVAL_FAILED',
    },
  ],
  automaticAdvance: false,
};

const run = async (
  rows: Record<string, unknown>[],
  sourced: (row: unknown) => FactVerificationResult | null,
  fc: (row: unknown) => FactVerificationResult | null = () => null,
) => {
  const updateOne: jest.Mock = jest.fn(() => ({
    exec: async () => ({ matchedCount: 1 }),
  }));
  const facts = { verify: jest.fn(async () => unresolved) };
  const sourcedNumbers = { verify: jest.fn(sourced) };
  const fcCards = { verify: jest.fn(async (row: unknown) => fc(row)) };
  const service = new ContentEngineOrchestratorService(
    {
      find: () => ({
        sort: () => ({ lean: () => ({ exec: async () => rows }) }),
      }),
      updateOne,
    } as never,
    {
      checkpoint: jest.fn(async () => undefined),
      awaitReview: jest.fn(async () => undefined),
      releaseForRetry: jest.fn(async () => undefined),
      renew: jest.fn(async () => undefined),
      isCancellationRequested: async () => false,
      holdsLease: async () => true,
    } as never,
    {
      hasLedgerEntry: async () => false,
      reservationIds: async () => [],
    } as never,
    { resolve: () => context } as never,
    { generate: jest.fn() } as never,
    {
      createSession: () => undefined,
      loadHistoricalScope: async () => ({ status: 'COMPLETE' }),
      beginBatch: jest.fn(), seedBatch: jest.fn(),
      screen: jest.fn(),
    } as never,
    facts as never,
    { evaluate: () => ({ preDraft: { blockers: [] } }) } as never,
    { judge: jest.fn() } as never,
    undefined as never,
    { get: () => undefined } as never,
    undefined as never,
    sourcedNumbers as never,
    fcCards as never,
  );
  await service.run({
    jobId: 'job-1',
    leaseEpoch: 1,
    attempts: 1,
    mechanicKey: 'closest',
    worldKey: 'video-games',
    scopeKey: 'gta',
    targetCount: 2,
  } as never);
  const written = (id: string) =>
    updateOne.mock.calls.find(
      (call) => call[0]._id === id && call[1].$set.factVerification,
    )?.[1].$set;
  return { facts, sourcedNumbers, fcCards, written };
};

describe('fact stage for sourced-number items', () => {
  it('takes the record’s verdict and skips the web check for a sourced item', async () => {
    const { facts, written } = await run(
      [
        {
          _id: 's1',
          status: 'screened_pass',
          authoring: { sourcedNumber: { dataset: 'd' } },
          factualClaims: ['Coquette 138000'],
        },
        {
          _id: 'm1',
          status: 'screened_pass',
          authoring: {},
          factualClaims: ['a model-written claim'],
        },
      ],
      (row) =>
        (row as { authoring?: { sourcedNumber?: unknown } }).authoring
          ?.sourcedNumber
          ? supported
          : null,
    );
    expect(written('s1')?.factVerification).toBe(supported);
    expect(written('m1')?.factVerification).toBe(unresolved);
    // Only the model-written item went to the web.
    expect(facts.verify).toHaveBeenCalledTimes(1);
    // With the candidate it is for, so reading the sources is charged to it.
    expect(facts.verify).toHaveBeenCalledWith(
      ['a model-written claim'],
      expect.objectContaining({
        jobId: 'job-1',
        candidateId: 'm1',
        question: expect.any(Object),
      }),
    );
  });

  it('blocks a sourced item whose answer the record contradicts', async () => {
    const contradicted: FactVerificationResult = {
      ...supported,
      state: 'CONTRADICTED',
      automaticAdvance: false,
    };
    const { written } = await run(
      [{ _id: 's1', status: 'screened_pass', factualClaims: ['x'] }],
      () => contradicted,
    );
    expect(written('s1')).toMatchObject({
      factVerification: contradicted,
      status: 'fact_blocked',
    });
  });
});

describe('fact stage for FC card items', () => {
  it('takes the card set’s verdict and skips the web check for an FC card item', async () => {
    const { facts, written } = await run(
      [
        {
          _id: 'fc1',
          status: 'screened_pass',
          authoring: { fcCard: { cardId: 'fc27:266928' } },
          factualClaims: ['fc27:266928 is the FC27 Gold Rare card of …'],
        },
        {
          _id: 'm1',
          status: 'screened_pass',
          authoring: {},
          factualClaims: ['a model-written claim'],
        },
      ],
      () => null,
      (row) =>
        (row as { authoring?: { fcCard?: unknown } }).authoring?.fcCard
          ? supported
          : null,
    );
    expect(written('fc1')?.factVerification).toBe(supported);
    expect(written('fc1')?.status).toBeUndefined();
    expect(written('m1')?.factVerification).toBe(unresolved);
    expect(facts.verify).toHaveBeenCalledTimes(1);
  });
});
