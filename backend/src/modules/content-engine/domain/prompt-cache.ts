import type { ConfigService } from '@nestjs/config';

/** `1h` (the default), `5m`, or `off`. */
export const ENGINE_PROMPT_CACHE_TTL = 'ENGINE_PROMPT_CACHE_TTL';

/** What Claude is asked to keep of a prompt, or null when caching is off. */
export function promptCacheControl(
  config?: Pick<ConfigService, 'get'>,
): { type: 'ephemeral'; ttl?: '1h' } | null {
  const ttl = config
    ?.get<string>(ENGINE_PROMPT_CACHE_TTL)
    ?.trim()
    .toLowerCase();
  if (ttl === 'off') return null;
  return ttl === '5m'
    ? { type: 'ephemeral' }
    : { type: 'ephemeral', ttl: '1h' };
}

/**
 * The prompt as text blocks, cut where its stable part ends. Each block but
 * the last is marked for the cache; joined, they are the prompt unchanged.
 */
export function promptBlocks(
  prompt: string,
  cutAt: readonly number[] | undefined,
  cacheControl: ReturnType<typeof promptCacheControl>,
): Array<Record<string, unknown>> {
  const cuts = cacheControl
    ? (cutAt ?? []).filter((cut) => cut > 0 && cut < prompt.length)
    : [];
  return [...cuts, prompt.length].map((end, index) => ({
    type: 'text',
    text: prompt.slice(index ? cuts[index - 1] : 0, end),
    ...(index < cuts.length ? { cache_control: cacheControl } : {}),
  }));
}
