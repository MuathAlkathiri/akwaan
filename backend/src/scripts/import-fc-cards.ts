import 'dotenv/config';
import { mkdirSync, readFileSync, writeFileSync } from 'fs';
import { dirname, resolve } from 'path';
import { MongoClient } from 'mongodb';
import { ConfigService } from '@nestjs/config';
import { ImageDownloadService } from '../modules/ai-agent/infrastructure/assets/image-download.service';
import { LocalImageStorageService } from '../common/uploads/local-image-storage.service';
import { createMediaObjectStorage } from '../common/uploads/media-object-storage';
import { EngineImageIngestionService } from '../modules/content-engine/infrastructure/engine-image-ingestion.service';
import { FcCardLayersService } from '../modules/content-engine/application/fc-card-layers.service';
import {
  FcCardRecord,
  FcEdition,
  FC_EDITIONS,
  fcCardProblems,
} from '../modules/content-engine/domain/fc-card.policy';
import { FutwizCardReader } from '../modules/content-engine/infrastructure/futwiz-card.reader';
import { auditFcCards } from './audit-fc-cards';

export interface ImportOptions {
  editions: FcEdition[];
  goldLimit: number;
  dryRun: boolean;
  file?: string;
  output?: string;
  /**
   * Where the file's cards were read. Absent: futwiz, and every card is
   * re-read from its futwiz page before import (auditFcCards) — which needs
   * a browser futwiz will serve. `futgg`: the cards were read from fut.gg by
   * plain HTTP (DATA.md); each must name its fut.gg page as its source, and
   * is checked against the card contract instead of re-read. `recorded`:
   * the committed, already-audited FC set (docs/content/fc-cards).
   */
  source?: ImportSource;
}

export const IMPORT_SOURCES = ['futwiz', 'futgg', 'recorded'] as const;
export type ImportSource = (typeof IMPORT_SOURCES)[number];
export const RECORDED_FC_DATASET = 'docs/content/fc-cards/fc_cards.json';
const FUTGG_PAGE = /^https:\/\/www\.fut\.gg\/players\/\d+[^\s]*\/27-\d+\/?$/;

export function parseImportOptions(args: string[]): ImportOptions {
  const value = (name: string) =>
    args.find((arg) => arg.startsWith(`--${name}=`))?.slice(name.length + 3);
  const edition = value('edition');
  if (edition && !FC_EDITIONS.includes(edition as FcEdition))
    throw new Error(`invalid edition: ${edition}`);
  const limit = value('limit');
  if (limit && (!/^\d+$/.test(limit) || Number(limit) < 1))
    throw new Error('limit must be positive');
  const source = value('source');
  if (source && !IMPORT_SOURCES.includes(source as ImportSource))
    throw new Error(`invalid source: ${source}`);
  if (source && source !== 'futwiz' && !value('file'))
    throw new Error(`--source=${source} needs --file`);
  if (
    source === 'recorded' &&
    !resolve(value('file')!).endsWith(RECORDED_FC_DATASET)
  )
    throw new Error(`--source=recorded reads ${RECORDED_FC_DATASET} only`);
  return {
    ...(source ? { source: source as ImportSource } : {}),
    editions: edition ? [edition as FcEdition] : [...FC_EDITIONS],
    goldLimit: limit ? Number(limit) : 40,
    dryRun: !args.includes('--apply') || args.includes('--dry-run'),
    file: value('file'),
    output: value('output'),
  };
}

export function chooseGold(
  cards: FcCardRecord[],
  limit: number,
): FcCardRecord[] {
  const chosen: FcCardRecord[] = [];
  const used = new Set<string>();
  const editions = [...new Set(cards.map((card) => card.edition))];
  while (chosen.length < limit) {
    let advanced = false;
    for (const edition of editions) {
      const available = cards.filter(
        (card) => card.edition === edition && !used.has(card.cardId),
      );
      if (!available.length || chosen.length >= limit) continue;
      const signature = (card: FcCardRecord) =>
        `${card.position}:${card.leagueId}:${Math.floor(card.rating / 5)}`;
      const counts = new Map<string, number>();
      for (const card of chosen)
        counts.set(signature(card), (counts.get(signature(card)) ?? 0) + 1);
      available.sort(
        (a, b) =>
          (counts.get(signature(a)) ?? 0) - (counts.get(signature(b)) ?? 0),
      );
      const next = available[0];
      chosen.push(next);
      used.add(next.cardId);
      advanced = true;
    }
    if (!advanced) break;
  }
  return chosen;
}

