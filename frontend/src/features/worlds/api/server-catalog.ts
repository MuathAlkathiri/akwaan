import { runtimeConfig } from "@/config/runtime-config";
import type { PlayableWorld } from "../types";

/** How old the Worlds in the home page's HTML may get, in seconds. */
const MAX_AGE = 300;
/** A build or a refresh must not wait on a sleeping API. */
const TIMEOUT_MS = 5_000;

/**
 * The catalogue for the page's first HTML, so a search engine reads the Worlds'
 * names. `undefined` when the API does not answer: the page then loads them in
 * the browser, as it does anyway to stay current.
 */
export async function worldsForFirstHtml(): Promise<
  PlayableWorld[] | undefined
> {
  try {
    const response = await fetch(`${runtimeConfig.apiBaseUrl}/worlds`, {
      next: { revalidate: MAX_AGE },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) return undefined;
    const { data } = (await response.json()) as { data?: PlayableWorld[] };
    return Array.isArray(data) ? data : undefined;
  } catch {
    return undefined;
  }
}
