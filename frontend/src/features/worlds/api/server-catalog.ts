import { runtimeConfig } from "@/config/runtime-config";
import type { PlayableWorld } from "../types";

/** How old the Worlds in the home page's HTML may get, in seconds. */
const MAX_AGE = 300;
/** A build or a refresh must not wait on a sleeping API. */
const TIMEOUT_MS = 5_000;

/** One public answer of the API; `undefined` when it does not come. */
async function readPublic(path: string): Promise<unknown> {
  try {
    const response = await fetch(`${runtimeConfig.apiBaseUrl}${path}`, {
      next: { revalidate: MAX_AGE },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    return response.ok ? await response.json() : undefined;
  } catch {
    return undefined;
  }
}

/**
 * The catalogue for the page's first HTML, so a search engine reads the Worlds'
 * names. `undefined` when the API does not answer: the page then loads them in
 * the browser, as it does anyway to stay current.
 */
export async function worldsForFirstHtml(): Promise<
  PlayableWorld[] | undefined
> {
  const answer = (await readPublic("/worlds")) as
    | { data?: PlayableWorld[] }
    | undefined;
  return Array.isArray(answer?.data) ? answer.data : undefined;
}

/**
 * Whether «العب ضد خويك» stands in the page's first HTML. No answer is a no:
 * a button that arrived later would move the hero.
 */
export async function miniOpenForFirstHtml(): Promise<boolean> {
  const answer = (await readPublic("/mini-match")) as
    | { enabled?: boolean }
    | undefined;
  return answer?.enabled === true;
}