async function collectEdition(
  reader: FutwizCardReader,
  edition: FcEdition,
  rarity: 'gold-rare' | 'icon',
): Promise<{ cards: FcCardRecord[]; blocked: string[] }> {
  const urls = new Set<string>();
  let complete = false;
  for (let page = 1; page <= 100; page += 1) {
    const listing = await reader.listing(edition, rarity, page);
    const before = urls.size;
    for (const url of listing.urls) urls.add(url);
    if (urls.size === before)
      throw new Error(
        `FUTWIZ_LISTING_REPEATED: ${edition} ${rarity} page ${page}`,
      );
    complete =
      urls.size >= listing.total ||
      (rarity === 'gold-rare' && urls.size >= 200);
    if (complete) break;
  }
  if (!complete)
    throw new Error(`FUTWIZ_LISTING_TRUNCATED: ${edition} ${rarity}`);
  const cards: FcCardRecord[] = [];
  const blocked: string[] = [];
  for (const url of urls) {
    try {
      const card = await reader.card(url);
      const problems = fcCardProblems(card);
      if (problems.length) blocked.push(`${url}: ${problems.join(', ')}`);
      else cards.push(card as FcCardRecord);
    } catch (error) {
      blocked.push(`${url}: ${(error as Error).message}`);
    }
  }
  return { cards, blocked };
}

export async function collectFcCards(
  reader: FutwizCardReader,
  editions: FcEdition[],
  goldLimit: number,
): Promise<{ cards: FcCardRecord[]; blocked: string[] }> {
  const gold: FcCardRecord[] = [];
  const icons: FcCardRecord[] = [];
  const blocked: string[] = [];
  for (const edition of editions) {
    for (const rarity of ['gold-rare', 'icon'] as const) {
      const found = await collectEdition(reader, edition, rarity);
      (rarity === 'icon' ? icons : gold).push(...found.cards);
      blocked.push(...found.blocked);
    }
  }
  return { cards: [...chooseGold(gold, goldLimit), ...icons], blocked };
}

/** A file is an array of cards, or an object holding them under `cards`. */
export function readCardFile(text: string): unknown[] {
  const parsed = JSON.parse(text) as unknown;
  const cards = Array.isArray(parsed)
    ? parsed
    : (parsed as { cards?: unknown })?.cards;
  if (!Array.isArray(cards))
    throw new Error('input file must contain an array of cards');
  return cards;
}

/**
 * Cards read from fut.gg or from the recorded set, checked without re-reading
 * a futwiz page: the card contract (fcCardProblems), the edition asked for,
 * and — for fut.gg — the card's own fut.gg page as its source. A card that
 * fails is withheld and named, never repaired. Data's working fields
 * (`layerPaths`) are dropped: the layers are resolved from the card itself.
 */
export function validateFileCards(
  cards: unknown[],
  source: Exclude<ImportSource, 'futwiz'>,
  editions: FcEdition[],
): { cards: FcCardRecord[]; withheld: string[] } {
  const accepted: FcCardRecord[] = [];
  const withheld: string[] = [];
  const seen = new Set<string>();
  for (const raw of cards) {
    const card = raw as FcCardRecord & { layerPaths?: unknown };
    const id = String(card?.cardId ?? '?');
    const problems: string[] = [...fcCardProblems(card)];
    if (!problems.length && !editions.includes(card.edition))
      problems.push('EDITION_NOT_REQUESTED');
    if (
      !problems.length &&
      source === 'futgg' &&
      (!FUTGG_PAGE.test(card.source) ||
        !card.source.includes(`/${card.playerId}`))
    )
      problems.push('SOURCE_NOT_ITS_FUTGG_PAGE');
    if (!problems.length && seen.has(id)) problems.push('DUPLICATE_CARD');
    if (problems.length) {
      withheld.push(`${id}: ${problems.join(', ')}`);
      continue;
    }
    seen.add(id);
    const { layerPaths: _paths, ...record } = card;
    void _paths;
    accepted.push(record);
  }
  return { cards: accepted, withheld };
}

