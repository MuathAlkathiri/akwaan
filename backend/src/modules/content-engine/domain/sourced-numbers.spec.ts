import { readFileSync } from 'fs';
import { resolve } from 'path';
import { parseFamilyBlock } from './canonical-families';
import {
  SOURCED_NUMBER_FAMILIES,
  planSourcedNumberItem,
  settleSourcedNumberPrompt,
  sourcedNumberFamilyOf,
  sourcedNumberSlider,
  usableSourcedRecords,
  verifySourcedNumber,
  type SourcedNumberRecord,
} from './sourced-numbers';

/**
 * Staging batch 6b12ad7f… priced GTA Online vehicles from model memory —
 * Coquette 500,000 against a true 138,000, Sultan 400,000 against 12,000 —
 * and the fact check passed them. These tests hold the replacement: the
 * engine takes the number from Data's verified records, and only those.
 */
const ROOT = resolve(__dirname, '../../../../..');
const gta = sourcedNumberFamilyOf('gta', 'gameplay-numbers', 'closest')!;
const dataset = JSON.parse(
  readFileSync(resolve(ROOT, gta.datasetPath), 'utf8'),
) as { records: SourcedNumberRecord[] };
const usable = usableSourcedRecords(dataset);

describe('GTA gameplay-numbers from the sourced dataset', () => {
  it('uses verified records only: 81 store prices and 5 fixed facts', () => {
    expect(usable.every((record) => record.confidence === 'verified')).toBe(
      true,
    );
    const by = (metric: string) =>
      usable.filter((record) => record.metric === metric).length;
    expect(by('store_price')).toBe(81);
    expect(by('max_wanted_stars')).toBe(4);
    expect(by('playable_protagonists')).toBe(1);
    // Single-source top speeds and the disputed Sultan never reach a player.
    expect(by('top_speed_measured')).toBe(0);
    expect(usable.some((record) => record.subject_en.includes('Sultan'))).toBe(
      false,
    );
    expect(usable).toHaveLength(86);
  });

  it('is only for مين أقرب, the mechanic whose answer is a number', () => {
    expect(sourcedNumberFamilyOf('gta', 'gameplay-numbers', 'closest')).toBe(
      gta,
    );
    expect(
      sourcedNumberFamilyOf('gta', 'gameplay-numbers', 'read-your-opponent'),
    ).toBeUndefined();
    expect(
      sourcedNumberFamilyOf('overwatch', 'gameplay-numbers', 'closest'),
    ).toBeUndefined();
  });

  it('answers with the record exactly: Coquette is 138,000 at Legendary Motorsport', () => {
    const coquette = usable.filter(
      (record) => record.subject_en === 'Coquette',
    );
    expect(coquette).toHaveLength(1);
    const plan = planSourcedNumberItem({
      family: gta,
      variantKey: 'vehicle-price',
      records: coquette,
      seed: 'job:0',
      taken: new Set(),
    })!;
    expect(plan.record.value).toBe(138_000);
    expect(plan.record.store).toBe('Legendary Motorsport');
    expect(plan.record.game).toBe('GTA Online');
    expect(plan.unit).toBe('$');
    expect(plan.templatePrompt).toContain('Coquette');
    expect(plan.templatePrompt).toContain('Legendary Motorsport');
    expect(plan.templatePrompt).toContain('GTA Online');
    expect(plan.templatePrompt).toContain('الأساسي');
  });

  it('asks a vehicle-price slot only about store prices, and never twice in a batch', () => {
    const taken = new Set<string>();
    const plans = Array.from({ length: 81 }, (_, ordinal) =>
      planSourcedNumberItem({
        family: gta,
        variantKey: 'vehicle-price',
        records: usable,
        seed: `job:${ordinal}`,
        taken,
      }),
    );
    expect(plans.every((plan) => plan?.record.metric === 'store_price')).toBe(
      true,
    );
    expect(new Set(plans.map((plan) => plan!.entityId)).size).toBe(81);
    // The 82nd has nothing left: refused, never guessed.
    expect(
      planSourcedNumberItem({
        family: gta,
        variantKey: 'vehicle-price',
        records: usable,
        seed: 'job:81',
        taken,
      }),
    ).toBeNull();
  });

  it('skips what the library already holds, and plans the same item for the same seed', () => {
    const first = planSourcedNumberItem({
      family: gta,
      variantKey: 'vehicle-price',
      records: usable,
      seed: 'job-a:0',
      taken: new Set(),
    })!;
    const again = planSourcedNumberItem({
      family: gta,
      variantKey: 'vehicle-price',
      records: usable,
      seed: 'job-a:0',
      taken: new Set(),
    })!;
    expect(again.entityId).toBe(first.entityId);
    const later = planSourcedNumberItem({
      family: gta,
      variantKey: 'vehicle-price',
      records: usable,
      seed: 'job-a:0',
      taken: new Set(),
      used: new Set([first.entityId]),
    })!;
    expect(later.entityId).not.toBe(first.entityId);
  });

  it('plans nothing for a template whose records are not verified yet', () => {
    expect(
      planSourcedNumberItem({
        family: gta,
        variantKey: 'vehicle-performance',
        records: usable,
        seed: 'job:0',
        taken: new Set(),
      }),
    ).toBeNull();
  });

  it('puts every price on a slider it can be reached on, away from the centre', () => {
    for (const record of usable) {
      for (const seed of ['a', 'b', 'c']) {
        const { min, max, step } = sourcedNumberSlider(record.value, seed);
        const value = record.value;
        expect(min).toBeGreaterThanOrEqual(0);
        expect(min).toBeLessThan(value);
        expect(max).toBeGreaterThan(value);
        expect((value - min) % step).toBe(0);
        expect((max - min) % step).toBe(0);
        const at = (value - min) / (max - min);
        expect(at > 0.42 && at < 0.58).toBe(false);
      }
    }
  });

  describe('the model only words the question', () => {
    const plan = planSourcedNumberItem({
      family: gta,
      variantKey: 'vehicle-price',
      records: usable.filter((record) => record.subject_en === 'Coquette'),
      seed: 'job:0',
      taken: new Set(),
    })!;

    it('keeps a prompt that names the vehicle, GTA Online, the store and the price', () => {
      const prompt =
        'كم السعر الأساسي لسيارة Coquette في متجر Legendary Motorsport في GTA Online؟';
      expect(settleSourcedNumberPrompt(plan, prompt)).toEqual({
        prompt,
        source: 'model',
      });
    });

    it('replaces a prompt that does not say which game the price is from', () => {
      const settled = settleSourcedNumberPrompt(
        plan,
        'كم سعر Coquette في متجر Legendary Motorsport؟',
      );
      expect(settled.source).toBe('template');
      expect(settled.prompt).toBe(plan.templatePrompt);
    });

    it('replaces a prompt that states a number', () => {
      expect(
        settleSourcedNumberPrompt(
          plan,
          'هل سعر Coquette في Legendary Motorsport في GTA Online فوق 100000؟',
        ),
      ).toMatchObject({ source: 'template', reason: 'PROMPT_STATES_A_NUMBER' });
    });

    it('lets a vehicle keep the digits of its own name', () => {
      const nineF = planSourcedNumberItem({
        family: gta,
        variantKey: 'vehicle-price',
        records: usable.filter((record) => record.subject_en === '9F'),
        seed: 'job:0',
        taken: new Set(),
      })!;
      const prompt = `كم سعر 9F الأساسي في متجر ${nineF.record.store} في GTA Online؟`;
      expect(settleSourcedNumberPrompt(nineF, prompt).source).toBe('model');
    });
  });

  it('runs only templates the data can answer: the others are paused in the catalog', () => {
    const source =
      'ai/.opencode/skills/worlds/video-games/scopes/gta/KNOWLEDGE.md';
    const family = parseFamilyBlock(
      readFileSync(resolve(ROOT, source), 'utf8'),
      source,
      { worldKey: 'video-games', scopeKey: 'gta' },
    ).find((entry) => entry.familyKey === 'gameplay-numbers')!;
    const status = Object.fromEntries(
      (family.variants ?? []).map((variant) => [
        variant.key,
        variant.status ?? 'active',
      ]),
    );
    expect(status).toEqual({
      'vehicle-price': 'active',
      'vehicle-performance': 'paused',
      'world-measure': 'paused',
    });
    // Every template the catalog declares is mapped to the data.
    for (const key of Object.keys(status))
      expect(gta.variants[key]).toBeDefined();
    expect(SOURCED_NUMBER_FAMILIES).toContain(gta);
  });
});

