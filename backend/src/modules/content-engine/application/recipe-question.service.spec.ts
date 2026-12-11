import { resolve } from 'path';
import type { ConfigService } from '@nestjs/config';
import { RecipeQuestionService } from './recipe-question.service';
import { RecipeCompositor } from './recipe-compositor.service';
import type { ComposedVisualService } from './composed-visual.service';
import { SvgRasterizer, isPng } from '../infrastructure/svg-rasterizer';
import { RECIPE_PROMPTS } from '../domain/recipe-combine';

const ROOT = resolve(__dirname, '../../../../..');
const config = {
  get: (key: string) => (key === 'ENGINE_AUTHORING_ROOT' ? ROOT : undefined),
} as unknown as ConfigService;
const RE = 'content-sources/video-games/resident-evil/recipes.json';

function setup() {
  const storePicture = jest.fn(async () => ({
    media: { type: 'image', assets: [{ url: '/uploads/recipe.png' }] },
  }));
  const service = new RecipeQuestionService(
    new RecipeCompositor(new SvgRasterizer()),
    { storePicture } as unknown as ComposedVisualService,
    config,
  );
  return { service, storePicture };
}

const slot = (
  hidden: 'input' | 'result',
  variantKey = 'missing-ingredient',
) => ({
  familyKey: 'survival-recipes',
  variantKey,
  recipeImage: { dataset: RE, hidden },
});

describe('RecipeQuestionService (Resident Evil 2 · 2019)', () => {
  it('plans only recipe slots, a different result each', () => {
    const { service } = setup();
    const { plans, unplanned } = service.planBatch({
      jobId: 'job-1',
      slots: [slot('input'), { familyKey: 'other' }, slot('input')],
    });
    expect(unplanned).toEqual([]);
    expect([...plans.keys()]).toEqual([0, 2]);
    expect(plans.get(0)!.plan.recipe.result).not.toBe(
      plans.get(2)!.plan.recipe.result,
    );
  });

  it('reports a slot it cannot fill, so the batch is refused before spend', () => {
    const { service } = setup();
    // Three results can lose an ingredient in RE2 (Shotgun Shells, Acid
    // Rounds, Detonator): a fourth slot has none left.
    const { plans, unplanned } = service.planBatch({
      jobId: 'job-2',
      slots: [slot('input'), slot('input'), slot('input'), slot('input')],
    });
    expect(plans.size).toBe(3);
    expect(unplanned).toEqual([3]);
    expect(
      service.planBatch({
        jobId: 'job-3',
        slots: [
          {
            familyKey: 'x',
            recipeImage: {
              dataset: 'content-sources/video-games/nope/recipes.json',
              hidden: 'input',
            },
          },
        ],
      }).unplanned,
    ).toEqual([0]);
  });

  it('builds a typed-answer item: fixed question, English answer first, the drawn picture', async () => {
    const { service, storePicture } = setup();
    const { plans } = service.planBatch({
      jobId: 'job-4',
      slots: [slot('result', 'ingredients')],
    });
    const planned = plans.get(0)!;
    expect(service.brief(planned)).toContain(planned.plan.answerName);
    const built = await service.build({
      planned,
      raw: { acceptedAnswers: ['translation', planned.plan.answerName] },
      target: { mechanicKey: 'marhala', scopeKey: 'resident-evil' },
    });
    expect(built.draft.prompt).toEqual({ ar: RECIPE_PROMPTS.result });
    const answers = (built.draft.answerPayload as { acceptedAnswers: string[] })
      .acceptedAnswers;
    expect(answers[0]).toBe(planned.plan.answerName);
    expect(answers).not.toContain('translation');
    expect(built.draft.media).toBeDefined();
    expect(built.authoring.recipeImage).toMatchObject({
      recipeId: planned.plan.recipe.id,
      spot: 'result',
    });
    expect(built.authoring.composedVisual).toMatchObject({
      familyKey: 'survival-recipes',
      variantKey: 'ingredients',
    });
    const png = (storePicture.mock.calls[0] as unknown[])[0] as Buffer;
    expect(isPng(png)).toBe(true);
  });

  it('draws every eligible RE2 recipe, both ways', async () => {
    const { service } = setup();
    for (const hidden of ['input', 'result'] as const) {
      const used = new Set<string>();
      for (let i = 0; i < 20; i += 1) {
        const { plans } = service.planBatch({
          jobId: `all-${hidden}-${i}`,
          slots: [slot(hidden)],
          usedEntityIds: [...used],
        });
        const planned = plans.get(0);
        if (!planned) break;
        used.add(planned.plan.entityId);
        const svg = service.svg(planned);
        expect(svg).toContain('?');
      }
      // input: SS ×2, Acid ×2, Detonator ×2; result: all ten recipes.
      expect(used.size).toBe(hidden === 'input' ? 6 : 10);
    }
  });

  it('leaves a recipe out of the challenge its dataset excludes it from', () => {
    // Owner, 2026-12-11: the Detonator is the only non-ammo result, so its
    // four المرحلة options give it away. It stays for the other challenges.
    const { service } = setup();
    const ids = (mechanicKey?: string) => {
      const used: string[] = [];
      const recipes = new Set<string>();
      for (const hidden of ['input', 'result'] as const)
        for (let i = 0; i < 20; i += 1) {
          const { plans } = service.planBatch({
            jobId: `not-for-${hidden}-${i}`,
            mechanicKey,
            slots: [slot(hidden)],
            usedEntityIds: used,
          });
          const planned = plans.get(0);
          if (!planned) break;
          used.push(planned.plan.entityId);
          if (planned.kind === 'combine-row')
            recipes.add(planned.plan.recipe.id);
        }
      return recipes;
    };
    expect(ids('marhala').has('detonator-1')).toBe(false);
    expect(ids('marhala').size).toBe(9);
    expect(ids('bomb').has('detonator-1')).toBe(true);
    expect(ids().has('detonator-1')).toBe(true);
  });

  it('never offers a left-out recipe’s items as المرحلة options', async () => {
    const { service } = setup();
    const used: string[] = [];
    for (const hidden of ['input', 'result'] as const)
      for (let i = 0; i < 20; i += 1) {
        const jobId = `options-${hidden}-${i}`;
        const { plans } = service.planBatch({
          jobId,
          mechanicKey: 'marhala',
          slots: [{ ...slot(hidden), difficulty: 'medium' }],
          usedEntityIds: used,
        });
        const planned = plans.get(0);
        if (!planned) break;
        used.push(planned.plan.entityId);
        const built = await service.build({
          planned,
          raw: {},
          seed: `${jobId}:0`,
          target: { mechanicKey: 'marhala', scopeKey: 'resident-evil' },
        });
        const labels = (
          built.draft.answerPayload as { options: { label: { ar: string } }[] }
        ).options.map((option) => option.label.ar);
        expect(labels).toHaveLength(4);
        for (const gone of ['Detonator', 'Battery', 'Electronic Gadget'])
          expect(labels).not.toContain(gone);
      }
    // Missing ingredient: Shotgun Shells ×2, Acid Rounds ×2; result: nine.
    expect(used).toHaveLength(13);
  });
});
