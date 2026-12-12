import { QassaAtharDataset } from './qassa-athar-clues';
import {
  QASSA_ATHAR_COLUMNS,
  QASSA_ATHAR_COLUMNS_VERSION,
} from './qassa-athar-columns';
import {
  QASSA_ATHAR_PAYLOAD_VARIANT,
  QassaAtharContentRecord,
} from './qassa-athar-content';

/**
 * A test list, not content. The live list is published Content Items (D-138);
 * specs use these eleven animals, written in the real columns, so a rule is
 * tested against the table players actually see.
 */
const ANIMALS: Array<{
  id: string;
  nameAr: string;
  scopeId: string;
  aliasesAr?: string[];
  values: Record<string, string | number>;
}> = [
  {
    id: 'lion',
    nameAr: 'الأسد',
    scopeId: 'wild',
    values: {
      class: 'mammal',
      diet: 'carnivore',
      habitat: 'savanna',
      weightKg: 199,
      legs: 4,
    },
  },
  {
    id: 'tiger',
    nameAr: 'النمر',
    scopeId: 'wild',
    aliasesAr: ['التايغر'],
    values: {
      class: 'mammal',
      diet: 'carnivore',
      habitat: 'forest',
      weightKg: 257,
      legs: 4,
    },
  },
  {
    id: 'gray-wolf',
    nameAr: 'الذئب',
    scopeId: 'wild',
    values: {
      class: 'mammal',
      diet: 'carnivore',
      habitat: 'forest',
      weightKg: 40,
      legs: 4,
    },
  },
  {
    id: 'brown-bear',
    nameAr: 'الدب',
    scopeId: 'wild',
    values: {
      class: 'mammal',
      diet: 'omnivore',
      habitat: 'forest',
      weightKg: 340,
      legs: 4,
    },
  },
  {
    id: 'red-fox',
    nameAr: 'الثعلب',
    scopeId: 'wild',
    values: {
      class: 'mammal',
      diet: 'omnivore',
      habitat: 'forest',
      weightKg: 8.5,
      legs: 4,
    },
  },
  {
    id: 'spotted-hyena',
    nameAr: 'الضبع',
    scopeId: 'wild',
    values: {
      class: 'mammal',
      diet: 'carnivore',
      habitat: 'savanna',
      weightKg: 63,
      legs: 4,
    },
  },
  {
    id: 'giraffe',
    nameAr: 'الزرافة',
    scopeId: 'wild',
    values: {
      class: 'mammal',
      diet: 'herbivore',
      habitat: 'savanna',
      weightKg: 1555,
      legs: 4,
    },
  },
  {
    id: 'plains-zebra',
    nameAr: 'الحمار الوحشي',
    scopeId: 'wild',
    aliasesAr: ['الزيبرا'],
    values: {
      class: 'mammal',
      diet: 'herbivore',
      habitat: 'savanna',
      weightKg: 280,
      legs: 4,
    },
  },
  {
    id: 'cheetah',
    nameAr: 'الفهد',
    scopeId: 'wild',
    aliasesAr: ['الشيتا'],
    values: {
      class: 'mammal',
      diet: 'carnivore',
      habitat: 'savanna',
      weightKg: 47,
      legs: 4,
    },
  },
  {
    id: 'hippopotamus',
    nameAr: 'فرس النهر',
    scopeId: 'marine',
    values: {
      class: 'mammal',
      diet: 'herbivore',
      habitat: 'freshwater',
      weightKg: 2900,
      legs: 4,
    },
  },
  {
    id: 'ostrich',
    nameAr: 'النعامة',
    scopeId: 'birds',
    values: {
      class: 'bird',
      diet: 'omnivore',
      habitat: 'savanna',
      weightKg: 104,
      legs: 2,
    },
  },
];

export const QASSA_ATHAR_FIXTURE_DATASET: QassaAtharDataset = {
  version: QASSA_ATHAR_COLUMNS_VERSION,
  columns: QASSA_ATHAR_COLUMNS.map((column) => ({ ...column })),
  animals: ANIMALS.map((animal) => ({
    ...animal,
    ...(animal.aliasesAr ? { aliasesAr: [...animal.aliasesAr] } : {}),
    values: { ...animal.values },
  })),
};

/** The same animals as published items would arrive from the database. */
export function qassaAtharFixtureRecords(): QassaAtharContentRecord[] {
  return ANIMALS.map((animal) => ({
    contentItemId: `item-${animal.id}`,
    nameAr: animal.nameAr,
    acceptedAnswers: [animal.nameAr, ...(animal.aliasesAr ?? [])],
    scopeSlug: animal.scopeId,
    mechanicPayload: {
      variant: QASSA_ATHAR_PAYLOAD_VARIANT,
      animalId: animal.id,
      values: { ...animal.values },
    },
  }));
}
