import { ClosestColourPaint } from '../../src/modules/world-content/domain/world-content.types';
import {
  ChallengeAnswerMode,
  ContentItemStatus,
  ContentMediaType,
  WorldChallengeSlotKey,
  WorldContentStatus,
} from '../../src/modules/world-content/domain/world-content.constants';
import { productionMechanicFixture } from './production-mechanic.fixture';

type Send = (
  method: 'post' | 'patch',
  path: string,
  body: Record<string, unknown>,
) => Promise<{ id: string }>;

export const MINI_SCOPE_NAMES = [
  'دوري روشن',
  'كأس العالم',
  'أندية أوروبا',
  'أساطير الكرة',
  'الكرة السعودية',
];

/**
 * A World's own challenge and its questions in one Scope. `n()` is a fresh
 * number, `image()` a servable picture.
 */
interface OwnChallenge {
  mechanic: string;
  name: string;
  /** Puzzles are only playable in the World's real Scopes. */
  scopeSlugs?: readonly string[];
  items: (tools: {
    n: () => number;
    image: () => Record<string, unknown>;
    /** Which of the five Scopes, from 0. */
    scope: number;
  }) => Record<string, unknown>[];
}

const FOUR = ['الهلال', 'النصر', 'الاتحاد', 'الأهلي'].map((label, index) => ({
  id: `option-${index}`,
  label: { ar: label },
}));

/** Four animals a Scope: name, id, class, diet, home, weight in kg, legs. */
const ANIMALS: [string, string, string, string, string, number, number][] = [
  ['الأسد', 'lion', 'mammal', 'carnivore', 'savanna', 190, 4],
  ['الحصان', 'horse', 'mammal', 'herbivore', 'mountains', 500, 4],
  ['النسر', 'eagle', 'bird', 'carnivore', 'mountains', 5, 2],
  ['الجمل', 'camel', 'mammal', 'herbivore', 'desert', 450, 4],
  ['الزرافة', 'giraffe', 'mammal', 'herbivore', 'savanna', 800, 4],
  ['البطريق', 'penguin', 'bird', 'carnivore', 'polar', 23, 2],
  ['التمساح', 'crocodile', 'reptile', 'carnivore', 'freshwater', 400, 4],
  ['الدب القطبي', 'polar-bear', 'mammal', 'carnivore', 'polar', 350, 4],
  ['وحيد القرن', 'rhino', 'mammal', 'herbivore', 'savanna', 2300, 4],
  ['الدلفين', 'dolphin', 'mammal', 'carnivore', 'sea', 150, 0],
  ['العقرب', 'scorpion', 'arachnid', 'carnivore', 'desert', 0.03, 8],
  ['النحلة', 'bee', 'insect', 'herbivore', 'forest', 0.0001, 6],
  ['الفيل', 'elephant', 'mammal', 'herbivore', 'savanna', 5000, 4],
  ['الضفدع', 'frog', 'amphibian', 'carnivore', 'freshwater', 0.3, 4],
  ['الأخطبوط', 'octopus', 'invertebrate', 'carnivore', 'sea', 10, 8],
  ['الذئب', 'wolf', 'mammal', 'carnivore', 'forest', 40, 4],
  ['القرش الأبيض', 'white-shark', 'fish', 'carnivore', 'sea', 1000, 0],
  ['النعامة', 'ostrich', 'bird', 'omnivore', 'savanna', 110, 2],
  ['السلحفاة', 'tortoise', 'reptile', 'herbivore', 'desert', 60, 4],
  ['الدب البني', 'brown-bear', 'mammal', 'omnivore', 'forest', 250, 4],
];

