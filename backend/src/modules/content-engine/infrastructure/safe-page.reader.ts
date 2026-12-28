import { Injectable, Logger, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  GuardedNodeImageTransport,
  type ImageFetchResponse,
  type ImageFetchTransport,
} from '../../../infrastructure/media/guarded-image.transport';
import {
  assertAllowedRemoteUrl,
  RemoteDestinationError,
} from '../../../infrastructure/media/remote-image-destination.guard';
import {
  DEFAULT_IMAGE_FETCH_CONTACT,
  IMAGE_FETCH_CONTACT,
} from '../../ai-agent/infrastructure/assets/image-download.service';
import type { ReadPage } from '../domain/fact-evidence';
import { pageText } from '../domain/page-text';
import { mayRead } from '../domain/robots-rules';

const AGENT = 'Akwaan';
const MAX_PAGE_BYTES = 3 * 1024 * 1024;
const MAX_ROBOTS_BYTES = 512 * 1024;
const MAX_REDIRECTS = 4;
const DEADLINE_MS = 15_000;
const ROBOTS_MS = 60 * 60_000;
const MAX_HOSTS = 500;
const REDIRECTS = new Set([301, 302, 303, 307, 308]);
/** A page put there to tell people from machines. We are the machine: we leave. */
const CHALLENGE =
  /Attention Required!|Just a moment\.\.\.|cf-challenge|challenge-platform|captcha-delivery|Access Denied/i;

export type PageRefusal =
  /** An address that is not a public site, or a port or scheme we do not read. */
  | 'ADDRESS_NOT_ALLOWED'
  | 'ROBOTS'
  | 'REFUSED_BY_SITE'
  | 'TOO_LARGE'
  | 'TOO_MANY_REDIRECTS'
  | 'NOT_A_PAGE'
  | 'TIMEOUT'
  | 'FAILED';

export class PageRefusedError extends Error {
  constructor(
    readonly code: PageRefusal,
    detail: string,
  ) {
    super(`${code}: ${detail}`);
    this.name = 'PageRefusedError';
  }
}

interface Opened {
  response: ImageFetchResponse;
  url: URL;
}

/**
 * Reads one web page whose address came from a search, so from a stranger.
 *
 * The connection goes through the image fetcher's guarded transport: a private
 * or internal address is refused by name, by DNS answer at connect time, and
 * again at every redirect. Size and time are capped over the whole reading. A
 * site that says no to automated readers, by `robots.txt`, by its status or by
 * a challenge page, is left alone.
 */
@Injectable()
export class SafePageReader {
  private readonly logger = new Logger(SafePageReader.name);
  private readonly transport: ImageFetchTransport;
  private readonly robots = new Map<string, { until: number; text: string }>();

  constructor(
    private readonly config: ConfigService,
    @Optional() transport?: ImageFetchTransport,
  ) {
    this.transport = transport ?? new GuardedNodeImageTransport();
  }

  /** The page, or why it may not or cannot be read. */
  async tryRead(
    address: string,
  ): Promise<{ page: ReadPage } | { refused: PageRefusal }> {
    try {
      return { page: await this.read(address) };
    } catch (error) {
      if (!(error instanceof PageRefusedError)) throw error;
      this.logger.debug(`page not read: ${error.message}`);
      return { refused: error.code };
    }
  }

