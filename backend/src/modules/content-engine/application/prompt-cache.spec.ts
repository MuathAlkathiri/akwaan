import { ConfigService } from '@nestjs/config';
import { EnginePricingService } from '../domain/engine-pricing.service';
import { AnthropicAiProvider } from '../infrastructure/anthropic-ai.provider';
import { OpenRouterAiProvider } from '../infrastructure/openrouter-ai.provider';
import { composeGenerationPromptParts } from './candidate-generator.service';
import { EngineBudgetService } from './engine-budget.service';
import { FactEvidenceAssessorService } from './fact-evidence-assessor.service';
import {
  composeQualityJudgePrompt,
  QualityJudgeService,
} from './quality-judge.service';

/** The prompt's repeating part is sent once, then read back (Phase D, D2). */
const MODEL = 'claude-sonnet-5-5';
const config = (over: Record<string, string> = {}) =>
  new ConfigService({
    ANTHROPIC_API_KEY: 'k',
    OPENROUTER_API_KEY: 'k',
    ENGINE_PROVIDER_NAME: 'anthropic',
    ENGINE_QUALITY_MODEL: MODEL,
    ENGINE_MONTHLY_CAP_SAR: '100',
    ENGINE_BATCH_CAP_SAR: '25',
    ENGINE_MODEL_PRICING: JSON.stringify({
      [`anthropic/${MODEL}`]: {
        inputMicrosPerMillion: 7_500_000,
        outputMicrosPerMillion: 37_500_000,
        cacheWriteMultiplier: 2,
        cacheReadMultiplier: 0.05,
      },
    }),
    ...over,
  });

const context = {
  worldKey: 'w',
  scopeKey: 's',
  mechanicKey: 'bomb',
  global: 'GLOBAL RULES '.repeat(100),
  mechanic: 'MECHANIC RULES '.repeat(50),
  world: 'WORLD TEXT',
  scope: 'SCOPE TEXT',
  knowledge: [
    'PROSE BEFORE',
    '```akwaan-families',
    JSON.stringify({
      families: [
        { familyKey: 'one', note: 'FAMILY ONE' },
        { familyKey: 'two', note: 'FAMILY TWO' },
      ],
    }),
    '```',
    'PROSE AFTER',
  ].join('\n'),
  exemplars: 'EXEMPLAR TEXT',
};
const planFor = (familyKey: string) => ({
  seed: familyKey,
  digest: 'd',
  worldKey: 'w',
  scopeKey: 's',
  mechanicKey: 'bomb',
  count: 1,
  difficultyQuotas: {},
  archetypes: [],
  decisionLoopGuidelines: [],
  antiPatterns: [],
  correctnessRequirements: [],
  mediaIntent: { allowedAspectRatios: [] },
  slots: [
    {
      slotIndex: 0,
      familyKey,
      familyNameAr: 'ع',
      mode: 'exploitation',
      cognitiveTask: 'c',
      creativeAngle: `angle ${familyKey}`,
    },
  ],
  diversityMetrics: {
    exploitationCount: 1,
    explorationCount: 0,
    distinctFamiliesCount: 1,
    diagnostics: [],
  },
});
const batch = (familyKey: string, avoid: string) =>
  composeGenerationPromptParts(context, 1, 'match', {
    generationPlan: planFor(familyKey) as never,
    existingPrompts: [avoid],
    batchGuidance: `guidance ${familyKey}`,
  });

type Block = { text: string; cache_control?: unknown };

/** Anthropic's side: a prefix it has seen at a mark is read, else written. */
const anthropic = () => {
  const kept = new Set<string>();
  return jest.fn(async (_url: string, init: { body: string }) => {
    const content = JSON.parse(init.body).messages[0].content as Block[];
    let text = '';
    let read = 0;
    let marked = 0;
    for (const block of content) {
      text += block.text;
      if (!block.cache_control) continue;
      marked = text.length;
      if (kept.has(text)) read = text.length;
      kept.add(text);
    }
    return {
      ok: true,
      status: 200,
      text: async () =>
        JSON.stringify({
          content: [{ type: 'text', text: '{}' }],
          usage: {
            input_tokens: text.length - marked,
            cache_creation_input_tokens: marked - read,
            cache_read_input_tokens: read,
            output_tokens: 10,
          },
        }),
    };
  });
};

const blocksOf = (fetchImpl: jest.Mock): Block[] =>
  JSON.parse(fetchImpl.mock.calls[0][1].body).messages[0].content;

