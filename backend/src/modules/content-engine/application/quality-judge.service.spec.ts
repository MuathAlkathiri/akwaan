import {
  PROVIDER_OUTPUT_TOKENS_EXHAUSTED,
  ProviderOutputTokensExhaustedError,
} from '../domain/content-engine.constants';
import { FakeAiProvider } from '../testing/fake-ai.provider';
import {
  composeQualityJudgePrompt,
  estimateQualityJudgePromptTokens,
  QUALITY_JUDGE_MAX_OUTPUT_TOKENS,
  QUALITY_JUDGE_MEDIA_SCOPE,
  QUALITY_JUDGE_PLANNED_PICTURE,
  QUALITY_JUDGE_SCHEMA,
  QualityJudgeParseError,
  QualityJudgeService,
  truncatedAtCeiling,
} from './quality-judge.service';

const rubric = (overrides: Record<string, unknown> = {}) => ({
  scores: {
    mechanicNativeGameplay: 2,
    nonTriviality: 1,
    unambiguity: 4,
    recognizabilityAndFairness: 3,
    teamInteraction: 1,
    difficultyFit: 2,
    answerLeakageSafety: 5,
    overallPlayability: 1,
  },
  reasons: {
    mechanicNativeGameplay: 'Mostly ordinary recall.',
    nonTriviality: 'The answer is immediate.',
    unambiguity: 'The wording is clear.',
    recognizabilityAndFairness: 'Recognizable but shallow.',
    teamInteraction: 'Creates little discussion.',
    difficultyFit: 'Too easy for the intended pool.',
    answerLeakageSafety: 'The answer is not shown.',
    overallPlayability: 'Not strong enough to play.',
  },
  difficulty: 'easy',
  recommendation: 'REJECT',
  rejectionFeedback: [
    'Replace generic recall with a mechanic-native decision.',
  ],
  ...overrides,
});

