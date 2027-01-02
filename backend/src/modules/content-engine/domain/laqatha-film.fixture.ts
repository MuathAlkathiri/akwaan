import type { LaqathaFilmRecord } from './laqatha-films';

const scene = (level: number, fact: string) => ({
  level,
  fact,
  source: 'https://en.wikipedia.org/wiki/Toy_Story',
  quote: `${fact} (the page's words)`,
});

/** The owner's first approved example, as a list would hold it. */
export const TOY_STORY: LaqathaFilmRecord = {
  key: 'toy-story',
  titleEn: 'Toy Story',
  titleAr: 'حكاية لعبة',
  article: 'https://en.wikipedia.org/wiki/Toy_Story',
  accepted: ['Toy Story', 'حكاية لعبة', 'توي ستوري'],
  series: { names: ['Toy Story', 'توي ستوري', 'حكاية لعبة'], part: 1 },
  giveaways: [],
  people: ['Tom Hanks', 'توم هانكس'],
  scenes: [
    scene(1, 'A birthday party frightens all of them.'),
    scene(2, 'Little soldiers spy on the presents.'),
    scene(3, 'The boy next door wrecks everything he owns.'),
    scene(4, 'One of them is sure he is a space ranger.'),
    scene(5, 'Toys move when Andy leaves the room.'),
    scene(1, 'They are left behind at a petrol station.'),
  ],
};

export const TOY_STORY_CLUES = [
  'عيد ميلاد يخوّفهم كلهم',
  'جنود صغار يتجسسون على الهدايا',
  'جارهم ولد يخرّب كل شي عنده',
  'واحد فيهم مقتنع إنه رائد فضاء',
  'ألعاب تتحرك إذا طلع Andy من الغرفة',
];

export const TOY_STORY_3: LaqathaFilmRecord = {
  ...TOY_STORY,
  key: 'toy-story-3',
  titleEn: 'Toy Story 3',
  titleAr: 'حكاية لعبة 3',
  accepted: ['Toy Story 3'],
  series: { ...TOY_STORY.series!, part: 3 },
};