  async read(address: string): Promise<ReadPage> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), DEADLINE_MS);
    try {
      const { response, url } = await this.open(
        address,
        controller.signal,
        true,
      );
      if (response.status < 200 || response.status >= 300) {
        response.abort();
        throw new PageRefusedError(
          'REFUSED_BY_SITE',
          `HTTP ${response.status}`,
        );
      }
      const type = String(response.headers['content-type'] ?? '').toLowerCase();
      const encoding = response.headers['content-encoding'];
      if (
        !/^(?:text\/html|application\/xhtml\+xml|text\/plain)\b/.test(type) ||
        // We asked for none; unpacking could grow past the size limit.
        (encoding && encoding !== 'identity')
      ) {
        response.abort();
        throw new PageRefusedError('NOT_A_PAGE', type || 'no content type');
      }
      const bytes = await this.body(response, MAX_PAGE_BYTES);
      const html = decode(bytes, type);
      const page = type.startsWith('text/plain')
        ? { title: '', text: html }
        : pageText(html);
      // Its words on a long page are an article about them.
      if (CHALLENGE.test(html) && page.text.length < 2_000)
        throw new PageRefusedError('REFUSED_BY_SITE', 'challenge page');
      return { url: url.toString(), ...page };
    } catch (error) {
      throw refusalOf(error, controller.signal.aborted);
    } finally {
      clearTimeout(timer);
    }
  }

  /** Follows redirects one at a time, each held to every rule of the first. */
  private async open(
    address: string,
    signal: AbortSignal,
    askRobots: boolean,
  ): Promise<Opened> {
    let url = assertAllowedRemoteUrl(address);
    for (let hop = 0; ; hop += 1) {
      if (askRobots && !(await this.robotsAllow(url, signal)))
        throw new PageRefusedError('ROBOTS', url.hostname);
      const response = await this.transport.get(url, {
        signal,
        userAgent: this.userAgent(),
        accept: 'text/html, application/xhtml+xml, text/plain;q=0.8',
      });
      if (!REDIRECTS.has(response.status)) return { response, url };
      response.abort();
      if (hop >= MAX_REDIRECTS || !response.headers.location)
        throw new PageRefusedError('TOO_MANY_REDIRECTS', url.hostname);
      let next: string;
      try {
        next = new URL(response.headers.location, url).toString();
      } catch {
        throw new PageRefusedError('FAILED', 'redirect cannot be read');
      }
      url = assertAllowedRemoteUrl(next);
    }
  }

  private async robotsAllow(url: URL, signal: AbortSignal): Promise<boolean> {
    const now = Date.now();
    let held = this.robots.get(url.origin);
    if (!held || held.until < now) {
      held = {
        until: now + ROBOTS_MS,
        text: await this.robotsOf(url.origin, signal),
      };
      if (this.robots.size >= MAX_HOSTS)
        this.robots.delete(this.robots.keys().next().value!);
      this.robots.set(url.origin, held);
    }
    return mayRead(held.text, AGENT, `${url.pathname}${url.search}`);
  }

  /** No such file closes nothing; one that cannot be had closes the site. */
  private async robotsOf(origin: string, signal: AbortSignal): Promise<string> {
    const { response } = await this.open(`${origin}/robots.txt`, signal, false);
    if (response.status >= 200 && response.status < 300)
      return (await this.body(response, MAX_ROBOTS_BYTES)).toString('utf8');
    response.abort();
    if (
      response.status >= 400 &&
      response.status < 500 &&
      response.status !== 429
    )
      return '';
    throw new PageRefusedError('ROBOTS', `robots.txt: HTTP ${response.status}`);
  }

  private async body(
    response: ImageFetchResponse,
    limit: number,
  ): Promise<Buffer> {
    const tooLarge = () => {
      response.abort();
      return new PageRefusedError('TOO_LARGE', `more than ${limit} bytes`);
    };
    if (Number(response.headers['content-length']) > limit) throw tooLarge();
    const chunks: Buffer[] = [];
    let total = 0;
    for await (const chunk of response.body) {
      total += chunk.length;
      if (total > limit) throw tooLarge();
      chunks.push(chunk);
    }
    return Buffer.concat(chunks, total);
  }

  private userAgent(): string {
    const contact =
      this.config.get<string>(IMAGE_FETCH_CONTACT)?.trim() ||
      DEFAULT_IMAGE_FETCH_CONTACT;
    return `${AGENT}/1.0 (${contact}; fact reading)`;
  }
}

/** The page's own alphabet: older Arabic sites are not in UTF-8. */
function decode(bytes: Buffer, type: string): string {
  const named =
    /charset=["']?([\w-]+)/i.exec(type)?.[1] ??
    /<meta[^>]{0,200}charset=["']?([\w-]+)/i.exec(
      bytes.subarray(0, 4_096).toString('latin1'),
    )?.[1];
  try {
    return new TextDecoder(named ?? 'utf-8').decode(bytes);
  } catch {
    return bytes.toString('utf8');
  }
}

function refusalOf(error: unknown, expired: boolean): PageRefusedError {
  if (error instanceof PageRefusedError) return error;
  if (error instanceof RemoteDestinationError)
    return new PageRefusedError('ADDRESS_NOT_ALLOWED', error.code);
  if (expired)
    return new PageRefusedError('TIMEOUT', `more than ${DEADLINE_MS} ms`);
  return new PageRefusedError(
    'FAILED',
    error instanceof Error ? error.message : String(error),
  );
}
