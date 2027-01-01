import { readFileSync } from 'fs';
import { join } from 'path';
import { Logger } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import {
  SAME_IDEA_LIMITS,
  ideaKeyOf,
  sameIdeaGroupOf,
} from '../../world-content/domain/same-idea';
import { DEFAULT_AUTOPILOT_SETTINGS } from '../domain/autopilot-settings';
import { holdId } from '../domain/autopilot-holds';
import type { CellKey, Hold } from '../domain/autopilot.types';
import { resolveCanonicalFamilies } from '../domain/canonical-families';
import {
  CreativePlannerError,
  type GenerationSlot,
} from '../domain/creative-plan.types';
import type { AuthoringContextService } from './authoring-context.service';
import type { ContentEngineReviewService } from './content-engine-review.service';
import { EngineAutopilotService } from './engine-autopilot.service';
import type { EngineAutopilotStore } from './engine-autopilot.store';
import type { EngineInventoryService } from './engine-inventory.service';
import type {
  EngineJobAdminService,
  SubmitJobRequest,
} from './engine-job-admin.service';
import type { GenerationJobService } from './generation-job.service';
import { GenerationPlannerService } from './generation-planner.service';

const SCOPES = [
  'assembly-rotation',
  'numbers-estimation',
  'observation-illusions',
  'paths-motion',
  'spot-the-error',
  'wordplay-letters',
];
const CELLS: CellKey[] = SCOPES.map((scopeKey) => ({
  worldKey: 'puzzles',
  scopeKey,
  mechanicKey: 'closest',
}));
const catalogOf = (scopeKey: string) => {
  const source = join(
    __dirname,
    `../../../../../ai/.opencode/skills/worlds/puzzles/scopes/${scopeKey}/KNOWLEDGE.md`,
  );
  return resolveCanonicalFamilies(
    [{ slot: 'knowledge', source, text: readFileSync(source, 'utf8') }],
    { worldKey: 'puzzles', scopeKey },
  );
};

/**
 * The hourly round over the real Puzzles catalogs and the real planner, with
 * the owner keeping every question: how often does one idea come back?
 */
