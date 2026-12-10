import { existsSync, readFileSync } from 'fs';
import { dirname, join, resolve } from 'path';
import { Injectable, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { FactVerificationResult } from '../domain/fact-verification.types';
import {
  planSourcedNumberItem,
  settleSourcedNumberPrompt,
  sourcedNumberBrief,
  sourcedDatasetPolicy,
  sourcedNumberClaim,
  sourcedNumberFamilyOf,
  sourcedRecordContext,
  usableSourcedRecords,
  verifySourcedNumber,
  type SourcedNumberStamp,
  type SourcedNumberPlan,
  type SourcedNumberRecord,
} from '../domain/sourced-numbers';

export interface SourcedSlotLike {
  familyKey?: string | null;
  variantKey?: string;
}

export interface SourcedBuiltCandidate {
  draft: Record<string, unknown>;
  factualClaims: string[];
  authoring: Record<string, unknown>;
}

/**
 * «مين أقرب» numbers from a Data-owned dataset (`domain/sourced-numbers.ts`):
 * the engine picks the record and fixes the answer, the model words the
 * question. Records are read from the repository at runtime, as the FC card
 * files are, so a Data update needs no deploy of engine code.
 */
@Injectable()
export class SourcedNumberQuestionService {
  private cache = new Map<string, SourcedNumberRecord[]>();

  constructor(@Optional() private readonly config?: ConfigService) {}

  records(datasetPath: string): SourcedNumberRecord[] {
    const cached = this.cache.get(datasetPath);
    if (cached) return cached;
    const file = join(this.authoringRoot(), datasetPath);
    const rows = existsSync(file)
      ? usableSourcedRecords(
          JSON.parse(readFileSync(file, 'utf8')) as unknown,
          sourcedDatasetPolicy(datasetPath),
        )
      : [];
    this.cache.set(datasetPath, rows);
    return rows;
  }

  /**
   * One plan per sourced slot, seeded by the job. A slot with no record left
   * is reported, and the caller refuses the batch before anything is spent.
   */
  planBatch(input: {
    jobId: string;
    mechanicKey: string;
    scopeKey: string;
    slots: ReadonlyArray<SourcedSlotLike | undefined>;
    usedEntityIds?: readonly string[];
  }): { plans: Map<number, SourcedNumberPlan>; unplanned: number[] } {
    const plans = new Map<number, SourcedNumberPlan>();
    const unplanned: number[] = [];
    const taken = new Set<string>();
    const used = new Set(input.usedEntityIds ?? []);
    input.slots.forEach((slot, ordinal) => {
      const family = sourcedNumberFamilyOf(
        input.scopeKey,
        slot?.familyKey,
        input.mechanicKey,
      );
      if (!family) return;
      const plan = planSourcedNumberItem({
        family,
        variantKey: slot?.variantKey,
        records: this.records(family.datasetPath),
        seed: `${input.jobId}:${ordinal}`,
        taken,
        used,
      });
      if (plan) plans.set(ordinal, plan);
      else unplanned.push(ordinal);
    });
    return { plans, unplanned };
  }

  /**
   * The fact check for a candidate built from a dataset record: the record is
   * the evidence (see `verifySourcedNumber`). `null` for any other candidate.
   */
  verify(candidate: {
    authoring?: unknown;
    draft?: unknown;
    factualClaims?: readonly string[] | null;
  }): FactVerificationResult | null {
    const stamp = (
      candidate.authoring as { sourcedNumber?: SourcedNumberStamp } | null
    )?.sourcedNumber;
    if (!stamp?.dataset) return null;
    return verifySourcedNumber({
      stamp,
      correctValue: (
        candidate.draft as { answerPayload?: { correctValue?: unknown } } | null
      )?.answerPayload?.correctValue,
      claim:
        candidate.factualClaims?.[0] ??
        `${stamp.subject} — ${stamp.metric} in ${stamp.game ?? stamp.period ?? ''}: ${stamp.value}`,
      records: this.records(stamp.dataset),
      policy: sourcedDatasetPolicy(stamp.dataset),
    });
  }

  brief(plan: SourcedNumberPlan): string {
    return sourcedNumberBrief(plan);
  }

  /** The candidate: the model's words where they hold, the dataset's number. */
  build(input: {
    plan: SourcedNumberPlan;
    raw: unknown;
  }): SourcedBuiltCandidate {
    const { plan } = input;
    const raw = (input.raw ?? {}) as Record<string, unknown>;
    const settled = settleSourcedNumberPrompt(plan, raw.prompt);
    const { min, max, step } = plan.slider;
    const record = plan.record;
    const context = sourcedRecordContext(record);
    const concept =
      typeof raw.concept === 'string' && raw.concept.trim()
        ? raw.concept.trim()
        : `${record.metric} · ${record.subject_en}${context ? ` (${context})` : ''}`;
    return {
      draft: {
        prompt: { ar: settled.prompt },
        answerPayload: { mode: 'closest', correctValue: record.value },
        mechanicPayload: {
          closestSlider: {
            mode: 'numeric-range',
            min,
            max,
            step,
            ...(plan.unit ? { unit: plan.unit } : {}),
          },
        },
        metadata: {
          notes: `Answer from ${plan.datasetPath} (${record.confidence}: ${record.sources.map((s) => s.name).join(' + ')}); question worded by the model (${settled.source}).`,
          entityId: plan.entityId,
        },
      },
      factualClaims: [sourcedNumberClaim(plan)],
      authoring: {
        concept,
        answerBasis: 'knowledge-anchored',
        playerReasoningStrategy:
          plan.strategy ??
          `Place ${record.subject_en} against the other ${record.game ?? ''} prices you know: its class, its store and what it does.`,
        domainDescription: `${record.metric}${context ? ` in ${context}` : ''}${record.store ? `, ${record.store}` : ''}, ${min} to ${max}`,
        stepsFromMin: (record.value - min) / step,
        sourcedNumber: {
          dataset: plan.datasetPath,
          variantKey: plan.variantKey,
          ...(record.game ? { game: record.game } : {}),
          ...(plan.period ? { period: plan.period } : {}),
          subject: record.subject_en,
          metric: record.metric,
          value: record.value,
          ...(record.store ? { store: record.store } : {}),
          sources: record.sources,
          ...(record.retrieved ? { retrieved: record.retrieved } : {}),
          promptSource: settled.source,
          ...(settled.reason ? { promptFallbackReason: settled.reason } : {}),
          ...(settled.source === 'template' && typeof raw.prompt === 'string'
            ? { modelPrompt: raw.prompt }
            : {}),
        },
      },
    };
  }

  private authoringRoot(): string {
    const configured = this.config
      ?.get<string>('ENGINE_AUTHORING_ROOT')
      ?.trim();
    let root = configured ? resolve(configured) : process.cwd();
    if (!configured) {
      for (let i = 0; i < 6; i += 1) {
        if (existsSync(join(root, 'ai/.opencode/authoring-manifest.json')))
          break;
        root = dirname(root);
      }
    }
    return root;
  }
}
