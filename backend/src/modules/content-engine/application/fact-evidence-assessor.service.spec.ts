import { ConfigService } from '@nestjs/config';
import { RetrievedFactEvidence } from '../domain/fact-verification.types';
import {
  ASSESSMENT_MAX_OUTPUT_TOKENS,
  ASSESSMENT_PROMPT_TOKENS,
  FactEvidenceAssessorService,
} from './fact-evidence-assessor.service';

/**
 * Staging job 6b12f977a5c86bd1e5052ac3 sent "Stealth Chopper is a killstreak
 * helicopter in Call of Duty: Modern Warfare 2" to review unchecked. The Call
 * of Duty Wiki's own first line rules it out; this reads it.
 */
describe('FactEvidenceAssessorService', () => {
  const CLAIM =
    'Stealth Chopper is a killstreak helicopter in Call of Duty: Modern Warfare 2.';
  const source = (
    excerpt: string,
    over: Partial<RetrievedFactEvidence> = {},
  ): RetrievedFactEvidence => ({
    sourceId: 'callofduty.fandom.com#0',
    sourceName: 'Stealth Chopper | Call of Duty Wiki | Fandom',
    url: 'https://callofduty.fandom.com/wiki/Stealth_Chopper',
    excerpt,
    retrievedAt: '2026-12-04T00:00:00.000Z',
    relation: 'mentions',
    ...over,
  });
  const WIKI = source(
    'The Stealth Chopper is a Scorestreak featured in Call of Duty: Black Ops II and Call of Duty: Mobile. It appears in several missions.',
  );
  const REDDIT = source('3-4 max kills if it doesn&#x27;t get taken down.', {
    url: 'https://www.reddit.com/r/CallOfDutyMobile/x',
    sourceName: 'r/CallOfDutyMobile',
  });

  const config = (values: Record<string, string> = {}) =>
    ({
      get: (key: string) =>
        ({ ENGINE_QUALITY_MODEL: 'quality-model', ...values })[key],
    }) as unknown as ConfigService;

  const build = (
    answer: unknown,
    options: {
      values?: Record<string, string>;
      reserve?: jest.Mock;
      provider?: { generateText: jest.Mock } | null;
    } = {},
  ) => {
    const budget = {
      reserve: options.reserve ?? jest.fn(async () => undefined),
      settle: jest.fn(async () => undefined),
    };
    const provider =
      options.provider === undefined
        ? {
            generateText: jest.fn(async () => ({
              text: JSON.stringify(answer),
              usage: { promptTokens: 900, completionTokens: 200 },
            })),
          }
        : options.provider;
    const service = new FactEvidenceAssessorService(
      budget as never,
      config(options.values),
      provider as never,
    );
    return { service, budget, provider };
  };

  const assess = (service: FactEvidenceAssessorService) =>
    service.assess({
      jobId: 'job-1',
      reservationKey: 'cand-1:0:1',
      claim: CLAIM,
      evidence: [WIKI, REDDIT],
    });

  it('marks a source that names another game for the subject as contradicting, with its own words', async () => {
    const { service, budget, provider } = build({
      sources: [
        {
          index: 1,
          relation: 'contradicts',
          quote:
            'a Scorestreak featured in Call of Duty: Black Ops II and Call of Duty: Mobile',
        },
        { index: 2, relation: 'mentions', quote: '' },
      ],
    });
    const rows = await assess(service);
    expect(rows.map((row) => row.relation)).toEqual([
      'contradicts',
      'mentions',
    ]);
    expect(budget.reserve).toHaveBeenCalledWith(
      expect.objectContaining({
        reservationId: 'job-1:fact-assessment:cand-1:0:1',
        stage: 'fact_assessment',
        model: 'quality-model',
        expected: expect.objectContaining({
          maxOutputTokens: ASSESSMENT_MAX_OUTPUT_TOKENS,
        }),
      }),
    );
    expect(budget.settle).toHaveBeenCalledWith({
      reservationId: 'job-1:fact-assessment:cand-1:0:1',
      usage: { promptTokens: 900, completionTokens: 200 },
    });
    const request = provider!.generateText.mock.calls[0][0] as {
      prompt: string;
    };
    expect(request.prompt).toContain(`CLAIM: ${CLAIM}`);
    expect(request.prompt).toContain('[1] Stealth Chopper | Call of Duty Wiki');
    // The rules that catch a wrong game and a wrong kind.
    expect(request.prompt).toContain('COMPLETE list of games');
    expect(request.prompt).toContain(
      '"a piece of equipment" for a claimed perk',
    );
  });

  it('keeps a verdict only where its quote is really in that source', async () => {
    const { service } = build({
      sources: [
        // Invented words: not in the excerpt.
        {
          index: 1,
          relation: 'supports',
          quote: 'Stealth Chopper is a killstreak in Modern Warfare 2',
        },
        // Too short to ground anything.
        { index: 2, relation: 'contradicts', quote: 'max kills' },
      ],
    });
    expect((await assess(service)).map((row) => row.relation)).toEqual([
      'mentions',
      'mentions',
    ]);
  });

  it('grounds a quote across the HTML entities a search snippet carries', () => {
    const { service } = build({});
    const rows = service.apply(
      [REDDIT],
      JSON.stringify({
        sources: [
          {
            index: 1,
            relation: 'contradicts',
            quote: "if it doesn't get taken down",
          },
        ],
      }),
    );
    expect(rows[0].relation).toBe('contradicts');
  });

  it('changes nothing on an answer that is not JSON, and grounds nothing on one with no sources', () => {
    const { service } = build({});
    expect(service.apply([WIKI], 'not json')).toEqual([WIKI]);
    expect(
      service
        .apply([{ ...WIKI, relation: 'supports' }], '{}')
        .map((row) => row.relation),
    ).toEqual(['mentions']);
  });

  it('reads nothing when the budget refuses, and changes nothing', async () => {
    const { service, provider } = build(
      {},
      {
        reserve: jest.fn(async () => {
          throw new Error('BUDGET_EXCEEDED');
        }),
      },
    );
    expect(await assess(service)).toEqual([WIKI, REDDIT]);
    expect(provider!.generateText).not.toHaveBeenCalled();
  });

  it('settles a failed call and changes nothing', async () => {
    const { service, budget } = build(
      {},
      {
        provider: {
          generateText: jest.fn(async () => {
            throw Object.assign(new Error('timeout'), {});
          }),
        },
      },
    );
    expect(await assess(service)).toEqual([WIKI, REDDIT]);
    expect(budget.settle).toHaveBeenCalledWith({
      reservationId: 'job-1:fact-assessment:cand-1:0:1',
      timedOut: true,
    });
  });

  it('reserves and sends one ceiling with room for a reasoning model to think and answer', async () => {
    const { service, budget, provider } = build({ sources: [] });
    await assess(service);
    // Staging job 6b12f977: 22 assessments used 207-1258 output tokens and
    // 2490-3224 prompt tokens; one ran into the old 1500 ceiling.
    expect(ASSESSMENT_MAX_OUTPUT_TOKENS).toBeGreaterThanOrEqual(2_500);
    expect(ASSESSMENT_PROMPT_TOKENS).toBeGreaterThanOrEqual(3_224);
    expect(budget.reserve).toHaveBeenCalledWith(
      expect.objectContaining({
        expected: {
          promptTokens: ASSESSMENT_PROMPT_TOKENS,
          maxOutputTokens: ASSESSMENT_MAX_OUTPUT_TOKENS,
        },
      }),
    );
    expect(provider!.generateText).toHaveBeenCalledWith(
      expect.objectContaining({
        maxOutputTokens: ASSESSMENT_MAX_OUTPUT_TOKENS,
      }),
    );
  });

  it('reads nothing into an answer cut off at the ceiling, even one that parses, and settles at its usage', async () => {
    const verdict = {
      sources: [
        {
          index: 1,
          relation: 'contradicts',
          quote:
            'a Scorestreak featured in Call of Duty: Black Ops II and Call of Duty: Mobile',
        },
      ],
    };
    const { service, budget } = build(
      {},
      {
        provider: {
          generateText: jest.fn(async () => ({
            text: JSON.stringify(verdict),
            usage: { promptTokens: 2_985, completionTokens: 3_000 },
            diagnostics: { finishReason: 'length', reasoningTokens: 2_900 },
          })),
        },
      },
    );
    expect(await assess(service)).toEqual([WIKI, REDDIT]);
    expect(budget.settle).toHaveBeenCalledWith({
      reservationId: 'job-1:fact-assessment:cand-1:0:1',
      usage: { promptTokens: 2_985, completionTokens: 3_000 },
      diagnostics: { finishReason: 'length', reasoningTokens: 2_900 },
    });
  });

  it('settles an empty answer that spent the ceiling thinking at its reported usage, not as a timeout', async () => {
    const { service, budget } = build(
      {},
      {
        provider: {
          generateText: jest.fn(async () => {
            throw Object.assign(new Error('OpenRouter returned no content'), {
              outputTokensExhausted: true,
              billableUsage: { promptTokens: 2_985, completionTokens: 3_000 },
            });
          }),
        },
      },
    );
    expect(await assess(service)).toEqual([WIKI, REDDIT]);
    expect(budget.settle).toHaveBeenCalledWith({
      reservationId: 'job-1:fact-assessment:cand-1:0:1',
      usage: { promptTokens: 2_985, completionTokens: 3_000 },
    });
  });

  it('prefers its own model, and is unavailable with no model or provider', () => {
    expect(
      build(
        {},
        { values: { ENGINE_FACT_ASSESSMENT_MODEL: 'fact-model' } },
      ).service.isAvailable(),
    ).toBe(true);
    expect(
      build({}, { values: { ENGINE_QUALITY_MODEL: '' } }).service.isAvailable(),
    ).toBe(false);
    expect(build({}, { provider: null }).service.isAvailable()).toBe(false);
  });
});
