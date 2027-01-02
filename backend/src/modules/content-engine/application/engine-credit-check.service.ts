import { Injectable, Logger, type Provider } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  FIRST_NOTE_SLUG,
  LA_TAHRIQHA_SLUG,
  LAQATHA_SLUG,
  TRAVEL_CALL_SLUG,
} from '../../world-content/domain/world-content.constants';
import { isComposedFamily } from '../domain/composed-visuals';
import {
  CONTENT_ENGINE_ENABLED,
  ENGINE_EVIDENCE_RETRIEVAL_ENABLED,
  ENGINE_EVIDENCE_RETRIEVAL_PROVIDER,
  ENGINE_MEDIA_DISCOVERY_BRAVE_API_KEY,
  ENGINE_MEDIA_DISCOVERY_SERPER_API_KEY,
} from '../domain/content-engine.constants';
import type { GenerationSlot } from '../domain/creative-plan.types';
import {
  braveSearchEnabled,
  serperDiscoveryKey,
} from '../domain/engine-media-flags';
import {
  closestBankDirectReadings,
  type FamilyBankEntry,
} from '../domain/family-bank';
import { isFcCardFamily } from '../domain/fc-card-angles';
import { expectsGameplayPicture } from '../domain/media-requirements';
import { DEFAULT_SEARCH_REQUESTS_PER_QUESTION } from '../domain/search-request-budget';
import { sourcedNumberFamilyOf } from '../domain/sourced-numbers';
import { braveCreditsExhausted } from '../infrastructure/brave-rate-gate';
import { GeminiImageTextCleanerProvider } from '../infrastructure/gemini-image-text-cleaner.provider';
import { serperGateFor } from '../infrastructure/serper-http';
import { isBombClipSlot } from '../domain/bomb-clip';
import { isSongSoundSlot } from '../domain/song-sound';
import { isSongLengthSlot } from './song-length-question.service';

/**
 * Serper's account read: `{ balance, rateLimit }`, balance in searches. Not in
 * Serper's published docs, though many clients rely on it, which is why
 * anything but a plain number here is "unreadable" and never "spent".
 */
const SERPER_ACCOUNT_URL = 'https://google.serper.dev/account';
/** Fewer searches than one question may make cannot finish a question. */
export const SERPER_SPENT_BELOW = DEFAULT_SEARCH_REQUESTS_PER_QUESTION;
/** OpenRouter refuses image output to an account holding less (USD). */
export const OPENROUTER_IMAGE_MIN_USD = 1;
const READ_TIMEOUT_MS = 5_000;
/** The production list previews many batches at once; one reading serves them. */
const PREVIEW_MAX_AGE_MS = 60_000;

type BatchSlot = Partial<
  Pick<
    GenerationSlot,
    | 'familyKey'
    | 'familyModality'
    | 'evidenceType'
    | 'imageAcquisition'
    | 'recipeImage'
  >
>;

/** The batch a balance is checked for: its plan says what it will search for. */
export interface CreditCheckBatch {
  mechanicKey: string;
  scopeKey: string;
  /** Absent for a job without a plan, which is taken to need everything. */
  slots?: readonly BatchSlot[] | null;
  families?: ReadonlyArray<{
    familyKey: string;
    bank?: ReadonlyArray<Pick<FamilyBankEntry, 'readings' | 'slider'>>;
  }>;
}

const drawnByEngine = (slot: BatchSlot): boolean =>
  isComposedFamily(slot.familyKey) ||
  isFcCardFamily(slot.familyKey) ||
  Boolean(slot.recipeImage);

const searchesForPicture = (slot: BatchSlot): boolean =>
  !drawnByEngine(slot) &&
  (slot.evidenceType ?? slot.familyModality) === 'image' &&
  slot.imageAcquisition !== 'upload';