export const MINI_OWN_CHALLENGES: Record<string, OwnChallenge> = {
  games: {
    mechanic: 'marhala',
    name: 'عالم الألعاب',
    items: ({ n, image }) =>
      ['easy', 'medium', 'hard'].flatMap((difficulty) =>
        [0, 1, 2, 3].map((copy) => {
          const id = n();
          return {
            prompt: { ar: `مين بطل اللعبة ${id}؟` },
            // One sound a level: phones must never be asked it.
            ...(copy === 1 ? { media: image() } : {}),
            ...(copy === 3
              ? {
                  media: {
                    type: ContentMediaType.AUDIO,
                    assets: [{ url: '/uploads/mini/0.mp3', altText: 'مقطع' }],
                  },
                }
              : {}),
            answerPayload: {
              mode: ChallengeAnswerMode.MULTIPLE_CHOICE,
              options: FOUR,
              correctOptionId: `option-${id % 4}`,
            },
            mechanicPayload: { marhalaDifficulty: difficulty },
          };
        }),
      ),
  },
  animals: {
    mechanic: 'qassa-athar',
    name: 'عالم الحيوانات',
    items: ({ scope }) =>
      ANIMALS.slice(scope * 4, scope * 4 + 4).map(
        ([name, animalId, kind, diet, habitat, weightKg, legs]) => ({
          prompt: { ar: name },
          answerPayload: {
            mode: ChallengeAnswerMode.MATCH,
            acceptedAnswers: [name],
          },
          mechanicPayload: {
            variant: 'qassa-athar-animal',
            animalId,
            values: { class: kind, diet, habitat, weightKg, legs },
          },
        }),
      ),
  },
  movies: {
    mechanic: 'laqatha',
    name: 'عالم الأفلام',
    items: ({ n, image }) =>
      // The last one has a sound clue: phones must never be asked it.
      [false, true].map((sound) => {
        const id = n();
        return {
          prompt: { ar: 'خمّن الفيلم' },
          answerPayload: {
            mode: ChallengeAnswerMode.MATCH,
            acceptedAnswers: [`فيلم${id}`],
          },
          mechanicPayload: {
            variant: 'laqatha',
            clues: [5, 4, 3, 2, 1].map((value, index) => ({
              order: index + 1,
              value,
              ...(index === 3 && !sound
                ? { media: image() }
                : index === 3
                  ? {
                      media: {
                        type: ContentMediaType.AUDIO,
                        assets: [
                          { url: '/uploads/mini/0.mp3', altText: 'مقطع' },
                        ],
                      },
                    }
                  : { text: { ar: `مشهد رقم ${index + 1} من القصة ${id}` } }),
            })),
          },
        };
      }),
  },
  music: {
    mechanic: 'first-note',
    name: 'عالم الأغاني',
    items: ({ n }) => {
      const id = n();
      return [
        {
          prompt: { ar: 'خمّن الأغنية من أول نغمة' },
          media: {
            type: ContentMediaType.AUDIO,
            assets: [{ url: `/uploads/mini/song-${id}.mp3`, altText: 'مقطع' }],
          },
          answerPayload: {
            mode: ChallengeAnswerMode.MATCH,
            acceptedAnswers: [`أغنية${id}`],
          },
          mechanicPayload: {
            variant: 'first-note',
            clueLabel: { ar: 'الفنان' },
            contextualClue: { ar: `فنان من جدة ${id}` },
          },
        },
      ];
    },
  },
  anime: {
    mechanic: 'combo',
    name: 'عالم الأنمي',
    items: ({ n, image }) =>
      [1, 2, 3, 4].flatMap((stage) =>
        [0, 1].map((copy) => {
          const id = n();
          return {
            prompt: { ar: `وش اسم الشخصية ${id}؟` },
            ...(copy ? { media: image() } : {}),
            answerPayload: {
              mode: ChallengeAnswerMode.MATCH,
              acceptedAnswers: [`جواب${id}`],
            },
            mechanicPayload: { comboStage: stage },
          };
        }),
      ),
  },
  food: {
    mechanic: 'la-tahriqha',
    name: 'عالم الأكل',
    items: ({ n }) =>
      [0, 1].map(() => {
        const id = n();
        return {
          prompt: { ar: `وش مكونات هذا الطبق؟ ${id}` },
          answerPayload: { mode: ChallengeAnswerMode.LA_TAHRIQHA },
          mechanicPayload: {
            variant: 'la-tahriqha',
            dishName: { ar: `كبسة ${id}` },
            ingredients: [
              'أرز',
              'دجاج',
              'بصل',
              'طماطم',
              'بهار',
              'معكرونة',
              'جبن',
              'زيتون',
            ].map((label, index) => ({
              localId: `ingredient-${index + 1}`,
              label: { ar: label },
              correct: index < 5,
            })),
          },
        };
      }),
  },
  puzzles: {
    mechanic: 'moving-xo',
    name: 'عالم الألغاز',
    scopeSlugs: [
      'observation-illusions',
      'wordplay-letters',
      'numbers-estimation',
      'assembly-rotation',
      'paths-motion',
    ],
    items: ({ n, image }) => [
      ...Array.from({ length: 8 }, (_, copy) => {
        const id = n();
        return copy % 2
          ? {
              prompt: { ar: `وش الكلمة ${id}؟` },
              media: image(),
              answerPayload: {
                mode: ChallengeAnswerMode.MATCH,
                // A typed puzzle answer holds no digits.
                acceptedAnswers: ['مثلث'],
              },
            }
          : {
              prompt: { ar: `أي واحد المختلف ${id}؟` },
              media: image(),
              answerPayload: {
                mode: ChallengeAnswerMode.MULTIPLE_CHOICE,
                options: FOUR,
                correctOptionId: `option-${id % 4}`,
              },
            };
      }),
      {
        prompt: { ar: `وش هذا الصوت ${n()}؟` },
        media: {
          type: ContentMediaType.AUDIO,
          assets: [{ url: '/uploads/mini/0.mp3', altText: 'مقطع' }],
        },
        answerPayload: {
          mode: ChallengeAnswerMode.MATCH,
          acceptedAnswers: ['صوت'],
        },
      },
    ],
  },
};

