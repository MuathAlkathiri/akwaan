import {
  computeQassaAtharFeedback,
  formatQassaAtharNumber,
  QassaAtharAnimal,
  QassaAtharAnsweredGuess,
  QassaAtharDataset,
  qassaAtharLookalikes,
  qassaAtharNearLookalikes,
  qassaAtharPointsForGuess,
  summarizeQassaAtharClues,
  validateQassaAtharDataset,
} from './qassa-athar-clues';

/**
 * A fixture, not content. The values exist to exercise every verdict and are
 * deliberately not a claim about real animals: the real list is authored and
 * verified separately and is never asserted here.
 */
const dataset: QassaAtharDataset = {
  version: 1,
  columns: [
    {
      key: 'class',
      labelAr: 'الفئة',
      kind: 'categorical',
      vocabulary: [
        { id: 'mammal', labelAr: 'ثدييات' },
        { id: 'bird', labelAr: 'طيور' },
        { id: 'reptile', labelAr: 'زواحف' },
      ],
    },
    {
      key: 'diet',
      labelAr: 'الأكل',
      kind: 'categorical',
      vocabulary: [
        { id: 'carnivore', labelAr: 'ياكل لحم' },
        { id: 'herbivore', labelAr: 'ياكل نبات' },
      ],
    },
    {
      key: 'habitat',
      labelAr: 'البيئة',
      kind: 'categorical',
      vocabulary: [
        { id: 'savanna', labelAr: 'سهول أفريقيا' },
        { id: 'desert', labelAr: 'صحراء' },
        { id: 'mountains', labelAr: 'جبال' },
        { id: 'plains', labelAr: 'سهول' },
      ],
    },
    { key: 'weightKg', labelAr: 'الوزن', kind: 'numeric', unit: 'kg' },
    { key: 'legs', labelAr: 'الأرجل', kind: 'numeric', unit: 'count' },
  ],
  animals: [
    animal('a-lion', 'الأسد', 'mammal', 'carnivore', 'savanna', 190, 4),
    animal('a-eagle', 'النسر', 'bird', 'carnivore', 'mountains', 5, 2),
    animal('a-horse', 'الحصان', 'mammal', 'herbivore', 'plains', 500, 4),
    animal('a-camel', 'الجمل', 'mammal', 'herbivore', 'desert', 600, 4),
    animal('a-snake', 'الثعبان', 'reptile', 'carnivore', 'desert', 5, 0),
    animal('a-pony', 'المهر', 'mammal', 'herbivore', 'plains', 200, 4),
    animal('a-goat', 'الماعز', 'mammal', 'herbivore', 'mountains', 60, 4),
    animal('a-lizard', 'السحلية', 'reptile', 'carnivore', 'desert', 0.5, 4),
  ],
};

function animal(
  id: string,
  nameAr: string,
  cls: string,
  diet: string,
  habitat: string,
  weightKg: number,
  legs: number,
): QassaAtharAnimal {
  return {
    id,
    nameAr,
    scopeId: 'fixture',
    values: { class: cls, diet, habitat, weightKg, legs },
  };
}

/** The fixture with one animal's values changed. */
const withValues = (
  id: string,
  values: Record<string, unknown>,
): QassaAtharDataset => ({
  ...dataset,
  animals: dataset.animals.map((entry) =>
    entry.id === id
      ? {
          ...entry,
          values: { ...entry.values, ...values } as QassaAtharAnimal['values'],
        }
      : entry,
  ),
});

/** The fixture with a sixth, ordinal column — a dataset edit, no code. */
const withSpeed = (): QassaAtharDataset => ({
  ...dataset,
  version: 2,
  columns: [
    ...dataset.columns,
    {
      key: 'speed',
      labelAr: 'السرعة',
      kind: 'ordinal',
      vocabulary: [
        { id: 'slow', labelAr: 'بطيء' },
        { id: 'fast', labelAr: 'سريع' },
      ],
    },
  ],
  animals: dataset.animals.map((entry) => ({
    ...entry,
    values: {
      ...entry.values,
      speed: ['a-lion', 'a-eagle', 'a-horse'].includes(entry.id)
        ? 'fast'
        : 'slow',
    },
  })),
});

