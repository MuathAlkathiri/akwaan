import { QassaAtharDataset } from './qassa-athar-clues';

/**
 * The «قصّ الأثر» animal list and the columns its table is drawn from.
 *
 * The columns are data (Amendment 1, Muath, 2026-12-11): the server, the
 * shared screen and the phones all read them from here, so adding or removing
 * one is an edit to this file and a new `version` — no other code changes. The
 * set is the same in every round and every Scope, because the guess list is
 * the whole World.
 *
 * The class, diet and habitat vocabularies are the owner-approved ones. Weight
 * is one pinned number per animal — a typical adult, from one named source,
 * rounded — and matches only when exactly equal.
 *
 * **The animal list is empty on purpose.** The first list (27 animals, owner,
 * 2026-12-11) was written in size bands with no weight and no Scope, and held
 * three pairs the table could not tell apart; the amendment retires all three.
 * Animals come back only with a sourced weight and exactly one Scope each.
 * Until then the list does not validate and the launcher refuses to start the
 * challenge. Each animal's `scopeId` is its Scope's slug in the Animals World.
 */
export const QASSA_ATHAR_DATASET: QassaAtharDataset = {
  version: 2,
  columns: [
    {
      key: 'class',
      labelAr: 'الفئة',
      kind: 'categorical',
      vocabulary: [
        { id: 'mammal', labelAr: 'ثدييات' },
        { id: 'bird', labelAr: 'طيور' },
        { id: 'reptile', labelAr: 'زواحف' },
        { id: 'amphibian', labelAr: 'برمائيات' },
        { id: 'fish', labelAr: 'أسماك' },
        { id: 'insect', labelAr: 'حشرات' },
        { id: 'arachnid', labelAr: 'عنكبوتيات' },
      ],
    },
    {
      key: 'diet',
      labelAr: 'الأكل',
      kind: 'categorical',
      vocabulary: [
        { id: 'carnivore', labelAr: 'لاحم' },
        { id: 'herbivore', labelAr: 'عاشب' },
        { id: 'omnivore', labelAr: 'قارت' },
      ],
    },
    {
      key: 'habitat',
      labelAr: 'البيئة',
      kind: 'categorical',
      vocabulary: [
        { id: 'savanna', labelAr: 'سافانا' },
        { id: 'desert', labelAr: 'صحراء' },
        { id: 'forest', labelAr: 'غابة' },
        { id: 'mountains', labelAr: 'جبال' },
        { id: 'polar', labelAr: 'قطبي' },
        { id: 'sea', labelAr: 'بحر' },
        { id: 'freshwater', labelAr: 'مياه عذبة' },
      ],
    },
    { key: 'weightKg', labelAr: 'الوزن', kind: 'numeric', unit: 'kg' },
    { key: 'legs', labelAr: 'الأرجل', kind: 'numeric', unit: 'count' },
  ],
  animals: [],
};
