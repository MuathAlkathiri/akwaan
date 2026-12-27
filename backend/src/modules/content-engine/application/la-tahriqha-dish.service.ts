import { existsSync, readFileSync } from 'fs';
import { dirname, join, resolve } from 'path';
import { Injectable, Logger, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { FactVerificationResult } from '../domain/fact-verification.types';
import {
  FOOD_PANTRY_PATH,
  foodPantryKeys,
  foodPantryProblems,
  readFoodPantry,
} from '../domain/food-pantry';
import {
  composeDishItem,
  composeTypedDishItem,
  typedDishDrawOrder,
  verifyTypedDishAgainstRecord,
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
  private readonly logger = new Logger(LaTahriqhaDishService.name);
  private cache = new Map<string, DishRecord[]>();
  private pantryCache?: { keys: Set<string> | null; problems: string[] };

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

  /**
   * Whether typed dishes are generated (`ENGINE_LA_TAHRIQHA_TYPED_ENABLED`,
   * default off). When on, a batch takes the Scope's typed dishes first: the
   * typed launcher draws nothing else, so a card made now would never be played.
   */
  typedEnabled(): boolean {
    const value = this.config
      ?.get<string>('ENGINE_LA_TAHRIQHA_TYPED_ENABLED')
      ?.toString()
      .trim()
      .toLowerCase();
    return ['true', '1', 'yes', 'on'].includes(value ?? '');
  }

  /**
   * The Food pantry (`content-sources/food/pantry.json`, read like the dish
   * files). `keys` is null, with the reasons, when the file is missing,
   * unreadable or invalid: typed composition then yields nothing, and cards
   * are unaffected.
   */
  pantry(): { keys: Set<string> | null; problems: string[] } {
    if (this.pantryCache) return this.pantryCache;
    const file = join(this.authoringRoot(), FOOD_PANTRY_PATH);
    let result: { keys: Set<string> | null; problems: string[] };
    if (!existsSync(file)) {
      result = { keys: null, problems: [`${FOOD_PANTRY_PATH} does not exist`] };
    } else {
      try {
        const parsed = readFoodPantry(
          JSON.parse(readFileSync(file, 'utf8')) as unknown,
        );
        const problems = foodPantryProblems(parsed);
        result = problems.length
          ? { keys: null, problems }
          : { keys: foodPantryKeys(parsed), problems: [] };
      } catch (error) {
        result = {
          keys: null,
          problems: [`${FOOD_PANTRY_PATH} cannot be read: ${String(error)}`],
        };
      }
    }
    if (!result.keys) {
      this.logger.warn(
        `typed لا تحرقها has no pantry, so it composes nothing: ${result.problems.join('; ')}`,
      );
    }
    this.pantryCache = result;
    return result;
  }

  /** The records usable as typed dishes (empty without a valid pantry). */
  typedRecords(scopeKey: string, seed = 'typed'): DishRecord[] {
    const keys = this.pantry().keys;
    if (!keys) return [];
    return typedDishDrawOrder(this.allRecords(scopeKey), seed, scopeKey, keys);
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
    const typed = this.typedOrder(
      input.scopeKey,
      'count',
      input.usedEntityIds,
    ).length;
    if (typed >= input.dishSlots) return;
    const records = this.records(input.scopeKey);
    if (!records.length && !typed) {
      throw new LaTahriqhaDishUnavailableError(
        'LA_TAHRIQHA_NO_APPROVED_DISH',
        `${dishRecordsPath(input.scopeKey)} holds no dish the owner approved; the engine does not write ingredients from a model's memory`,
      );
    }
    const open =
      typed +
      dishDrawOrder(records, 'count', input.scopeKey, input.usedEntityIds)
        .length;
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
    const place = input.place ?? { seed: input.seed, ordinal: 0 };
    // Switch on: typed dishes fill the batch's first slots, and the slots left
    // over when the Scope runs out of them fall back to its card dishes.
    const typedOrder = this.typedOrder(
      input.scopeKey,
      place.seed,
      input.usedEntityIds,
    );
    const keys = this.pantry().keys;
    const typedRecord = typedOrder[place.ordinal];
    const typed =
      typedRecord && keys
        ? composeTypedDishItem(typedRecord, input.seed, input.scopeKey, keys)
        : null;
    if (typed) return typed;
    const cardPlace = {
      ...place,
      ordinal: Math.max(0, place.ordinal - typedOrder.length),
    };
    const records = this.records(input.scopeKey);
    if (!records.length) {
      throw new LaTahriqhaDishUnavailableError(
        'LA_TAHRIQHA_NO_APPROVED_DISH',
        `${dishRecordsPath(input.scopeKey)} holds no dish the owner approved`,
      );
    }
    const record = pickDishRecord(
      records,
      cardPlace,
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
   * The typed dishes a batch may still draw, in its own order. Empty while the
   * switch is off or the pantry is unusable.
   */
  private typedOrder(
    scopeKey: string,
    seed: string,
    usedEntityIds?: readonly string[],
  ): DishRecord[] {
    if (!this.typedEnabled()) return [];
    const keys = this.pantry().keys;
    if (!keys) return [];
    // All records, not `records()`: a typed-only record carries no card data
    // and would fail the card rules (spec §5.2).
    return typedDishDrawOrder(
      this.allRecords(scopeKey),
      seed,
      scopeKey,
      keys,
      usedEntityIds,
    );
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
    if (stamp.inputMode === 'typed') {
      return verifyTypedDishAgainstRecord({
        stamp,
        mechanicPayload: (
          candidate.draft as { mechanicPayload?: unknown } | null
        )?.mechanicPayload,
        records: this.allRecords(stamp.scopeKey),
        pantryKeys: this.pantry().keys,
      });
    }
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
