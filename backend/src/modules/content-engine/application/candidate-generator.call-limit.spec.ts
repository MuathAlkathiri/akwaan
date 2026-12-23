import { ConfigService } from '@nestjs/config';
import { AmbiguousProviderOutcomeError } from '../domain/content-engine.constants';
import { AnthropicAiProvider } from '../infrastructure/anthropic-ai.provider';
import { ResolvedAuthoringContext } from './authoring-context.service';
import { CandidateGeneratorService } from './candidate-generator.service';

/**
 * A batch of 30 can take the model about three minutes to write. Cut at the
 * provider's usual two, five production batches were charged in full and left no
 * questions (2026-12-15 to 2026-12-23). The generator, the provider and its
 * timer are the real ones here; only the network is not.
 */
const question = {
  concept: 'Plural of key',
  prompt: 'ما جمع مفتاح؟',
  options: [
    { id: '1', label: 'مفاتيح' },
    { id: '2', label: 'مفاتيحات' },
  ],
  correctOptionId: '1',
  distractorRationale: [{ optionId: '2', why: 'Wrong plural' }],
  estimatedConfidence: { band: 'likely', why: 'standard' },
  factualClaims: ['مفاتيح is the plural of مفتاح'],
};

const context = {
  mechanicKey: 'read-your-opponent',
  worldKey: 'puzzles',
  scopeKey: 'wordplay-letters',
  global: 'GLOBAL',
  mechanic: 'MECHANIC',
  world: 'WORLD',
  scope: 'SCOPE',
  knowledge: 'KNOWLEDGE',
  exemplars: '',
  historicalExemplars: '',
  exemplarDiagnostics: [],
  sources: {},
  canonicalFamilies: {},
  contextHash: 'a'.repeat(64),
  effectiveRules: {
    version: 1,
    digest: 'b'.repeat(64),
    rules: [],
    resolved: [],
    conflicts: [],
    structuredSources: [],
  },
} as unknown as ResolvedAuthoringContext;

const config = {
  get: (key: string) =>
    ({
      ANTHROPIC_API_KEY: 'test-key',
      ENGINE_GENERATION_MODEL: 'claude-sonnet-4-6',
      // A server may set the limit of the calls that name none.
      ENGINE_REQUEST_TIMEOUT_MS: '120000',
    })[key],
} as unknown as ConfigService;

/** Answers after `ms`, unless the caller hangs up first. */
const modelTaking = (ms: number) => (_url: string, init: RequestInit) =>
  new Promise((resolve, reject) => {
    setTimeout(
      () =>
        resolve({
          ok: true,
          status: 200,
          text: async () =>
            JSON.stringify({
              content: [
                {
                  type: 'text',
                  text: JSON.stringify({ candidates: [question] }),
                },
              ],
              usage: { input_tokens: 100, output_tokens: 200 },
            }),
        }),
      ms,
    );
    init.signal!.addEventListener('abort', () => reject(new Error('aborted')));
  });

const generate = (ms: number, over: object) => {
  const settle = jest.fn(async () => undefined);
  const generator = new CandidateGeneratorService(
    {
      updateOne: () => ({ exec: async () => ({ matchedCount: 1 }) }),
    } as never,
    { holdsLease: async () => true } as never,
    { reserve: async () => undefined, settle } as never,
    config,
    new AnthropicAiProvider(config, modelTaking(ms) as never),
  );
  const outcome: { saved?: unknown[]; error?: unknown } = {};
  void generator
    .generate({
      jobId: 'job',
      leaseEpoch: 1,
      attempt: 1,
      context,
      count: 1,
      ...over,
    })
    .then(
      (saved) => (outcome.saved = saved),
      (error: unknown) => (outcome.error = error),
    );
  return { outcome, settle };
};

describe.each([
  ['a batch', 'job:generation:1', {}],
  [
    'a replacement round',
    'job:generation:r1:1',
    {
      replacement: {
        round: 1,
        firstOrdinal: 2,
        count: 1,
        slotIndexes: [1],
        startedAt: '',
      },
    },
  ],
])('how long %s may take to write', (_name, reservationId, over) => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('keeps the questions of a call that takes three minutes', async () => {
    const { outcome } = generate(180_000, over);
    await jest.advanceTimersByTimeAsync(180_000);
    expect(outcome.error).toBeUndefined();
    expect(outcome.saved).toHaveLength(1);
  });

  it('cuts the call after 280 seconds, and charges it as any cut call', async () => {
    const { outcome, settle } = generate(600_000, over);
    await jest.advanceTimersByTimeAsync(279_999);
    expect(outcome).toEqual({});

    await jest.advanceTimersByTimeAsync(1);
    expect(outcome.error).toBeInstanceOf(AmbiguousProviderOutcomeError);
    expect(settle.mock.calls).toEqual([[{ reservationId, timedOut: true }]]);
  });
});
