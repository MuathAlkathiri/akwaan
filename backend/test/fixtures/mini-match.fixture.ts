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
): Promise<{ worldId: string; scopeIds: string[] }> {
  const types: Record<string, string> = {};
  for (const mechanic of [
    'bomb',
    'closest',
    'top-5',
    'read-your-opponent',
  ] as const) {
    types[mechanic] = (
      await send('post', '/admin/challenge-types', {
        ...productionMechanicFixture(mechanic),
        status: WorldContentStatus.ACTIVE,
      })
    ).id;
  }
  const world = await send('post', '/admin/worlds', {
    name: 'عالم كرة القدم',
    slug,
  });
  for (const [index, mechanic] of Object.keys(types).entries()) {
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
      slug: `${slug}-${scopeIndex}`,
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
    for (let copy = 0; copy < 2; copy += 1) {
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
          options: ['الهلال', 'النصر', 'الاتحاد', 'الأهلي'].map(
            (label, index) => ({ id: `option-${index}`, label: { ar: label } }),
          ),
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
