import type { ConfigService } from '@nestjs/config';
import { AuthoringContextService } from './authoring-context.service';
import { estimatedSearches } from './engine-credit-check.service';
import { EngineJobAdminService } from './engine-job-admin.service';
import { GenerationPlannerService } from './generation-planner.service';
import { SONG_SOUND_FAMILIES } from '../domain/song-sound';

/** What an Admin batch is told of the Music sound families before it runs. */
const values: Record<string, string> = {
  ENGINE_MODEL_PRICING: JSON.stringify({
    'anthropic/claude-haiku-5-5': {
      inputMicrosPerMillion: 375_000,
      outputMicrosPerMillion: 1_875_000,
    },
  }),
};
const config = {
  get: (key: string) => values[key],
} as unknown as ConfigService;
const room = jest.fn(async () => ({ 'mixed-songs': 7, 'release-year': 5 }));
const estimate = jest.fn(({ model }: { model: string }) =>
  model.includes('haiku') ? 4 : 1_000,
);
const admin = new (
  EngineJobAdminService as unknown as new (
    ...args: unknown[]
  ) => Record<string, (...args: unknown[]) => unknown>
)(
  {},
  {},
  { estimate },
  new AuthoringContextService(config),
  {},
  config,
  ...Array(14).fill(undefined),
  { room },
);
const spec = (mechanicKey: string, automatic?: object, worldKey = 'music') => ({
  worldKey,
  scopeKey: 'iraqi-music',
  mechanicKey,
  automatic,
  provider: 'anthropic',
  generationModel: 'dear',
  qualityModel: 'dear',
  answerMode: 'multiple_choice',
  maxOutputTokens: 1_000,
  outputTokensPerCandidate: 800,
});

describe('the room of the Music sound families', () => {
  const left = (mechanicKey: string, automatic?: object, worldKey?: string) =>
    admin.withSongSoundRoom(
      spec(mechanicKey, automatic, worldKey),
      [],
      {},
    ) as Promise<
      Record<string, { total: number; byVariant?: Record<string, number> }>
    >;

  it('is the songs the Scope has, nothing where it has none', async () => {
    const all = await left('read-your-opponent');
    expect(all['mixed-songs']).toEqual({ total: 7 });
    expect(all['odd-singer-out']).toEqual({ total: 0 });
    expect(all['release-year']).toBeUndefined();
  });

  it('counts only the heard year: the read one is paused', async () => {
    const { 'release-year': year } = await left('closest');
    expect(year.total).toBe(5);
    expect(year.byVariant).toEqual({ 'song-year-by-ear': 5 });
  });

  it('is the same for an automatic batch, and nothing for an empty family', async () => {
    const all = await left('closest', { leaveOutFamilyKeys: [] });
    expect(all['release-year'].byVariant).toEqual({ 'song-year-by-ear': 5 });
    expect(all['phrase-count']).toEqual({ total: 0 });
  });

  it('asks no song source for an automatic batch of another World', async () => {
    room.mockClear();
    await left('closest', { leaveOutFamilyKeys: [] }, 'anime');
    expect(room).not.toHaveBeenCalled();
  });
});

describe('the price of a batch of sounds', () => {
  const price = (familyKeys: string[]) =>
    admin.estimateBatchCost(
      { mechanic: '', canonicalFamilies: { families: [] }, sources: [] },
      { ...spec('read-your-opponent'), targetCount: familyKeys.length },
      {
        ...new GenerationPlannerService().plan({
          worldKey: 'music',
          scopeKey: 'iraqi-music',
          mechanicKey: 'read-your-opponent',
          count: familyKeys.length,
        }),
        slots: familyKeys.map((familyKey, slotIndex) => ({
          slotIndex,
          familyKey,
          evidenceType: 'audio',
          mode: 'known',
          difficulty: 'medium',
        })),
      },
    ) as { generationEstimatedMicros: number; judgeCallsExpected: number };

  it('is one cheap call, and nothing where no taste is needed', () => {
    expect(price(['mixed-songs', 'odd-singer-out'])).toMatchObject({
      generationEstimatedMicros: 4,
      judgeCallsExpected: 0,
    });
    expect(price(['oldest-by-ear', 'oldest-by-ear'])).toMatchObject({
      generationEstimatedMicros: 0,
      judgeCallsExpected: 0,
    });
  });

  it('holds no paid search', () => {
    for (const [familyKey, { mechanicKey }] of Object.entries(
      SONG_SOUND_FAMILIES,
    ))
      expect(
        estimatedSearches({
          mechanicKey,
          scopeKey: 'iraqi-music',
          slots: [{ familyKey, evidenceType: 'audio' }],
        } as never),
      ).toBe(0);
  });
});