/**
 * The football World of «أكوان مصغّر»: القنبلة, مين أقرب, أفضل 5 and اقرأ خصمك
 * with pictures, colours and plain text, and one sound question per Scope that
 * a phones Match must never draw. `picture(n)` names a servable image.
 */
export async function seedMiniMatchWorld(
  send: Send,
  picture: (index: number) => string = (index) => `/uploads/mini/${index}.webp`,
  // The real football World's slug, on staging and on production.
  slug = 'test',
  paint?: (url: string) => ClosestColourPaint,
  /** Another World: its own challenge takes the place of أفضل 5. */
  own?: OwnChallenge,
  /** Challenge types already made by another World: a slug is made once. */
  types: Record<string, string> = {},
): Promise<{ worldId: string; scopeIds: string[] }> {
  const board = [
    'bomb',
    'closest',
    own?.mechanic ?? 'top-5',
    'read-your-opponent',
  ];
  for (const mechanic of board) {
    types[mechanic] ??= (
      await send('post', '/admin/challenge-types', {
        ...productionMechanicFixture(mechanic),
        status: WorldContentStatus.ACTIVE,
      })
    ).id;
  }
  const world = await send('post', '/admin/worlds', {
    name: own?.name ?? 'عالم كرة القدم',
    slug,
  });
  for (const [index, mechanic] of board.entries()) {
    await send('post', `/admin/worlds/${world.id}/challenge-configurations`, {
      challengeTypeId: types[mechanic],
      slotKey: Object.values(WorldChallengeSlotKey)[index],
      isEnabled: true,
      sortOrder: index,
    });
  }

  let serial = 0;
  const image = () => {
    const url = picture(serial);
    return {
      type: ContentMediaType.IMAGE,
      assets: [{ url, altText: `ملعب ${serial}` }],
    };
  };
  const scopeIds: string[] = [];
  for (const [scopeIndex, name] of MINI_SCOPE_NAMES.entries()) {
    const scope = await send('post', `/admin/worlds/${world.id}/scopes`, {
      name,
      slug: own?.scopeSlugs?.[scopeIndex] ?? `${slug}-${scopeIndex}`,
      status: WorldContentStatus.ACTIVE,
    });
    scopeIds.push(scope.id);
    const item = (mechanic: string, body: Record<string, unknown>) => {
      serial += 1;
      return send('post', '/admin/content-items', {
        scopeId: scope.id,
        compatibleChallengeTypeIds: [types[mechanic]],
        status: ContentItemStatus.READY,
        ...body,
      });
    };

    for (let copy = 0; copy < 6; copy += 1) {
      await item('bomb', {
        prompt: { ar: `وش رقم اللاعب ${serial}؟` },
        ...(copy === 0 ? {} : { media: image() }),
        answerPayload: {
          mode: ChallengeAnswerMode.MATCH,
          acceptedAnswers: [`جواب${serial}`],
        },
      });
    }
    await item('bomb', {
      prompt: { ar: `صوت مين هذا ${serial}؟` },
      media: {
        type: ContentMediaType.AUDIO,
        assets: [{ url: `/uploads/mini/${serial}.mp3`, altText: 'مقطع' }],
      },
      answerPayload: {
        mode: ChallengeAnswerMode.MATCH,
        acceptedAnswers: [`صوت${serial}`],
      },
    });
    await item('closest', {
      prompt: { ar: `كم هدف سجل اللاعب ${serial}؟` },
      answerPayload: { mode: ChallengeAnswerMode.CLOSEST, correctValue: 42 },
      mechanicPayload: {
        closestSlider: { mode: 'numeric-range', min: 0, max: 100, step: 1 },
      },
    });
    await item('closest', {
      prompt: { ar: `كم يسع هذا الملعب ${serial}؟` },
      media: image(),
      answerPayload: { mode: ChallengeAnswerMode.CLOSEST, correctValue: 61 },
      mechanicPayload: {
        closestSlider: { mode: 'numeric-range', min: 0, max: 100, step: 1 },
      },
    });
    const kit = image();
    await item('closest', {
      prompt: { ar: `تذكر لون القميص ${serial}` },
      media: kit,
      answerPayload: { mode: ChallengeAnswerMode.CLOSEST, correctValue: 210 },
      mechanicPayload: {
        closestSlider: {
          mode: 'colour-hue',
          min: 0,
          max: 360,
          ...(paint ? { paint: paint(kit.assets[0].url) } : {}),
        },
      },
    });
    if (own) {
      const n = () => (serial += 1);
      for (const body of own.items({ n, image, scope: scopeIndex })) {
        await item(own.mechanic, body);
      }
    }
    for (let copy = 0; copy < (own ? 0 : 2); copy += 1) {
      await item('top-5', {
        prompt: { ar: `أكثر خمسة هدافين ${serial}` },
        answerPayload: { mode: ChallengeAnswerMode.TOP_5 },
        mechanicPayload: {
          variant: 'keep-or-give',
          title: `أكثر خمسة هدافين ${serial}`,
          instruction: 'احتفظ بها أو دسّها للخصم',
          rankingBasis: 'إجمالي الأهداف',
          sourceLabel: 'أرشيف البطولة',
          sourceUrl: 'https://example.invalid/top-scorers',
          asOfDate: '2026-01-01',
          entries: Array.from({ length: 10 }, (_, index) => ({
            id: `entry-${index + 1}`,
            label: `لاعب ${index + 1}`,
            rank: index < 5 ? index + 1 : null,
          })),
        },
      });
    }
    for (let copy = 0; copy < 3; copy += 1) {
      await item('read-your-opponent', {
        prompt: { ar: `مين فاز بالبطولة ${serial}؟` },
        ...(copy ? { media: image() } : {}),
        answerPayload: {
          mode: ChallengeAnswerMode.MULTIPLE_CHOICE,
          options: FOUR,
          correctOptionId: `option-${serial % 4}`,
        },
      });
    }
  }
  await send('patch', `/admin/worlds/${world.id}`, {
    status: WorldContentStatus.ACTIVE,
  });
  return { worldId: world.id, scopeIds };
}
