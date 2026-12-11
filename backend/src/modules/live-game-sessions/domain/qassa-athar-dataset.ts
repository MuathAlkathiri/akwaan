import { QassaAtharAnimal, QassaAtharDataset } from './qassa-athar-clues';
import ANIMALS_FILE from './qassa-athar-animals.json';

/**
 * The file's own column list, to compare with the columns declared below. A
 * column the file names and this module does not (or the other way round) is a
 * mistake in one of them, and the dataset test fails on it.
 */
export const QASSA_ATHAR_ANIMALS_FILE_COLUMNS: readonly string[] =
  ANIMALS_FILE.columns;

/** Only what the game reads: a research note on an entry stays in the file. */
const toAnimal = (entry: {
  id: string;
  nameAr: string;
  scopeId: string;
  aliasesAr?: string[];
  values: Record<string, string | number>;
}): QassaAtharAnimal => ({
  id: entry.id,
  nameAr: entry.nameAr,
  ...(entry.aliasesAr?.length ? { aliasesAr: entry.aliasesAr } : {}),
  scopeId: entry.scopeId,
  values: entry.values,
});

/**
 * The «خمّن المخفي» animal list and the columns its table is drawn from.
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
 * **The animals live in one file, `qassa-athar-animals.json`, beside this
 * module** (Muath, 2026-12-11). It is the only copy: the researcher edits it,
 * the server ships it, and nothing here repeats a value from it. It sits under
 * `backend/src` because the server image carries nothing from `docs/`. The
 * source of every value is in `docs/content/scopes/animals/qassa-athar/`, and
 * for the eighteen «حيوانات البر» (`wild`) animals in
 * `docs/content/scopes/animals/wild/data/wild-game-list.json`. The `marine`
 * «البحر», `birds` «الطيور» and `desert` «البادية» rows were replaced wholesale
 * by the lists in `docs/content/scopes/animals/<scope>/data/<scope>-game-list.json`
 * (owner, 2026-12-12); the desert scorpion and the seahorse stay out of the
 * list (no weight that sets them apart) but remain picture answers.
 * Only `animals` is played; `heldBack`, `missingLength` and `namesToReview`
 * are the researcher's notes. Check an edit with `npm run check:qassa-athar`.
 *
 * Weight is the source's average, or the middle of its adult range. A sixth
 * column, body length, was tried and dropped (Muath, 2026-12-11): the source
 * gives height for birds and shoulder height for the elephant, so it mixed
 * measures and kept the best-known animals out. The values are sourced but, by the researcher's own note, not yet
 * checked by hand against a sample.
 *
 * Each animal's `scopeId` is its Scope's slug in the Animals World, and
 * `aliasesAr` holds other names a player may type for it.
 */
export const QASSA_ATHAR_DATASET: QassaAtharDataset = {
  version: 4,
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
        // Octopus, jellyfish and starfish of «البحر» (owner, 2026-12-12).
        { id: 'invertebrate', labelAr: 'لافقاريات' },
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
  animals: ANIMALS_FILE.animals.map(toAnimal),
};
