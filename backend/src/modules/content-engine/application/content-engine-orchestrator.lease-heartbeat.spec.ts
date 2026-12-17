import {
  ContentEngineOrchestratorService,
  LEASE_HEARTBEAT_MS,
} from './content-engine-orchestrator.service';
import { DEFAULT_LEASE_MS } from '../domain/content-engine.constants';
import { EffectiveRuleSet } from '../domain/effective-rules';

/**
 * A run keeps its lease alive, and a resumed run continues the pipeline.
 *
 * Lease recovery resumes any job whose lease lapsed, so a lapsed lease must
 * mean a dead run: a healthy run longer than the lease renews it. And a run
 * resumed after its server died must pick up where it stopped — never
 * regenerate (and pay for) candidates it already has.
 */
const ruleSet = (): EffectiveRuleSet => ({
  version: 1,
  rules: [],
  resolved: [],
  conflicts: [],
  digest: 'd'.repeat(64),
  structuredSources: [],
});

const context = () => ({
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
  effectiveRules: ruleSet(),
});

const job = () => ({
  jobId: 'job-1',
  leaseEpoch: 2,
  attempts: 2,
  mechanicKey: 'read-your-opponent',
  worldKey: 'w',
  scopeKey: 's',
  targetCount: 2,
});

const build = (
  rows: Record<string, unknown>[],
  renew: jest.Mock = jest.fn(async () => true),
) => {
  const generate = jest.fn();
  const screen = jest.fn(() => ({ passed: true, findings: [] }));
  const verify = jest.fn(async () => ({ state: 'SUPPORTED', claims: [] }));
  const judge = jest.fn(async () => ({ verdict: 'ok' }));
  const awaitReview = jest.fn(async () => undefined);
  const updateOne = jest.fn(
    (filter: { _id: string }, update: { $set: Record<string, unknown> }) => {
      const row = rows.find((candidate) => candidate._id === filter._id);
      if (row) Object.assign(row, update.$set);
      return { exec: async () => ({ matchedCount: 1 }) };
    },
  );
  const service = new ContentEngineOrchestratorService(
    {
      find: () => ({
        sort: () => ({ lean: () => ({ exec: async () => rows }) }),
      }),
      updateOne,
    } as never,
    {
      checkpoint: jest.fn(async () => undefined),
      awaitReview,
      releaseForRetry: jest.fn(async () => undefined),
      renew,
      isCancellationRequested: async () => false,
      holdsLease: async () => true,
    } as never,
    {
      hasLedgerEntry: async () => true,
      reservationIds: async () => [],
    } as never,
    { resolve: () => context() } as never,
    { generate } as never,
    {
      createSession: () => undefined,
      loadHistoricalScope: async () => ({ status: 'COMPLETE' }),
      beginBatch: jest.fn(), seedBatch: jest.fn(),
      screen,
    } as never,
    { verify } as never,
    { evaluate: () => ({ preDraft: { blockers: [] } }) } as never,
    { judge } as never,
    undefined as never,
    { get: () => undefined } as never,
  );
  return { service, generate, screen, verify, judge, awaitReview, renew };
};

/** The pipeline is private; the heartbeat is what is under test here. */
const pipelineOf = (service: ContentEngineOrchestratorService) =>
  service as unknown as { runPipeline: (job: unknown) => Promise<void> };

describe('orchestrator lease heartbeat', () => {
  afterEach(() => jest.useRealTimers());

  it('renews several times within one lease', () => {
    expect(LEASE_HEARTBEAT_MS * 3).toBeLessThan(DEFAULT_LEASE_MS);
  });

  it('renews the lease while a long run is in flight, and stops when it ends', async () => {
    jest.useFakeTimers();
    const { service, renew } = build([]);
    let finish!: () => void;
    jest
      .spyOn(pipelineOf(service), 'runPipeline')
      .mockImplementation(() => new Promise<void>((r) => (finish = r)));

    const running = service.run(job() as never);
    await jest.advanceTimersByTimeAsync(DEFAULT_LEASE_MS * 2);
    const renewals = renew.mock.calls.length;
    expect(renewals).toBeGreaterThanOrEqual(9);
    expect(renew).toHaveBeenCalledWith({ jobId: 'job-1', leaseEpoch: 2 });

    finish();
    await running;
    await jest.advanceTimersByTimeAsync(DEFAULT_LEASE_MS * 2);
    expect(renew).toHaveBeenCalledTimes(renewals);
  });

  it('stops renewing once the lease is lost', async () => {
    jest.useFakeTimers();
    const renew = jest.fn(async () => false);
    const { service } = build([], renew);
    let finish!: () => void;
    jest
      .spyOn(pipelineOf(service), 'runPipeline')
      .mockImplementation(() => new Promise<void>((r) => (finish = r)));

    const running = service.run(job() as never);
    await jest.advanceTimersByTimeAsync(DEFAULT_LEASE_MS * 2);
    expect(renew).toHaveBeenCalledTimes(1);
    finish();
    await running;
  });

  it('keeps renewing through a failed renewal', async () => {
    jest.useFakeTimers();
    const renew = jest
      .fn()
      .mockRejectedValueOnce(new Error('mongo blip'))
      .mockResolvedValue(true);
    const { service } = build([], renew);
    let finish!: () => void;
    jest
      .spyOn(pipelineOf(service), 'runPipeline')
      .mockImplementation(() => new Promise<void>((r) => (finish = r)));

    const running = service.run(job() as never);
    await jest.advanceTimersByTimeAsync(LEASE_HEARTBEAT_MS * 3);
    expect(renew).toHaveBeenCalledTimes(3);
    finish();
    await running;
  });

  it('stops renewing when the run throws', async () => {
    jest.useFakeTimers();
    const { service, renew } = build([]);
    jest
      .spyOn(pipelineOf(service), 'runPipeline')
      .mockRejectedValue(new Error('lease lost'));
    await expect(service.run(job() as never)).rejects.toThrow('lease lost');
    await jest.advanceTimersByTimeAsync(DEFAULT_LEASE_MS * 2);
    expect(renew).not.toHaveBeenCalled();
  });
});

describe('resuming a run its server abandoned', () => {
  it('continues from the screened candidates instead of generating new ones', async () => {
    // The staging failure: generate and screen done, facts and media not.
    const rows: Record<string, unknown>[] = [
      {
        _id: 'c1',
        candidateId: 'cand-1',
        status: 'screened_pass',
        findings: [],
        factualClaims: [{ claim: 'x' }],
        draft: {},
      },
      {
        _id: 'c2',
        candidateId: 'cand-2',
        status: 'screened_reject',
        findings: [],
        draft: {},
      },
    ];
    const { service, generate, screen, verify, judge, awaitReview } =
      build(rows);

    await service.run({ ...job(), targetCount: 1 } as never);

    expect(generate).not.toHaveBeenCalled();
    expect(screen).not.toHaveBeenCalled();
    // Only the survivor is checked and judged, once.
    expect(verify).toHaveBeenCalledTimes(1);
    expect(judge).toHaveBeenCalledTimes(1);
    expect(rows[0].status).toBe('awaiting_review');
    expect(rows[1].status).toBe('screened_reject');
    expect(awaitReview).toHaveBeenCalledWith(
      expect.objectContaining({ reason: 'PHASE_1C_EVALUATION_COMPLETE' }),
    );
  });
});
