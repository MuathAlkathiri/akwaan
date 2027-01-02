import { readFileSync } from 'fs';
import { resolve } from 'path';
import type { ConfigService } from '@nestjs/config';
import { CandidateGeneratorService } from './candidate-generator.service';
import { ResolvedAuthoringContext } from './authoring-context.service';
import { ComposedVisualService } from './composed-visual.service';
import { DeterministicScreenService } from './deterministic-screen.service';
import { GenerationPlannerService } from './generation-planner.service';
import { SvgRasterizer } from '../infrastructure/svg-rasterizer';
import { parseFamilyBlock } from '../domain/canonical-families';
import { evaluateFamilyCompliance } from '../domain/family-compliance.policy';
import type { FamilyBankEntry } from '../domain/family-bank';
import {
  BOMB_SLUG,
  READ_YOUR_OPPONENT_SLUG,
} from '../../world-content/domain/world-content.constants';

/**
 * Every Movies Scope's القنبلة quote card («وش الكلمة الناقصة؟», banked
 * 2026-12-14) and its اقرأ خصمك questions about a line or a scene (owner,
 * 2027-01-02), through the generator and the screen as the orchestrator runs
 * them: one slot per entry, written by the engine with no model call, no
 * blocker, and a PNG card drawn for each القنبلة entry.
 */
const SCOPES = ['superheroes', 'fantasy', 'disney-pixar', 'movies-mix'];
/** One family at a time: together they are more than one batch may hold. */
const ASKED = [
  { mechanicKey: BOMB_SLUG, keys: ['quote-missing-word'], drawn: true },
  ...['not-there', 'quote-to-movie', 'who-did', 'who-said'].map((key) => ({
    mechanicKey: READ_YOUR_OPPONENT_SLUG,
    keys: [key],
    drawn: false,
  })),
];
const CASES = SCOPES.flatMap((scope) =>
  ASKED.map((asked) => ({ scope, ...asked })),
);

describe.each(CASES)('$keys of $scope, end to end', (asked) => {
  const { scope, mechanicKey, keys, drawn } = asked;
  const config = { get: () => undefined } as unknown as ConfigService;
  const families = parseFamilyBlock(
    readFileSync(
      resolve(
        __dirname,
        `../../../../../ai/.opencode/skills/worlds/movies/scopes/${scope}/KNOWLEDGE.md`,
      ),
      'utf8',
    ),
    'KNOWLEDGE.md',
    { worldKey: 'movies', scopeKey: scope },
  ) as unknown as Array<{
    familyKey: string;
    evidenceType?: string;
    answerModes?: string[];
    variants?: Array<{ key: string; prompt?: string }>;
    bank?: FamilyBankEntry[];
  }>;
  const cardFamilies = families.filter((family) =>
    drawn
      ? family.evidenceType === 'none' &&
        family.answerModes?.includes('match') &&
        family.bank?.length
      : keys.includes(family.familyKey),
  );
  const planned = cardFamilies.flatMap((family) =>
    family.bank!.map((entry) => ({
      family,
      entry,
      variant: family.variants!.find((v) => v.key === entry.variant)!,
    })),
  );

  it('holds the family with at least five entries', () => {
    expect(cardFamilies.map((family) => family.familyKey).sort()).toEqual(keys);
    for (const family of cardFamilies)
      expect([family.familyKey, family.bank!.length >= 5]).toEqual([
        family.familyKey,
        true,
      ]);
    for (const { variant, entry } of planned)
      expect(variant?.prompt ?? entry.prompt).toBeTruthy();
  });

  it('writes every entry with 0 LLM calls, draws a القنبلة card, and passes the screen', async () => {
    const slots = planned.map(({ family, entry, variant }, slotIndex) => ({
      slotIndex,
      familyKey: family.familyKey,
      familyNameAr: 'ع',
      evidenceType: 'none',
      variantKey: variant.key,
      variantPrompt: variant.prompt,
      mode: 'exploitation',
      difficulty: entry.difficulty ?? 'medium',
      cognitiveTask: 't',
      creativeAngle: 'a',
      mechanicFit: 'EXCELLENT',
      selectionReason: 'r',
    }));
    const updateOne = jest.fn(() => ({
      exec: async () => ({ matchedCount: 1 }),
    }));
    const reserve = jest.fn();
    const generateText = jest.fn();
    const ingestBytes = jest.fn(async () => ({
      status: 'resolved',
      asset: {
        url: '/uploads/text-card.png',
        mimetype: 'image/png',
        width: 1684,
        height: 655,
        sha256: 'a',
      },
      provenance: { acquisition: 'generate' },
    }));
    const generator = new CandidateGeneratorService(
      { updateOne } as never,
      { holdsLease: async () => true } as never,
      { reserve, settle: jest.fn() } as never,
      config,
      { generateText } as never,
      new ComposedVisualService(new SvgRasterizer(), {
        ingestBytes,
      } as never),
    );
    const context = {
      mechanicKey,
      worldKey: 'movies',
      scopeKey: scope,
      global: 'G',
      mechanic: 'M',
      world: 'W',
      scope: 'S',
      knowledge: 'K',
      exemplars: '',
      historicalExemplars: '',
      exemplarDiagnostics: [],
      sources: {} as never,
      canonicalFamilies: { families },
      contextHash: 'a'.repeat(64),
      effectiveRules: {
        version: 1,
        digest: 'b'.repeat(64),
        rules: [],
        resolved: [],
        conflicts: [],
        structuredSources: [],
      },
    } as unknown as ResolvedAuthoringContext;
    await generator.generate({
      jobId: '6b1ee54083296ae0accb549',
      leaseEpoch: 1,
      attempt: 1,
      context,
      count: slots.length,
      generationPlan: {
        ...new GenerationPlannerService().plan({
          worldKey: 'movies',
          scopeKey: scope,
          mechanicKey,
          count: slots.length,
        }),
        slots,
      } as never,
    } as never);
    expect(generateText).not.toHaveBeenCalled();
    expect(reserve).not.toHaveBeenCalled();
    expect(ingestBytes).toHaveBeenCalledTimes(drawn ? planned.length : 0);
    const stored = (
      updateOne.mock.calls as unknown as Array<
        [
          unknown,
          {
            $set?: Record<string, unknown>;
            $setOnInsert?: Record<string, unknown>;
          },
        ]
      >
    ).map(([, update]) => ({
      ...(update.$setOnInsert ?? {}),
      ...(update.$set ?? {}),
    })) as Array<{
      draft: Record<string, unknown>;
      authoring: Record<string, unknown>;
    }>;
    expect(stored).toHaveLength(planned.length);
    const screen = new DeterministicScreenService(config);
    screen.beginBatch();
    const blocked: Array<[unknown, string[]]> = [];
    stored.forEach((row, index) => {
      const familyKey = (row.authoring.assignedSlot as { familyKey: string })
        .familyKey;
      const findings = screen
        .screen(
          row.draft,
          {
            ...row.authoring,
            familyCompliance: evaluateFamilyCompliance({
              assignedFamilyKey: familyKey,
              draft: row.draft,
              authoring: row.authoring,
            }),
          },
          {
            candidateId: `c${index}`,
            scopeKey: scope,
            worldKey: 'movies',
            mechanicKey,
          },
        )
        .findings.filter((finding) => finding.severity === 'blocking')
        .map((finding) => finding.code);
      if (findings.length)
        blocked.push([row.authoring.familyBankEntry, findings]);
      expect(row.authoring.bankDirect).toBe(true);
    });
    expect(blocked).toEqual([]);
  }, 120000);
});
