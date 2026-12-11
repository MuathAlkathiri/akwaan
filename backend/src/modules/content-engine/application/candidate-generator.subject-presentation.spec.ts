import { ConfigService } from '@nestjs/config';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { CandidateGeneratorService } from './candidate-generator.service';
import { GenerationPlannerService } from './generation-planner.service';
import { resolveCanonicalFamilies } from '../domain/canonical-families';
import { CanonicalFamilyCatalog } from '../domain/canonical-family.types';
import { BOMB_SLUG } from '../../world-content/domain/world-content.constants';

/**
 * A close-up and a full photo of one animal are two bomb questions (owner,
 * animals/wild, 2026-12-11). The catalog declares each picture family's
 * presentation; the engine writes it onto the stored draft, so the screen and
 * the bomb draw can read it later. The model never decides it.
 */
const ROOT = resolve(__dirname, '../../../../..');
const KNOWLEDGE = resolve(
  ROOT,
  'ai/.opencode/skills/worlds/animals/scopes/wild/KNOWLEDGE.md',
);

const wildCatalog = (): CanonicalFamilyCatalog =>
  resolveCanonicalFamilies(
    [
      {
        slot: 'knowledge',
        source: KNOWLEDGE,
        text: readFileSync(KNOWLEDGE, 'utf8'),
      },
    ],
    { worldKey: 'animals', scopeKey: 'wild' },
  );

describe('CandidateGeneratorService — the family presentation is the engine’s', () => {
  const lion = (over: Record<string, unknown> = {}) => ({
    slotIndex: 0,
    concept: 'The lion, from one part of it.',
    imageSubject: 'African lion male eye and mane close-up',
    imageSubjectAr: 'عين الأسد ولبدته',
    imageKind: 'other',
    imageMustNotShow: ['text', 'another animal'],
    imageAltText: 'لقطة مقرّبة لعين الأسد واللبدة.',
    prompt: 'وش هذا الحيوان؟',
    acceptedAnswers: ['الأسد', 'أسد', 'Lion'],
    factualClaims: ['The picture shows an African lion.'],
    ...over,
  });

  const run = async (
    familyKey: string,
    catalog: CanonicalFamilyCatalog,
    item: Record<string, unknown> = lion(),
  ) => {
    const updateOne = jest.fn(() => ({
      exec: async () => ({ matchedCount: 1 }),
    }));
    const generator = new CandidateGeneratorService(
      { updateOne } as never,
      { holdsLease: async () => true } as never,
      {
        reserve: jest.fn(async () => ({ reservedMicros: 1000 })),
        settle: jest.fn(async () => ({ actualMicros: 800 })),
      } as never,
      { get: () => undefined } as unknown as ConfigService,
      {
        generateText: jest.fn(async () => ({
          text: JSON.stringify({ candidates: [item] }),
          usage: { promptTokens: 50, completionTokens: 100 },
        })),
      } as never,
    );
    const base = new GenerationPlannerService().plan({
      worldKey: 'animals',
      scopeKey: 'wild',
      mechanicKey: BOMB_SLUG,
      count: 1,
      catalog,
      seed: `presentation-${familyKey}`,
    });
    await generator.generate({
      jobId: `job-${familyKey}`,
      leaseEpoch: 1,
      attempt: 1,
      context: {
        mechanicKey: BOMB_SLUG,
        worldKey: 'animals',
        scopeKey: 'wild',
        global: 'G',
        mechanic: 'M',
        world: 'W',
        scope: 'S',
        knowledge: 'K',
        canonicalFamilies: catalog,
        contextHash: 'c'.repeat(64),
        effectiveRules: { digest: 'r'.repeat(64) },
      } as never,
      count: 1,
      generationPlan: {
        ...base,
        slots: (base.slots ?? []).map((slot) => ({ ...slot, familyKey })),
      } as never,
    });
    const [, update] = updateOne.mock.calls[0] as unknown as [
      unknown,
      { $set: { draft: { mechanicPayload?: Record<string, unknown> } } },
    ];
    return update.$set.draft;
  };

  it.each([
    ['animal-close-up', 'close-up'],
    ['animal-full-photo', 'full-photo'],
  ])('stamps %s items with «%s»', async (familyKey, presentation) => {
    const draft = await run(familyKey, wildCatalog());
    expect(draft.mechanicPayload).toEqual({
      subjectPresentation: presentation,
    });
  });

  it('overrides a presentation the model wrote itself', async () => {
    const draft = await run(
      'animal-close-up',
      wildCatalog(),
      lion({ mechanicPayload: { subjectPresentation: 'full-photo' } }),
    );
    expect(draft.mechanicPayload?.subjectPresentation).toBe('close-up');
  });

  it('writes nothing for a family that declares none', async () => {
    const catalog = wildCatalog();
    const undeclared: CanonicalFamilyCatalog = {
      ...catalog,
      families: catalog.families.map((family) => {
        const copy = { ...family };
        delete copy.subjectPresentation;
        return copy;
      }),
    };
    const draft = await run('animal-close-up', undeclared);
    expect(draft).not.toHaveProperty('mechanicPayload');
  });
});
