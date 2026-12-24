import { readFileSync } from 'fs';
import { resolve } from 'path';
import type { ConfigService } from '@nestjs/config';
import { CandidateGeneratorService } from './candidate-generator.service';
import { DeterministicScreenService } from './deterministic-screen.service';
import { GenerationPlannerService } from './generation-planner.service';
import { parseFamilyBlock } from '../domain/canonical-families';
import type { FamilyBankEntry } from '../domain/family-bank';

/**
 * Prod, disney-pixar, 2026-12-22: two correct bank questions were blocked by
 * FAMILY_BANK_OFF_SUBJECT although the bank wrote everything a player reads.
 * `dp-sw-heart` came with a side note about WALL-E, and the note of
 * `dp-mi-night` spelled the film another way.
 *
 * The real catalog, through the generator and then the screen.
 *
 * Since 2026-12-24 a text batch the bank fixes whole asks no model, so no side
 * note is written for it at all (candidate-generator.ryo-bank-direct.spec.ts).
 * A model still writes one where an entry leaves it the reasons, or the
 * question is a picture's: `REASONS_OPEN` keeps those cases here.
 */
const MECHANIC = 'read-your-opponent';
const families = parseFamilyBlock(
  readFileSync(
    resolve(
      __dirname,
      '../../../../../ai/.opencode/skills/worlds/movies/scopes/disney-pixar/KNOWLEDGE.md',
    ),
    'utf8',
  ),
  'KNOWLEDGE.md',
  { worldKey: 'movies', scopeKey: 'disney-pixar' },
) as unknown as Array<{ familyKey: string; bank?: FamilyBankEntry[] }>;

const bankEntry = (key: string) => {
  const family = families.find((f) => f.bank?.some((e) => e.key === key))!;
  return { family, entry: family.bank!.find((e) => e.key === key)! };
};

async function generateOne(input: {
  key: string;
  written: Record<string, unknown>;
  evidenceType?: string;
  /** The bank entry with something the catalog fixes taken away. */
  without?: Array<keyof FamilyBankEntry>;
}) {
  const { family, entry } = bankEntry(input.key);
  const only = { ...entry };
  for (const field of input.without ?? []) delete only[field];
  const slot = {
    slotIndex: 0,
    familyKey: family.familyKey,
    familyNameAr: 'ع',
    evidenceType: input.evidenceType ?? 'none',
    variantKey: entry.variant,
    mode: 'exploitation',
    difficulty: 'medium',
    cognitiveTask: 't',
    creativeAngle: 'a',
    mechanicFit: 'EXCELLENT',
    selectionReason: 'r',
  };
  const updateOne = jest.fn(() => ({
    exec: async () => ({ matchedCount: 1 }),
  }));
  const config = { get: () => undefined } as unknown as ConfigService;
  const generator = new CandidateGeneratorService(
    { updateOne } as never,
    { holdsLease: async () => true } as never,
    {
      reserve: async () => ({ reservedMicros: 1000 }),
      settle: async () => ({ actualMicros: 800 }),
    } as never,
    config,
    {
      generateText: async () => ({
        text: JSON.stringify({
          candidates: [
            {
              slotIndex: 0,
              prompt: entry.prompt,
              options: entry.options!.map((label, i) => ({
                id: 'abcd'[i],
                label,
              })),
              correctOptionId: 'a',
              distractorRationale: ['b', 'c', 'd'].map((optionId) => ({
                optionId,
                why: 'سبب من الموديل',
              })),
              estimatedConfidence: { band: 'even', why: 'رأي الموديل' },
              factualClaims: ['a claim of the model'],
              ...input.written,
            },
          ],
        }),
        usage: { promptTokens: 50, completionTokens: 100 },
      }),
    } as never,
  );
  await generator.generate({
    jobId: '6b1ee54083296ae0accb546',
    leaseEpoch: 1,
    attempt: 1,
    context: {
      mechanicKey: MECHANIC,
      worldKey: 'movies',
      scopeKey: 'disney-pixar',
      global: 'G',
      mechanic: 'M',
      world: 'W',
      scope: 'S',
      knowledge: 'K',
      exemplars: '',
      historicalExemplars: '',
      exemplarDiagnostics: [],
      sources: {},
      canonicalFamilies: { families: [{ ...family, bank: [only] }] },
      contextHash: 'a'.repeat(64),
      effectiveRules: {
        version: 1,
        digest: 'b'.repeat(64),
        rules: [],
        resolved: [],
        conflicts: [],
        structuredSources: [],
      },
    },
    count: 1,
    generationPlan: {
      ...new GenerationPlannerService().plan({
        worldKey: 'movies',
        scopeKey: 'disney-pixar',
        mechanicKey: MECHANIC,
        count: 1,
      }),
      slots: [slot],
    },
  } as never);
  const stored = (
    updateOne.mock.calls as unknown as [unknown, { $set: unknown }][]
  )[0][1].$set as {
    draft: Record<string, unknown>;
    authoring: Record<string, unknown>;
  };
  const screen = new DeterministicScreenService(config);
  screen.beginBatch();
  const codes = screen
    .screen(stored.draft, stored.authoring, {
      candidateId: 'c0',
      worldKey: 'movies',
      scopeKey: 'disney-pixar',
      mechanicKey: MECHANIC,
    })
    .findings.filter((finding) => finding.severity === 'blocking')
    .map((finding) => finding.code);
  return { entry, stored, codes };
}

