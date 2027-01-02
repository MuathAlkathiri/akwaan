import type { Logger } from '@nestjs/common';
import type { AiProvider } from '../../ai-agent/domain/ai-provider.interface';
import type { TokenUsage } from '../domain/engine-pricing.service';
import type { EngineBudgetService } from './engine-budget.service';

const CALL_TIMEOUT_MS = 120_000;

/** The batch's own writer, for a call that writes some of it again. */
export interface WriterSettings {
  model: string;
  provider: string;
  maxOutputTokens: (count: number) => number;
  omitTemperature?: boolean;
  temperature?: number;
  reasoningEffort?: 'minimal' | 'low' | 'medium' | 'high' | null;
}

export interface BudgetedCall {
  reservationId: string;
  jobId: string;
  stage: string;
  provider: string;
  model: string;
  prompt: string;
  schema: unknown;
  maxOutputTokens: number;
  omitTemperature?: boolean;
  temperature?: number;
  reasoningEffort?: WriterSettings['reasoningEffort'];
  timeoutMs?: number;
}

/**
 * One call beside a batch's own, reserved before it and settled after it. The
 * parsed reply, or null: a failure here never costs the batch.
 */
export async function askWithinBudget(
  services: {
    provider?: AiProvider | null;
    budget: EngineBudgetService;
    logger: Logger;
  },
  call: BudgetedCall,
): Promise<Record<string, unknown> | null> {
  const { provider, budget, logger } = services;
  if (!provider) return null;
  const { reservationId } = call;
  try {
    await budget.reserve({
      reservationId,
      jobId: call.jobId,
      stage: call.stage,
      provider: call.provider,
      model: call.model,
      expected: {
        promptTokens: Math.ceil(call.prompt.length / 2),
        maxOutputTokens: call.maxOutputTokens,
      },
    });
  } catch (error) {
    logger.warn(`${reservationId} not reserved: ${String(error)}`);
    return null;
  }
  let response: Awaited<ReturnType<AiProvider['generateText']>>;
  try {
    response = await provider.generateText({
      model: call.model,
      prompt: call.prompt,
      responseSchema: call.schema as Record<string, unknown>,
      omitTemperature: call.omitTemperature,
      ...(call.temperature !== undefined
        ? { temperature: call.temperature }
        : {}),
      reasoningEffort: call.reasoningEffort ?? null,
      maxOutputTokens: call.maxOutputTokens,
      timeoutMs: call.timeoutMs ?? CALL_TIMEOUT_MS,
    });
  } catch (error) {
    const failure = error as {
      definitelyNotBilled?: unknown;
      billableUsage?: TokenUsage;
    };
    logger.warn(`${reservationId} failed: ${String(error)}`);
    await budget
      .settle({
        reservationId,
        ...(failure?.definitelyNotBilled === true
          ? { providerRejected: true }
          : failure?.billableUsage
            ? { usage: failure.billableUsage }
            : { timedOut: true }),
      })
      .catch(() => undefined);
    return null;
  }
  await budget.settle({
    reservationId,
    usage: response.usage,
    ...(response.diagnostics
      ? { diagnostics: { ...response.diagnostics } }
      : {}),
  });
  try {
    const parsed = JSON.parse(response.text) as unknown;
    return parsed && typeof parsed === 'object'
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}
