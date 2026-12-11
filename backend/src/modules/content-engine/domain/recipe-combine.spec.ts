import {
  askableSpots,
  combineOptions,
  combineRecipePicture,
  planCombineItem,
  readCombineDataset,
  settleCombineAcceptedAnswers,
  type CombineDataset,
} from './recipe-combine';

const icon = (name: string) => ({ name, icon: `${name}.png` });

/** RE2 Remake's gunpowder, as Evil Resource and the in-game file list it. */
function dataset(): CombineDataset {
  return readCombineDataset({
    scopeKey: 'resident-evil',
    game: 'Resident Evil 2 (2019)',
    title: 'Resident Evil 2 · 2019',
    layout: 'combine-row',
    sources: [{ name: 'Evil Resource', url: 'https://example.test' }],
    items: {
      gp: icon('Gunpowder'),
      gpl: icon('Gunpowder (Large)'),
      hy: {
        ...icon('High-Grade Gunpowder (Yellow)'),
        aliases: ['High-Grade Gunpowder', 'Yellow Gunpowder'],
      },
      hw: icon('High-Grade Gunpowder (White)'),
      hga: icon('Handgun Ammo'),
      ss: icon('Shotgun Shells'),
      mag: icon('MAG Ammo'),
      acid: icon('Acid Rounds'),
      battery: icon('Battery'),
      gadget: icon('Electronic Gadget'),
      det: icon('Detonator'),
      book: icon('Red Book (Art Object)'),
      arm: icon("Statue's Left Arm"),
      armbook: icon('Left Arm with Book'),
      gh: icon('Green Herb'),
      rh: icon('Red Herb'),
      mgr: icon('Mixed Herb (G+R)'),
      noicon: { name: 'Fuse' },
    },
    recipes: [
      { id: 'hga-1', inputs: ['gp', 'gp'], result: 'hga', source: 's' },
      { id: 'hga-2', inputs: ['gp', 'gpl'], result: 'hga', source: 's' },
      { id: 'hga-3', inputs: ['gpl', 'gpl'], result: 'hga', source: 's' },
      {
        id: 'ss-1',
        inputs: ['gp', 'hy'],
        result: 'ss',
        only: 'Leon',
        source: 's',
      },
      {
        id: 'ss-2',
        inputs: ['gpl', 'hy'],
        result: 'ss',
        only: 'Leon',
        source: 's',
      },
      {
        id: 'mag-1',
        inputs: ['hy', 'hy'],
        result: 'mag',
        only: 'Leon',
        source: 's',
      },
      { id: 'det', inputs: ['battery', 'gadget'], result: 'det', source: 's' },
      {
        id: 'armbook',
        inputs: ['book', 'arm'],
        result: 'armbook',
        source: 's',
      },
      {
        id: 'mgr',
        inputs: ['gh', 'rh'],
        result: 'mgr',
        resultShows: ['gh', 'rh'],
        source: 's',
      },
      { id: 'broken', inputs: ['gp', 'noicon'], result: 'det', source: 's' },
    ],
  })!;
}

