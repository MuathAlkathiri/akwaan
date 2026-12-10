import {
  computeQassaAtharFeedback,
  QASSA_ATHAR_COLUMNS,
  QassaAtharAnsweredGuess,
  QassaAtharDataset,
  qassaAtharLookalikes,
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
  classes: [
    { id: 'mammal', labelAr: 'ثدييات' },
    { id: 'bird', labelAr: 'طيور' },
    { id: 'reptile', labelAr: 'زواحف' },
  ],
  diets: [
    { id: 'carnivore', labelAr: 'لاحم' },
    { id: 'herbivore', labelAr: 'عاشب' },
  ],
  habitats: [
    { id: 'savanna', labelAr: 'سافانا' },
    { id: 'desert', labelAr: 'صحراء' },
    { id: 'mountains', labelAr: 'جبال' },
    { id: 'plains', labelAr: 'سهول' },
  ],
  sizeBands: [
    { id: 's', labelAr: 'صغير' },
    { id: 'm', labelAr: 'متوسط' },
    { id: 'l', labelAr: 'كبير' },
    { id: 'xl', labelAr: 'ضخم' },
  ],
  animals: [
    animal('a-lion', 'الأسد', 'mammal', 'carnivore', 'savanna', 'm', 4),
    animal('a-eagle', 'النسر', 'bird', 'carnivore', 'mountains', 's', 2),
    animal('a-horse', 'الحصان', 'mammal', 'herbivore', 'plains', 'l', 4),
    animal('a-camel', 'الجمل', 'mammal', 'herbivore', 'desert', 'xl', 4),
    animal('a-snake', 'الثعبان', 'reptile', 'carnivore', 'desert', 's', 0),
    animal('a-pony', 'المهر', 'mammal', 'herbivore', 'plains', 'l', 4),
    animal('a-goat', 'الماعز', 'mammal', 'herbivore', 'mountains', 'm', 4),
    animal('a-lizard', 'السحلية', 'reptile', 'carnivore', 'desert', 's', 4),
  ],
};

function animal(
  id: string,
  nameAr: string,
  cls: string,
  diet: string,
  habitat: string,
  sizeBand: string,
  legs: number,
) {
  return { id, nameAr, class: cls, diet, habitat, sizeBand, legs };
}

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

