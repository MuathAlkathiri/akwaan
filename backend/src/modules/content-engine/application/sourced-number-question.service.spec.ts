import { resolve } from 'path';
import { SourcedNumberQuestionService } from './sourced-number-question.service';

const ROOT = resolve(__dirname, '../../../../..');
const service = () =>
  new SourcedNumberQuestionService({
    get: (key: string) => (key === 'ENGINE_AUTHORING_ROOT' ? ROOT : undefined),
  } as never);

const slot = { familyKey: 'gameplay-numbers', variantKey: 'vehicle-price' };

describe('SourcedNumberQuestionService', () => {
  it('plans only the sourced slots of a batch, each a different record', () => {
    const { plans, unplanned } = service().planBatch({
      jobId: 'job-1',
      mechanicKey: 'closest',
      scopeKey: 'gta',
      slots: [slot, { familyKey: 'vehicle-balance' }, slot, slot],
    });
    expect(unplanned).toEqual([]);
    expect([...plans.keys()]).toEqual([0, 2, 3]);
    expect(new Set([...plans.values()].map((plan) => plan.entityId)).size).toBe(
      3,
    );
  });

  it('skips records the library already asked, and reports a slot it cannot fill', () => {
    const first = service()
      .planBatch({
        jobId: 'job-1',
        mechanicKey: 'closest',
        scopeKey: 'gta',
        slots: [slot],
      })
      .plans.get(0)!;
    const again = service()
      .planBatch({
        jobId: 'job-1',
        mechanicKey: 'closest',
        scopeKey: 'gta',
        slots: [slot],
        usedEntityIds: [first.entityId],
      })
      .plans.get(0)!;
    expect(again.entityId).not.toBe(first.entityId);

    expect(
      service().planBatch({
        jobId: 'job-1',
        mechanicKey: 'closest',
        scopeKey: 'gta',
        slots: [
          { familyKey: 'gameplay-numbers', variantKey: 'vehicle-performance' },
        ],
      }).unplanned,
    ).toEqual([0]);
  });

  it('builds the closest item from the record: the model’s number never survives', () => {
    const numbers = service();
    const plan = numbers
      .planBatch({
        jobId: 'job-1',
        mechanicKey: 'closest',
        scopeKey: 'gta',
        slots: [slot],
      })
      .plans.get(0)!;
    const built = numbers.build({
      plan,
      // What the staging batch did: a confident, wrong number.
      raw: {
        prompt: `كم سعر ${plan.record.subject_en} الأساسي في متجر ${plan.record.store} في GTA Online؟`,
        correctValue: 500_000,
        min: 0,
        max: 1_000_000,
        step: 1000,
      },
    });
    const draft = built.draft as {
      answerPayload: { correctValue: number };
      mechanicPayload: {
        closestSlider: { min: number; max: number; step: number; unit: string };
      };
      metadata: { entityId: string };
    };
    expect(draft.answerPayload.correctValue).toBe(plan.record.value);
    expect(draft.mechanicPayload.closestSlider).toMatchObject({
      mode: 'numeric-range',
      ...plan.slider,
      unit: '$',
    });
    expect(draft.metadata.entityId).toBe(plan.entityId);
    expect(built.authoring.stepsFromMin).toBe(
      (plan.record.value - plan.slider.min) / plan.slider.step,
    );
    expect(built.authoring.sourcedNumber).toMatchObject({
      value: plan.record.value,
      store: plan.record.store,
      game: 'GTA Online',
      promptSource: 'model',
    });
    // The claim carries both sources, for the fact check and the reviewer.
    expect(built.factualClaims[0]).toContain(String(plan.record.value));
    for (const source of plan.record.sources)
      expect(built.factualClaims[0]).toContain(source.url);
  });

  it('falls back to the template when the model’s wording drops the game', () => {
    const numbers = service();
    const plan = numbers
      .planBatch({
        jobId: 'job-2',
        mechanicKey: 'closest',
        scopeKey: 'gta',
        slots: [slot],
      })
      .plans.get(0)!;
    const built = numbers.build({ plan, raw: { prompt: 'كم سعرها؟' } });
    expect((built.draft.prompt as { ar: string }).ar).toBe(plan.templatePrompt);
    expect(built.authoring.sourcedNumber).toMatchObject({
      promptSource: 'template',
      modelPrompt: 'كم سعرها؟',
    });
  });
});

