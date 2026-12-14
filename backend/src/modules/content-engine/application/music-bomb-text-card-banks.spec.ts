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
import { BOMB_SLUG } from '../../world-content/domain/world-content.constants';

/**
 * Every Music Scope's القنبلة text-card banks («الكلمة الناقصة», «اسم
 * الأغنية»), with the 2026-12-14 additions, through the generator and the
 * screen as the orchestrator runs them: one slot per entry, written by the
 * engine with no model call, a PNG card drawn for each, no blocker.
 */
/**
 * Blocks known before 2026-12-14 and left as they are, each waiting on the
 * owner. Any other block fails this spec.
 *
 * - Saudi `mashkalni-missing`: the card «مشكلني حبك يا روح ____» shows «روح»
 *   and the answer is «الروح» (BOMB_TEXT_CARD_ANSWER_LEAK).
 * - زمن الطيبين: Gate 1 (2026-12-10) made its القنبلة «مين هذا الفنان؟» only
 *   (SCOPE_BOMB_NAME_ONLY), and D-140 (2026-12-13) gave the Scope lyric
 *   cards. Until the owner settles which holds, every lyric card there is
 *   blocked by the screen, so none is ever published.
 */
const KNOWN_BLOCKS: Readonly<Record<string, Readonly<Record<string, string>>>> =
  {
    'saudi-music': { 'mashkalni-missing': 'BOMB_TEXT_CARD_ANSWER_LEAK' },
  };
const WHOLE_SCOPE_BLOCK: Readonly<Record<string, string>> = {
  'zaman-al-tayyibin': 'SCOPE_BOMB_NAME_ONLY',
};

const SCOPES = [
  'saudi-music',
  'gulf-music',
  'egyptian-music',
  'levantine-music',
  'iraqi-music',
  'maghreb-music',
  'sheilat',
  'zaman-al-tayyibin',
  'international-music',
  'spacetoon',
];

describe.each(SCOPES)(
  'the القنبلة text-card banks of %s, end to end',
  (scope) => {
    const config = { get: () => undefined } as unknown as ConfigService;
    const families = parseFamilyBlock(
      readFileSync(
        resolve(
          __dirname,
          `../../../../../ai/.opencode/skills/worlds/music/scopes/${scope}/KNOWLEDGE.md`,
        ),
        'utf8',
      ),
      'KNOWLEDGE.md',
      { worldKey: 'music', scopeKey: scope },
    ) as unknown as Array<{
      familyKey: string;
      evidenceType?: string;
      answerModes?: string[];
      variants?: Array<{ key: string; prompt?: string }>;
      bank?: FamilyBankEntry[];
    }>;
    const cardFamilies = families.filter(
      (family) =>
        family.evidenceType === 'none' &&
        family.answerModes?.includes('match') &&
        family.bank?.length,
    );
    const planned = cardFamilies.flatMap((family) =>
      family.bank!.map((entry) => ({
        family,
        entry,
        variant: family.variants!.find((v) => v.key === entry.variant)!,
      })),
    );

    it('holds both lyric families with at least ten entries each', () => {
      expect(cardFamilies.map((family) => family.familyKey).sort()).toEqual([
        'lyric-missing-word',
        'lyric-to-song',
      ]);
      for (const family of cardFamilies)
        expect([family.familyKey, family.bank!.length >= 10]).toEqual([
          family.familyKey,
          true,
        ]);
      for (const { variant } of planned) expect(variant?.prompt).toBeTruthy();
    });

    it('writes every entry with 0 LLM calls, draws its card, and passes the screen', async () => {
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
        mechanicKey: BOMB_SLUG,
        worldKey: 'music',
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
        jobId: '6b1ee54083296ae0accb548',
        leaseEpoch: 1,
        attempt: 1,
        context,
        count: slots.length,
        generationPlan: {
          ...new GenerationPlannerService().plan({
            worldKey: 'music',
            scopeKey: scope,
            mechanicKey: BOMB_SLUG,
            count: slots.length,
          }),
          slots,
        } as never,
      } as never);
      expect(generateText).not.toHaveBeenCalled();
      expect(reserve).not.toHaveBeenCalled();
      expect(ingestBytes).toHaveBeenCalledTimes(planned.length);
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
              worldKey: 'music',
              mechanicKey: BOMB_SLUG,
            },
          )
          .findings.filter((finding) => finding.severity === 'blocking')
          .map((finding) => finding.code);
        if (findings.length)
          blocked.push([row.authoring.familyBankEntry, findings]);
        expect(row.authoring.bankDirect).toBe(true);
      });
      const expected = stored
        .map((row) => String(row.authoring.familyBankEntry))
        .flatMap((key): Array<[unknown, string[]]> => {
          const code =
            WHOLE_SCOPE_BLOCK[scope] ?? KNOWN_BLOCKS[scope]?.[key] ?? undefined;
          return code ? [[key, [code]]] : [];
        });
      expect(blocked).toEqual(expected);
    }, 120000);
  },
);