/** Whether a slot's facts are searched for, or settled by a record we hold. */
function searchesForFacts(slot: BatchSlot, batch: CreditCheckBatch): boolean {
  const { mechanicKey, scopeKey } = batch;
  if (mechanicKey === FIRST_NOTE_SLUG || mechanicKey === LA_TAHRIQHA_SLUG)
    return false;
  if (isComposedFamily(slot.familyKey) || isFcCardFamily(slot.familyKey))
    return false;
  if (isSongLengthSlot(mechanicKey, slot.familyKey)) return false;
  if (isBombClipSlot(mechanicKey, slot.familyKey)) return false;
  if (isSongSoundSlot(mechanicKey, slot)) return false;
  if (sourcedNumberFamilyOf(scopeKey, slot.familyKey, mechanicKey))
    return false;
  const bank = batch.families?.find(
    (family) => family.familyKey === slot.familyKey,
  )?.bank;
  return !(
    bank?.length &&
    bank.every(
      (entry) =>
        (entry.readings?.length ?? 0) >=
        (entry.slider ? closestBankDirectReadings(entry.slider) : 1),
    )
  );
}

/** Written from a checked list: no fact to look up, no picture to search for. */
const searchesNothing = ({ mechanicKey }: CreditCheckBatch): boolean =>
  mechanicKey === TRAVEL_CALL_SLUG || mechanicKey === LAQATHA_SLUG;

/** Measured 2026-12-24: 0.17 a question on average, 1.63 in the worst batch. */
export const SEARCHES_PER_SLOT = 2;

/**
 * The paid searches a planned batch may make: `SEARCHES_PER_SLOT` for the
 * facts of every slot that looks them up, and as many for its picture.
 */
export function estimatedSearches(batch: CreditCheckBatch): number {
  if (searchesNothing(batch)) return 0;
  const slots = batch.slots ?? [];
  return (
    SEARCHES_PER_SLOT *
    (slots.filter((slot) => searchesForFacts(slot, batch)).length +
      slots.filter(searchesForPicture).length)
  );
}

/**
 * Whether the services a batch will need have credit, asked before the paid
 * generation call. On 2026-12-21 a batch of twenty paid for its questions and
 * then found the search balance spent.
 *
 * A balance that cannot be read is not a spent one: the batch runs, and the
 * failure is logged.
 */
@Injectable()
export class EngineCreditCheckService {
  private readonly logger = new Logger(EngineCreditCheckService.name);
  private readonly readings = new Map<
    string,
    { at: number; balance: number | null }
  >();

  constructor(
    private readonly config: ConfigService,
    private readonly fetchImpl: typeof fetch = fetch,
  ) {}

  /** The spent search service this batch cannot do without, or null. */
  async spentSearchService(
    batch: CreditCheckBatch,
    { preview = false }: { preview?: boolean } = {},
  ): Promise<'serper' | 'brave' | null> {
    // Its clues come from the place's article and its photo from open sources.
    if (searchesNothing(batch)) return null;
    const slots = batch.slots?.length ? batch.slots : null;
    const facts = slots?.some((slot) => searchesForFacts(slot, batch)) ?? true;
    const pictures = slots?.some(searchesForPicture) ?? true;
    if (!facts && !pictures) return null;

    const key = this.config
      .get<string>(ENGINE_MEDIA_DISCOVERY_SERPER_API_KEY)
      ?.trim();
    if (key) {
      const refused = serperGateFor(key).creditsExhausted();
      const asked =
        (facts && this.factsUseSerper()) ||
        (pictures && serperDiscoveryKey(this.config) !== null);
      if (refused || asked) {
        const balance = await this.read(`serper:${key}`, preview, () =>
          this.serperBalance(key),
        );
        if (balance === null ? refused : balance < SERPER_SPENT_BELOW)
          return 'serper';
        // Topped up since the 402: nobody waits for its cooldown to pass.
        if (refused) serperGateFor(key).clearCreditsExhausted();
      }
    }
    return braveSearchEnabled(this.config) &&
      braveCreditsExhausted(
        this.config.get<string>(ENGINE_MEDIA_DISCOVERY_BRAVE_API_KEY),
      )
      ? 'brave'
      : null;
  }

