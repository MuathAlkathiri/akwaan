import {
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { createHash } from 'crypto';
import { ConfigService } from '@nestjs/config';
import type { Browser } from 'playwright';
import { fcCardLayerUrls } from '../modules/content-engine/application/fc-card-layers.service';
import {
  fetchFcCardLayers,
  assertLayerTaskEnabled,
  parseLayerArgs,
  planFcCardLayers,
  readFcCardDataset,
} from './fetch-fc-card-layers';

const cards = readFcCardDataset();
const fixture = [cards[0]];
const bytes = Buffer.from('layer bytes');
const sha256 = createHash('sha256').update(bytes).digest('hex');

describe('FC card browser layer task', () => {
  it('plans exactly 215 distinct raw image URLs for the 95 reviewed cards', () => {
    expect(cards).toHaveLength(95);
    const plan = planFcCardLayers(cards);
    expect(plan).toHaveLength(215);
    expect(
      plan.every((entry) =>
        entry.url.startsWith('https://cdn.futwiz.com/assets/img/'),
      ),
    ).toBe(true);
    expect(plan.some((entry) => entry.url.includes('cdn-cgi'))).toBe(false);
    for (const card of cards) {
      for (const style of card.playStyles) {
        expect(
          fcCardLayerUrls(card).some((entry) =>
            entry.url.endsWith(
              `/fc25/playstyles/${style.key}${style.plus ? '-plus' : ''}.png`,
            ),
          ),
        ).toBe(true);
      }
    }
  });

  it('defaults to a true dry run with no fetching', () => {
    expect(parseLayerArgs([])).toEqual({ dryRun: true, limit: undefined });
    expect(parseLayerArgs(['--apply', '--dry-run'])).toMatchObject({
      dryRun: true,
    });
    expect(parseLayerArgs(['--apply', '--limit=3'])).toEqual({
      dryRun: false,
      limit: 3,
    });
  });

  it('stops immediately when media enrichment is disabled', () => {
    expect(() =>
      assertLayerTaskEnabled({
        get: () => undefined,
      } as unknown as ConfigService),
    ).toThrow('FC_CARD_MEDIA_ENRICHMENT_DISABLED');
  });

  it('reuses a verified local layer without opening a browser', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'fc-layer-'));
    try {
      const manifestPath = join(directory, 'manifest.json');
      const url = fcCardLayerUrls(fixture[0])[0].url;
      writeFileSync(
        manifestPath,
        JSON.stringify({
          [url]: {
            url: '/uploads/previous.png',
            sha256,
            objectKey: 'previous.png',
            reusedLocalFile: false,
          },
        }),
      );
      const launchBrowser = jest.fn();
      const result = await fetchFcCardLayers({
        cards: fixture,
        limit: 1,
        manifestPath,
        storage: {
          readByUrl: jest
            .fn()
            .mockResolvedValue({ bytes, mimetype: 'image/png' }),
        },
        ingestion: { ingestBytes: jest.fn() } as never,
        launchBrowser,
      });
      expect(result.report.reused).toBe(1);
      expect(result.report.fetched).toBe(0);
      expect(launchBrowser).not.toHaveBeenCalled();
      expect(
        JSON.parse(readFileSync(manifestPath, 'utf8'))[url].reusedLocalFile,
      ).toBe(true);
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });

  it('closes the browser after a failed image fetch and blocks the card', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'fc-layer-'));
    try {
      const close = jest.fn().mockResolvedValue(undefined);
      const page = {
        goto: jest.fn().mockResolvedValue({ ok: () => true }),
        title: jest.fn().mockResolvedValue('FUTWIZ'),
        evaluate: jest.fn().mockRejectedValue(new Error('HTTP_404')),
      };
      const launchBrowser = jest.fn().mockResolvedValue({
        newPage: async () => page,
        close,
      } as unknown as Browser);
      const result = await fetchFcCardLayers({
        cards: fixture,
        limit: 1,
        manifestPath: join(directory, 'manifest.json'),
        storage: { readByUrl: jest.fn() },
        ingestion: { ingestBytes: jest.fn() } as never,
        launchBrowser,
      });
      expect(page.evaluate).toHaveBeenCalledTimes(2);
      expect(close).toHaveBeenCalledTimes(1);
      expect(result.report.failed[0].reason).toContain('HTTP_404');
      expect(result.report.blockedCards).toContainEqual(
        expect.objectContaining({ cardId: fixture[0].cardId }),
      );
      expect(existsSync(join(directory, 'manifest.json'))).toBe(true);
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });
});