describe('combine recipes (Resident Evil item combining)', () => {
  it('reads a dataset and drops malformed recipes', () => {
    expect(readCombineDataset(null)).toBeNull();
    const read = readCombineDataset({
      scopeKey: 'x',
      game: 'g',
      title: 't',
      layout: 'combine-row',
      sources: [],
      items: {},
      recipes: [
        { id: 'a', inputs: ['x'], result: 'y', source: 's' },
        { id: 'b', inputs: ['x', 'y'], result: 'z', source: 's' },
        { id: 'c', inputs: ['x', 'y', 'z', 'w'], result: 'q', source: 's' },
      ],
    })!;
    expect(read.recipes.map((r) => r.id)).toEqual(['b']);
  });

  it('asks an ingredient only when one item, and one only, completes it', () => {
    const d = dataset();
    const recipe = (id: string) => d.recipes.find((r) => r.id === id)!;
    // Gunpowder + ? = Shotgun Shells: only the Yellow fits (not more Gunpowder).
    expect(askableSpots(recipe('ss-1'), d, 'input')).toEqual([1]);
    // ? + Yellow = Shotgun Shells: Gunpowder or Gunpowder (Large) — refused.
    expect(askableSpots(recipe('ss-1'), d, 'input')).not.toContain(0);
    // Gunpowder + ? = Handgun Ammo: Gunpowder or Large — refused.
    expect(askableSpots(recipe('hga-1'), d, 'input')).toEqual([]);
    // Yellow + ? = MAG Ammo: the picture would hold nothing but the answer.
    expect(askableSpots(recipe('mag-1'), d, 'input')).toEqual([]);
    // Battery + ? = Detonator and ? + Gadget = Detonator are both fair.
    expect(askableSpots(recipe('det'), d, 'input')).toEqual([0, 1]);
  });

  it('never asks what the result names or shows', () => {
    const d = dataset();
    const recipe = (id: string) => d.recipes.find((r) => r.id === id)!;
    // «Left Arm with Book» names both the Book and the Arm.
    expect(askableSpots(recipe('armbook'), d, 'input')).toEqual([]);
    expect(askableSpots(recipe('armbook'), d, 'result')).toEqual([]);
    // A Mixed Herb's picture shows the herbs it is made of.
    expect(askableSpots(recipe('mgr'), d, 'input')).toEqual([]);
  });

  it('refuses a recipe with an item it cannot draw', () => {
    const d = dataset();
    const broken = d.recipes.find((r) => r.id === 'broken')!;
    expect(askableSpots(broken, d, 'input')).toEqual([]);
    expect(askableSpots(broken, d, 'result')).toEqual([]);
  });

  it('asks the result when the ingredients settle it', () => {
    const d = dataset();
    const recipe = (id: string) => d.recipes.find((r) => r.id === id)!;
    expect(askableSpots(recipe('mag-1'), d, 'result')).toEqual(['result']);
    expect(askableSpots(recipe('det'), d, 'result')).toEqual(['result']);
  });

  it('plans one question per result, seeded, never one already in the library', () => {
    const d = dataset();
    const takenResults = new Set<string>();
    const takenAnswers = new Set<string>();
    const first = planCombineItem({
      dataset: d,
      hidden: 'input',
      seed: 'job:0',
      takenResults,
      takenAnswers,
      used: new Set(),
    })!;
    const again = planCombineItem({
      dataset: d,
      hidden: 'input',
      seed: 'job:0',
      takenResults: new Set(),
      takenAnswers: new Set(),
      used: new Set(),
    })!;
    expect(again.entityId).toBe(first.entityId);
    const second = planCombineItem({
      dataset: d,
      hidden: 'input',
      seed: 'job:1',
      takenResults,
      takenAnswers,
      used: new Set(),
    })!;
    expect(second.recipe.result).not.toBe(first.recipe.result);
    const all = new Set<string>();
    for (let i = 0; i < 20; i += 1) {
      const plan = planCombineItem({
        dataset: d,
        hidden: 'input',
        seed: `s${i}`,
        takenResults: new Set(),
        takenAnswers: new Set(),
        used: all,
      });
      if (!plan) break;
      expect(all.has(plan.entityId)).toBe(false);
      all.add(plan.entityId);
    }
    // ss-1 [1], ss-2 [1] and det [0], [1]: four askable spots in all.
    expect(all.size).toBe(4);
  });

  it('draws the plan: the inputs in order, the asked spot marked', () => {
    const d = dataset();
    const plan = planCombineItem({
      dataset: d,
      hidden: 'result',
      seed: 'x',
      takenResults: new Set(['det', 'ss', 'hga']),
      takenAnswers: new Set(),
      used: new Set(),
    })!;
    expect(plan.recipe.id).toBe('mag-1');
    expect(combineRecipePicture(plan)).toEqual({
      layout: 'combine-row',
      cells: ['hy', 'hy'],
      result: 'mag',
      count: 1,
      hidden: 'result',
      title: 'Resident Evil 2 · 2019',
    });
    expect(plan.answerName).toBe('MAG Ammo');
  });

  it('accepts the English name, the dataset aliases, and Arabic spellings only', () => {
    const d = dataset();
    const plan = planCombineItem({
      dataset: d,
      hidden: 'input',
      seed: 'x',
      takenResults: new Set(['det']),
      takenAnswers: new Set(),
      used: new Set(),
    })!;
    expect(plan.answerItem).toBe('hy');
    expect(
      settleCombineAcceptedAnswers(
        plan,
        ['هاي قريد قن باودر', 'بارود أصفر', 'Gunpowder', 'Shotgun Shells'],
        Object.values(d.items).map((i) => i.name),
        d.items.hy.aliases,
      ),
    ).toEqual([
      'High-Grade Gunpowder (Yellow)',
      'High-Grade Gunpowder',
      'Yellow Gunpowder',
      'هاي قريد قن باودر',
    ]);
  });
});

describe('combine recipe options (المرحلة, D-123)', () => {
  it('gives four options: the answer and three close ones that do not fit', () => {
    const d = dataset();
    const plan = planCombineItem({
      dataset: d,
      hidden: 'input',
      seed: 'x',
      takenResults: new Set(['det', 'hga', 'mag']),
      takenAnswers: new Set(),
      used: new Set(),
    })!;
    expect(plan.answerItem).toBe('hy');
    const out = combineOptions(plan, d, 'seed-1')!;
    expect(out.options).toHaveLength(4);
    const labels = out.options.map((o) => o.label);
    expect(new Set(labels).size).toBe(4);
    expect(out.options.find((o) => o.id === out.correctOptionId)!.label).toBe(
      'High-Grade Gunpowder (Yellow)',
    );
    // Gunpowder + Gunpowder (or Large) is Handgun Ammo, not Shotgun Shells,
    // so the other gunpowders are fair — and the closest — wrong options.
    expect(labels).toEqual(
      expect.arrayContaining(['Gunpowder', 'Gunpowder (Large)']),
    );
    expect(combineOptions(plan, d, 'seed-1')).toEqual(out);
  });

  it('never offers a wrong option that also completes the picture', () => {
    const d = dataset();
    const recipe = d.recipes.find((r) => r.id === 'ss-1')!;
    const plan = {
      recipe,
      spot: 0,
      answerItem: 'gp',
      answerName: 'Gunpowder',
      resultName: 'Shotgun Shells',
      entityId: 'e',
      game: 'g',
      title: 't',
      sources: [],
    };
    // ? + Yellow = Shotgun Shells also takes Gunpowder (Large).
    for (const seed of ['a', 'b', 'c', 'd', 'e']) {
      const labels = combineOptions(plan, d, seed)!.options.map((o) => o.label);
      expect(labels).not.toContain('Gunpowder (Large)');
    }
  });

  it('offers other results when the result is hidden', () => {
    const d = dataset();
    const plan = planCombineItem({
      dataset: d,
      hidden: 'result',
      seed: 'x',
      takenResults: new Set(['det', 'ss', 'hga']),
      takenAnswers: new Set(),
      used: new Set(),
    })!;
    const labels = combineOptions(plan, d, 's')!.options.map((o) => o.label);
    expect(labels).toContain('MAG Ammo');
    expect(labels).toContain('Shotgun Shells');
  });
});