/**
 * Staging job 6b12d060… showed 20 correct prices as «غير محسوم — 0 من 1
 * معلومات مدعومة»: the web retrieval could not resolve a claim that already
 * carried its two sources. The record is the evidence; these hold that.
 */
describe('verifySourcedNumber: the record is the fact check', () => {
  const coquette = usable.find((record) => record.subject_en === 'Coquette')!;
  const stamp = {
    dataset: gta.datasetPath,
    game: coquette.game,
    subject: coquette.subject_en,
    metric: coquette.metric,
    value: coquette.value,
    store: coquette.store ?? undefined,
  };
  const claim = 'Coquette costs 138,000 at Legendary Motorsport';

  it('is SUPPORTED by both sources when the answer is the verified record', () => {
    const result = verifySourcedNumber({
      stamp,
      correctValue: 138_000,
      claim,
      records: usable,
    })!;
    expect(result.state).toBe('SUPPORTED');
    expect(result.automaticAdvance).toBe(true);
    expect(result.claims).toHaveLength(1);
    expect(result.claims[0].state).toBe('SUPPORTED');
    expect(result.claims[0].reason).toBe('SOURCED_DATASET_VERIFIED_RECORD');
    expect(result.claims[0].evidence.map((item) => item.url)).toEqual(
      coquette.sources.map((source) => source.url),
    );
    expect(result.claims[0].evidence.length).toBeGreaterThanOrEqual(2);
    expect(
      result.claims[0].evidence.every((item) => item.relation === 'supports'),
    ).toBe(true);
  });

  it('is CONTRADICTED, never supported, when the answer differs from the record', () => {
    for (const [stamped, answer] of [
      [138_000, 500_000],
      [500_000, 500_000],
    ]) {
      const result = verifySourcedNumber({
        stamp: { ...stamp, value: stamped },
        correctValue: answer,
        claim,
        records: usable,
      })!;
      expect(result.state).toBe('CONTRADICTED');
      expect(result.automaticAdvance).toBe(false);
      expect(result.claims[0].reason).toBe('SOURCED_VALUE_DIFFERS_FROM_RECORD');
      expect(
        result.claims[0].evidence.every(
          (item) => item.relation === 'contradicts',
        ),
      ).toBe(true);
    }
  });

  it('leaves the ordinary check in charge when the record is missing, unverified or single-source', () => {
    const verify = (records: SourcedNumberRecord[]) =>
      verifySourcedNumber({ stamp, correctValue: 138_000, claim, records });
    expect(verify([])).toBeNull();
    expect(verify([{ ...coquette, confidence: 'likely' }])).toBeNull();
    expect(
      verify([{ ...coquette, sources: coquette.sources.slice(0, 1) }]),
    ).toBeNull();
    expect(
      verify([{ ...coquette, store: 'Southern San Andreas Super Autos' }]),
    ).toBeNull();
    expect(
      verifySourcedNumber({
        stamp: { dataset: gta.datasetPath },
        correctValue: 138_000,
        claim,
        records: usable,
      }),
    ).toBeNull();
  });
});
