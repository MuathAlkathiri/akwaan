import { runtimeConfig } from "@/config/runtime-config";
import { bombPhoneId } from "./phone";
import type { Place, RegionKey } from "./regions";

/** «قنبلة أكوان»: what the server says, as its contract writes it. */
export interface Thrower {
  kind: "maqmaq" | "stranger" | "friend";
  name: string | null;
  region: RegionKey | null;
}

export interface RegionRow {
  key: RegionKey;
  place: number | null;
  rate: number;
  turns: number;
  blewUp: number;
  needed: number;
}

export interface Board {
  enabled: boolean;
  /** The post on X that results are replies to, as Admin set it. */
  postId?: string | null;
  blewUpToday: number;
  longestToday: number;
  last: { name: string | null; thrower: Thrower } | null;
  regions: RegionRow[];
  yesterdayWinner: RegionKey | null;
}

export interface ThrowState {
  throwId: string;
  to: "stranger" | "friend";
  state: "waiting" | "caught" | "survived" | "blew-up" | "expired";
  target: { name: string | null; region: RegionKey | null } | null;
  hops: { region: RegionKey | null }[];
  bomb: { count: number; blewUp: boolean };
  canName: boolean;
}

export interface Question {
  prompt: string;
  options: { id: string; text: string }[];
  imageUrl: string | null;
  /** Something is taken off its picture, which comes back with the answer. */
  partial?: boolean;
}

export interface Me {
  region: Place;
  regionFixed: boolean;
  openTurn: {
    turnId: string;
    stage: "caught" | "answering" | "throwing";
    count: number;
    skipsLeft?: number;
    /** `null` once it is answered. */
    question: Question | null;
    /** Only while answering. */
    secondsLeft: number | null;
  } | null;
  news: ThrowState[];
}

export interface Offer {
  offerId: string;
  count: number;
  from: Thrower;
  linkState: "none" | "ok" | "used" | "expired" | "unknown" | "own";
}

export interface Turn {
  turnId: string;
  count: number;
  /**
   * «تخطي», for this bomb. It also tells the server which of the turn's
   * questions the page speaks of. A server without skips does not send it.
   */
  skipsLeft?: number;
  question: Question;
}

/** A skip's reply: the next question, and the skipped one's whole picture. */
export interface SkippedTurn extends Turn {
  /** A server from before whole pictures does not send it. */
  skippedRevealUrl?: string | null;
}

export interface RegionPlace {
  key: RegionKey;
  place: number;
  moved: "up" | "down" | "same";
}

export interface Verdict {
  outcome: "survived" | "blew-up";
  correctOptionId: string;
  /**
   * The whole picture, when the question's had something taken off it. A
   * server from before whole pictures does not send it.
   */
  revealUrl?: string | null;
  count: number;
  regionPlace: RegionPlace | null;
}

export interface Signed {
  name: string;
  /** False when it has gone off on somebody else since: the board shows them. */
  shown: boolean;
}

export type BombErrorCode =
  | "BOMB_OFF"
  | "BOMB_OFFER_GONE"
  | "BOMB_TURN_OVER"
  | "BOMB_NAME_REFUSED"
  | "BOMB_BUSY"
  /** No answer at all, or one that is not the game's. */
  | "UNREACHABLE";

const CODES: readonly string[] = [
  "BOMB_OFF",
  "BOMB_OFFER_GONE",
  "BOMB_TURN_OVER",
  "BOMB_NAME_REFUSED",
  "BOMB_BUSY",
];

export class BombError extends Error {
  constructor(readonly code: BombErrorCode) {
    super(code);
  }
}

export const bombCode = (cause: unknown): BombErrorCode =>
  cause instanceof BombError ? cause.code : "UNREACHABLE";

/** A phone on a weak network is told so instead of being left waiting. */
const PATIENCE = 8000;

