import { ConfigService } from '@nestjs/config';
import {
  FcCardLayersService,
  FC_CARD_LAYER_DIRECTORY,
  fcCardLayerUrls,
} from './fc-card-layers.service';
import type { FcCardRecord } from '../domain/fc-card.policy';

const card: FcCardRecord = {
  cardId: 'fc27:120722',
  edition: 'fc27',
  rarity: 'gold-rare',
  frameFile: 'fc27/items/1_3.png',
  playerId: '151226691',
  nationId: '18',
  leagueId: '53',
  clubId: '243',
  name: 'Mbappe',
  rating: 92,
  position: 'ST',
  altPositions: ['LW'],
  stats: { pac: 97, sho: 92, pas: 81, dri: 93, def: 30, phy: 77 },
  playStyles: [{ key: 'quickstep', plus: true }],
  skillMoves: 5,
  weakFoot: 4,
  foot: 'R',
  source: 'https://www.futwiz.com/fc27/player/x/120722',
  readAt: '2026-12-03',
};
const enabled = {
  get: (key: string) =>
    ['CONTENT_ENGINE_ENABLED', 'ENGINE_MEDIA_ENRICHMENT_ENABLED'].includes(key)
      ? 'true'
      : undefined,
} as ConfigService;

describe('FC card layers', () => {
  it('uses raw full-size asset URLs and one content-addressed directory', async () => {
    const ingestRemote = jest.fn().mockResolvedValue({
      status: 'resolved',
      asset: { url: '/stored', sha256: 'a'.repeat(64) },
      storage: { objectKey: 'x', reusedLocalFile: true },
    });
    const service = new FcCardLayersService(enabled, { ingestRemote } as never);
    const urls = fcCardLayerUrls(card);
    expect(urls[0].url).toBe(
      'https://cdn.futwiz.com/assets/img/fc27/items/1_3.png',
    );
    expect(urls.at(-1)?.url).toBe(
      'https://cdn.futwiz.com/assets/img/fc25/playstyles/quickstep-plus.png',
    );
    expect((await service.cacheCard(card)).status).toBe('resolved');
    expect(ingestRemote).toHaveBeenCalledWith(
      expect.objectContaining({ storageDirectory: FC_CARD_LAYER_DIRECTORY }),
    );
    await service.cacheCard(card);
    expect(ingestRemote).toHaveBeenCalledTimes(urls.length);
  });

  it('blocks the card on a missing face with the failed layer named', async () => {
    const ingestRemote = jest
      .fn()
      .mockImplementation(async ({ url }: { url: string }) =>
        url.includes('/faces/')
          ? { status: 'failed', failureReason: 'IMAGE_HTTP_404' }
          : {
              status: 'resolved',
              asset: { url: '/stored', sha256: 'a'.repeat(64) },
              storage: { objectKey: 'x', reusedLocalFile: false },
            },
      );
    const service = new FcCardLayersService(enabled, { ingestRemote } as never);
    expect(await service.cacheCard(card)).toEqual({
      status: 'blocked',
      layer: 'face',
      reason: 'IMAGE_HTTP_404',
    });
  });

  it('stops before fetching when enrichment is disabled', async () => {
    const ingestRemote = jest.fn();
    const service = new FcCardLayersService(
      { get: () => undefined } as unknown as ConfigService,
      { ingestRemote } as never,
    );
    await expect(service.cacheCard(card)).rejects.toThrow(
      'FC_CARD_MEDIA_ENRICHMENT_DISABLED',
    );
    expect(ingestRemote).not.toHaveBeenCalled();
  });
});