describe('the generation prompt', () => {
  const first = batch('one', 'AVOID A');
  const second = batch('two', 'AVOID B');

  it('keeps two batches of one cell the same up to the cut', () => {
    expect(first.stable).toBe(second.stable);
    expect(first.prompt.startsWith(first.stable)).toBe(true);
    expect(first.cacheablePrefixLengths.at(-1)).toBe(first.stable.length);
  });

  it('keeps every Scope of one mechanic the same up to the first cut', () => {
    const other = composeGenerationPromptParts(
      { ...context, scopeKey: 'other', scope: 'ANOTHER' },
      1,
      'match',
      { generationPlan: planFor('one') as never },
    );
    const [cut] = first.cacheablePrefixLengths;
    expect(first.prompt.slice(0, cut)).toBe(other.prompt.slice(0, cut));
    expect(first.prompt.slice(0, cut)).toContain('MECHANIC RULES');
  });

  it('loses and repeats nothing: each section stands once, on its own side', () => {
    const tail = first.prompt.slice(first.stable.length);
    const count = (text: string, part: string) => text.split(part).length - 1;
    for (const part of [
      'WORLD TEXT',
      'SCOPE TEXT',
      'PROSE BEFORE',
      'PROSE AFTER',
      'EXEMPLAR TEXT',
      '## TASK',
    ]) {
      expect([part, count(first.stable, part), count(tail, part)]).toEqual([
        part,
        1,
        0,
      ]);
    }
    for (const part of [
      'FAMILY ONE',
      'Author exactly 1',
      'AVOID A',
      '<batch_guidance>\nguidance one',
      'ORIGINALITY — read this',
    ]) {
      expect([part, count(first.stable, part), count(tail, part)]).toEqual([
        part,
        0,
        1,
      ]);
    }
    expect(first.prompt).not.toContain('FAMILY TWO');
  });
});

describe('the providers', () => {
  const { prompt, cacheablePrefixLengths } = batch('one', 'AVOID');
  const request = { model: MODEL, prompt, cacheablePrefixLengths };

  it.each([
    [{}, { type: 'ephemeral', ttl: '1h' }],
    [{ ENGINE_PROMPT_CACHE_TTL: '5m' }, { type: 'ephemeral' }],
  ])('marks the end of each repeating part (%j)', async (over, mark) => {
    const f = anthropic();
    await new AnthropicAiProvider(
      config(over as never),
      f as never,
    ).generateText(request);
    const blocks = blocksOf(f);
    expect(blocks.map((block) => block.cache_control)).toEqual([
      mark,
      mark,
      undefined,
    ]);
    expect(blocks.map((block) => block.text).join('')).toBe(prompt);
  });

  it('marks nothing when caching is off, or the call names no repeating part', async () => {
    for (const [over, sent] of [
      [{ ENGINE_PROMPT_CACHE_TTL: 'off' }, request],
      [{}, { model: MODEL, prompt }],
    ] as const) {
      const f = anthropic();
      await new AnthropicAiProvider(config(over), f as never).generateText(
        sent as never,
      );
      expect(blocksOf(f)).toEqual([{ type: 'text', text: prompt }]);
    }
  });

  const openRouter = async (model: string) => {
    const f = jest.fn(async () => ({
      ok: true,
      json: async () => ({
        choices: [{ message: { content: '{}' } }],
        usage: {
          prompt_tokens: 1000,
          completion_tokens: 5,
          prompt_tokens_details: {
            cached_tokens: 700,
            cache_write_tokens: 100,
          },
        },
      }),
    }));
    const result = await new OpenRouterAiProvider(
      config(),
      f as never,
    ).generateText({ ...request, model });
    return { content: blocksOf(f as never), usage: result.usage };
  };

  it('does the same through OpenRouter, and only for Claude', async () => {
    const claude = await openRouter('anthropic/claude-sonnet-5.5');
    expect(claude.content.map((block) => Boolean(block.cache_control))).toEqual(
      [true, true, false],
    );
    expect(claude.usage).toMatchObject({
      promptTokens: 1000,
      cacheCreationTokens: 100,
      cacheReadTokens: 700,
    });
    expect((await openRouter('google/gemini')).content).toBe(prompt);
  });
});