const verdicts = (guess: string, hidden: string) =>
  computeQassaAtharFeedback(dataset, guess, hidden).map((cell) => cell.verdict);

function answered(guess: string, hidden: string): QassaAtharAnsweredGuess {
  const found = dataset.animals.find((entry) => entry.id === guess)!;
  return {
    animalId: guess,
    nameAr: found.nameAr,
    cells: computeQassaAtharFeedback(dataset, guess, hidden),
  };
}

describe('خمّن المخفي feedback row', () => {
  it('answers every column, in table order, with the guess’s own values', () => {
    const cells = computeQassaAtharFeedback(dataset, 'a-lion', 'a-camel');
    expect(cells.map((cell) => cell.column)).toEqual(
      dataset.columns.map((column) => column.key),
    );
    expect(cells.map((cell) => cell.labelAr)).toEqual([
      'ثدييات',
      'ياكل لحم',
      'سهول أفريقيا',
      '190 كجم',
      '4',
    ]);
    expect(cells.map((cell) => cell.value)).toEqual([
      'mammal',
      'carnivore',
      'savanna',
      190,
      4,
    ]);
  });

  it('marks categorical columns as a match or a plain mismatch', () => {
    expect(verdicts('a-lion', 'a-camel').slice(0, 3)).toEqual([
      'match',
      'mismatch',
      'mismatch',
    ]);
  });

  it('points up when the hidden animal is heavier or has more legs', () => {
    // Eagle: 5 kg, 2 legs. Camel: 600 kg, 4 legs.
    expect(verdicts('a-eagle', 'a-camel').slice(3)).toEqual([
      'higher',
      'higher',
    ]);
  });

  it('points down when the hidden animal is lighter or has fewer legs', () => {
    expect(verdicts('a-camel', 'a-snake').slice(3)).toEqual(['lower', 'lower']);
  });

  it('treats an exactly equal number as a match, not an arrow', () => {
    // Eagle and snake weigh the same; the legs still point.
    expect(verdicts('a-eagle', 'a-snake').slice(3)).toEqual(['match', 'lower']);
    // A near miss is still a miss: 500 against 600 points up.
    expect(verdicts('a-horse', 'a-camel')[3]).toBe('higher');
  });

  it('answers a full row of matches only for the hidden animal itself', () => {
    expect(verdicts('a-camel', 'a-camel')).toEqual(Array(5).fill('match'));
    for (const other of dataset.animals) {
      if (other.id === 'a-camel') continue;
      expect(verdicts(other.id, 'a-camel')).not.toEqual(Array(5).fill('match'));
    }
  });

  it('never carries the hidden animal’s values on a missed cell', () => {
    const cells = computeQassaAtharFeedback(dataset, 'a-eagle', 'a-camel');
    const serialized = JSON.stringify(cells);
    for (const secret of ['a-camel', 'الجمل', 'desert', 'صحراء', '600']) {
      expect(serialized).not.toContain(secret);
    }
  });

  it('refuses an animal that is not in the list', () => {
    expect(() =>
      computeQassaAtharFeedback(dataset, 'a-unicorn', 'a-camel'),
    ).toThrow(/Unknown animal/);
    expect(() =>
      computeQassaAtharFeedback(dataset, 'a-lion', 'a-unicorn'),
    ).toThrow(/hidden animal/);
  });

  it('takes a sixth column from the dataset with no code change', () => {
    const wider = withSpeed();
    expect(validateQassaAtharDataset(wider)).toEqual([]);
    const cells = computeQassaAtharFeedback(wider, 'a-camel', 'a-lion');
    expect(cells).toHaveLength(6);
    // The camel is slow and the hidden lion is fast: an ordinal miss points.
    expect(cells[5]).toEqual({
      column: 'speed',
      value: 'slow',
      labelAr: 'بطيء',
      verdict: 'higher',
    });
  });
});

