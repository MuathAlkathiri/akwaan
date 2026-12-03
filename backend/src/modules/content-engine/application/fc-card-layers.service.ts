import { ConfigService } from '@nestjs/config';
import {
  EngineImageIngestionService,
  type EngineImageIngestionResult,
} from '../infrastructure/engine-image-ingestion.service';
import { resolveEngineMediaFlags } from '../domain/engine-media-flags';
import type { FcCardRecord } from '../domain/fc-card.policy';

export const FC_CARD_LAYER_DIRECTORY = ['world-content', 'fc-cards'] as const;
export const FUTWIZ_RAW_ASSET_BASE = 'https://cdn.futwiz.com/assets/img/';
/** The one edition folder that carries league logos. See the TRAP below. */
export const FC_LEAGUE_EDITION = 'fc27';

export interface FcCardLayer {
  url: string;
  sha256: string;
  objectKey: string;
  reusedLocalFile: boolean;
}
export interface FcCardLayers {
  frame: FcCardLayer;
  face: FcCardLayer;
  flag: FcCardLayer;
  league: FcCardLayer;
  club: FcCardLayer;
  playStyles: FcCardLayer[];
}
export type FcCardLayerResult =
  | { status: 'resolved'; layers: FcCardLayers }
  | { status: 'blocked'; layer: string; reason: string };

export function fcCardLayerUrls(
  card: FcCardRecord,
): Array<{ key: string; url: string }> {
  const path = (value: string) =>
    new URL(value, FUTWIZ_RAW_ASSET_BASE).toString();
  return [
    { key: 'frame', url: path(card.frameFile) },
    { key: 'face', url: path(`${card.edition}/faces/${card.playerId}.png`) },
    { key: 'flag', url: path(`${card.edition}/flags/${card.nationId}.png`) },
    {
      // TRAP: futwiz hosts no `fc26/leagues/` folder at all — every edition's
      // league logo is served from fc27, the same way every edition's
      // playstyle icon is served from fc25. This is not a substitute logo:
      // it is the only copy futwiz hosts, and a league's logo does not
      // change between editions. Verified 2026-12-04: all 11 fc27 league
      // logos resolve, all 6 fc26 ones 404.
      key: 'league',
      url: path(`${FC_LEAGUE_EDITION}/leagues/${card.leagueId}.png`),
    },
    { key: 'club', url: path(`${card.edition}/badges/${card.clubId}.png`) },
    ...card.playStyles.map((style, index) => ({
      key: `playStyles.${index}`,
      url: path(`fc25/playstyles/${style.key}${style.plus ? '-plus' : ''}.png`),
    })),
  ];
}

/** The ingestion service owns content-addressed storage and its R2 mirror. */
export class FcCardLayersService {
  private readonly cache = new Map<string, FcCardLayer>();

  constructor(
    private readonly config: ConfigService,
    private readonly ingestion: EngineImageIngestionService,
  ) {}

  assertEnabled(): void {
    if (!resolveEngineMediaFlags(this.config).enrichment) {
      throw new Error(
        'FC_CARD_MEDIA_ENRICHMENT_DISABLED: enable image ingestion before importing cards',
      );
    }
  }

  async cacheCard(card: FcCardRecord): Promise<FcCardLayerResult> {
    this.assertEnabled();
    const resolved: Record<string, FcCardLayer> = {};
    for (const layer of fcCardLayerUrls(card)) {
      let stored = this.cache.get(layer.url);
      if (!stored) {
        const result: EngineImageIngestionResult =
          await this.ingestion.ingestRemote({
            url: layer.url,
            provenance: { provider: 'futwiz' },
            storageDirectory: FC_CARD_LAYER_DIRECTORY,
          });
        if (result.status === 'failed') {
          return {
            status: 'blocked',
            layer: layer.key,
            reason: result.failureReason,
          };
        }
        stored = {
          url: result.asset.url,
          sha256: result.asset.sha256,
          objectKey: result.storage.objectKey,
          reusedLocalFile: result.storage.reusedLocalFile,
        };
        this.cache.set(layer.url, stored);
      }
      resolved[layer.key] = stored;
    }
    return {
      status: 'resolved',
      layers: {
        frame: resolved.frame,
        face: resolved.face,
        flag: resolved.flag,
        league: resolved.league,
        club: resolved.club,
        playStyles: card.playStyles.map(
          (_, index) => resolved[`playStyles.${index}`],
        ),
      },
    };
  }
}