describe('the ledger', () => {
  /** The real budget service over one in-memory ledger. */
  const ledger = (cfg = config()) => {
    const rows = new Map<string, Record<string, unknown>>();
    const exec = (value: unknown) => ({
      lean: () => ({ exec: async () => value }),
      exec: async () => value,
    });
    const service = new EngineBudgetService(
      { updateOne: () => exec({}) } as never,
      {
        findOne: ({ reservationId }: { reservationId: string }) =>
          exec(rows.get(reservationId)),
        findOneAndUpdate: (
          { reservationId }: { reservationId: string },
          { $set }: { $set: object },
        ) => exec(Object.assign(rows.get(reservationId)!, $set)),
      } as never,
      {} as never,
      {} as never,
      new EnginePricingService(cfg),
      cfg,
    );
    jest
      .spyOn(service as never, 'inTransaction' as never)
      .mockImplementation(((work: () => unknown) => work()) as never);
    return { rows, service };
  };

  it('shows the second batch of a cell reading the cache, and costing less', async () => {
    const { rows, service } = ledger();
    const provider = new AnthropicAiProvider(config(), anthropic() as never);
    for (const [id, parts] of [
      ['first', batch('one', 'AVOID A')],
      ['second', batch('two', 'AVOID B')],
    ] as const) {
      rows.set(id, {
        status: 'reserved',
        provider: 'anthropic',
        model: MODEL,
        reservedMicros: 1e9,
      });
      const { usage } = await provider.generateText({ model: MODEL, ...parts });
      await service.settle({ reservationId: id, usage });
    }
    const first = rows.get('first')!;
    const second = rows.get('second')!;
    expect(first.reportedUsage).toMatchObject({
      cacheCreationTokens: expect.any(Number),
    });
    const usage = second.reportedUsage as Record<string, number>;
    expect(usage.cacheReadTokens).toBeGreaterThan(0);
    expect(usage.promptTokens).toBeGreaterThan(usage.cacheReadTokens);
    expect(second.actualMicros).toBeLessThan(first.actualMicros as number);
  });

  it('prices cached tokens from the table, and dearly when it says nothing', () => {
    const usage = {
      promptTokens: 1_000_000,
      cacheCreationTokens: 200_000,
      cacheReadTokens: 700_000,
    };
    const cost = (cfg: ConfigService) =>
      new EnginePricingService(cfg).costMicros('anthropic', MODEL, usage);
    // 100k fresh + 200k written at 2 + 700k read at 0.05 = 535k at 7.5 SAR/M.
    expect(cost(config())).toBe(4_012_500);
    const silent = config({
      ENGINE_MODEL_PRICING: JSON.stringify({
        [`anthropic/${MODEL}`]: {
          inputMicrosPerMillion: 7_500_000,
          outputMicrosPerMillion: 37_500_000,
        },
      }),
    });
    expect(cost(silent)).toBe(9_000_000);
  });

  it('reserves for the cache write, and not when caching is off', () => {
    const expected = {
      promptTokens: 1_000_000,
      maxOutputTokens: 0,
      cacheablePromptTokens: 400_000,
    };
    const estimate = (cfg: ConfigService) =>
      new EnginePricingService(cfg).estimateMicros(
        'anthropic',
        MODEL,
        expected,
      );
    expect(estimate(config())).toBe(10_500_000);
    expect(estimate(config({ ENGINE_PROMPT_CACHE_TTL: 'off' }))).toBe(
      7_500_000,
    );
  });
});

describe('the judge and the fact assessor', () => {
  const capture = () => {
    const generateText = jest.fn<
      Promise<never>,
      [{ prompt: string; cacheablePrefixLengths: number[] }]
    >(async () => {
        throw Object.assign(new Error('stop'), { definitelyNotBilled: true });
      },
    );
    const budget = {
      reserve: async () => undefined,
      settle: async () => undefined,
    };
    const prefixes = () =>
      generateText.mock.calls.map(([{ prompt, cacheablePrefixLengths }]) =>
        prompt.slice(0, cacheablePrefixLengths[0]),
      );
    return { generateText, budget, prefixes };
  };

  it('judges every candidate of a mechanic behind one prefix', async () => {
    const { generateText, budget, prefixes } = capture();
    const judge = new QualityJudgeService(budget as never, config(), {
      generateText,
    } as never);
    for (const [candidateId, picturePlanned] of [
      ['a', true],
      ['b', false],
    ] as const)
      await judge
        .judge({
          jobId: 'j',
          candidateId,
          attempt: 1,
          draft: { prompt: candidateId },
          context: context as never,
          media: { picturePlanned },
        })
        .catch(() => undefined);
    const [a, b] = prefixes();
    expect(a).toBe(b);
    expect(a).toContain(context.mechanic);
    expect(generateText.mock.calls[1][0].prompt).toBe(
      composeQualityJudgePrompt(context.mechanic, '{"prompt":"b"}'),
    );
  });

  it('puts the assessor’s rules before the claim', async () => {
    const { generateText, budget, prefixes } = capture();
    const assessor = new FactEvidenceAssessorService(
      budget as never,
      config(),
      { generateText } as never,
    );
    for (const claim of ['CLAIM A', 'CLAIM B'])
      await assessor.assess({
        jobId: 'j',
        reservationKey: claim,
        claim,
        evidence: [{ sourceName: 's', url: 'u', excerpt: 'e' } as never],
      });
    const [a, b] = prefixes();
    expect(a).toBe(b);
    // Long enough for Claude to keep (512 tokens from 5.5 on).
    expect(a.length / 4).toBeGreaterThan(512);
    expect(generateText.mock.calls[0][0].prompt.slice(a.length)).toMatch(
      /^\nCLAIM: CLAIM A\nSOURCES:\n/,
    );
  });
});