export function compareStored(
  card: FcCardRecord,
  stored?: Partial<FcCardRecord>,
): 'new' | 'same' | 'changed' {
  if (!stored) return 'new';
  const ignored = new Set([
    'readAt',
    'source',
    'layers',
    'createdAt',
    'updatedAt',
    '_id',
  ]);
  const values = (value: Partial<FcCardRecord>) =>
    Object.fromEntries(
      Object.entries(value).filter(([key]) => !ignored.has(key)),
    );
  return JSON.stringify(values(card)) === JSON.stringify(values(stored))
    ? 'same'
    : 'changed';
}

async function main(): Promise<void> {
  const options = parseImportOptions(process.argv.slice(2));
  const reader = new FutwizCardReader();
  const fileSource =
    options.source && options.source !== 'futwiz' ? options.source : undefined;
  let found: { cards: FcCardRecord[]; blocked: string[] };
  if (fileSource) {
    const checked = validateFileCards(
      readCardFile(readFileSync(options.file!, 'utf8')),
      fileSource,
      options.editions,
    );
    found = { cards: checked.cards, blocked: checked.withheld };
  } else {
    found = options.file
      ? {
          cards: readCardFile(
            readFileSync(options.file, 'utf8'),
          ) as FcCardRecord[],
          blocked: [] as string[],
        }
      : await collectFcCards(reader, options.editions, options.goldLimit);
    const invalid = found.cards.flatMap((card) =>
      fcCardProblems(card).map((problem) => `${card.cardId}: ${problem}`),
    );
    if (invalid.length)
      throw new Error(`FC_CARD_BATCH_INVALID:\n${invalid.join('\n')}`);
    const audit = await auditFcCards(found.cards, reader);
    if (audit.length)
      throw new Error(`FC_CARD_AUDIT_FAILED:\n${audit.join('\n')}`);
  }
  if (options.output) {
    const path = resolve(options.output);
    if (!path.includes('/ai/workbench/artifacts/'))
      throw new Error('output must be under ai/workbench/artifacts');
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, JSON.stringify(found.cards, null, 2) + '\n');
  }
  console.log(
    JSON.stringify(
      {
        total: found.cards.length,
        gold: found.cards.filter((card) => card.rarity === 'gold-rare').length,
        icons: found.cards.filter((card) => card.rarity === 'icon').length,
        blocked: found.blocked,
      },
      null,
      2,
    ),
  );
  if (options.dryRun) {
    console.log('Dry run: no database or media writes.');
    return;
  }
  if (process.env.NODE_ENV === 'production')
    throw new Error('production database writes are forbidden');
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is not set');
  const config = new ConfigService(process.env);
  const layers = new FcCardLayersService(
    config,
    new EngineImageIngestionService(
      config,
      new ImageDownloadService(config),
      new LocalImageStorageService(config, createMediaObjectStorage(config)),
    ),
  );
  layers.assertEnabled();
  const client = new MongoClient(uri);
  await client.connect();
  try {
    const collection = client.db().collection('fc_cards');
    for (const card of found.cards) {
      const stored = await collection.findOne({ cardId: card.cardId });
      const state = compareStored(
        card,
        stored as Partial<FcCardRecord> | undefined,
      );
      if (state === 'same') continue;
      if (state === 'changed')
        throw new Error(`FC_CARD_STORED_CHANGED: ${card.cardId}`);
      const cached = await layers.cacheCard(card);
      if (cached.status === 'blocked') {
        // D-113: a card missing a layer is withheld, never drawn with a
        // stand-in.
        console.error(
          `LAYER_WITHHELD ${card.cardId}: ${cached.layer} ${cached.reason}`,
        );
        continue;
      }
      await collection.insertOne({ ...card, layers: cached.layers });
    }
  } finally {
    await client.close();
  }
}

if (require.main === module) {
  main().catch((error) => {
    console.error((error as Error).message);
    process.exitCode = 1;
  });
}
