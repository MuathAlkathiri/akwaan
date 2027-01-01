/**
 * Draws the old Ultimate Team cards of `old-cards.json`: each one whole, and
 * once more without its rating where the question asks for it.
 *
 *   npm run build:fifa-old-cards -- --stand-in --only cristiano-ronaldo-fifa-22
 *   npm run build:fifa-old-cards -- --download-pictures --limit 12
 *   npm run build:fifa-old-cards -- --events --stand-in
 *
 * `--events` draws the cards of `event-cards.json` instead (TOTY, TOTS …), each
 * one as its question shows it, and whole for after the answer.
 *
 * `--stand-in` draws the layers as plain shapes and touches no network. The
 * real layers are fetched only with `--download-pictures`, which needs the
 * owner's yes, and are kept so none is fetched twice.
 *
 * Everything goes to `ai/workbench/artifacts/fifa-old-cards/pictures/` (or
 * `fifa-event-cards/pictures/`); nothing is stored or published. A drawn file is named by its content, so its name says
 * nothing about the edition; `cards.json` beside them says which is which.
 */
import { createHash } from 'crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs';
import { join, resolve } from 'path';
import {
  oldCardSvg,
  type OldCardLayer,
  type OldCardRow,
} from '../modules/content-engine/domain/fifa-old-card';
import { SvgRasterizer } from '../modules/content-engine/infrastructure/svg-rasterizer';

const ROOT = resolve(__dirname, '../../..');
const SOURCES = {
  ordinary: 'old-cards.json',
  events: 'event-cards.json',
} as const;
const outOf = (events: boolean): string =>
  join(
    ROOT,
    `ai/workbench/artifacts/fifa-${events ? 'event' : 'old'}-cards/pictures`,
  );
const LAYER_HOST = 'game-assets.fut.gg';
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47]);
const LAYER_LIMIT = 1_000_000;
/** One file at a time, with a rest between: the site is a guest's to use. */
const REST_MS = 250;
const LAYERS: OldCardLayer[] = ['frame', 'face', 'nation', 'club'];

type StoredRow = OldCardRow & { family: string | null };
export type OldCardPicture = 'full' | 'ratingErased' | 'playerErased';

/** The pictures a family's question needs: what it shows, then the whole card for after the answer. */
export function picturesOf(family: string | null): OldCardPicture[] {
  if (family?.endsWith('card-rating') || family === 'deck-rating')
    return ['ratingErased', 'full'];
  if (family === 'event-card-player' || family === 'deck-player')
    return ['playerErased', 'full'];
  return ['full'];
}

const sha = (bytes: Buffer | string): string =>
  createHash('sha256').update(bytes).digest('hex');

const STAND_IN: Record<OldCardLayer, string> = {
  frame:
    '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="560"><path d="M20 40 200 8 380 40V480L200 552 20 480Z" fill="#dcbf6a"/></svg>',
  face: '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300"><circle cx="150" cy="110" r="70" fill="#8a7a5a"/><path d="M30 300q120-190 240 0Z" fill="#8a7a5a"/></svg>',
  nation:
    '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="50"><rect width="80" height="50" fill="#5b7f6b"/></svg>',
  club: '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><circle cx="40" cy="40" r="38" fill="#6b5b7f"/></svg>',
};

/** The layers as plain shapes, for tests and for a look at the arrangement. */
export async function standInLayers(
  rasterizer: SvgRasterizer,
): Promise<Record<OldCardLayer, Buffer>> {
  const drawn = await Promise.all(
    LAYERS.map((layer) => rasterizer.toPng(STAND_IN[layer])),
  );
  return Object.fromEntries(
    LAYERS.map((layer, index) => [layer, drawn[index]]),
  ) as Record<OldCardLayer, Buffer>;
}

async function layerBytes(url: string, out: string): Promise<Buffer> {
  if (new URL(url).hostname !== LAYER_HOST)
    throw new Error(`a layer must come from ${LAYER_HOST}`);
  const kept = join(out, 'layers', sha(url));
  if (existsSync(kept)) return readFileSync(kept);
  await new Promise((done) => setTimeout(done, REST_MS));
  const reply = await fetch(url, { redirect: 'error' });
  if (!reply.ok) throw new Error(`HTTP ${reply.status} for a layer`);
  const bytes = Buffer.from(await reply.arrayBuffer());
  if (!bytes.subarray(0, 4).equals(PNG) || bytes.length > LAYER_LIMIT)
    throw new Error('a layer must be a PNG under 1 MB');
  mkdirSync(join(out, 'layers'), { recursive: true });
  writeFileSync(kept, bytes);
  return bytes;
}

export function readOptions(args: readonly string[]): {
  standIn: boolean;
  events: boolean;
  only: string[];
  limit: number;
} {
  const has = (flag: string) => args.includes(flag);
  const valueOf = (flag: string) => {
    const at = args.indexOf(flag);
    return at < 0 ? undefined : args[at + 1];
  };
  if (has('--stand-in') === has('--download-pictures'))
    throw new Error('Choose one: --stand-in or --download-pictures');
  const limit = Number(valueOf('--limit') ?? Infinity);
  if (!(limit > 0)) throw new Error('--limit needs a number above zero');
  return {
    standIn: has('--stand-in'),
    events: has('--events'),
    only: valueOf('--only')?.split(',').filter(Boolean) ?? [],
    limit,
  };
}

async function main(): Promise<void> {
  // On a Mac the drawing library ignores the bundled fonts unless told.
  process.env.PANGOCAIRO_BACKEND ??= 'fontconfig';
  const options = readOptions(process.argv.slice(2));
  const out = outOf(options.events);
  const source = options.events ? SOURCES.events : SOURCES.ordinary;
  const { rows } = JSON.parse(
    readFileSync(
      join(ROOT, 'content-sources/video-games/fifa', source),
      'utf8',
    ),
  ) as { rows: StoredRow[] };
  const chosen = rows
    .filter((row) =>
      options.only.length ? options.only.includes(row.key) : row.family,
    )
    .slice(0, options.limit);
  const rasterizer = new SvgRasterizer();
  const plain = options.standIn ? await standInLayers(rasterizer) : null;
  mkdirSync(join(out, 'cards'), { recursive: true });
  const index: Record<string, Partial<Record<OldCardPicture, string>>> = {};
  for (const card of chosen) {
    const layers = plain ?? ({} as Record<OldCardLayer, Buffer>);
    if (!plain)
      for (const layer of LAYERS)
        layers[layer] = await rasterizer.rasterToPng(
          await layerBytes(card.layers[layer], out),
        );
    index[card.key] = {};
    for (const kind of picturesOf(card.family)) {
      const png = await rasterizer.toPng(
        oldCardSvg({
          card,
          layers,
          eraseRating: kind === 'ratingErased',
          erasePlayer: kind === 'playerErased',
        }),
      );
      const name = `${sha(png)}.png`;
      writeFileSync(join(out, 'cards', name), png);
      index[card.key][kind] = name;
    }
  }
  writeFileSync(join(out, 'cards.json'), JSON.stringify(index, null, 1));
  console.log(`drew ${chosen.length} card(s) in ${out}`);
}

if (require.main === module)
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
