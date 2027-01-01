import { isBombClipSlot } from '../domain/bomb-clip';
import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash } from 'crypto';
import { WorldContentStatus } from '../../world-content/domain/world-content.constants';
import {
  NEEDS_FAMILIES_CODES,
  cleared,
  familyAcceptance,
  hasFamiliesAgain,
  holdId,
  isWeak,
  judge,
  needsFamilies,
  stopFamily,
} from '../domain/autopilot-holds';
import {
  BATCH_MIN,
  MAX_BATCHES,
  MAX_PRICE_CHECKS,
  VOICE_FAMILY_KEYS,
  batchSize,
  fittingCount,
  hourKey,
  nextCell,
  roundBudget,
  roundCells,
} from '../domain/autopilot-round';
import {
  AUTOPILOT_ACTOR_ID,
  AUTOPILOT_LIMITS,
  AUTOPILOT_MECHANICS,
  autopilotKeyOn,
  settingsProblem,
} from '../domain/autopilot-settings';
import type {
  AutopilotSettings,
  AutopilotSettingsPatch,
  CellKey,
  Hold,
  RoundBatch,
  RoundRecord,
  RoundResult,
  RoundStop,
} from '../domain/autopilot.types';
import { sarToMicros } from '../domain/content-engine.constants';
import type { AutomaticBatch } from '../domain/generation-specification';
import { familiesOfFullIdeas } from '../domain/closest-ideas';
import { familyDrawState } from '../domain/creative-slot-allocator';
import {
  type EngineJobExplanation,
  explainEngineReason,
  isSetupProblem,
} from '../domain/engine-job-explanation';
import { AuthoringContextService } from './authoring-context.service';
import { ContentEngineReviewService } from './content-engine-review.service';
import { EngineAutopilotStore } from './engine-autopilot.store';
import { EngineInventoryService } from './engine-inventory.service';
import {
  EngineAdminActor,
  EngineJobAdminService,
} from './engine-job-admin.service';
import { GenerationJobService } from './generation-job.service';

/** What the panel of the automatic generation shows. */
export interface AutopilotView {
  serverKey: boolean;
  settings: AutopilotSettings;
  limits: typeof AUTOPILOT_LIMITS;
  today: { spentMicros: number; searches: number };
  /** Questions that wait for the owner; null when they cannot be counted. */
  waiting: number | null;
  lastRound: (RoundRecord & { problem: EngineJobExplanation | null }) | null;
  /** What only the owner, or new families, can bring back. */
  holds: Array<Hold & { problem: EngineJobExplanation | null }>;
  mechanicChoices: string[];
}

/** A round that has not finished after this long is taken for dead. */
const ROUND_OVERDUE_MS = 10 * 60 * 1000;
/** How long ago a batch may have started and still be judged. */
const JUDGED_WITHIN_MS = 7 * 24 * 60 * 60 * 1000;

const ACTOR: EngineAdminActor = {
  actorId: AUTOPILOT_ACTOR_ID,
  actorEmail: AUTOPILOT_ACTOR_ID,
};

/** Setup refusals about one cell; every other is true for all of them. */
const ONE_CELL_CODES: ReadonlySet<string> = new Set([
  'AUTHORING_RULE_CONFLICT',
  'BATCH_CAP_EXCEEDED',
]);

/** Refusals that say how many questions do fit. */
const TOO_BIG_CODES: ReadonlySet<string> = new Set([
  'BATCH_EXCEEDS_FAMILY_ROOM',
  'BATCH_REPEATS_ONE_IDEA',
]);

/** What can turn a cell away, in the order the owner is told about it. */
const LIMITS = ['day_money', 'day_searches', 'engine_refused'] as const;

/** One round while it goes on: what is left of it, and what it did. */
interface Round {
  hour: string;
  now: Date;
  holds: Map<string, Hold>;
  questions: number;
  left: { micros: number; searches: number };
  priceChecks: number;
  batches: RoundBatch[];
  /** The limits that turned a cell away, with the engine's text if any. */
  turnedAway: Map<(typeof LIMITS)[number], string | null>;
}

const idle = (stop: RoundStop, reason: string | null = null): RoundResult => ({
  stop,
  reason,
  batches: [],
});

const active = ({ runtimeStatus }: { runtimeStatus: string | null }) =>
  runtimeStatus === WorldContentStatus.ACTIVE;

/**
 * The hourly round: it starts up to 30 questions where the stock is furthest
 * from its target, inside the owner's daily caps, and starts nothing while
 * enough of them wait for a decision.
 *
 * It asks for batches through the same preflight, submit and queue as the
 * batch form, under its own name, so every check and budget stays the
 * engine's. Of the review it reads one count: nothing here can approve or
 * publish a question.
 */