describe('خمّن المخفي numbers as the table writes them', () => {
  it.each([
    [0.5, '500 جرام'],
    [0.0001, '0.1 جرام'],
    [1, '1 كجم'],
    [62.5, '62.5 كجم'],
    [999, '999 كجم'],
    [1000, '1 طن'],
    [5400, '5.4 طن'],
    [1250, '1.25 طن'],
    [190000, '190 طن'],
  ])('writes %p kg as «%s»', (value, label) => {
    expect(formatQassaAtharNumber(value, 'kg')).toBe(label);
  });

  it.each([
    [5.5, '5.5 سم'],
    [99, '99 سم'],
    [100, '1 م'],
    [285, '2.85 م'],
    [290, '2.9 م'],
    [2400, '24 م'],
  ])('writes %p cm as «%s»', (value, label) => {
    expect(formatQassaAtharNumber(value, 'cm')).toBe(label);
  });

  it('writes a count as the bare number', () => {
    expect(formatQassaAtharNumber(4, 'count')).toBe('4');
    expect(formatQassaAtharNumber(0)).toBe('0');
  });
});

describe('خمّن المخفي clue summary', () => {
  it('is empty before any guess', () => {
    expect(summarizeQassaAtharClues(dataset, [])).toEqual([]);
  });

  it('reproduces the approved phone example after three guesses', () => {
    // Hidden: the camel. Guesses: lion, eagle, horse — the mockup's own round.
    const clues = summarizeQassaAtharClues(dataset, [
      answered('a-lion', 'a-camel'),
      answered('a-eagle', 'a-camel'),
      answered('a-horse', 'a-camel'),
    ]);
    expect(
      clues.map((clue) => [clue.column, clue.kind, clue.labelAr] as const),
    ).toEqual([
      ['class', 'confirmed', 'ثدييات'],
      ['diet', 'confirmed', 'ياكل نبات'],
      ['legs', 'confirmed', '4'],
      ['habitat', 'excluded', 'سهول أفريقيا'],
      ['habitat', 'excluded', 'جبال'],
      ['habitat', 'excluded', 'سهول'],
      ['weightKg', 'above', '500 كجم'],
    ]);
    const bound = clues.find((clue) => clue.kind === 'above');
    expect(bound).toMatchObject({
      animalId: 'a-horse',
      animalNameAr: 'الحصان',
    });
  });

  it('drops a column’s exclusions once that column is confirmed', () => {
    const clues = summarizeQassaAtharClues(dataset, [
      answered('a-lion', 'a-camel'),
      answered('a-horse', 'a-camel'),
    ]);
    // «ياكل لحم» was ruled out by the lion, then «ياكل نبات» was confirmed by the horse.
    expect(clues.filter((clue) => clue.column === 'diet')).toEqual([
      {
        column: 'diet',
        kind: 'confirmed',
        value: 'herbivore',
        labelAr: 'ياكل نبات',
      },
    ]);
  });

  it('lists each excluded value once however often it was guessed', () => {
    const clues = summarizeQassaAtharClues(dataset, [
      answered('a-snake', 'a-goat'),
      answered('a-lizard', 'a-goat'),
    ]);
    expect(
      clues.filter((clue) => clue.column === 'habitat').map((c) => c.labelAr),
    ).toEqual(['صحراء']);
  });

  it('keeps only the tightest bound on each side of a numeric column', () => {
    // Hidden: the goat, 60 kg. The eagle bounds it from below; the camel and
    // then the horse from above, and the horse is the tighter of the two.
    const clues = summarizeQassaAtharClues(dataset, [
      answered('a-camel', 'a-goat'),
      answered('a-eagle', 'a-goat'),
      answered('a-horse', 'a-goat'),
    ]);
    expect(
      clues
        .filter((clue) => clue.column === 'weightKg')
        .map((clue) => [clue.kind, clue.labelAr]),
    ).toEqual([
      ['above', '5 كجم'],
      ['below', '500 كجم'],
    ]);
  });

  it('keeps the first guess when a later one only ties the bound', () => {
    const clues = summarizeQassaAtharClues(dataset, [
      answered('a-eagle', 'a-camel'),
      answered('a-snake', 'a-camel'),
    ]);
    expect(clues.find((clue) => clue.column === 'weightKg')).toMatchObject({
      kind: 'above',
      animalId: 'a-eagle',
    });
  });

  it('bounds legs by number', () => {
    const clues = summarizeQassaAtharClues(dataset, [
      answered('a-snake', 'a-eagle'),
      answered('a-lion', 'a-eagle'),
    ]);
    expect(
      clues
        .filter((clue) => clue.column === 'legs')
        .map((clue) => [clue.kind, clue.value]),
    ).toEqual([
      ['above', 0],
      ['below', 4],
    ]);
  });
});