const REASONS_OPEN: Array<keyof FamilyBankEntry> = ['reasons'];

const WALLE_NOTE =
  'WALL-E keeps the little plant in an old boot, which players forget.';

describe('a bank question whose side note is about something else', () => {
  it.each([
    ['dp-sw-heart', WALLE_NOTE],
    ['dp-mi-night', 'شركة المرعبين: سولي يسلّم أوراق مايك بعد الدوام'],
  ])(
    '%s is not blocked: the bank wrote the whole question',
    async (key, concept) => {
      const { entry, stored, codes } = await generateOne({
        key,
        without: REASONS_OPEN,
        written: { concept },
      });
      expect(codes).toEqual([]);
      expect(stored.draft.prompt).toEqual({ ar: entry.prompt });
      // The note is kept for the reviewer, and nothing else of the model's is.
      expect(stored.authoring.familyBankSubject).toEqual({
        status: 'matched',
        ignoredConcept: concept,
      });
      expect(stored.authoring.concept).toBe(entry.brief);
      const { familyBankSubject: _stamp, ...rest } = stored.authoring;
      void _stamp;
      const kept = JSON.stringify([stored.draft, rest]);
      expect(kept).not.toContain(concept);
      expect(kept).not.toContain('الموديل');
    },
  );

  it('drops the picture the model asked for on a text question, so no wrong film is shown', async () => {
    const { stored, codes } = await generateOne({
      key: 'dp-sw-heart',
      without: REASONS_OPEN,
      written: {
        concept: WALLE_NOTE,
        imageSubject: 'WALL-E robot',
        imageAltText: 'الروبوت وول-إي',
      },
    });
    expect(codes).not.toContain('FAMILY_BANK_OFF_SUBJECT');
    expect(stored.authoring.mediaIntent).toBeUndefined();
  });

  it('keeps a picture question whose picture is the right film, without the model’s description', async () => {
    const { stored, codes } = await generateOne({
      key: 'dp-sw-heart',
      evidenceType: 'image',
      written: {
        concept: WALLE_NOTE,
        imageSubject: 'Snow White hunter',
        imageAltText: 'الروبوت وول-إي',
      },
    });
    expect(codes).not.toContain('FAMILY_BANK_OFF_SUBJECT');
    expect(JSON.stringify(stored.authoring.mediaIntent)).toContain(
      'Snow White hunter',
    );
    expect(stored.authoring.mediaIntent).not.toHaveProperty('altText');
  });

  it('drops the model’s reasons where the bank gives none', async () => {
    const { stored } = await generateOne({
      key: 'dp-sw-heart',
      written: { concept: WALLE_NOTE },
      without: REASONS_OPEN,
    });
    expect(stored.authoring.distractorRationale).toBeUndefined();
  });

  it('still blocks a picture question whose picture is of something else', async () => {
    const { codes } = await generateOne({
      key: 'dp-sw-heart',
      evidenceType: 'image',
      written: { concept: WALLE_NOTE, imageSubject: 'WALL-E robot' },
    });
    expect(codes).toContain('FAMILY_BANK_OFF_SUBJECT');
  });

  it.each([['prompt'], ['options']] as const)(
    'still blocks when the bank leaves the %s to the model',
    async (field) => {
      const { codes } = await generateOne({
        key: 'dp-sw-heart',
        without: field === 'options' ? ['options', 'reasons'] : [field],
        written: { concept: WALLE_NOTE },
      });
      expect(codes).toContain('FAMILY_BANK_OFF_SUBJECT');
    },
  );

  it('keeps a matching note’s draft as before', async () => {
    const { stored, codes } = await generateOne({
      key: 'dp-sw-heart',
      without: REASONS_OPEN,
      written: { concept: 'Snow White: the hunter brings a pig’s heart.' },
    });
    expect(codes).toEqual([]);
    expect(stored.authoring.familyBankSubject).toEqual({ status: 'matched' });
    expect(stored.authoring.estimatedConfidence).toBeDefined();
  });
});