@Injectable()
export class EngineAutopilotService {
  private readonly logger = new Logger(EngineAutopilotService.name);

  constructor(
    private readonly config: ConfigService,
    private readonly store: EngineAutopilotStore,
    private readonly stock: EngineInventoryService,
    @Inject(ContentEngineReviewService)
    private readonly reviews: Pick<ContentEngineReviewService, 'inbox'>,
    private readonly admin: EngineJobAdminService,
    private readonly jobs: GenerationJobService,
    private readonly contexts: AuthoringContextService,
  ) {}

  async view(now = new Date()): Promise<AutopilotView> {
    const [settings, today, waiting, lastRound, holds] = await Promise.all([
      this.store.settings(),
      this.store.today(now),
      this.waiting(),
      this.store.lastRound(),
      this.store.holds(),
    ]);
    return {
      serverKey: autopilotKeyOn(this.config),
      settings,
      limits: AUTOPILOT_LIMITS,
      today,
      waiting,
      lastRound: lastRound && {
        ...lastRound,
        problem: explainEngineReason(lastRound.reason),
      },
      holds: holds
        .filter(
          ({ state }) => state === 'stopped' || state === 'needs_families',
        )
        .map((hold) => ({
          ...hold,
          problem: explainEngineReason(hold.reasonCode),
        })),
      mechanicChoices: [...AUTOPILOT_MECHANICS],
    };
  }

  /**
   * Saves what the owner changed. The Worlds are read only to check their
   * names, so the switch goes off even when they cannot be read.
   */
  async update(patch: AutopilotSettingsPatch): Promise<AutopilotView> {
    const worlds = patch.excludedWorldKeys
      ? (await this.admin.options()).worlds
      : [];
    const problem = settingsProblem(
      patch,
      worlds.map(({ worldKey }) => worldKey),
    );
    if (problem) {
      throw new BadRequestException({
        code: 'AUTOPILOT_SETTINGS_INVALID',
        message: problem,
      });
    }
    await this.store.saveSettings(patch);
    if (patch.enabled === false) await this.cancelOpen();
    return this.view();
  }

  /** «رجّعها»: a cell, or a family in it, is back from the next round on. */
  async resume(
    target: CellKey & { familyKey?: string | null },
    now = new Date(),
  ): Promise<AutopilotView> {
    const id = holdId(target);
    const hold = (await this.store.holds()).find((one) => holdId(one) === id);
    if (!hold || hold.state === 'clear') {
      throw new NotFoundException({
        code: 'AUTOPILOT_HOLD_NOT_FOUND',
        message: 'هذي رجعت من قبل، حدّث الصفحة',
      });
    }
    await this.store.saveHold(cleared(hold, now));
    return this.view(now);
  }

  /**
   * This hour's round. Null when another caller has the hour, or a switch is
   * off: that leaves no record, so switching on starts one within a minute.
   */
  async runRound(now = new Date()): Promise<RoundResult | null> {
    if (!autopilotKeyOn(this.config)) return null;
    const settings = await this.store.settings();
    if (!settings.enabled) return null;
    const hour = hourKey(now);
    if (!(await this.store.claimHour(hour, now))) return null;

    const result = await this.round(hour, settings, now);
    await this.store.finishRound(hour, result, new Date());
    this.logger.log({ event: 'engine_autopilot_round', hour, ...result });
    // Switched off while it was starting batches.
    if (!(await this.store.settings()).enabled) await this.cancelOpen();
    return result;
  }

  /**
   * Takes back the automatic batches that have not begun; with `running`, asks
   * those that have to stop at their next step too.
   */
  async cancelOpen(options: { running?: boolean } = {}): Promise<void> {
    for (const { jobId, running } of await this.store.openBatches()) {
      if (running && !options.running) continue;
      await this.jobs.requestCancellation(jobId);
    }
  }

