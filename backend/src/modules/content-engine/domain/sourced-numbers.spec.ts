import { readFileSync } from 'fs';
import { resolve } from 'path';
import { parseFamilyBlock } from './canonical-families';
import {
  SOURCED_NUMBER_FAMILIES,
  planSourcedNumberItem,
  settleSourcedNumberPrompt,
  sourcedDatasetPolicy,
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

/**
 * Minecraft «مين أقرب» answers from Data's verified dataset
 * (docs/content/scopes/video-games/minecraft/DATA.md), never from the model:
 * mob health in health points, world facts, durations and enchantment levels.
 */
describe('Minecraft numbers from the sourced dataset', () => {
  const numbers = sourcedNumberFamilyOf(
    'minecraft',
    'gameplay-numbers',
    'closest',
  )!;
  const enchant = sourcedNumberFamilyOf(
    'minecraft',
    'enchantment-effects',
    'closest',
  )!;
  const rows = usableSourcedRecords(
    JSON.parse(readFileSync(resolve(ROOT, numbers.datasetPath), 'utf8')),
  );
  const fold = (value: string) =>
    value
      .toLowerCase()
      .replace(/[إأآ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه');

  it('registers both families on one dataset, for مين أقرب only', () => {
    expect(numbers).toBeDefined();
    expect(enchant).toBeDefined();
    expect(enchant.datasetPath).toBe(numbers.datasetPath);
    expect(
      sourcedNumberFamilyOf('minecraft', 'gameplay-numbers', 'bomb'),
    ).toBeUndefined();
    expect(numbers.variants[numbers.defaultVariant]).toBeDefined();
    expect(enchant.variants[enchant.defaultVariant]).toBeDefined();
  });

  it('loads verified records only, and the single-source orb timer is not one', () => {
    expect(rows.length).toBeGreaterThanOrEqual(100);
    expect(rows.every((record) => record.confidence === 'verified')).toBe(true);
    expect(
      rows.some(
        (record) => record.subject_en === 'Experience orb despawn time',
      ),
    ).toBe(false);
  });

  const cases: Array<[typeof numbers, string]> = [
    ...Object.keys(numbers.variants).map(
      (key) => [numbers, key] as [typeof numbers, string],
    ),
    [enchant, 'max-level'],
  ];

  it.each(cases.map(([family, key]) => [family.familyKey, key, family]))(
    '%s / %s has at least 8 usable records, each with a unit and a spec',
    (_family, key, family) => {
      const f = family as typeof numbers;
      const metrics = f.variants[key as string];
      const pool = rows.filter((record) => metrics.includes(record.metric));
      expect(pool.length).toBeGreaterThanOrEqual(8);
      for (const record of pool) {
        const spec = f.metrics[record.metric];
        expect(spec).toBeDefined();
        expect(spec.unit.length).toBeLessThanOrEqual(40);
      }
    },
  );

  it('words every record with a template that satisfies its own mustMention', () => {
    for (const [family, key] of cases) {
      const metrics = family.variants[key];
      for (const record of rows.filter((r) => metrics.includes(r.metric))) {
        const plan = planSourcedNumberItem({
          family,
          variantKey: key,
          records: [record],
          seed: `mc:${record.subject_en}`,
          taken: new Set(),
        })!;
        expect(plan.record.value).toBe(record.value);
        expect(plan.templatePrompt).toMatch(/Minecraft Java/);
        expect(plan.templatePrompt).not.toMatch(/\$\{|undefined|null/);
        const folded = fold(plan.templatePrompt);
        for (const options of plan.mustMention)
          expect(options.some((option) => folded.includes(fold(option)))).toBe(
            true,
          );
        // The template never names the answer.
        expect(plan.templatePrompt).not.toContain(String(record.value));
        // The model's wording, if it is the template, is kept.
        expect(settleSourcedNumberPrompt(plan, plan.templatePrompt)).toEqual(
          expect.objectContaining({ source: 'model' }),
        );
      }
    }
  });

  it('asks health in points, not hearts: the Warden is 500', () => {
    const plan = planSourcedNumberItem({
      family: numbers,
      variantKey: 'health-or-damage',
      records: rows.filter((record) => record.subject_en === 'Warden'),
      seed: 'job:0',
      taken: new Set(),
    })!;
    expect(plan.record.value).toBe(500);
    expect(plan.unit).toBe('نقطة صحة');
    expect(plan.templatePrompt).toContain('Warden');
    expect(plan.templatePrompt).toContain('نقاط الصحة لا القلوب');
    expect(
      settleSourcedNumberPrompt(plan, 'كم قلب عند Warden في Minecraft Java؟')
        .source,
    ).toBe('template');
  });

  it('puts every Minecraft value on a reachable slider, from 1 second to the world border', () => {
    for (const record of rows) {
      for (const seed of ['a', 'b', 'c']) {
        const { min, max, step } = sourcedNumberSlider(record.value, seed);
        const value = record.value;
        expect(min).toBeGreaterThanOrEqual(0);
        expect(min).toBeLessThan(value);
        expect(max).toBeGreaterThan(value);
        expect((value - min) % step).toBe(0);
        const at = (value - min) / (max - min);
        expect(at > 0.42 && at < 0.58).toBe(false);
      }
    }
  });

  it('maps every template the catalog declares for these families to the data', () => {
    const source =
      'ai/.opencode/skills/worlds/video-games/scopes/minecraft/KNOWLEDGE.md';
    const families = parseFamilyBlock(
      readFileSync(resolve(ROOT, source), 'utf8'),
      source,
      { worldKey: 'video-games', scopeKey: 'minecraft' },
    );
    for (const family of [numbers, enchant]) {
      const entry = families.find((e) => e.familyKey === family.familyKey)!;
      const keys = (entry.variants ?? []).map((variant) => variant.key);
      expect(keys.sort()).toEqual(Object.keys(family.variants).sort());
    }
  });
});

/**
 * God of War joins with collectible totals and trophy lists (DATA.md,
 * 2026-12-04). Every question names the edition: «God of War» alone is five
 * games, and Ragnarök's ravens are not 2018's.
 */
describe('God of War gameplay-numbers from the sourced dataset', () => {
  const gow = sourcedNumberFamilyOf(
    'god-of-war',
    'gameplay-numbers',
    'closest',
  )!;
  const gowData = JSON.parse(
    readFileSync(resolve(ROOT, gow.datasetPath), 'utf8'),
  ) as { records: SourcedNumberRecord[] };
  const records = usableSourcedRecords(gowData);
  const by = (metric: string) =>
    records.filter((record) => record.metric === metric);

  it('loads, for مين أقرب only, from verified records only', () => {
    expect(SOURCED_NUMBER_FAMILIES).toContain(gow);
    expect(
      sourcedNumberFamilyOf('god-of-war', 'gameplay-numbers', 'bomb'),
    ).toBeUndefined();
    expect(records.every((record) => record.confidence === 'verified')).toBe(
      true,
    );
    expect(by('collectible_total')).toHaveLength(20);
    expect(by('collectible_in_region')).toHaveLength(78);
    expect(by('release_year')).toHaveLength(8);
    expect(by('trophy_count')).toHaveLength(5);
    const unverified = gowData.records.filter(
      (record) => record.confidence !== 'verified',
    );
    expect(unverified.length).toBeGreaterThan(0);
    for (const record of unverified) expect(records).not.toContain(record);
  });

  it('draws a batch of 25 from the active template without a repeat, then refuses', () => {
    const taken = new Set<string>();
    const plans = Array.from({ length: 25 }, (_, ordinal) =>
      planSourcedNumberItem({
        family: gow,
        variantKey: 'edition-total',
        records,
        seed: `gow-job:${ordinal}`,
        taken,
      }),
    );
    expect(plans.every(Boolean)).toBe(true);
    expect(new Set(plans.map((plan) => plan!.entityId)).size).toBe(25);
    expect(new Set(plans.map((plan) => plan!.record.metric))).toEqual(
      new Set(['collectible_total', 'trophy_count']),
    );
    expect(
      planSourcedNumberItem({
        family: gow,
        variantKey: 'edition-total',
        records,
        seed: 'gow-job:25',
        taken,
      }),
    ).toBeNull();
  });

  it("keeps every verified record's own template question, which names the edition", () => {
    for (const record of records) {
      const variantKey = Object.entries(gow.variants).find(([, metrics]) =>
        metrics.includes(record.metric),
      )![0];
      const plan = planSourcedNumberItem({
        family: gow,
        variantKey,
        records: [record],
        seed: 'gow:0',
        taken: new Set(),
      })!;
      expect(plan.unit.length).toBeLessThanOrEqual(40);
      expect(plan.templatePrompt).toMatch(/God of War/);
      expect(plan.templatePrompt).not.toMatch(
        /including|from Nornir|side quests/,
      );
      expect(settleSourcedNumberPrompt(plan, plan.templatePrompt)).toEqual({
        prompt: plan.templatePrompt,
        source: 'model',
      });
    }
  });

  it('replaces a question that drops the edition or the Platinum', () => {
    const ravens = records.filter(
      (record) =>
        record.subject_en === "Odin's Ravens" &&
        record.game === 'God of War (2018)',
    );
    const plan = planSourcedNumberItem({
      family: gow,
      variantKey: 'edition-total',
      records: ravens,
      seed: 'gow:0',
      taken: new Set(),
    })!;
    expect(plan.templatePrompt).toBe(
      "كم عدد Odin's Ravens في God of War (2018)؟",
    );
    expect(
      settleSourcedNumberPrompt(plan, "كم عدد Odin's Ravens في God of War؟")
        .source,
    ).toBe('template');
    const three = planSourcedNumberItem({
      family: gow,
      variantKey: 'edition-total',
      records: records.filter(
        (record) =>
          record.metric === 'trophy_count' && record.game === 'God of War III',
      ),
      seed: 'gow:0',
      taken: new Set(),
    })!;
    expect(three.templatePrompt).toContain('Remastered');
    expect(
      settleSourcedNumberPrompt(three, 'كم عدد تروفيات God of War III؟').source,
    ).toBe('template');
  });

  /**
   * KNOWN GAP, reported to the coordinator: the shared slider takes the
   * roundest step the value lands on, so a total of 10 gets 0–30 in steps of
   * 10 (three positions) and 15 gets steps of 5 (seven to nine). The registry
   * has no per-record filter or slider override, and the slider is shared
   * code; this test names the records that fall short so the list cannot
   * grow unseen, and fails the day the slider is fixed so it can be removed.
   */
  it('gives every active record a slider of at least ten positions, but five totals', () => {
    const short = new Set<string>();
    for (const record of [...by('collectible_total'), ...by('trophy_count')])
      for (const seed of ['a', 'b', 'c', 'd']) {
        const { min, max, step } = sourcedNumberSlider(record.value, seed);
        if ((max - min) / step < 10)
          short.add(`${record.game} · ${record.subject_en} · ${record.value}`);
      }
    expect([...short].sort()).toEqual([
      'God of War (2018) · Favors (side quests) · 15',
      'God of War Ragnarök · Berserker Gravestones · 10',
      'God of War Ragnarök · Buried Treasures · 10',
      'God of War Ragnarök · Remnants of Asgard · 10',
      'God of War Ragnarök · Yggdrasil Rifts · 15',
    ]);
  });

  it('runs only the edition totals: region counts and release years are paused', () => {
    const source =
      'ai/.opencode/skills/worlds/video-games/scopes/god-of-war/KNOWLEDGE.md';
    const families = parseFamilyBlock(
      readFileSync(resolve(ROOT, source), 'utf8'),
      source,
      { worldKey: 'video-games', scopeKey: 'god-of-war' },
    );
    const family = families.find(
      (entry) => entry.familyKey === 'gameplay-numbers',
    )!;
    expect(family.status).toBe('active');
    expect(family.pausedFor).toEqual(['read-your-opponent']);
    expect(family.closestSliderMode).toBe('numeric-range');
    const status = Object.fromEntries(
      (family.variants ?? []).map((variant) => [
        variant.key,
        variant.status ?? 'active',
      ]),
    );
    expect(status).toEqual({
      'edition-total': 'active',
      'collectible-in-region': 'paused',
      'release-year': 'paused',
    });
    expect(Object.keys(gow.variants).sort()).toEqual(
      Object.keys(status).sort(),
    );

    // The runic attacks stay paused until their names are sourced; the video
    // angle stays paused on its own as well.
    const runic = families.find(
      (entry) => entry.familyKey === 'runic-attacks',
    )!;
    expect(runic.status).toBe('paused');
    expect(runic.pausedReason).toBeTruthy();
    const runicVideo = (runic.variants ?? []).find((v) => v.key === 'video');
    expect(runicVideo?.status).toBe('paused');
  });
});

/**
 * Food «مين أقرب» numbers (docs/content/scopes/food/DATA.md): FAOSTAT food
 * supply per person in three Scopes and The Economist's Big Mac index in
 * restaurants. One reputable publisher is enough in Food (owner's standing
 * rule), so these families take `single` records; the question always states
 * the year or the release, and the unit is the slider's.
 */
describe('Food numbers from the sourced datasets', () => {
  const PER_CAPITA_SCOPES = [
    'saudi-gulf-dishes',
    'arab-cuisine',
    'world-dishes',
  ];
  const load = (path: string) =>
    usableSourcedRecords(
      JSON.parse(readFileSync(resolve(ROOT, path), 'utf8')) as unknown,
      sourcedDatasetPolicy(path),
    );
  const askable = (scopeKey: string, familyKey: string) => {
    const family = sourcedNumberFamilyOf(scopeKey, familyKey, 'closest')!;
    return family.prepare!(load(family.datasetPath));
  };
  const planFor = (
    scopeKey: string,
    familyKey: string,
    pick: (record: SourcedNumberRecord) => boolean,
  ) => {
    const family = sourcedNumberFamilyOf(scopeKey, familyKey, 'closest')!;
    const records = load(family.datasetPath);
    const plan = planSourcedNumberItem({
      family,
      records: records.filter(pick),
      seed: 'food:0',
      taken: new Set(),
    })!;
    return { family, records, plan };
  };

  it('registers food-per-capita in three Scopes and big-mac-index in restaurants, for مين أقرب only', () => {
    for (const scopeKey of PER_CAPITA_SCOPES) {
      const family = sourcedNumberFamilyOf(
        scopeKey,
        'food-per-capita',
        'closest',
      );
      expect(family?.datasetPath).toBe(
        `content-sources/food/${scopeKey}/numbers-per-capita.json`,
      );
      expect(family?.acceptsSingleSource).toBe(true);
      expect(
        sourcedNumberFamilyOf(scopeKey, 'food-per-capita', 'bomb'),
      ).toBeUndefined();
    }
    expect(
      sourcedNumberFamilyOf('restaurants-fast-food', 'big-mac-index', 'closest')
        ?.datasetPath,
    ).toBe('content-sources/food/restaurants-fast-food/big-mac-index.json');
    // The single-source policy is Food's: video-game datasets keep two.
    expect(sourcedDatasetPolicy(gta.datasetPath).acceptsSingleSource).toBe(
      false,
    );
  });

  it('asks known commodities, latest year, five kilos or more: 77 / 98 / 182 records', () => {
    const counts = Object.fromEntries(
      PER_CAPITA_SCOPES.map((scopeKey) => [
        scopeKey,
        askable(scopeKey, 'food-per-capita').length,
      ]),
    );
    expect(counts).toEqual({
      'saudi-gulf-dishes': 77,
      'arab-cuisine': 98,
      'world-dishes': 182,
    });
    for (const scopeKey of PER_CAPITA_SCOPES)
      for (const record of askable(scopeKey, 'food-per-capita')) {
        expect(record.year).toBe(2024);
        expect(record.value).toBeGreaterThanOrEqual(5);
        expect(record.subject_en).not.toMatch(
          /^(Honey|Pulses|Vegetable oils|Butter|Pig)/,
        );
      }
  });

  it('asks the Big Mac price in 28 known countries, latest release, anchored on ours', () => {
    const records = askable('restaurants-fast-food', 'big-mac-index');
    expect(records).toHaveLength(28);
    for (const record of records) {
      expect(record.date).toBe('2026-07-01');
      expect(record.anchor_value).toBe(19);
      // A country priced as we are would have its answer in the question.
      expect(record.value).not.toBe(19);
    }
    const names = records.map((record) => record.subject_en);
    expect(names.some((name) => name.includes('Saudi Arabia'))).toBe(false);
    expect(names.some((name) => name.includes('Israel'))).toBe(false);
    expect(names.some((name) => name.includes('Moldova'))).toBe(false);
  });

  it('words a per-capita question with its year and unit: Saudi rice in 2024', () => {
    const { plan } = planFor(
      'saudi-gulf-dishes',
      'food-per-capita',
      (record) =>
        record.subject_en === 'Rice and products — Saudi Arabia' &&
        record.year === 2024,
    );
    expect(plan.templatePrompt).toBe(
      'كم كيلو رز نصيب الفرد في السعودية بالسنة؟ (2024)',
    );
    expect(plan.unit).toBe('كجم للفرد في السنة');
    expect(plan.record.value).toBe(57);
    expect(plan.period).toBe('2024');
    expect(plan.slider.step).toBe(1);
    expect(plan.entityId).toBe(
      'composed:numbers:saudi-gulf-dishes:food-per-capita:per_capita_kg:rice-and-products-saudi-arabia',
    );
    // The template satisfies its own rules.
    expect(settleSourcedNumberPrompt(plan, plan.templatePrompt).source).toBe(
      'model',
    );
  });

  it('keeps a model question that states the year, and replaces one that drops it, eats or adds a number', () => {
    const { plan } = planFor(
      'world-dishes',
      'food-per-capita',
      (record) =>
        record.subject_en === 'Aquatic animals (fish and seafood) — Japan' &&
        record.year === 2024,
    );
    const kept = 'في 2024، كم كيلو سمك نصيب الفرد في اليابان بالسنة؟';
    expect(settleSourcedNumberPrompt(plan, kept)).toEqual({
      prompt: kept,
      source: 'model',
    });
    expect(
      settleSourcedNumberPrompt(
        plan,
        'كم كيلو سمك نصيب الفرد في اليابان بالسنة؟',
      ),
    ).toMatchObject({ source: 'template', reason: 'PROMPT_MISSING:2024' });
    expect(
      settleSourcedNumberPrompt(
        plan,
        'في 2024، كم كيلو سمك ياكل الفرد في اليابان؟ نصيب الفرد بالسنة',
      ),
    ).toMatchObject({ source: 'template', reason: 'PROMPT_FORBIDDEN:ياكل' });
    expect(
      settleSourcedNumberPrompt(
        plan,
        'في 2024، كم كيلو سمك نصيب الفرد في اليابان بالسنة؟ أكثر من 30؟',
      ),
    ).toMatchObject({ source: 'template', reason: 'PROMPT_STATES_A_NUMBER' });
  });

  it('words a Big Mac question with the release, the riyal and our price: Japan, July 2026', () => {
    const { plan } = planFor(
      'restaurants-fast-food',
      'big-mac-index',
      (record) => /— (Japan|Saudi Arabia) \(/.test(record.subject_en),
    );
    expect(plan.templatePrompt).toBe(
      'البيق ماك عندنا بـ19 ريال. كم سعره في اليابان بالريال؟ (يوليو 2026)',
    );
    expect(plan.unit).toBe('ريال');
    expect(plan.record.value).toBe(12);
    expect(plan.period).toBe('2026-07-01');
    expect(settleSourcedNumberPrompt(plan, plan.templatePrompt).source).toBe(
      'model',
    );
    expect(
      settleSourcedNumberPrompt(
        plan,
        'البيق ماك عندنا بـ19 ريال، كم سعره في اليابان بالريال؟',
      ),
    ).toMatchObject({ source: 'template', reason: 'PROMPT_MISSING:2026' });
  });

  it('plans every askable record into a question that passes its own rules, on a reachable slider', () => {
    const pairs: Array<[string, string]> = [
      ...PER_CAPITA_SCOPES.map(
        (scopeKey) => [scopeKey, 'food-per-capita'] as [string, string],
      ),
      ['restaurants-fast-food', 'big-mac-index'],
    ];
    for (const [scopeKey, familyKey] of pairs) {
      const family = sourcedNumberFamilyOf(scopeKey, familyKey, 'closest')!;
      const records = load(family.datasetPath);
      const total = family.prepare!(records).length;
      const taken = new Set<string>();
      for (let i = 0; i < total; i += 1) {
        const plan = planSourcedNumberItem({
          family,
          records,
          seed: `${scopeKey}:${i}`,
          taken,
        })!;
        const { min, max, step } = plan.slider;
        const value = plan.record.value;
        expect(step).toBe(1);
        expect(min).toBeLessThan(value);
        expect(max).toBeGreaterThan(value);
        expect(max - min).toBeGreaterThanOrEqual(8);
        expect(plan.templatePrompt).toContain((plan.period ?? '').slice(0, 4));
        expect(plan.templatePrompt.length).toBeLessThanOrEqual(140);
        expect(
          settleSourcedNumberPrompt(plan, plan.templatePrompt).source,
        ).toBe('model');
      }
      expect(taken.size).toBe(total);
    }
  });

  it('verifies the planned record, contradicts a changed answer, and refuses unusable records', () => {
    const { records, plan } = planFor(
      'saudi-gulf-dishes',
      'food-per-capita',
      (record) => record.subject_en === 'Dates — Saudi Arabia',
    );
    const policy = sourcedDatasetPolicy(plan.datasetPath);
    const stamp = {
      dataset: plan.datasetPath,
      subject: plan.record.subject_en,
      metric: plan.record.metric,
      value: plan.record.value,
      period: plan.period,
    };
    const supported = verifySourcedNumber({
      stamp,
      correctValue: plan.record.value,
      claim: 'claim',
      records,
      policy,
    })!;
    expect(supported.state).toBe('SUPPORTED');
    expect(supported.automaticAdvance).toBe(true);
    expect(supported.claims[0].evidence[0].url).toContain('faostat');
    // The 2023 row of the same subject is a different record.
    expect(
      verifySourcedNumber({
        stamp: { ...stamp, period: '2023' },
        correctValue: plan.record.value,
        claim: 'claim',
        records,
        policy,
      })?.claims[0].evidence[0].excerpt,
    ).toContain('(2023)');
    expect(
      verifySourcedNumber({
        stamp,
        correctValue: plan.record.value + 3,
        claim: 'claim',
        records,
        policy,
      })!.state,
    ).toBe('CONTRADICTED');
    // Without Food's single-source policy, a FAOSTAT-only record is no evidence.
    expect(
      verifySourcedNumber({
        stamp,
        correctValue: plan.record.value,
        claim: 'claim',
        records,
      }),
    ).toBeNull();

    // Unusable: disputed, no source, not a whole positive number, or a
    // single record under the two-source rule.
    const base = plan.record;
    expect(
      usableSourcedRecords(
        [
          { ...base, confidence: 'disputed' },
          { ...base, sources: [] },
          { ...base, value: 0 },
          { ...base, value: 4.5 },
        ],
        policy,
      ),
    ).toEqual([]);
    expect(usableSourcedRecords([base])).toEqual([]);
    expect(usableSourcedRecords([base], policy)).toEqual([base]);

    // Not askable: honey (too small to place), a commodity with no Arabic
    // wording, a country Data did not name in Arabic.
    const family = sourcedNumberFamilyOf(
      'saudi-gulf-dishes',
      'food-per-capita',
      'closest',
    )!;
    expect(
      family.prepare!([
        { ...base, subject_en: 'Honey — Saudi Arabia', value: 9 },
        { ...base, subject_en: 'Pigmeat — Saudi Arabia' },
        { ...base, subject_ar: null },
      ]),
    ).toEqual([]);
    expect(
      planSourcedNumberItem({
        family,
        records: [{ ...base, subject_ar: null }],
        seed: 'x',
        taken: new Set(),
      }),
    ).toBeNull();
  });
});
