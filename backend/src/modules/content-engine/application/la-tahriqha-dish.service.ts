import { existsSync, readFileSync } from 'fs';
import { dirname, join, resolve } from 'path';
import { Injectable, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { FactVerificationResult } from '../domain/fact-verification.types';
import {
  composeDishItem,
  dishDrawOrder,
  dishRecordProblems,
  dishRecordsPath,
  dishRecordApprovalGaps,
  pickDishRecord,
  readDishRecordFile,
  usableDishRecords,
  verifyDishAgainstRecord,
  type ComposedDishItem,
  type DishProblem,
  type DishRecord,
  type LaTahriqhaDishStamp,
} from '../domain/la-tahriqha-dishes';

/** Why a Scope cannot give a batch of dishes, named for the job's failure. */
export class LaTahriqhaDishUnavailableError extends Error {
  constructor(
    public readonly code:
      'LA_TAHRIQHA_NO_APPROVED_DISH' | 'LA_TAHRIQHA_DISHES_EXHAUSTED',
    detail: string,
  ) {
    super(`${code}: ${detail}`);
    this.name = 'LaTahriqhaDishUnavailableError';
  }
}

/**
 * «لا تحرقها» dishes from the Scope's Data-owned record file
 * (`content-sources/food/<scope>/dishes.json`, see `domain/la-tahriqha-dishes`).
 *
 * Read from the repository at runtime, as the sourced-number and FC card files
 * are, so a record the owner approves needs no deploy of engine code. A Scope
 * with no approved record gives nothing, and says so by name: the engine never
 * lets a model fill the gap with ingredients from memory.
 */
@Injectable()
export class LaTahriqhaDishService {
  private cache = new Map<string, DishRecord[]>();

  constructor(@Optional() private readonly config?: ConfigService) {}

  /** Every record in the Scope's file, approved or not. */
  allRecords(scopeKey: string): DishRecord[] {
    const cached = this.cache.get(scopeKey);
    if (cached) return cached;
    const file = join(this.authoringRoot(), dishRecordsPath(scopeKey));
    let rows: DishRecord[] = [];
    if (existsSync(file)) {
      try {
        rows = readDishRecordFile(
          JSON.parse(readFileSync(file, 'utf8')) as unknown,
        );
      } catch {
        rows = [];
      }
    }
    this.cache.set(scopeKey, rows);
    return rows;
  }

  /** The records the engine may draw from. */
  records(scopeKey: string): DishRecord[] {
    return usableDishRecords(this.allRecords(scopeKey));
  }

  /** Per dish: what keeps it from being drawn. Empty for a usable dish. */
  readiness(scopeKey: string): Array<{
    dishKey: string;
    problems: DishProblem[];
    gaps: DishProblem[];
  }> {
    return this.allRecords(scopeKey).map((record) => ({
      dishKey: String(record?.dishKey ?? ''),
      problems: dishRecordProblems(record),
      gaps: dishRecordApprovalGaps(record),
    }));
  }

  /**
   * Refuses a batch the Scope's records cannot fill, before anything is
   * spent or stored. Each dish slot needs its own dish: a batch never
   * repeats one, and a dish already in the library is not drawn again.
   */
  assertCanFill(input: {
    scopeKey: string;
    dishSlots: number;
    usedEntityIds?: readonly string[];
  }): void {
    if (input.dishSlots <= 0) return;
    const records = this.records(input.scopeKey);
    if (!records.length) {
      throw new LaTahriqhaDishUnavailableError(
        'LA_TAHRIQHA_NO_APPROVED_DISH',
        `${dishRecordsPath(input.scopeKey)} holds no dish the owner approved; the engine does not write ingredients from a model's memory`,
      );
    }
    const open = dishDrawOrder(
      records,
      'count',
      input.scopeKey,
      input.usedEntityIds,
    ).length;
    if (open < input.dishSlots) {
      throw new LaTahriqhaDishUnavailableError(
        'LA_TAHRIQHA_DISHES_EXHAUSTED',
        `${input.dishSlots} dish slot(s) asked and ${open} approved dish(es) of ${input.scopeKey} can be drawn (not in the library, or able to change three cards)`,
      );
    }
  }

  /** One slot's dish, or a named refusal. */
  compose(input: {
    scopeKey: string;
    seed: string;
    place?: { seed: string; ordinal: number };
    usedEntityIds?: readonly string[];
  }): ComposedDishItem {
    const records = this.records(input.scopeKey);
    if (!records.length) {
      throw new LaTahriqhaDishUnavailableError(
        'LA_TAHRIQHA_NO_APPROVED_DISH',
        `${dishRecordsPath(input.scopeKey)} holds no dish the owner approved`,
      );
    }
    const place = input.place ?? { seed: input.seed, ordinal: 0 };
    const record = pickDishRecord(
      records,
      place,
      input.scopeKey,
      input.usedEntityIds,
    );
    const item = record
      ? composeDishItem(record, input.seed, input.scopeKey)
      : null;
    if (!item) {
      throw new LaTahriqhaDishUnavailableError(
        'LA_TAHRIQHA_DISHES_EXHAUSTED',
        `no unused approved dish of ${input.scopeKey} is left for slot ${place.ordinal}`,
      );
    }
    return item;
  }

  /**
   * The fact check for a composed dish, against its record. `null` for any
   * candidate that is not one.
   */
  verify(candidate: {
    authoring?: unknown;
    draft?: unknown;
  }): FactVerificationResult | null {
    const stamp = (
      candidate.authoring as { laTahriqhaDish?: LaTahriqhaDishStamp } | null
    )?.laTahriqhaDish;
    if (!stamp?.scopeKey) return null;
    return verifyDishAgainstRecord({
      stamp,
      mechanicPayload: (candidate.draft as { mechanicPayload?: unknown } | null)
        ?.mechanicPayload,
      records: this.allRecords(stamp.scopeKey),
    });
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
