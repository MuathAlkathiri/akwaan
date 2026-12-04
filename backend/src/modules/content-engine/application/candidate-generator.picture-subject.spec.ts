import { CandidateGeneratorService } from './candidate-generator.service';
import { ResolvedAuthoringContext } from './authoring-context.service';
import { BOMB_SLUG } from '../../world-content/domain/world-content.constants';
import { mediaIntentOf } from '../domain/candidate-media-intent';

/**
 * A Scope about a game declares `pictureSubject` (realm in-game). The prompt
 * has always said so; the picture search and its vision check run later, from
 * the stored candidate, so the realm has to travel with the candidate's media
 * intent or a real-world photograph is found and attached instead (staging job
 * 6b12e5bea5c86bd1e5fef490).
 */
describe('CandidateGeneratorService — the picture realm travels with the intent', () => {
  const context = (pictureSubject?: unknown): ResolvedAuthoringContext =>
    ({
      mechanicKey: BOMB_SLUG,
      worldKey: 'video-games',
      scopeKey: 'call-of-duty',
      global: 'GLOBAL',
      mechanic: 'MECHANIC',
      world: 'WORLD',
      scope: 'SCOPE',
      knowledge: 'KNOWLEDGE',
      exemplars: '',
      historicalExemplars: '',
      exemplarDiagnostics: [],
      sources: {} as never,
      canonicalFamilies: pictureSubject ? { pictureSubject } : {},
      contextHash: 'a'.repeat(64),
      effectiveRules: {
        version: 1,
        digest: 'b'.repeat(64),
        rules: [],
        resolved: [],
        conflicts: [],
        structuredSources: [],
      },
    }) as unknown as ResolvedAuthoringContext;

  const item = {
    concept: 'A sidearm every World at War player carried.',
    imageSubject: 'M1911, Call of Duty: World at War',
    imageSubjectAr: 'إم 1911',
    imageKind: 'object',
    imageMustNotShow: ['weapon name in the HUD'],
    imageAltText: 'مسدس من داخل لعبة.',
    prompt: 'وش اسم هذا السلاح؟',
    acceptedAnswers: ['M1911', 'إم 1911'],
    factualClaims: [
      'M1911 is a starting pistol in Call of Duty: World at War.',
    ],
  };

  const run = async (pictureSubject?: unknown) => {
    const updateOne = jest.fn(() => ({
      exec: async () => ({ matchedCount: 1 }),
    }));
    const generator = new CandidateGeneratorService(
      { updateOne } as never,
      { holdsLease: async () => true } as never,
      {
        reserve: jest.fn(async () => ({ reservedMicros: 1000 })),
        settle: jest.fn(async () => ({ actualMicros: 800 })),
      } as never,
      { get: () => undefined } as never,
      {
        generateText: jest.fn(async () => ({
          text: JSON.stringify({ candidates: [item] }),
          usage: { promptTokens: 50, completionTokens: 100 },
        })),
      } as never,
    );
    await generator.generate({
      jobId: 'job-cod',
      leaseEpoch: 1,
      attempt: 1,
      context: context(pictureSubject),
      count: 1,
    });
    const [, update] = updateOne.mock.calls[0] as unknown as [
      unknown,
      { $set: { authoring: unknown } },
    ];
    return update.$set.authoring;
  };

  it('stamps the in-game realm and game onto the stored intent', async () => {
    const authoring = await run({
      realm: 'in-game',
      title: 'Call of Duty',
      example: 'Nuketown, Call of Duty: Black Ops',
    });
    expect(mediaIntentOf(authoring, 'item-image')).toMatchObject({
      subject: 'M1911, Call of Duty: World at War',
      pictureSubject: { realm: 'in-game', title: 'Call of Duty' },
    });
  });

  it('carries the kinds with no usable picture, for the screen, without their prose', async () => {
    // Staging job 6b12f977a5c86bd1e5052ac3: perks the screen must refuse.
    const authoring = await run({
      realm: 'in-game',
      title: 'Call of Duty',
      unpicturable: [
        {
          kind: 'perk',
          terms: ['perk', 'بيرك'],
          reason: 'its name is always on it.',
          instead: 'a weapon.',
        },
      ],
    });
    expect(mediaIntentOf(authoring, 'item-image')?.pictureSubject).toEqual({
      realm: 'in-game',
      title: 'Call of Duty',
      unpicturable: [{ kind: 'perk', terms: ['perk', 'بيرك'] }],
    });
  });

  it('leaves a real-photo Scope intent exactly as it was', async () => {
    const authoring = await run();
    const intent = mediaIntentOf(authoring, 'item-image');
    expect(intent?.subject).toBe('M1911, Call of Duty: World at War');
    expect(intent).not.toHaveProperty('pictureSubject');
  });
});