  /**
   * Whether the account that paints lettering off pictures is under what image
   * output needs. A warning only: a batch can finish without cleaning.
   */
  async cleaningCreditLow(
    batch: CreditCheckBatch,
    { preview = false }: { preview?: boolean } = {},
  ): Promise<boolean> {
    if (searchesNothing(batch)) return false;
    const pictures = batch.slots?.length
      ? batch.slots.some(searchesForPicture)
      : expectsGameplayPicture(batch);
    if (!pictures || serperDiscoveryKey(this.config) === null) return false;
    const account = new GeminiImageTextCleanerProvider(
      this.config,
    ).openRouterAccount();
    if (!account) return false;
    const balance = await this.read(
      `openrouter:${account.apiKey}`,
      preview,
      () => this.openRouterBalance(account),
    );
    return balance !== null && balance < OPENROUTER_IMAGE_MIN_USD;
  }

  private factsUseSerper(): boolean {
    const on = (key: string) =>
      ['true', '1', 'yes', 'on'].includes(
        this.config.get<string>(key)?.trim().toLowerCase() ?? '',
      );
    return (
      on(CONTENT_ENGINE_ENABLED) &&
      on(ENGINE_EVIDENCE_RETRIEVAL_ENABLED) &&
      this.config
        .get<string>(ENGINE_EVIDENCE_RETRIEVAL_PROVIDER)
        ?.trim()
        .toLowerCase() === 'serper'
    );
  }

  private async serperBalance(key: string): Promise<number | null> {
    const body = await this.getJson('serper', SERPER_ACCOUNT_URL, {
      'X-API-KEY': key,
    });
    return finite((body as { balance?: unknown } | null)?.balance);
  }

  /**
   * The account's credit where the key may read it (`/credits` answers 403 to
   * most inference keys), else what the key itself may still spend (`/key`).
   */
  private async openRouterBalance(account: {
    apiKey: string;
    apiRoot: string;
  }): Promise<number | null> {
    const headers = { authorization: `Bearer ${account.apiKey}` };
    const read = async (path: string) =>
      (
        (await this.getJson(
          'openrouter',
          `${account.apiRoot}/${path}`,
          headers,
        )) as { data?: Record<string, unknown> } | null
      )?.data;
    const credits = await read('credits');
    const total = finite(credits?.total_credits);
    const used = finite(credits?.total_usage);
    if (total !== null && used !== null) return total - used;
    return finite((await read('key'))?.limit_remaining);
  }

  private async read(
    key: string,
    preview: boolean,
    ask: () => Promise<number | null>,
  ): Promise<number | null> {
    const known = this.readings.get(key);
    if (preview && known && Date.now() - known.at < PREVIEW_MAX_AGE_MS)
      return known.balance;
    const balance = await ask();
    this.readings.set(key, { at: Date.now(), balance });
    if (balance === null) {
      this.logger.warn({
        event: 'engine_credit_balance_unreadable',
        service: key.split(':')[0],
      });
    }
    return balance;
  }

  private async getJson(
    service: string,
    url: string,
    headers: Record<string, string>,
  ): Promise<unknown> {
    try {
      const response = await this.fetchImpl(url, {
        method: 'GET',
        headers: { accept: 'application/json', ...headers },
        signal: AbortSignal.timeout(READ_TIMEOUT_MS),
      });
      if (response.ok) return await response.json();
      this.logger.warn({
        event: 'engine_credit_read_refused',
        service,
        status: response.status,
      });
    } catch (error) {
      this.logger.warn({
        event: 'engine_credit_read_failed',
        service,
        reason: error instanceof Error ? error.name : 'unknown',
      });
    }
    return null;
  }
}

const finite = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) ? value : null;

/** Its constructor takes a `fetch` for tests, which Nest cannot inject. */
export const ENGINE_CREDIT_CHECK_PROVIDER: Provider = {
  provide: EngineCreditCheckService,
  inject: [ConfigService],
  useFactory: (config: ConfigService) => new EngineCreditCheckService(config),
};