describe('QualityJudgeService', () => {
  const context = {
    mechanic: 'CANONICAL MECHANIC RULES',
  } as never;
  const config = {
    get: (key: string) =>
      ({
        ENGINE_PROVIDER_NAME: 'fake',
        ENGINE_QUALITY_MODEL: 'fake-model',
      })[key],
  } as never;
  const budget = {
    reserve: jest.fn(async () => ({ reservedMicros: 1 })),
    settle: jest.fn(async () => ({ actualMicros: 1 })),
  } as never;

  it('persists a complete advisory rejection for a trivial candidate', async () => {
    const provider = new FakeAiProvider({ text: JSON.stringify(rubric()) });
    const result = await new QualityJudgeService(
      budget,
      config,
      provider,
    ).judge({
      jobId: 'job',
      candidateId: 'candidate',
      attempt: 1,
      draft: { prompt: { ar: 'سؤال ضعيف؟' } },
      context,
    });
    expect(result.recommendation).toBe('REJECT');
    expect(result.scores.overallPlayability).toBe(1);
    expect(provider.calls[0].prompt).toContain('CANONICAL MECHANIC RULES');
  });

  it('reads the wrong options against the writer’s claims: Bic also sold perfume', async () => {
    const provider = new FakeAiProvider({
      text: JSON.stringify(rubric({ alsoCorrectOptionIds: ['c'] })),
    });
    const result = await new QualityJudgeService(
      budget,
      config,
      provider,
    ).judge({
      jobId: 'job',
      candidateId: 'candidate',
      attempt: 1,
      draft: { prompt: { ar: 'بيك باعت مرة وش؟' } },
      claims: ['Bic sold perfume in 1988.'],
      context,
    });
    expect(result.alsoCorrectOptionIds).toEqual(['c']);
    expect(provider.calls[0].prompt).toContain(
      'WRITER CLAIMS:\n- Bic sold perfume in 1988.',
    );
    expect(QUALITY_JUDGE_SCHEMA.required).toContain('alsoCorrectOptionIds');
  });

  describe('media, which a separate gate reviews', () => {
    const promptFor = async (media?: { picturePlanned: boolean }) => {
      const provider = new FakeAiProvider({ text: JSON.stringify(rubric()) });
      await new QualityJudgeService(budget, config, provider).judge({
        jobId: 'job',
        candidateId: 'candidate',
        attempt: 1,
        draft: { prompt: { ar: 'وش اسم هذي المعدة في MW2؟' } },
        context,
        ...(media ? { media } : {}),
      });
      return provider.calls[0].prompt;
    };

    it('tells every judgement that missing media and rights are not grounds to reject', async () => {
      const prompt = await promptFor();
      expect(prompt).toContain(QUALITY_JUDGE_MEDIA_SCOPE);
      expect(prompt).not.toContain(QUALITY_JUDGE_PLANNED_PICTURE);
    });

    // Staging job 6b130eeea5c86bd1e505db0b: picture questions judged before
    // their picture was attached were rejected as text-only.
    it('tells a picture question its image is planned, before the draft', async () => {
      const prompt = await promptFor({ picturePlanned: true });
      expect(prompt).toContain(QUALITY_JUDGE_PLANNED_PICTURE);
      expect(prompt.indexOf(QUALITY_JUDGE_PLANNED_PICTURE)).toBeLessThan(
        prompt.indexOf('وش اسم هذي المعدة'),
      );
      expect(QUALITY_JUDGE_PLANNED_PICTURE).toMatch(
        /Do not treat the item as text-only/,
      );
    });

    it('reserves for the prompt it sends, and preflight quotes the planned-picture note', async () => {
      const reserve = jest.fn(async () => ({ reservedMicros: 1 }));
      const provider = new FakeAiProvider({ text: JSON.stringify(rubric()) });
      await new QualityJudgeService(
        { reserve, settle: jest.fn(async () => ({})) } as never,
        config,
        provider,
      ).judge({
        jobId: 'job',
        candidateId: 'candidate',
        attempt: 1,
        draft: {},
        context,
        media: { picturePlanned: true },
      });
      const sent = provider.calls[0].prompt;
      expect(reserve).toHaveBeenCalledWith(
        expect.objectContaining({
          expected: expect.objectContaining({
            promptTokens: Math.ceil(sent.length / 3),
          }),
        }),
      );
      expect(
        estimateQualityJudgePromptTokens(
          'CANONICAL MECHANIC RULES',
          undefined,
          0,
        ),
      ).toBeGreaterThanOrEqual(
        Math.ceil(
          composeQualityJudgePrompt('CANONICAL MECHANIC RULES', '', {
            picturePlanned: true,
          }).length / 3,
        ),
      );
    });
  });

  it('enforces additionalProperties: false explicitly on root, scores, and reasons in QUALITY_JUDGE_SCHEMA', () => {
    expect(QUALITY_JUDGE_SCHEMA.additionalProperties).toBe(false);
    const props = QUALITY_JUDGE_SCHEMA.properties as Record<
      string,
      Record<string, unknown>
    >;
    expect(props.scores.additionalProperties).toBe(false);
    expect(props.reasons.additionalProperties).toBe(false);
  });

  it('rejects malformed or incomplete rubric output after settling the call', async () => {
    const provider = new FakeAiProvider({ text: '{"scores":{}}' });
    await expect(
      new QualityJudgeService(budget, config, provider).judge({
        jobId: 'job',
        candidateId: 'candidate',
        attempt: 1,
        draft: {},
        context,
      }),
    ).rejects.toBeInstanceOf(QualityJudgeParseError);
    expect((budget as { settle: jest.Mock }).settle).toHaveBeenCalled();
  });

  it('rejects out-of-range rubric scores', async () => {
    const invalid = rubric({
      scores: { ...rubric().scores, overallPlayability: 6 },
    });
    const provider = new FakeAiProvider({ text: JSON.stringify(invalid) });
    await expect(
      new QualityJudgeService(budget, config, provider).judge({
        jobId: 'job',
        candidateId: 'candidate',
        attempt: 1,
        draft: {},
        context,
      }),
    ).rejects.toThrow('QUALITY_JUDGE_RUBRIC_INVALID');
  });

  it('executes using pinned generationSpec provider and qualityModel even when ConfigService environment drifts', async () => {
    const provider = new FakeAiProvider({ text: JSON.stringify(rubric()) });
    const driftedConfig = {
      get: (key: string) =>
        ({
          ENGINE_PROVIDER_NAME: 'drifted-provider',
          ENGINE_QUALITY_MODEL: 'drifted-quality-model',
          ENGINE_GENERATION_MODEL: 'drifted-gen-model',
        })[key],
    } as never;
    const localBudget = {
      reserve: jest.fn(async () => ({ reservedMicros: 1 })),
      settle: jest.fn(async () => ({ actualMicros: 1 })),
    };

    await new QualityJudgeService(
      localBudget as never,
      driftedConfig,
      provider,
    ).judge({
      jobId: 'job-pinned',
      candidateId: 'cand-1',
      attempt: 1,
      draft: { prompt: { ar: 'سؤال؟' } },
      context,
      generationSpec: {
        specVersion: 'generation-spec-v1',
        worldKey: 'puzzles',
        scopeKey: 'wordplay-letters',
        mechanicKey: 'read-your-opponent',
        answerMode: 'multiple_choice',
        targetCount: 2,
        difficulty: 'mixed',
        ryoDifficultyTargets: { easy: 25, medium: 50, relativelyDifficult: 25 },
        batchGuidance: null,
        promptVersion: 'mc-v2',
        provider: 'pinned-provider',
        generationModel: 'pinned-gen-model',
        qualityModel: 'pinned-quality-model',
        temperature: 0.8,
        omitTemperature: false,
        reasoningEffort: null,
        outputTokensPerCandidate: 800,
        maxOutputTokens: 1600,
        contextHash: 'c'.repeat(64),
        ruleSetDigest: 'r'.repeat(64),
      },
    });

    expect(localBudget.reserve).toHaveBeenCalledWith(
      expect.objectContaining({
        provider: 'pinned-provider',
        model: 'pinned-quality-model',
        expected: expect.objectContaining({
          maxOutputTokens: QUALITY_JUDGE_MAX_OUTPUT_TOKENS,
        }),
      }),
    );
    expect(provider.calls[0].model).toBe('pinned-quality-model');
    expect(provider.calls[0].maxOutputTokens).toBe(
      QUALITY_JUDGE_MAX_OUTPUT_TOKENS,
    );
    expect(provider.calls[0].temperature).toBe(0);
    expect(provider.calls[0].omitTemperature).toBe(false);
    expect(provider.calls[0].reasoningEffort).toBeNull();
  });

  describe('temperature, which the Claude 5.x models do not take', () => {
    // Staging job 6b129ddda5c86bd1e5f64f14: generation ran with temperature
    // omitted, the judge sent `temperature: 0`, and OpenRouter — routing only
    // to endpoints that support every parameter — had none left: "404 No
    // endpoints found that can handle the requested parameters".
    const judgeWith = async (
      env: Record<string, string>,
      omitTemperature?: boolean,
    ) => {
      const provider = new FakeAiProvider({ text: JSON.stringify(rubric()) });
      await new QualityJudgeService(
        budget,
        { get: (key: string) => env[key] } as never,
        provider,
      ).judge({
        jobId: 'job',
        candidateId: 'candidate',
        attempt: 1,
        draft: {},
        context,
        ...(omitTemperature === undefined
          ? {}
          : {
              generationSpec: {
                omitTemperature,
                qualityModel: 'anthropic/claude-haiku-5.5',
              } as never,
            }),
      });
      return provider.calls[0];
    };

    it('is left out when the job was pinned without one', async () => {
      const call = await judgeWith({}, true);
      expect(call).not.toHaveProperty('temperature');
      expect(call.omitTemperature).toBe(true);
    });

    it('is left out when the deployment omits it and the job predates pinning', async () => {
      const call = await judgeWith({ ENGINE_OMIT_TEMPERATURE: 'true' });
      expect(call).not.toHaveProperty('temperature');
    });

    it('stays at 0 for a model that takes it', async () => {
      const call = await judgeWith({}, false);
      expect(call.temperature).toBe(0);
      expect(call.omitTemperature).toBe(false);
    });

    it('follows its own switch first, for a judge unlike the generator', async () => {
      expect(
        await judgeWith({ ENGINE_QUALITY_OMIT_TEMPERATURE: 'true' }, false),
      ).not.toHaveProperty('temperature');
      expect(
        (await judgeWith({ ENGINE_QUALITY_OMIT_TEMPERATURE: 'false' }, true))
          .temperature,
      ).toBe(0);
    });
  });

  it('releases judge budget reservation when provider explicitly declines before running (definitelyNotBilled: true)', async () => {
    const provider = {
      generateText: jest.fn(async () => {
        const error = new Error('OpenRouter responded 400: Bad Request');
        (error as { definitelyNotBilled?: boolean }).definitelyNotBilled = true;
        throw error;
      }),
    };
    const localBudget = {
      reserve: jest.fn(async () => ({ reservedMicros: 500 })),
      settle: jest.fn(async () => ({ actualMicros: 0 })),
    };

    await expect(
      new QualityJudgeService(
        localBudget as never,
        config,
        provider as never,
      ).judge({
        jobId: 'job-rejected',
        candidateId: 'cand-1',
        attempt: 1,
        draft: { prompt: { ar: 'سؤال؟' } },
        context,
      }),
    ).rejects.toThrow('Ambiguous provider outcome during quality');

    expect(localBudget.settle).toHaveBeenCalledWith(
      expect.objectContaining({
        reservationId: 'job-rejected:quality:cand-1:1',
        providerRejected: true,
      }),
    );
  });

  it('charges full judge reservation when provider fails ambiguously (HTTP 500 / 504 / timeout)', async () => {
    const provider = {
      generateText: jest.fn(async () => {
        const error = new Error('OpenRouter responded 504: Gateway Timeout');
        (error as { definitelyNotBilled?: boolean }).definitelyNotBilled =
          false;
        throw error;
      }),
    };
    const localBudget = {
      reserve: jest.fn(async () => ({ reservedMicros: 500 })),
      settle: jest.fn(async () => ({ actualMicros: 500 })),
    };

    await expect(
      new QualityJudgeService(
        localBudget as never,
        config,
        provider as never,
      ).judge({
        jobId: 'job-504',
        candidateId: 'cand-1',
        attempt: 1,
        draft: { prompt: { ar: 'سؤال؟' } },
        context,
      }),
    ).rejects.toThrow('Ambiguous provider outcome during quality');

    expect(localBudget.settle).toHaveBeenCalledWith(
      expect.objectContaining({
        reservationId: 'job-504:quality:cand-1:1',
        timedOut: true,
      }),
    );
  });

  /**
   * Staging job 6b12f977a5c86bd1e5052ac3: at a 900-token ceiling the judge
   * (claude-haiku-5.5, a reasoning model, via OpenRouter) returned 13 answers
   * cut off mid-JSON and 2 empty ones out of 20. Replayed with room, the same
   * 20 drafts took 855-1989 output tokens.
   */
  describe('the output ceiling, which a reasoning model spends thinking', () => {
    const run = (
      generateText: jest.Mock,
      localBudget = {
        reserve: jest.fn(async () => ({ reservedMicros: 9_000 })),
        settle: jest.fn(async () => ({ actualMicros: 4_000 })),
      },
    ) => ({
      localBudget,
      outcome: new QualityJudgeService(localBudget as never, config, {
        generateText,
      } as never).judge({
        jobId: 'job-cut',
        candidateId: 'cand-1',
        attempt: 1,
        draft: { prompt: { ar: 'سؤال؟' } },
        context,
      }),
    });

    it('leaves room for the reasoning plus the eight reasoned scores, and reserves exactly what it sends', async () => {
      expect(QUALITY_JUDGE_MAX_OUTPUT_TOKENS).toBeGreaterThanOrEqual(2 * 1989);
      const generateText = jest.fn(async () => ({
        text: JSON.stringify(rubric()),
        usage: { promptTokens: 3_910, completionTokens: 1_700 },
        diagnostics: { finishReason: 'stop', reasoningTokens: 800 },
      }));
      const { localBudget, outcome } = run(generateText);
      await expect(outcome).resolves.toMatchObject({
        recommendation: 'REJECT',
      });
      expect(localBudget.reserve).toHaveBeenCalledWith(
        expect.objectContaining({
          expected: expect.objectContaining({
            maxOutputTokens: QUALITY_JUDGE_MAX_OUTPUT_TOKENS,
          }),
        }),
      );
      expect(generateText).toHaveBeenCalledWith(
        expect.objectContaining({
          maxOutputTokens: QUALITY_JUDGE_MAX_OUTPUT_TOKENS,
          reasoningEffort: null,
        }),
      );
      // Settled at what was used, with the reasoning split kept to see.
      expect(localBudget.settle).toHaveBeenCalledWith({
        reservationId: 'job-cut:quality:cand-1:1',
        usage: { promptTokens: 3_910, completionTokens: 1_700 },
        diagnostics: { finishReason: 'stop', reasoningTokens: 800 },
      });
    });

    it('takes an answer cut off at the ceiling as no verdict, settled at its usage, never parsed', async () => {
      // Even a fragment that happens to parse is not trusted: it stopped
      // because it ran out, not because it was done.
      const generateText = jest.fn(async () => ({
        text: JSON.stringify(rubric({ recommendation: 'PASS' })),
        usage: { promptTokens: 3_910, completionTokens: 4_000 },
        diagnostics: {
          finishReason: 'length',
          nativeFinishReason: 'max_tokens',
          reasoningTokens: 3_100,
          providerReportedCostUsd: 0.0021,
        },
      }));
      const { localBudget, outcome } = run(generateText);
      const error = await outcome.catch((caught: unknown) => caught);
      expect(error).toBeInstanceOf(ProviderOutputTokensExhaustedError);
      expect(error).toMatchObject({
        code: PROVIDER_OUTPUT_TOKENS_EXHAUSTED,
        stage: 'quality',
        evidence: {
          finishReason: 'length',
          nativeFinishReason: 'max_tokens',
          promptTokens: 3_910,
          completionTokens: 4_000,
          reasoningTokens: 3_100,
          providerReportedCostUsd: 0.0021,
        },
      });
      expect(localBudget.settle).toHaveBeenCalledTimes(1);
      expect(localBudget.settle).toHaveBeenCalledWith(
        expect.objectContaining({
          usage: { promptTokens: 3_910, completionTokens: 4_000 },
        }),
      );
    });

    it('settles an empty answer that spent the ceiling thinking at its reported usage, not as a timeout', async () => {
      const generateText = jest.fn(async () => {
        throw Object.assign(new Error('OpenRouter returned no content'), {
          outputTokensExhausted: true,
          billableUsage: { promptTokens: 3_903, completionTokens: 4_000 },
          evidence: {
            finishReason: 'length',
            completionTokens: 4_000,
            reasoningTokens: 4_000,
          },
        });
      });
      const { localBudget, outcome } = run(generateText);
      await expect(outcome).rejects.toBeInstanceOf(
        ProviderOutputTokensExhaustedError,
      );
      expect(localBudget.settle).toHaveBeenCalledTimes(1);
      const settled = (localBudget.settle.mock.calls[0] as unknown[])[0];
      expect(settled).toMatchObject({
        usage: { promptTokens: 3_903, completionTokens: 4_000 },
      });
      expect(settled).not.toHaveProperty('timedOut');
    });

    it('reads a finish reason only when the provider gave one', () => {
      expect(truncatedAtCeiling({})).toBeNull();
      expect(
        truncatedAtCeiling({ diagnostics: { finishReason: 'stop' } }),
      ).toBeNull();
      expect(
        truncatedAtCeiling({
          diagnostics: { finishReason: 'length' },
          usage: { completionTokens: 4_000 },
        }),
      ).toEqual({ finishReason: 'length', completionTokens: 4_000 });
    });
  });
});