// `fetch`, not the site's client: that one carries a sign-in and sends whoever
// has an old one to the login page. Nobody here has an account.
async function call<T>(
  method: "GET" | "POST",
  path: string,
  body?: object,
): Promise<T> {
  const waiting = new AbortController();
  const timer = setTimeout(() => waiting.abort(), PATIENCE);
  try {
    const response = await fetch(`${runtimeConfig.apiBaseUrl}/bomb${path}`, {
      method,
      credentials: "omit",
      signal: waiting.signal,
      headers: {
        "x-bomb-phone": bombPhoneId(),
        ...(body && { "content-type": "application/json" }),
      },
      ...(body && { body: JSON.stringify(body) }),
    });
    const text = await response.text();
    const data: unknown = text ? JSON.parse(text) : null;
    if (response.ok) return data as T;
    const code = (data as { code?: unknown } | null)?.code;
    if (typeof code === "string" && CODES.includes(code))
      throw new BombError(code as BombErrorCode);
    throw new BombError(response.status === 429 ? "BOMB_BUSY" : "UNREACHABLE");
  } catch (cause) {
    throw cause instanceof BombError ? cause : new BombError("UNREACHABLE");
  } finally {
    clearTimeout(timer);
  }
}

/** For the calls the server lets a phone repeat: a lost reply costs no turn. */
async function again<T>(ask: () => Promise<T>): Promise<T> {
  for (const wait of [400, 1200]) {
    try {
      return await ask();
    } catch (cause) {
      if (bombCode(cause) !== "UNREACHABLE") throw cause;
      await new Promise((done) => setTimeout(done, wait));
    }
  }
  return ask();
}

const id = encodeURIComponent;

export const bombApi = {
  board: () => call<Board>("GET", "/board"),
  me: () => call<Me>("GET", "/me"),
  offer: (link?: string) =>
    call<Offer>("POST", "/offers", link ? { link } : {}),
  catch: (offerId: string, region: Place) =>
    again(() => call<Turn>("POST", "/turns", { offerId, region })),
  /**
   * Another question, for a picture that will not load: once, before the clock.
   * When the reply is lost or refused, the server is asked what it now holds,
   * so the page never shows one question while another is judged.
   */
  swap: async (turn: Turn): Promise<Turn> => {
    try {
      return await call<Turn>("POST", `/turns/${id(turn.turnId)}/swap`, {
        skipsLeft: turn.skipsLeft,
      });
    } catch {
      const { openTurn } = await again(() => call<Me>("GET", "/me"));
      return openTurn?.question
        ? { ...openTurn, question: openTurn.question }
        : turn;
    }
  },
  /** Another question and another clock. Sent again, it is the same one. */
  skip: ({ turnId, skipsLeft }: Turn) =>
    again(() =>
      call<SkippedTurn>("POST", `/turns/${id(turnId)}/skip`, { skipsLeft }),
    ),
  start: ({ turnId, skipsLeft }: Turn) =>
    again(() =>
      call<{ seconds: number }>("POST", `/turns/${id(turnId)}/start`, {
        skipsLeft,
      }),
    ),
  answer: ({ turnId, skipsLeft }: Turn, optionId: string | null) =>
    again(() =>
      call<Verdict>("POST", `/turns/${id(turnId)}/answer`, {
        optionId,
        skipsLeft,
      }),
    ),
  throwTo: (
    turnId: string,
    to: { to: "stranger" } | { to: "friend"; name: string },
  ) =>
    again(() =>
      call<{ throwId: string; link: string | null }>(
        "POST",
        `/turns/${id(turnId)}/throw`,
        to,
      ),
    ),
  thrown: (throwId: string) =>
    call<ThrowState>("GET", `/throws/${id(throwId)}`),
  confess: (turnId: string, name: string) =>
    call<Signed>("POST", `/turns/${id(turnId)}/name`, { name }),
  sign: (throwId: string, name: string) =>
    call<Signed>("POST", `/throws/${id(throwId)}/name`, { name }),
};

/** Never waited for: play does not need them. */
export function countBomb(
  event: "open" | "link-open" | "mini-press" | "share",
) {
  tell("/counts", { event });
}
export function seenNews(throwIds: string[]) {
  if (throwIds.length) tell("/news/seen", { throwIds });
}
function tell(path: string, body: object) {
  try {
    void fetch(`${runtimeConfig.apiBaseUrl}/bomb${path}`, {
      method: "POST",
      keepalive: true,
      credentials: "omit",
      headers: {
        "x-bomb-phone": bombPhoneId(),
        "content-type": "application/json",
      },
      body: JSON.stringify(body),
    }).catch(() => undefined);
  } catch {
    // A refused fetch costs a count, not the game.
  }
}

/** The page's own route: it reads where the request came from, keeps nothing. */
export async function guessPlace(): Promise<unknown> {
  try {
    const response = await fetch("/api/bomb-region");
    return ((await response.json()) as { region?: unknown }).region;
  } catch {
    return null;
  }
}
