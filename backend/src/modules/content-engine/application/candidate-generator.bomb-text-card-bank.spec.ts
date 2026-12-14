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
 * Prod, spacetoon, 2026-12-13: a Bomb text-card batch (D-140) had every
 * candidate refused with FAMILY_BANK_OFF_SUBJECT. The question is fixed on
 * the family's variant («وش اسم الكرتون؟»), not on the bank entry, and it
 * must not name the subject, because the subject is the answer.
 *
 * This runs the Scope's real catalog (KNOWLEDGE.md) through the generator
 * and then the screen as the orchestrator calls it, one slot per bank entry,
 * with the drafts a model following the brief would return.
 */
describe('CandidateGeneratorService — spacetoon Bomb text-card bank, end to end', () => {
  const config = { get: () => undefined } as unknown as ConfigService;
  const knowledge = readFileSync(
    resolve(
      __dirname,
      '../../../../../ai/.opencode/skills/worlds/music/scopes/spacetoon/KNOWLEDGE.md',
    ),
    'utf8',
  );
  const families = parseFamilyBlock(knowledge, 'KNOWLEDGE.md', {
    worldKey: 'music',
    scopeKey: 'spacetoon',
  }) as unknown as Array<{
    familyKey: string;
    evidenceType?: string;
    answerModes?: string[];
    variants?: Array<{ key: string; prompt?: string }>;
    bank?: FamilyBankEntry[];
  }>;
  // A Bomb text card is a text family answered by typing (match). A text
  // «مين أقرب» bank («وين تقع على الخط؟») is not one.
  const cardFamilies = families.filter(
    (family) =>
      family.evidenceType === 'none' &&
      family.answerModes?.includes('match') &&
      family.bank?.length,
  );

  const context = {
    mechanicKey: BOMB_SLUG,
    worldKey: 'music',
    scopeKey: 'spacetoon',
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

  // One slot per bank entry, in the entry's own template.
  const planned = cardFamilies.flatMap((family) =>
    family.bank!.map((entry) => {
      const variant = family.variants!.find((v) => v.key === entry.variant)!;
      return { family, entry, variant };
    }),
  );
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

  // What a model that follows the brief writes for an entry: its concept
  // names the cartoon, the question is the template's, and the card is the
  // sourced line (the answer hidden as ____ for a missing word).
  const draftFor = (entry: FamilyBankEntry, prompt: string) => {
    const quote = entry.readings![0].quote;
    const answer = entry.accepted![0];
    return {
      concept: `بطاقة نصية من شارة «${entry.subject![0]}»`,
      angle: 'identify',
      timeAnchor: '',
      imageSubject: '',
      imageSubjectAr: '',
      imageKind: 'other',
      imageMustNotShow: [],
      imageAltText: '',
      imageParts: [],
      imageAssemblyInstruction: '',
      cardText: prompt.includes('الناقصة')
        ? quote.replace(answer, '____')
        : quote,
      prompt,
      acceptedAnswers: entry.accepted,
      factualClaims: [entry.brief],
    };
  };

  async function run(options?: {
    concept?: (entry: FamilyBankEntry) => string;
    contextOverride?: ResolvedAuthoringContext;
    slotsOverride?: typeof slots;
  }) {
    const activeContext = options?.contextOverride ?? context;
    const activeSlots = options?.slotsOverride ?? slots;
    const updateOne = jest.fn(() => ({
      exec: async () => ({ matchedCount: 1 }),
    }));
    const reserve = jest.fn(async () => ({ reservedMicros: 1000 }));
    const settle = jest.fn(async () => ({ actualMicros: 800 }));
    const generateText = jest.fn(async (request: unknown) => {
      // The brief names the entry drawn for each slot, in slot order.
      const brief = JSON.stringify(request);
      const keys = [...brief.matchAll(/bank entry «([^»]+)»/g)].map(
        (match) => match[1],
      );
      const reply = keys.map((key, slotIndex) => {
        const hit = planned.find(({ entry }) => entry.key === key)!;
        const draft = draftFor(hit.entry, hit.variant.prompt!);
        return {
          slotIndex,
          ...draft,
          ...(options?.concept ? { concept: options.concept(hit.entry) } : {}),
        };
      });
      return {
        text: JSON.stringify({ candidates: reply }),
        usage: { promptTokens: 50, completionTokens: 100 },
      };
    });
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
      { reserve, settle } as never,
      config,
      { generateText } as never,
      new ComposedVisualService(new SvgRasterizer(), { ingestBytes } as never),
    );
    await generator.generate({
      jobId: '6b1ee54083296ae0accb546',
      leaseEpoch: 1,
      attempt: 1,
      context: activeContext,
      count: activeSlots.length,
      generationPlan: {
        ...new GenerationPlannerService().plan({
          worldKey: 'music',
          scopeKey: 'spacetoon',
          mechanicKey: BOMB_SLUG,
          count: activeSlots.length,
        }),
        slots: activeSlots,
      } as never,
    } as never);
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
    // Screened the way the orchestrator screens a job.
    const screen = new DeterministicScreenService(config);
    screen.beginBatch();
    const screened = stored.map((row, index) => {
      const familyKey = (row.authoring.assignedSlot as { familyKey: string })
        .familyKey;
      const authoring = {
        ...row.authoring,
        familyCompliance: evaluateFamilyCompliance({
          assignedFamilyKey: familyKey,
          draft: row.draft,
          authoring: row.authoring,
        }),
      };
      return {
        row,
        result: screen.screen(row.draft, authoring, {
          candidateId: `c${index}`,
          scopeKey: 'spacetoon',
          worldKey: 'music',
          mechanicKey: BOMB_SLUG,
        }),
      };
    });
    return { stored, screened, generateText, reserve, settle, ingestBytes };
  }

  const blockers = (result: {
    findings: Array<{ code: string; severity: string }>;
  }) =>
    result.findings
      .filter((finding) => finding.severity === 'blocking')
      .map((finding) => finding.code);

  it('covers the Scope’s text-card bank', () => {
    expect(cardFamilies.map((family) => family.familyKey).sort()).toEqual([
      'lyric-missing-word',
      'lyric-to-song',
    ]);
    expect(planned.length).toBeGreaterThanOrEqual(5);
    for (const { variant } of planned) expect(variant.prompt).toBeTruthy();
  });

  it('runs Bank-Direct with 0 LLM calls and 0 budget reservations, draws every PNG card, and passes the screen with 0 blockers', async () => {
    const { stored, screened, generateText, reserve, settle, ingestBytes } =
      await run();
    expect(generateText).not.toHaveBeenCalled();
    expect(reserve).not.toHaveBeenCalled();
    expect(settle).not.toHaveBeenCalled();
    expect(ingestBytes).toHaveBeenCalledTimes(planned.length);
    expect(stored).toHaveLength(planned.length);
    for (const { row, result } of screened) {
      expect(row.authoring.bankDirect).toBe(true);
      expect(row.authoring.familyBankSubject).toEqual({ status: 'matched' });
      // The drawn card still waits for a person to approve it, like any
      // Bomb picture, but that is readiness, after the screen.
      expect(blockers(result)).toEqual([]);
      expect(row.draft.mechanicPayload).toEqual({
        bombTextCard: { text: expect.any(String) },
      });
      expect(row.draft.media).toBeDefined();
    }
  }, 60000);

  it('keeps non-bank-direct batches on the LLM path and still refuses an off-subject concept', async () => {
    // Strip the literal cardText marker from briefs so the batch does NOT
    // qualify for Bank-Direct and must run through the LLM path as before.
    const llmFamilies = families.map((family) =>
      family.bank
        ? {
            ...family,
            bank: family.bank.map((entry) => ({
              ...entry,
              brief: entry.brief.replace(
                /نص البطاقة\s*\(cardText\)\s*حرفيًا:\s*«[^»]+»\.?/,
                '',
              ),
            })),
          }
        : family,
    );
    const llmContext = {
      ...context,
      canonicalFamilies: { families: llmFamilies },
    } as unknown as ResolvedAuthoringContext;
    const { screened, generateText, reserve, settle } = await run({
      concept: () => 'بطاقة نصية من شارة «ساندي بل»',
      contextOverride: llmContext,
    });
    expect(generateText).toHaveBeenCalledTimes(1);
    expect(reserve).toHaveBeenCalledTimes(1);
    expect(settle).toHaveBeenCalledTimes(1);
    for (const { row, result } of screened) {
      expect(row.authoring.bankDirect).toBeUndefined();
      expect(blockers(result)).toContain('FAMILY_BANK_OFF_SUBJECT');
    }
  }, 60000);
});
