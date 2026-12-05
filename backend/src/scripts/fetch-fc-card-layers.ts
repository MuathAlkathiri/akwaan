import 'dotenv/config';
import { createHash } from 'crypto';
import {
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from 'fs';
import { dirname, resolve } from 'path';
import { chromium, type Browser, type Page } from 'playwright';
import { ConfigService } from '@nestjs/config';
import { LocalImageStorageService } from '../common/uploads/local-image-storage.service';
import { createMediaObjectStorage } from '../common/uploads/media-object-storage';
import { ImageDownloadService } from '../modules/ai-agent/infrastructure/assets/image-download.service';
import { FcCardComposer } from '../modules/content-engine/application/fc-card-composer.service';
import {
  FC_CARD_LAYER_DIRECTORY,
  fcCardLayerUrls,
} from '../modules/content-engine/application/fc-card-layers.service';
import { FC_MASK_SETS } from '../modules/content-engine/domain/fc-card-layout';
import {
  fcCardProblems,
  type FcCardRecord,
} from '../modules/content-engine/domain/fc-card.policy';
import { resolveEngineMediaFlags } from '../modules/content-engine/domain/engine-media-flags';
import { EngineImageIngestionService } from '../modules/content-engine/infrastructure/engine-image-ingestion.service';
import { SvgRasterizer } from '../modules/content-engine/infrastructure/svg-rasterizer';

const ROOT = resolve(__dirname, '../../../');
export const FC_CARD_DATASET = resolve(
  ROOT,
  'docs/content/fc-cards/fc_cards.json',
);
export const FC_LAYER_MANIFEST = resolve(
  ROOT,
  'ai/workbench/artifacts/fc-card-layers.json',
);
const SAMPLE_DIRECTORY = resolve(ROOT, 'docs/content/fc-cards');

type LayerName =
  'frame' | 'face' | 'flag' | 'league' | 'club' | `playStyles.${number}`;
export interface LayerNeed {
  cardId: string;
  layer: LayerName;
}
export interface PlannedLayer {
  url: string;
  neededBy: LayerNeed[];
}
export interface StoredLayer {
  url: string;
  sha256: string;
  objectKey: string;
  reusedLocalFile: boolean;
}
export interface LayerFailure {
  url: string;
  reason: string;
  neededBy: LayerNeed[];
}
export interface LayerReport {
  total: number;
  fetched: number;
  reused: number;
  failed: LayerFailure[];
  blockedCards: Array<{ cardId: string; layers: string[] }>;
}

export function planFcCardLayers(cards: FcCardRecord[]): PlannedLayer[] {
  const byUrl = new Map<string, PlannedLayer>();
  for (const card of cards) {
    for (const entry of fcCardLayerUrls(card)) {
      if (
        !entry.url.startsWith('https://cdn.futwiz.com/assets/img/') ||
        entry.url.includes('cdn-cgi')
      ) {
        throw new Error(`FC_CARD_LAYER_URL_INVALID: ${entry.url}`);
      }
      const planned = byUrl.get(entry.url) ?? { url: entry.url, neededBy: [] };
      planned.neededBy.push({
        cardId: card.cardId,
        layer: entry.key as LayerName,
      });
      byUrl.set(entry.url, planned);
    }
  }
  return [...byUrl.values()];
}

export function parseLayerArgs(args: string[]): {
  limit?: number;
  dryRun: boolean;
  edition?: string;
} {
  const raw = args.find((arg) => arg.startsWith('--limit='))?.slice(8);
  if (raw !== undefined && (!/^\d+$/.test(raw) || Number(raw) < 1))
    throw new Error('limit must be positive');
  return {
    limit: raw ? Number(raw) : undefined,
    dryRun: !args.includes('--apply') || args.includes('--dry-run'),
    // D-117: the approved set is one edition, so the frame stays constant and
    // an edition difference can never masquerade as a difference in the player.
    edition: args.find((arg) => arg.startsWith('--edition='))?.slice(10),
  };
}

export function assertLayerTaskEnabled(
  config: Pick<ConfigService, 'get'>,
): void {
  if (!resolveEngineMediaFlags(config).enrichment) {
    throw new Error('FC_CARD_MEDIA_ENRICHMENT_DISABLED');
  }
}

export function readFcCardDataset(path = FC_CARD_DATASET): FcCardRecord[] {
  const data = JSON.parse(readFileSync(path, 'utf8')) as {
    count: number;
    cards: FcCardRecord[];
  };
  if (!Array.isArray(data.cards) || data.cards.length !== data.count)
    throw new Error('FC_CARD_DATASET_COUNT_INVALID');
  for (const card of data.cards) {
    const problems = fcCardProblems(card);
    if (problems.length)
      throw new Error(`${card.cardId}: ${problems.join(', ')}`);
  }
  return data.cards;
}

/** This runs in the page's browser context; Node never requests CDN bytes. */
export async function fetchBrowserLayer(
  page: Page,
  url: string,
  timeoutMs = 15_000,
): Promise<Buffer> {
  const base64 = await page.evaluate(
    async ({ url, timeoutMs }) => {
      const response = await fetch(url, {
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!response.ok) throw new Error(`HTTP_${response.status}`);
      const raw = new Uint8Array(await response.arrayBuffer());
      let binary = '';
      for (let offset = 0; offset < raw.length; offset += 8192) {
        binary += String.fromCharCode(...raw.subarray(offset, offset + 8192));
      }
      return btoa(binary);
    },
    { url, timeoutMs },
  );
  return Buffer.from(base64, 'base64');
}

const manifestWrite = (
  path: string,
  manifest: Record<string, StoredLayer>,
): void => {
  mkdirSync(dirname(path), { recursive: true });
  const temp = `${path}.tmp`;
  writeFileSync(temp, JSON.stringify(manifest, null, 2) + '\n');
  renameSync(temp, path);
};

export async function fetchFcCardLayers(input: {
  cards: FcCardRecord[];
  limit?: number;
  manifestPath: string;
  storage: Pick<LocalImageStorageService, 'readByUrl'>;
  ingestion: Pick<EngineImageIngestionService, 'ingestBytes'>;
  launchBrowser: () => Promise<Browser>;
  onProgress?: (message: string) => void;
}): Promise<{ report: LayerReport; manifest: Record<string, StoredLayer> }> {
  const plan = planFcCardLayers(input.cards);
  const selected = plan.slice(0, input.limit ?? plan.length);
  const manifest = existsSync(input.manifestPath)
    ? (JSON.parse(readFileSync(input.manifestPath, 'utf8')) as Record<
        string,
        StoredLayer
      >)
    : {};
  const failed: LayerFailure[] = [];
  let fetched = 0;
  let reused = 0;
  let browser: Browser | undefined;
  let page: Page | undefined;
  try {
    for (const layer of selected) {
      const previous = manifest[layer.url];
      if (previous) {
        const local = await input.storage.readByUrl(previous.url);
        if (
          local &&
          createHash('sha256').update(local.bytes).digest('hex') ===
            previous.sha256
        ) {
          manifest[layer.url] = { ...previous, reusedLocalFile: true };
          reused += 1;
          continue;
        }
        delete manifest[layer.url];
      }
      if (!browser) {
        browser = await input.launchBrowser();
        page = await browser.newPage();
        const response = await page.goto(
          'https://www.futwiz.com/en/fc27/players',
          {
            waitUntil: 'domcontentloaded',
            timeout: 60_000,
          },
        );
        if (
          !response?.ok() ||
          /Just a moment|Attention Required/i.test(await page.title())
        ) {
          throw new Error('FUTWIZ_BROWSER_CHALLENGE');
        }
      }
      let bytes: Buffer | undefined;
      let reason = '';
      for (let attempt = 0; attempt < 2; attempt += 1) {
        try {
          bytes = await fetchBrowserLayer(page!, layer.url);
          break;
        } catch (error) {
          reason = (error as Error).message;
        }
      }
      if (!bytes) {
        failed.push({ ...layer, reason });
        continue;
      }
      const result = await input.ingestion.ingestBytes({
        bytes,
        acquisition: 'upload',
        provenance: { provider: 'futwiz', sourceUrl: layer.url },
        storageDirectory: FC_CARD_LAYER_DIRECTORY,
      });
      if (result.status === 'failed') {
        failed.push({
          ...layer,
          reason: `${result.failureReason}: ${result.detail}`,
        });
        continue;
      }
      manifest[layer.url] = {
        url: result.asset.url,
        sha256: result.asset.sha256,
        objectKey: result.storage.objectKey,
        reusedLocalFile: result.storage.reusedLocalFile,
      };
      fetched += 1;
      if (result.storage.reusedLocalFile) reused += 1;
      manifestWrite(input.manifestPath, manifest);
      input.onProgress?.(`${fetched + reused}/${selected.length} ${layer.url}`);
    }
  } finally {
    if (browser) await browser.close();
  }
  manifestWrite(input.manifestPath, manifest);
  const blockedCards = input.cards.flatMap((card) => {
    const missing = fcCardLayerUrls(card)
      .filter((entry) => !manifest[entry.url])
      .map((entry) => entry.key);
    return missing.length ? [{ cardId: card.cardId, layers: missing }] : [];
  });
  return {
    report: { total: plan.length, fetched, reused, failed, blockedCards },
    manifest,
  };
}

async function composeSamples(
  cards: FcCardRecord[],
  manifest: Record<string, StoredLayer>,
  storage: LocalImageStorageService,
): Promise<void> {
  const card = cards.find((candidate) =>
    fcCardLayerUrls(candidate).every((entry) => manifest[entry.url]),
  );
  if (!card) return;
  const bytes = async (key: string): Promise<Buffer> => {
    const entry = fcCardLayerUrls(card).find((layer) => layer.key === key);
    const local = entry && (await storage.readByUrl(manifest[entry.url].url));
    if (!local)
      throw new Error(`FC_CARD_SAMPLE_LAYER_MISSING: ${card.cardId} ${key}`);
    return local.bytes;
  };
  const layers = {
    frame: await bytes('frame'),
    face: await bytes('face'),
    flag: await bytes('flag'),
    league: await bytes('league'),
    club: await bytes('club'),
    playStyles: await Promise.all(
      card.playStyles.map((_, index) => bytes(`playStyles.${index}`)),
    ),
  };
  const composer = new FcCardComposer(new SvgRasterizer());
  writeFileSync(
    resolve(SAMPLE_DIRECTORY, 'sample-composed.png'),
    await composer.compose({ card, layers }),
  );
  writeFileSync(
    resolve(SAMPLE_DIRECTORY, 'sample-masked.png'),
    await composer.compose({
      card,
      layers,
      hide: FC_MASK_SETS['who-is-the-player'].hard,
    }),
  );
}

async function main(): Promise<void> {
  const options = parseLayerArgs(process.argv.slice(2));
  const all = readFcCardDataset();
  const cards = options.edition
    ? all.filter((card) => card.edition === options.edition)
    : all;
  if (options.edition && !cards.length) {
    throw new Error(`FC_CARD_EDITION_EMPTY: ${options.edition}`);
  }
  const plan = planFcCardLayers(cards);
  if (options.dryRun) {
    console.log(
      JSON.stringify(
        {
          cards: cards.length,
          distinctLayers: plan.length,
          requested: Math.min(options.limit ?? plan.length, plan.length),
          network: false,
          writes: false,
        },
        null,
        2,
      ),
    );
    return;
  }
  const config = new ConfigService(process.env);
  assertLayerTaskEnabled(config);
  const storage = new LocalImageStorageService(
    config,
    createMediaObjectStorage(config),
  );
  const ingestion = new EngineImageIngestionService(
    config,
    new ImageDownloadService(config),
    storage,
  );
  const result = await fetchFcCardLayers({
    cards,
    limit: options.limit,
    manifestPath: FC_LAYER_MANIFEST,
    storage,
    ingestion,
    launchBrowser: () =>
      chromium.launch({ channel: 'chrome', headless: false }),
    onProgress: (message) => console.log(message),
  });
  console.log(JSON.stringify(result.report, null, 2));
  await composeSamples(cards, result.manifest, storage);
  if (result.report.failed.length) process.exitCode = 1;
}

if (require.main === module) {
  main().catch((error) => {
    console.error((error as Error).message);
    process.exitCode = 1;
  });
}
