import { ConfigService } from '@nestjs/config';
import { join } from 'path';
import {
  buildGenerationSpecification,
  type GenerationSpecification,
} from '../domain/generation-specification';
import { EnginePricingService } from '../domain/engine-pricing.service';
import { AuthoringContextService } from './authoring-context.service';
import { EngineBudgetService } from './engine-budget.service';
import { EngineJobAdminService } from './engine-job-admin.service';
import { GenerationPlannerService } from './generation-planner.service';
import { LaqathaFilmService } from './laqatha-film.service';

/** What the Admin page quotes for a «القطها» batch, on the real lists. */

const WRITER = 'anthropic/claude-sonnet-5.6';
const CHECKER = 'anthropic/claude-haiku-5.5';
const config = {
  get: (key: string) =>
    ({
      ENGINE_AUTHORING_ROOT: join(__dirname, '../../../../..'),
      ENGINE_PROVIDER_NAME: 'openrouter',
      ENGINE_GENERATION_MODEL: WRITER,
      ENGINE_QUALITY_MODEL: CHECKER,
      // SAR, at the public price of 2027-01-02.
      ENGINE_MODEL_PRICING: JSON.stringify({
        [`openrouter/${WRITER}`]: {
          inputMicrosPerMillion: 7_500_000,
          outputMicrosPerMillion: 37_500_000,
          cacheWriteMultiplier: 2,
          cacheReadMultiplier: 0.05,
        },
        [`openrouter/${CHECKER}`]: {
          inputMicrosPerMillion: 375_000,
          outputMicrosPerMillion: 1_875_000,
          cacheWriteMultiplier: 2,
          cacheReadMultiplier: 0.1,
        },
      }),
    })[key],
} as unknown as ConfigService;
const budget = Object.assign(Object.create(EngineBudgetService.prototype), {
  pricing: new EnginePricingService(config),
}) as EngineBudgetService;
const films = new LaqathaFilmService(config, budget);

interface Quote {
  estimatedMicros: number;
  generationEstimatedMicros: number;
  maxJudgeEstimatedMicros: number;
  generationPromptTokens: number;
}
const quote = async (
  scopeKey: string,
  count: number,
  bound = true,
): Promise<Quote> => {
  const authoring = new AuthoringContextService(config);
  const context = authoring.resolve({
    mechanicKey: 'laqatha',
    worldKey: 'movies',
    scopeKey,
  });
  const spec = buildGenerationSpecification({
    config,
    context,
    targetCount: count,
  });
  const plan = await new GenerationPlannerService(
    authoring,
  ).planWithResolvedContext({
    worldKey: 'movies',
    scopeKey,
    mechanicKey: 'laqatha',
    count,
    coverageOverride: null,
  });
  const admin = Object.assign(Object.create(EngineJobAdminService.prototype), {
    config,
    budget,
    ...(bound ? { laqathaFilms: films } : {}),
  }) as {
    estimateBatchCost(
      context: unknown,
      spec: GenerationSpecification,
      plan: unknown,
    ): Quote;
  };
  return admin.estimateBatchCost(context, spec, plan);
};

describe('the price of a «القطها» batch', () => {
  const scopes = ['superheroes', 'disney-pixar', 'fantasy', 'movies-mix'];

  it.each(scopes)(
    '%s: counts the writer, both checks and a rewrite',
    async (key) => {
      const two = await quote(key, 2);
      expect(two.generationEstimatedMicros).toBeGreaterThan(0);
      expect(two.maxJudgeEstimatedMicros).toBe(
        films.checksEstimateMicros({
          provider: 'openrouter',
          writerModel: WRITER,
          checkModel: CHECKER,
          films: films.records(key).slice(0, 2),
          writerOutputTokens: 1_600,
        }),
      );
      // The rewrite is a call of the writer's, so it is never a rounding error.
      expect(two.maxJudgeEstimatedMicros).toBeGreaterThan(1_600 * 37.5);
      expect(two.estimatedMicros).toBeLessThan(2_000_000);
    },
  );

  it('shows the writer the films in the prompt it prices', async () => {
    const bare = await quote('disney-pixar', 2, false);
    expect(
      (await quote('disney-pixar', 2)).generationEstimatedMicros,
    ).toBeGreaterThan(bare.generationEstimatedMicros);
  });

  it('does not pay to send the other challenges their banks', async () => {
    for (const scope of scopes)
      expect((await quote(scope, 2)).generationPromptTokens).toBeLessThan(
        25_000,
      );
  });
});