describe('قصّ الأثر feedback row', () => {
  it('answers all five columns, in table order, with the guess’s own values', () => {
    const cells = computeQassaAtharFeedback(dataset, 'a-lion', 'a-camel');
    expect(cells.map((cell) => cell.column)).toEqual([...QASSA_ATHAR_COLUMNS]);
    expect(cells.map((cell) => cell.labelAr)).toEqual([
      'ثدييات',
      'لاحم',
      'سافانا',
      'متوسط',
      '4',
    ]);
    expect(cells.map((cell) => cell.value)).toEqual([
      'mammal',
      'carnivore',
      'savanna',
      'm',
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

  it('points up when the hidden animal is bigger or has more legs', () => {
    // Eagle: small, 2 legs. Camel: huge, 4 legs.
    expect(verdicts('a-eagle', 'a-camel').slice(3)).toEqual([
      'higher',
      'higher',
    ]);
  });

  it('points down when the hidden animal is smaller or has fewer legs', () => {
    expect(verdicts('a-camel', 'a-snake').slice(3)).toEqual(['lower', 'lower']);
  });

  it('treats an equal ordered value as a match, not an arrow', () => {
    // Same size band and same legs, different animal.
    expect(verdicts('a-horse', 'a-pony').slice(3)).toEqual(['match', 'match']);
    // One ordered column tied while the other points.
    expect(verdicts('a-lizard', 'a-snake').slice(3)).toEqual([
      'match',
      'lower',
    ]);
  });

  it('answers five matches for the hidden animal itself', () => {
    expect(verdicts('a-camel', 'a-camel')).toEqual(Array(5).fill('match'));
  });

  it('can answer five matches for a lookalike that is not the hidden animal', () => {
    expect(verdicts('a-horse', 'a-pony')).toEqual(Array(5).fill('match'));
    expect(qassaAtharLookalikes(dataset)).toEqual([['a-horse', 'a-pony']]);
  });

  it('never carries the hidden animal’s values on a missed cell', () => {
    const cells = computeQassaAtharFeedback(dataset, 'a-eagle', 'a-camel');
    const serialized = JSON.stringify(cells);
    for (const secret of ['a-camel', 'الجمل', 'desert', 'صحراء', 'xl', 'ضخم']) {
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
});

describe('قصّ الأثر clue summary', () => {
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
      ['diet', 'confirmed', 'عاشب'],
      ['legs', 'confirmed', '4'],
      ['habitat', 'excluded', 'سافانا'],
      ['habitat', 'excluded', 'جبال'],
      ['habitat', 'excluded', 'سهول'],
      ['sizeBand', 'above', 'كبير'],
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
    // «لاحم» was ruled out by the lion, then «عاشب» was confirmed by the horse.
    expect(clues.filter((clue) => clue.column === 'diet')).toEqual([
      {
        column: 'diet',
        kind: 'confirmed',
        value: 'herbivore',
        labelAr: 'عاشب',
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

  it('keeps only the tightest bound on each side of an ordered column', () => {
    // Hidden: the goat (medium). Small guesses bound it from below, large and
    // huge ones from above.
    const clues = summarizeQassaAtharClues(dataset, [
      answered('a-camel', 'a-goat'),
      answered('a-eagle', 'a-goat'),
      answered('a-horse', 'a-goat'),
    ]);
    expect(
      clues
        .filter((clue) => clue.column === 'sizeBand')
        .map((clue) => [clue.kind, clue.labelAr]),
    ).toEqual([
      ['above', 'صغير'],
      ['below', 'كبير'],
    ]);
  });

  it('keeps the first guess when a later one only ties the bound', () => {
    const clues = summarizeQassaAtharClues(dataset, [
      answered('a-horse', 'a-camel'),
      answered('a-pony', 'a-camel'),
    ]);
    expect(clues.find((clue) => clue.column === 'sizeBand')).toMatchObject({
      kind: 'above',
      animalId: 'a-horse',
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

describe('قصّ الأثر points ladder', () => {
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

describe('قصّ الأثر list validation', () => {
  const paths = (candidate: QassaAtharDataset) =>
    validateQassaAtharDataset(candidate).map((problem) => problem.path);

  it('accepts a list where every animal has one value per column', () => {
    expect(validateQassaAtharDataset(dataset)).toEqual([]);
  });

  it('refuses an animal with a value outside the closed vocabulary', () => {
    const animals = dataset.animals.map((entry) =>
      entry.id === 'a-lion' ? { ...entry, habitat: 'forest' } : entry,
    );
    expect(paths({ ...dataset, animals })).toEqual(['animals[0].habitat']);
  });

  it('refuses an animal with a missing or doubled value', () => {
    const animals = dataset.animals.map((entry) =>
      entry.id === 'a-lion'
        ? {
            ...entry,
            diet: undefined as unknown as string,
            habitat: ['savanna', 'desert'] as unknown as string,
          }
        : entry,
    );
    expect(paths({ ...dataset, animals })).toEqual([
      'animals[0].diet',
      'animals[0].habitat',
    ]);
  });

  it('refuses legs that are not a whole, non-negative number', () => {
    const animals = dataset.animals.map((entry, index) =>
      index === 0
        ? { ...entry, legs: 3.5 }
        : index === 1
          ? { ...entry, legs: -2 }
          : entry,
    );
    expect(paths({ ...dataset, animals })).toEqual([
      'animals[0].legs',
      'animals[1].legs',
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

  it('refuses a list too short to play a round to its eighth guess', () => {
    expect(paths({ ...dataset, animals: dataset.animals.slice(0, 7) })).toEqual(
      ['animals'],
    );
  });

  it('refuses a single size band, which could never point anywhere', () => {
    expect(
      paths({ ...dataset, sizeBands: dataset.sizeBands.slice(0, 1) }),
    ).toEqual(['sizeBands']);
  });

  it('refuses a vocabulary that repeats a label', () => {
    expect(
      paths({
        ...dataset,
        diets: [...dataset.diets, { id: 'meat', labelAr: 'لاحم' }],
      }),
    ).toEqual(['diets[2]']);
  });
});