  private async round(
    hour: string,
    settings: AutopilotSettings,
    now: Date,
  ): Promise<RoundResult> {
    // The switch can go on at minute 59, and the next hour starts a minute on.
    const overdue = new Date(now.getTime() - ROUND_OVERDUE_MS);
    if (await this.store.otherRoundOpen(hour, overdue)) return idle('busy');
    const holds = await this.judgeEnded(now);

    const waiting = await this.waiting();
    if (waiting === null) return idle('inbox_unreadable');
    const questions = roundBudget(waiting, settings.maxWaiting);
    if (!questions) return idle('waiting_full');

    const today = await this.store.today(now);
    const left = {
      micros: sarToMicros(settings.dailyMoneySar) - today.spentMicros,
      searches: settings.dailySearches - today.searches,
    };
    if (left.micros <= 0) return idle('day_money');
    if (left.searches <= 0) return idle('day_searches');
    if ((await this.store.openBatches()).length) return idle('busy');

    const { engine, rows } = await this.stock.inventory({ now });
    if (!engine.submissionReady) {
      return idle('engine_refused', engine.problem?.raw ?? null);
    }

    const cells = roundCells({
      rows,
      settings,
      holds: [...holds.values()],
      now,
      seen: await this.seenScopes(),
    });
    const round: Round = {
      hour,
      now,
      holds,
      questions,
      left,
      priceChecks: 0,
      batches: [],
      turnedAway: new Map(),
    };
    while (
      round.questions >= BATCH_MIN &&
      round.left.micros > 0 &&
      round.batches.length < MAX_BATCHES &&
      round.priceChecks < MAX_PRICE_CHECKS
    ) {
      const usedWorlds = new Set(round.batches.map((one) => one.worldKey));
      const cell = nextCell(cells, usedWorlds);
      if (!cell) break;
      cells.splice(cells.indexOf(cell), 1);
      try {
        if (!(await this.ask(cell, cell.ask, round))) break;
      } catch (error) {
        this.passOver(
          cell,
          error instanceof Error ? error.message : String(error),
        );
      }
    }

    if (round.batches.length) {
      return { stop: null, reason: null, batches: round.batches };
    }
    const limit = LIMITS.find((one) => round.turnedAway.has(one));
    return limit
      ? idle(limit, round.turnedAway.get(limit))
      : idle('nothing_to_ask');
  }

  /** Questions that wait for the owner; null when they cannot be counted. */
  private async waiting(): Promise<number | null> {
    try {
      return (await this.reviews.inbox({})).counts.ready;
    } catch (error) {
      this.logger.error({
        event: 'engine_autopilot_inbox_unreadable',
        message: error instanceof Error ? error.message : String(error),
      });
      return null;
    }
  }

  /**
   * What each cell's batches gave, kept on the cell. Read from the batches
   * themselves and not from the rounds, so a crash loses no verdict.
   */
  private async judgeEnded(now: Date): Promise<Map<string, Hold>> {
    const holds = new Map(
      (await this.store.holds()).map((hold) => [holdId(hold), hold]),
    );
    const since = new Date(now.getTime() - JUDGED_WITHIN_MS);
    for (const batch of await this.store.endedBatches(since)) {
      const hold = judge(holds.get(holdId(batch)) ?? null, batch, now);
      if (hold) await this.keep(hold, holds);
    }
    return holds;
  }

  private async keep(hold: Hold, holds: Map<string, Hold>): Promise<void> {
    holds.set(holdId(hold), hold);
    await this.store.saveHold(hold);
  }

  /** `world/scope` of every Scope players can open. */
  private async seenScopes(): Promise<Set<string>> {
    const { worlds } = await this.admin.options();
    return new Set(
      worlds
        .filter(active)
        .flatMap(({ worldKey, scopes }) =>
          scopes
            .filter(active)
            .map(({ scopeKey }) => `${worldKey}/${scopeKey}`),
        ),
    );
  }

  /**
   * Prices a cell's batch, cuts it to what its families and the day have left,
   * and starts it. False ends the round: nothing else could start either.
   */
  private async ask(
    { worldKey, scopeKey, mechanicKey }: CellKey,
    missing: number,
    round: Round,
  ): Promise<boolean> {
    const cell = { worldKey, scopeKey, mechanicKey };
    const id = holdId(cell);
    const request = {
      ...cell,
      // The same cell in the same hour is the same job.
      batchIntentId: `auto-${round.hour.replace(/\D/g, '')}-${createHash(
        'sha256',
      )
        .update(id)
        .digest('hex')
        .slice(0, 8)}`,
      automatic: await this.families(cell, round),
    };
    let targetCount = batchSize(round.questions, missing);
    const retried = new Set<string>();
    const once = (why: 'room' | 'day' | 'drift') =>
      !retried.has(why) && Boolean(retried.add(why));

    for (;;) {
      round.priceChecks += 1;
      const price = await this.admin.preflight({ ...request, targetCount });
      if (!price.submissionReady) {
        const fits = price.maxTargetCount;
        if (
          TOO_BIG_CODES.has(price.blockedCode ?? '') &&
          fits &&
          once('room')
        ) {
          targetCount = Math.min(targetCount, fits);
          continue;
        }
        return this.refused(
          cell,
          price.blockedCode ?? 'UNKNOWN',
          price.blockedReason ?? null,
          round,
        );
      }
      const hold = round.holds.get(id);
      if (hold?.state === 'needs_families') {
        await this.keep(hasFamiliesAgain(hold), round.holds);
      }

      // A price that is not known never fits.
      const micros = price.totalEstimatedMicros ?? Infinity;
      const searches = price.estimatedSearches ?? Infinity;
      const { left } = round;
      const fitting = fittingCount(
        targetCount,
        missing,
        { micros, searches },
        left,
      );
      if (fitting < targetCount) {
        if (fitting && once('day')) {
          targetCount = fitting;
          continue;
        }
        round.turnedAway.set(
          micros > left.micros ? 'day_money' : 'day_searches',
          null,
        );
        return true;
      }

      if (!(await this.store.settings()).enabled) return false;
      try {
        const { jobId } = await this.admin.submit(
          { ...request, targetCount, planDigest: price.planDigest },
          ACTOR,
        );
        round.batches.push({ ...cell, jobId, asked: targetCount });
        round.questions -= targetCount;
        round.left = {
          micros: left.micros - micros,
          searches: left.searches - searches,
        };
        return true;
      } catch (error) {
        // 409: something it was priced on has moved since.
        if (error instanceof ConflictException && once('drift')) continue;
        throw error;
      }
    }
  }

