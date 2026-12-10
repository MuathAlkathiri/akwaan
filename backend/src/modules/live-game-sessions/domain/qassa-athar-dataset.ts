import { QassaAtharDataset } from './qassa-athar-clues';

/**
 * The «قصّ الأثر» animal list and the vocabularies it is written in.
 *
 * The vocabularies are owner-approved (Muath, 2026-12-11): three diets, a
 * fixed list of habitats, and four size bands cut at 10, 100 and 1000 kg of
 * typical adult mass.
 *
 * **The animal list is empty on purpose.** Which animals are in is a content
 * decision the owner has not made yet, and every value needs a source. Until
 * an approved list lands here the dataset does not validate, and the launcher
 * refuses to start the challenge rather than play an unreviewed list. An
 * animal only belongs here if it has one clear value in every column.
 */
export const QASSA_ATHAR_DATASET: QassaAtharDataset = {
  version: 1,
  classes: [
    { id: 'mammal', labelAr: 'ثدييات' },
    { id: 'bird', labelAr: 'طيور' },
    { id: 'reptile', labelAr: 'زواحف' },
    { id: 'amphibian', labelAr: 'برمائيات' },
    { id: 'fish', labelAr: 'أسماك' },
    { id: 'insect', labelAr: 'حشرات' },
    { id: 'arachnid', labelAr: 'عنكبوتيات' },
  ],
  diets: [
    { id: 'carnivore', labelAr: 'لاحم' },
    { id: 'herbivore', labelAr: 'عاشب' },
    { id: 'omnivore', labelAr: 'قارت' },
  ],
  habitats: [
    { id: 'savanna', labelAr: 'سافانا' },
    { id: 'desert', labelAr: 'صحراء' },
    { id: 'forest', labelAr: 'غابة' },
    { id: 'mountains', labelAr: 'جبال' },
    { id: 'polar', labelAr: 'قطبي' },
    { id: 'sea', labelAr: 'بحر' },
    { id: 'freshwater', labelAr: 'مياه عذبة' },
  ],
  // Smallest first. Typical adult mass: under 10 kg, 10–100, 100–1000, over.
  sizeBands: [
    { id: 'small', labelAr: 'صغير' },
    { id: 'medium', labelAr: 'متوسط' },
    { id: 'large', labelAr: 'كبير' },
    { id: 'huge', labelAr: 'ضخم' },
  ],
  animals: [],
};
