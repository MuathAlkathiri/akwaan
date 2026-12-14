import { QassaAtharColumnDef } from './qassa-athar-clues';

/**
 * The «خمّن المخفي» table: the columns every animal is described by.
 *
 * The animals themselves are content (D-138, Muath, 2026-12-12): one published
 * Content Item per animal in its Scope, authored by the Content Engine and
 * approved in review. Adding an animal is a content change, never a release.
 *
 * The columns are the mechanic's contract, so they live here, beside the code
 * that reads them: the payload validator, the launcher's snapshot and the
 * phone all agree on them. Changing a column is a release and a new
 * `QASSA_ATHAR_COLUMNS_VERSION`; existing items that no longer fit are refused
 * by the payload validator until they are re-authored.
 *
 * The class, diet and habitat vocabularies are the owner-approved ones (D-136).
 * Weight is one pinned number per animal — a typical adult, from one named
 * source, rounded — and matches only when exactly equal.
 */
export const QASSA_ATHAR_COLUMNS_VERSION = 5;

export const QASSA_ATHAR_COLUMNS: readonly QassaAtharColumnDef[] = [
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
      { id: 'arachnid', labelAr: 'عناكب وعقارب' },
      // Octopus, jellyfish and starfish of «البحر» (owner, 2026-12-12).
      { id: 'invertebrate', labelAr: 'بدون عظم' },
    ],
  },
  {
    key: 'diet',
    labelAr: 'الأكل',
    kind: 'categorical',
    vocabulary: [
      { id: 'carnivore', labelAr: 'ياكل لحم' },
      { id: 'herbivore', labelAr: 'ياكل نبات' },
      { id: 'omnivore', labelAr: 'ياكل لحم ونبات' },
    ],
  },
  {
    key: 'habitat',
    labelAr: 'البيئة',
    kind: 'categorical',
    vocabulary: [
      { id: 'savanna', labelAr: 'سهول أفريقيا' },
      { id: 'desert', labelAr: 'صحراء' },
      { id: 'forest', labelAr: 'غابة' },
      { id: 'mountains', labelAr: 'جبال' },
      { id: 'polar', labelAr: 'مناطق ثلجية' },
      { id: 'sea', labelAr: 'بحر' },
      { id: 'freshwater', labelAr: 'أنهار وبحيرات' },
    ],
  },
  { key: 'weightKg', labelAr: 'الوزن', kind: 'numeric', unit: 'kg' },
  { key: 'legs', labelAr: 'الأرجل', kind: 'numeric', unit: 'count' },
];
