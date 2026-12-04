import { ConfigService } from '@nestjs/config';
import { WigoloClient } from '../../ai-agent/infrastructure/wigolo/wigolo-client';
import {
  CONTENT_ENGINE_ENABLED,
  ENGINE_EVIDENCE_RETRIEVAL_ENABLED,
  ENGINE_EVIDENCE_RETRIEVAL_PROVIDER,
  ENGINE_MEDIA_DISCOVERY_BRAVE_API_KEY,
} from '../domain/content-engine.constants';
import { FactEvidenceRetriever } from '../domain/fact-verification.types';
import { BraveWebFactEvidenceRetriever } from './brave-web-fact-evidence.retriever';
import { WigoloFactEvidenceRetriever } from './wigolo-fact-evidence.retriever';

/**
 * The fact stage's retriever, fail-closed. Engine on and retrieval explicitly
 * on, then the provider named by `ENGINE_EVIDENCE_RETRIEVAL_PROVIDER`:
 * unset or `wigolo` is the Wigolo stack (with `WIGOLO_ENABLED`), as before;
 * `brave` is the Brave web search (with the Brave key). Any other value, or a
 * missing dependency, leaves the slot unbound and every claim UNRESOLVED —
 * never a different search than the one configured.
 */
export function factEvidenceRetrieverFor(
  config: ConfigService,
  wigolo: WigoloClient,
): FactEvidenceRetriever | undefined {
  const truthy = (key: string) =>
    ['true', '1', 'yes', 'on'].includes(
      config.get<string>(key)?.trim().toLowerCase() ?? '',
    );
  if (!truthy(CONTENT_ENGINE_ENABLED)) return undefined;
  if (!truthy(ENGINE_EVIDENCE_RETRIEVAL_ENABLED)) return undefined;
  const provider =
    config
      .get<string>(ENGINE_EVIDENCE_RETRIEVAL_PROVIDER)
      ?.trim()
      .toLowerCase() || 'wigolo';
  if (provider === 'brave') {
    const key = config
      .get<string>(ENGINE_MEDIA_DISCOVERY_BRAVE_API_KEY)
      ?.trim();
    return key ? new BraveWebFactEvidenceRetriever(key) : undefined;
  }
  if (provider !== 'wigolo') return undefined;
  if (!truthy('WIGOLO_ENABLED')) return undefined;
  return new WigoloFactEvidenceRetriever(wigolo, config);
}
