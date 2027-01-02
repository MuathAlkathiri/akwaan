import { qassaAtharFactualClaims } from './qassa-athar-authoring';
import {
  legsFollowFromClass,
  SETTLED_BY_FIXED_RULE,
  splitOrdinaryLegs,
  withRuleSettledClaims,
} from './ordinary-legs';

const animal = (
  nameAr: string,
  nameEn: string | undefined,
  values: Record<string, string | number>,
) => {
  const payload = {
    variant: 'qassa-athar-animal' as const,
    animalId: nameEn?.toLowerCase().replace(/\s+/g, '-') ?? 'x1',
    values: {
      class: 'mammal',
      diet: 'herbivore',
      habitat: 'forest',
      weightKg: 100,
      legs: 4,
      ...values,
    },
  };
  return {
    draft: { mechanicPayload: payload },
    claims: qassaAtharFactualClaims({ nameAr, nameEn }, payload as never),
  };
};
const settled = (...given: Parameters<typeof animal>) => {
  const { draft, claims } = animal(...given);
  return splitOrdinaryLegs(draft, claims).settled.length === 1;
};

describe('the legs that follow from the class', () => {
  it.each([
    ['اللاما', 'Llama', {}],
    ['الموظ', 'Moose', {}],
    ['الدب القطبي', 'Polar bear', { habitat: 'polar' }],
    // Not the bat in its name, nor the lion in «sea lion».
    ['الومبت', 'Wombat', {}],
    ['الأسد', 'Lion', { habitat: 'savanna' }],
    ['الفيل الأفريقي', 'African elephant', {}],
    ['النعامة', 'Ostrich', { class: 'bird', legs: 2 }],
    [
      'البطريق الإمبراطوري',
      'Emperor penguin',
      { class: 'bird', legs: 2, habitat: 'sea' },
    ],
    ['النحلة', 'Honey bee', { class: 'insect', legs: 6 }],
    ['العقرب', 'Scorpion', { class: 'arachnid', legs: 8 }],
    [
      'القرش الأبيض',
      'Great white shark',
      { class: 'fish', legs: 0, habitat: 'sea' },
    ],
  ])('settle %s (%s)', (nameAr, nameEn, values) => {
    expect(settled(nameAr, nameEn, values as never)).toBe(true);
  });

  it.each([
    ['الحوت الأزرق', 'Blue whale'],
    ['الدلفين', 'Bottlenose dolphin'],
    ['الأوركا', 'Orca'],
    ['الفقمة', 'Harbour seal'],
    ['أسد البحر', 'Sea lion'],
    ['الفظ', 'Walrus'],
    ['خروف البحر', 'Manatee'],
    ['الكنغر الأحمر', 'Red kangaroo'],
    ['الولب', 'Wallaby'],
    ['الخفاش', 'Fruit bat'],
    ['الثعلب الطائر', 'Flying foxes'],
    ['الغوريلا', 'Gorilla'],
    ['القرد', 'Spider monkey'],
    ['اليربوع', 'Jerboa'],
    ['الكسلان', 'Sloth'],
    // Either name is enough to doubt it.
    ['الكنغر', 'Macropus'],
    ['الحيوان', 'Kangaroo'],
  ])(
    'search for a mammal that is not plainly four-legged: %s (%s)',
    (ar, en) => {
      expect(settled(ar, en, {})).toBe(false);
    },
  );

  it.each([
    [
      'a mammal of the sea whatever its name',
      'حيوان',
      'Steller',
      { habitat: 'sea' },
    ],
    ['a mammal of the rivers', 'القندس', 'Beaver', { habitat: 'freshwater' }],
    ['another number', 'اللاما', 'Llama', { legs: 2 }],
    ['a bird with four', 'النعامة', 'Ostrich', { class: 'bird', legs: 4 }],
    ['a reptile', 'السحلية', 'Lizard', { class: 'reptile' }],
    ['a snake', 'الأفعى', 'Viper', { class: 'reptile', legs: 0 }],
    ['an amphibian', 'الضفدع', 'Frog', { class: 'amphibian' }],
    ['an octopus', 'الأخطبوط', 'Octopus', { class: 'invertebrate', legs: 8 }],
    ['a caterpillar', 'دودة القز', 'Silkworm', { class: 'insect', legs: 6 }],
    ['one with no English name', 'اللاما', undefined, {}],
  ])('search for %s', (_why, nameAr, nameEn, values) => {
    expect(settled(nameAr, nameEn, values as never)).toBe(false);
  });

  it('leaves every other value, and every other challenge, to the search', () => {
    const { draft, claims } = animal('اللاما', 'Llama', {});
    const split = splitOrdinaryLegs(draft, claims);
    expect(split.web).toEqual(claims.slice(0, 4));
    expect(split.settled).toEqual(claims.slice(4));
    expect(splitOrdinaryLegs({ mechanicPayload: {} }, claims)).toEqual({
      web: claims,
      settled: [],
    });
    expect(legsFollowFromClass({}, ['Llama'])).toBe(false);
  });

  it('never move the verdict of what was searched for', () => {
    const searched = {
      state: 'CONTRADICTED' as const,
      claims: [],
      automaticAdvance: false,
    };
    expect(withRuleSettledClaims(searched, ['legs'])).toMatchObject({
      state: 'CONTRADICTED',
      automaticAdvance: false,
      claims: [{ state: 'SUPPORTED', reason: SETTLED_BY_FIXED_RULE }],
    });
    expect(withRuleSettledClaims(searched, [])).toBe(searched);
  });
});