async function simulate(rounds: number) {
  const planner = new GenerationPlannerService();
  const catalogs = new Map(SCOPES.map((scope) => [scope, catalogOf(scope)]));
  const stock = new Map<string, number>();
  const held = new Map<string, number>();
  const holds = new Map<string, Hold>();
  const batches: { scopeKey: string; slots: GenerationSlot[] }[] = [];

  const plan = (request: SubmitJobRequest): GenerationSlot[] =>
    planner.plan({
      worldKey: 'puzzles',
      scopeKey: request.scopeKey,
      mechanicKey: 'closest',
      count: request.targetCount!,
      catalog: catalogs.get(request.scopeKey),
      seed: request.batchIntentId ?? '',
      scopeDiversityConstraints: {
        forbiddenFamilyKeys: [...(request.automatic?.leaveOutFamilyKeys ?? [])],
      },
    }).slots!;
  const store = {
    settings: async () => ({ ...DEFAULT_AUTOPILOT_SETTINGS, enabled: true }),
    claimHour: async () => true,
    otherRoundOpen: async () => false,
    finishRound: async () => undefined,
    openBatches: async () => [],
    today: async () => ({ spentMicros: 0, searches: 0 }),
    endedBatches: async () => [],
    holds: async () => [...holds.values()],
    saveHold: async (hold: Hold) => void holds.set(holdId(hold), hold),
    decisions: async () => [],
    closestHeld: async () => new Map(held),
  };
  const admin = {
    options: async () => ({
      worlds: [
        {
          worldKey: 'puzzles',
          runtimeStatus: 'active',
          scopes: SCOPES.map((scopeKey) => ({
            scopeKey,
            runtimeStatus: 'active',
          })),
        },
      ],
    }),
    preflight: async (request: SubmitJobRequest) => {
      try {
        plan(request);
        return {
          submissionReady: true,
          planDigest: 'plan',
          totalEstimatedMicros: 0,
          estimatedSearches: 0,
        };
      } catch (error) {
        const { code, details } = error as CreativePlannerError;
        return {
          submissionReady: false,
          blockedCode:
            code === 'NO_COMPATIBLE_FAMILIES_FOR_MECHANIC'
              ? 'NO_FAMILIES'
              : code,
          maxTargetCount: details?.maxTargetCount,
        };
      }
    },
    submit: async (request: SubmitJobRequest) => {
      const slots = plan(request);
      const { scopeKey } = request;
      batches.push({ scopeKey, slots });
      stock.set(scopeKey, (stock.get(scopeKey) ?? 0) + slots.length);
      return { jobId: `job-${batches.length}` };
    },
  };
  const service = new EngineAutopilotService(
    { get: () => 'true' } as unknown as ConfigService,
    store as unknown as EngineAutopilotStore,
    {
      inventory: async () => ({
        engine: { submissionReady: true, problem: null },
        rows: CELLS.map((cell) => ({
          ...cell,
          ready: stock.get(cell.scopeKey) ?? 0,
          awaitingReview: 0,
          paused: false,
          latestJob: null,
        })),
      }),
    } as unknown as EngineInventoryService,
    {
      inbox: async () => ({ entries: [], counts: { ready: 0 } }),
    } as unknown as ContentEngineReviewService,
    admin as unknown as EngineJobAdminService,
    {} as unknown as GenerationJobService,
    {
      resolveCanonicalFamiliesForScope: ({ scopeKey }: CellKey) =>
        catalogs.get(scopeKey),
    } as unknown as AuthoringContextService,
  );
  for (let hour = 0; hour < rounds; hour += 1) {
    const before = batches.length;
    await service.runRound(new Date(Date.UTC(2027, 0, 1, hour)));
    // What the round wrote reaches the review before the next one starts.
    for (const { slots } of batches.slice(before))
      for (const { familyKey } of slots)
        held.set(familyKey, (held.get(familyKey) ?? 0) + 1);
  }
  const ideas = new Map<string, number>();
  for (const [familyKey, count] of held)
    ideas.set(
      ideaKeyOf(familyKey),
      (ideas.get(ideaKeyOf(familyKey)) ?? 0) + count,
    );
  return { batches, held, ideas };
}

describe('sixty automatic rounds over the Puzzles Scopes', () => {
  let result: Awaited<ReturnType<typeof simulate>>;
  beforeAll(async () => {
    jest.spyOn(Logger.prototype, 'log').mockImplementation();
    jest.spyOn(Logger.prototype, 'warn').mockImplementation();
    result = await simulate(60);
  });

  it('never puts two questions of one group in a batch', () => {
    expect(result.batches.length).toBeGreaterThan(5);
    for (const { slots } of result.batches) {
      const groups = slots.flatMap(
        ({ familyKey }) => sameIdeaGroupOf(familyKey)?.key ?? [],
      );
      expect(new Set(groups).size).toBe(groups.length);
      const lone = slots
        .map(({ familyKey }) => familyKey)
        .filter((familyKey) => !sameIdeaGroupOf(familyKey));
      for (const familyKey of lone)
        expect(
          lone.filter((one) => one === familyKey).length,
        ).toBeLessThanOrEqual(SAME_IDEA_LIMITS.drawnFamilyPerBatch);
    }
  });

  it('stops at what the World may hold of one idea', () => {
    const over = [...result.held.keys()].filter(
      (familyKey) =>
        result.ideas.get(ideaKeyOf(familyKey))! >
        (sameIdeaGroupOf(familyKey)
          ? SAME_IDEA_LIMITS.groupPerWorld
          : SAME_IDEA_LIMITS.drawnFamilyPerWorld),
    );
    expect(over).toEqual([]);
    expect(result.ideas.get('share-by-eye')).toBe(
      SAME_IDEA_LIMITS.groupPerWorld,
    );
    expect(result.ideas.get('count-in-picture')).toBe(
      SAME_IDEA_LIMITS.groupPerWorld,
    );
  });

  it('never asks where two lines meet', () => {
    expect(result.held.has('lines-meet')).toBe(false);
  });
});