describe('خمّن المخفي points ladder', () => {
  it.each([
    [1, 3],
    [2, 3],
    [3, 3],
    [4, 2],
    [5, 2],
    [6, 2],
    [7, 1],
    [8, 1],
  ])('guess %i pays %i', (guessNumber, points) => {
    expect(qassaAtharPointsForGuess(guessNumber)).toBe(points);
  });

  it.each([0, 9, -1, 2.5, Number.NaN])('refuses guess %p', (guessNumber) => {
    expect(() => qassaAtharPointsForGuess(guessNumber)).toThrow();
  });
});

describe('خمّن المخفي list validation', () => {
  const paths = (
    candidate: QassaAtharDataset,
    options?: { scopeIds?: string[] },
  ) =>
    validateQassaAtharDataset(candidate, options).map(
      (problem) => problem.path,
    );

  it('accepts a list where every animal has one value per column', () => {
    expect(validateQassaAtharDataset(dataset)).toEqual([]);
  });

  it('refuses an animal with a value outside the closed vocabulary', () => {
    expect(paths(withValues('a-lion', { habitat: 'forest' }))).toEqual([
      'animals[0].values.habitat',
    ]);
  });

  it('refuses an animal with a missing or doubled value', () => {
    expect(
      paths(
        withValues('a-lion', {
          diet: undefined,
          habitat: ['savanna', 'desert'],
        }),
      ),
    ).toEqual(['animals[0].values.diet', 'animals[0].values.habitat']);
  });

  it('refuses a value of the wrong type for its column', () => {
    expect(paths(withValues('a-lion', { weightKg: '190' }))).toEqual([
      'animals[0].values.weightKg',
    ]);
    expect(paths(withValues('a-lion', { class: 4 }))).toEqual([
      'animals[0].values.class',
    ]);
  });

  it('refuses a number that is negative or not finite', () => {
    expect(paths(withValues('a-lion', { legs: -2 }))).toEqual([
      'animals[0].values.legs',
    ]);
    expect(paths(withValues('a-lion', { weightKg: Number.NaN }))).toEqual([
      'animals[0].values.weightKg',
    ]);
  });

  it('refuses a repeated id or a repeated name', () => {
    const animals = [
      ...dataset.animals,
      { ...dataset.animals[0] },
      { ...dataset.animals[1], id: 'a-eagle-2' },
    ];
    expect(paths({ ...dataset, animals })).toEqual([
      'animals[8]',
      'animals[8]',
      'animals[9]',
    ]);
  });

  it('accepts alternative names, and refuses one that is another animal', () => {
    const withAliases = (aliases: unknown) => ({
      ...dataset,
      animals: dataset.animals.map((entry, index) =>
        index === 0 ? { ...entry, aliasesAr: aliases as string[] } : entry,
      ),
    });
    expect(paths(withAliases(['ملك الغابة']))).toEqual([]);
    expect(paths(withAliases(['  ']))).toEqual(['animals[0].aliasesAr']);
    expect(paths(withAliases('ملك الغابة'))).toEqual(['animals[0].aliasesAr']);
    // The eagle's own name, given to the lion as a second name.
    expect(paths(withAliases([dataset.animals[1].nameAr]))).toEqual([
      'animals[1]',
    ]);
  });

  it('refuses two different numbers that the table would print the same', () => {
    // 5404 and 5400 kg are both «5.4 طن»: the arrow would contradict the cell.
    const heavy = withValues('a-camel', { weightKg: 5400 });
    const animals = heavy.animals.map((entry) =>
      entry.id === 'a-horse'
        ? { ...entry, values: { ...entry.values, weightKg: 5404 } }
        : entry,
    );
    expect(paths({ ...heavy, animals })).toEqual(['animals.weightKg']);
  });

  it('refuses a list too short to play a round to its eighth guess', () => {
    expect(paths({ ...dataset, animals: dataset.animals.slice(0, 7) })).toEqual(
      ['animals'],
    );
  });

  it('refuses an animal with no Scope, or a Scope that is not known', () => {
    const animals = dataset.animals.map((entry, index) =>
      index === 0 ? { ...entry, scopeId: '' } : entry,
    );
    expect(paths({ ...dataset, animals })).toEqual(['animals[0].scopeId']);
    expect(paths(dataset, { scopeIds: ['fixture'] })).toEqual([]);
    expect(paths(dataset, { scopeIds: ['savanna'] })).toHaveLength(8);
  });

  it('refuses fewer than three columns or more than seven', () => {
    expect(paths({ ...dataset, columns: dataset.columns.slice(0, 2) })).toEqual(
      ['columns'],
    );
    const extra = ['a', 'b', 'c'].map((key) => ({
      key,
      labelAr: key,
      kind: 'numeric' as const,
    }));
    expect(
      paths({ ...dataset, columns: [...dataset.columns, ...extra] }),
    ).toEqual(['columns']);
  });

  it('refuses a repeated column key', () => {
    expect(
      paths({
        ...dataset,
        columns: [
          ...dataset.columns,
          { key: 'legs', labelAr: 'أرجل ثانية', kind: 'numeric' },
        ],
      }),
    ).toEqual(['columns[5]']);
  });

  it('refuses an ordinal column with one value, which could never point', () => {
    const wider = withSpeed();
    wider.columns[5] = {
      ...wider.columns[5],
      vocabulary: [{ id: 'slow', labelAr: 'بطيء' }],
    };
    expect(paths(wider)).toEqual(['columns[5].vocabulary']);
  });

  it('refuses a vocabulary that repeats a label', () => {
    const columns = dataset.columns.map((column) =>
      column.key === 'diet'
        ? {
            ...column,
            vocabulary: [
              ...(column.vocabulary ?? []),
              { id: 'meat', labelAr: 'ياكل لحم' },
            ],
          }
        : column,
    );
    expect(paths({ ...dataset, columns })).toEqual([
      'columns[1].vocabulary[2]',
    ]);
  });

  it('refuses two animals that read the same in every column, and names both', () => {
    // The pony made as heavy as the horse: a full row of ✓ for the wrong animal.
    const twins = withValues('a-pony', { weightKg: 500 });
    expect(qassaAtharLookalikes(twins)).toEqual([['a-horse', 'a-pony']]);
    const problems = validateQassaAtharDataset(twins);
    expect(problems).toHaveLength(1);
    expect(problems[0].message).toContain('«الحصان»');
    expect(problems[0].message).toContain('«المهر»');
    expect(problems[0].message).toContain('add a column');
  });

  it('reports near twins to the reviewer without refusing the list', () => {
    expect(qassaAtharNearLookalikes(dataset)).toEqual([]);
    const near = withValues('a-pony', { weightKg: 490 });
    expect(validateQassaAtharDataset(near)).toEqual([]);
    expect(qassaAtharNearLookalikes(near)).toEqual([['a-horse', 'a-pony']]);
  });
});