  /** What a price check's refusal means. False ends the round. */
  private async refused(
    cell: CellKey,
    code: string,
    reason: string | null,
    round: Round,
  ): Promise<boolean> {
    if (NEEDS_FAMILIES_CODES.has(code)) {
      const hold = round.holds.get(holdId(cell)) ?? null;
      await this.keep(needsFamilies(hold, cell, code, round.now), round.holds);
      return true;
    }
    if (isSetupProblem(code) && !ONE_CELL_CODES.has(code)) {
      round.turnedAway.clear();
      round.turnedAway.set('engine_refused', reason);
      return false;
    }
    // Only cells that search are turned away; the others can still start.
    if (code === 'SEARCH_CREDITS_EXHAUSTED') {
      round.turnedAway.set('engine_refused', reason);
    }
    this.passOver(cell, reason ?? code);
    return true;
  }

  /**
   * The families a cell's batch may not draw from: the voice ones, those that
   * stopped here, those the owner's last decisions show to be weak, and those
   * whose idea the World already holds enough of. And of the rest, the ones with a favourite: they come up more often.
   */
  private async families(cell: CellKey, round: Round): Promise<AutomaticBatch> {
    const favoured: string[] = [];
    const leftOut: string[] = [...VOICE_FAMILY_KEYS];
    const { families } = this.contexts.resolveCanonicalFamiliesForScope(cell);
    const decisions = await this.store.decisions(cell);
    for (const family of families) {
      const { familyKey } = family;
      if (familyDrawState(family, cell.mechanicKey) !== 'open') continue;
      // The owner approves Bomb sounds by ear, so only a person asks for them.
      // Music's sound families are drawn since 2026-12-31: they are
      // most of that World now, and the review plays every clip.
      if (isBombClipSlot(cell.mechanicKey, familyKey)) {
        leftOut.push(familyKey);
        continue;
      }
      const hold = round.holds.get(holdId({ ...cell, familyKey })) ?? null;
      if (hold?.state !== 'stopped') {
        const acceptance = familyAcceptance(
          decisions.filter((one) => one.familyKey === familyKey),
          hold?.clearedAt ?? null,
        );
        if (!isWeak(acceptance)) {
          if (
            !leftOut.includes(familyKey) &&
            decisions.some(
              (one) => one.familyKey === familyKey && one.favourite,
            )
          )
            favoured.push(familyKey);
          continue;
        }
        await this.keep(
          stopFamily(hold, cell, family, acceptance),
          round.holds,
        );
      }
      leftOut.push(familyKey);
    }
    if (cell.mechanicKey === 'closest') {
      const { worlds } = await this.admin.options();
      const world = worlds.find((one) => one.worldKey === cell.worldKey);
      leftOut.push(
        ...familiesOfFullIdeas(
          families
            .map(({ familyKey }) => familyKey)
            .filter((familyKey) => !leftOut.includes(familyKey)),
          await this.store.closestHeld(
            cell.worldKey,
            world?.runtimeWorldId ?? null,
          ),
          round.batches.filter(
            (one) =>
              one.worldKey === cell.worldKey && one.mechanicKey === 'closest',
          ).length,
        ),
      );
    }
    const drawn = favoured.filter((familyKey) => !leftOut.includes(familyKey));
    return {
      leaveOutFamilyKeys: leftOut.sort(),
      ...(drawn.length ? { favouredFamilyKeys: drawn.sort() } : {}),
    };
  }

  private passOver(cell: CellKey, reason: string): void {
    this.logger.warn({
      event: 'engine_autopilot_cell_passed_over',
      cell: holdId(cell),
      reason,
    });
  }
}