describe('SourcedNumberQuestionService.verify', () => {
  const built = () => {
    const svc = service();
    const plan = svc
      .planBatch({
        jobId: 'job-v',
        mechanicKey: 'closest',
        scopeKey: 'gta',
        slots: [slot],
      })
      .plans.get(0)!;
    return { svc, plan };
  };

  it('supports a built item from its own record, without the web', () => {
    const { svc, plan } = built();
    const result = svc.verify({
      authoring: {
        sourcedNumber: {
          dataset: 'content-sources/video-games/gta/gameplay-numbers.json',
          game: plan.record.game,
          subject: plan.record.subject_en,
          metric: plan.record.metric,
          value: plan.record.value,
          store: plan.record.store ?? undefined,
        },
      },
      draft: {
        answerPayload: { mode: 'closest', correctValue: plan.record.value },
      },
      factualClaims: ['claim'],
    })!;
    expect(result.state).toBe('SUPPORTED');
    expect(result.claims[0].claim).toBe('claim');
  });

  it('contradicts a draft whose answer was changed from the record', () => {
    const { svc, plan } = built();
    const result = svc.verify({
      authoring: {
        sourcedNumber: {
          dataset: 'content-sources/video-games/gta/gameplay-numbers.json',
          game: plan.record.game,
          subject: plan.record.subject_en,
          metric: plan.record.metric,
          value: plan.record.value,
          store: plan.record.store ?? undefined,
        },
      },
      draft: { answerPayload: { correctValue: plan.record.value + 1 } },
    })!;
    expect(result.state).toBe('CONTRADICTED');
  });

  it('returns null for an item that is not sourced', () => {
    expect(service().verify({ authoring: {}, draft: {} })).toBeNull();
    expect(service().verify({ authoring: null, draft: null })).toBeNull();
  });
});

/**
 * Food: FAOSTAT and The Economist records have no game; they are named by
 * their year or release, and one source is enough (owner's rule for Food).
 */
describe('SourcedNumberQuestionService with Food records', () => {
  const cases: Array<[string, string, RegExp, string]> = [
    ['saudi-gulf-dishes', 'food-per-capita', /\(2024\)$/, 'كجم للفرد في السنة'],
    ['arab-cuisine', 'food-per-capita', /\(2024\)$/, 'كجم للفرد في السنة'],
    ['world-dishes', 'food-per-capita', /\(2024\)$/, 'كجم للفرد في السنة'],
    ['restaurants-fast-food', 'big-mac-index', /\(يوليو 2026\)$/, 'ريال'],
  ];

  it.each(cases)(
    '%s / %s builds an item from the record and verifies it from the same record',
    (scopeKey, familyKey, period, unit) => {
      const svc = service();
      const { plans, unplanned } = svc.planBatch({
        jobId: `food-${scopeKey}`,
        mechanicKey: 'closest',
        scopeKey,
        slots: [{ familyKey }, { familyKey }, { familyKey }],
      });
      expect(unplanned).toEqual([]);
      expect(plans.size).toBe(3);
      for (const plan of plans.values()) {
        const built = svc.build({
          plan,
          raw: { prompt: 'كم؟', correctValue: 999 },
        });
        const draft = built.draft as {
          prompt: { ar: string };
          answerPayload: { correctValue: number };
          mechanicPayload: { closestSlider: { unit?: string } };
        };
        // The model's wording missed the rules: the template, with its period.
        expect(draft.prompt.ar).toBe(plan.templatePrompt);
        expect(draft.prompt.ar).toMatch(period);
        expect(draft.answerPayload.correctValue).toBe(plan.record.value);
        expect(draft.mechanicPayload.closestSlider.unit).toBe(unit);
        expect(built.factualClaims[0]).not.toContain('undefined');
        expect(JSON.stringify(built.authoring)).not.toContain('undefined');
        const stamp = (
          built.authoring as {
            sourcedNumber: { game?: string; period?: string };
          }
        ).sourcedNumber;
        expect(stamp.game).toBeUndefined();
        expect(stamp.period).toBe(plan.period);
        const verified = svc.verify(built)!;
        expect(verified.state).toBe('SUPPORTED');
        expect(
          svc.verify({
            ...built,
            draft: { answerPayload: { correctValue: plan.record.value + 1 } },
          })!.state,
        ).toBe('CONTRADICTED');
      }
    },
  );

  it('refuses a Food slot once every askable record is in the library', () => {
    const svc = service();
    const all = svc.planBatch({
      jobId: 'food-all',
      mechanicKey: 'closest',
      scopeKey: 'restaurants-fast-food',
      slots: Array.from({ length: 28 }, () => ({ familyKey: 'big-mac-index' })),
    });
    expect(all.unplanned).toEqual([]);
    expect(
      svc.planBatch({
        jobId: 'food-more',
        mechanicKey: 'closest',
        scopeKey: 'restaurants-fast-food',
        slots: [{ familyKey: 'big-mac-index' }],
        usedEntityIds: [...all.plans.values()].map((plan) => plan.entityId),
      }).unplanned,
    ).toEqual([0]);
  });
});
