import { QASSA_ATHAR_PAYLOAD_VARIANT } from '../../live-game-sessions/domain/qassa-athar-content';
import type {
  FactQuestion,
  RetrievedFactEvidence,
} from './fact-verification.types';
import { SOCIAL_SITES } from './saudi-evidence';
import { onSite, siteOf } from './site-of';

const plain = (text: string) =>
  text
    .normalize('NFKC')
    // Tashkeel and tatweel: «سوّتها» is «سوتها».
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x660))
    .replace(/\s+/g, ' ')
    .trim();

const WHICH = /(?:^|\s)(?:اي|وش|ايش|مين|من|وين)(?=\s)/;
/** «ما» before what someone did, not the «ما» of «اول ما طلع» or «كل ما». */
const NEVER =
  /(?<!(?:^|\s)(?:اول|كل|بعد|قبل|مثل|زي|يوم|وقت))\sما\s+(?:عمر|قد\s|سو|باع|صنع|نزل|طلع|انتج|جرب|دخل|كان|اخترع|اشتغل)/;

/** «أي وحدة ما سوّتها ليغو؟»: right only if every other option is real. */
export function asksWhichNever(prompt: string): boolean {
  const text = plain(prompt);
  return WHICH.test(text) && NEVER.test(text);
}

const numbersIn = (text: string) =>
  plain(text)
    .replace(/(\d)[,٬](?=\d{3})/g, '$1')
    .match(/\d+(?:\.\d+)?/g) ?? [];

/** Whether the prompt or the answer states a number this claim is about. */
export function questionStatesNumberOf(
  claim: string,
  question: FactQuestion,
): boolean {
  const stated = new Set(
    numbersIn([question.prompt, ...question.answers].join(' ')),
  );
  return numbersIn(claim).some((number) => stated.has(number));
}

/** Where anyone posts, beside the sites a trend is looked for on. */
const MORE_SOCIAL_SITES = [
  'youtu.be',
  'fb.com',
  'fb.watch',
  't.co',
  'redd.it',
  'reddit.com',
  'pin.it',
  'tumblr.com',
  'linkedin.com',
  'quora.com',
  'medium.com',
];

/**
 * A post anyone can write. One Instagram post about a «luxury passenger
 * aircraft» blocked «وش اللي ما باعته لامبورغيني؟» (re-trial 2026-12-30). An
 * official account counts as one too: nothing here can tell whose it is.
 */
export function isSocialSource(row: Pick<RetrievedFactEvidence, 'url'>) {
  return (
    onSite(row.url, SOCIAL_SITES) ||
    onSite(row.url, MORE_SOCIAL_SITES) ||
    // pinterest.com, pinterest.co.uk, pinterest.ca…
    siteOf(row.url).startsWith('pinterest.')
  );
}

/** «Crocs has produced soccer-style cleats?? unverified». */
export const writerDoubts = (claim: string): boolean =>
  /[?؟]{2,}|\bunverified\b/i.test(claim);

const CURRENT_FOR_MS = 365 * 86_400_000;

/** Speaks for the value as it is now: whoever sets it, or a page of this year. */
export function isCurrentSource(row: RetrievedFactEvidence): boolean {
  if (row.official) return true;
  const published = Date.parse(row.publishedAt ?? '');
  return Date.parse(row.retrievedAt) - published <= CURRENT_FOR_MS;
}

/** The question a draft asks, for whoever reads its claims. */
export function factQuestionOf(draft: unknown): FactQuestion {
  const { prompt, answerPayload, mechanicPayload } = (draft ?? {}) as {
    mechanicPayload?: {
      variant?: unknown;
      values?: { weightKg?: unknown } | null;
    } | null;
    prompt?: { ar?: unknown } | null;
    answerPayload?: {
      acceptedAnswers?: unknown;
      correctValue?: unknown;
      correctOptionId?: unknown;
      options?: unknown;
    } | null;
  };
  const options = (
    Array.isArray(answerPayload?.options) ? answerPayload.options : []
  ) as Array<{ id?: unknown; label?: { ar?: unknown } }>;
  const labelOf = (option?: (typeof options)[number]) =>
    typeof option?.label?.ar === 'string' ? option.label.ar : '';
  const right = labelOf(
    options.find((option) => option.id === answerPayload?.correctOptionId),
  );
  const accepted = Array.isArray(answerPayload?.acceptedAnswers)
    ? answerPayload.acceptedAnswers.filter(
        (answer): answer is string => typeof answer === 'string',
      )
    : [];
  const animal = mechanicPayload?.variant === QASSA_ATHAR_PAYLOAD_VARIANT;
  const weight = mechanicPayload?.values?.weightKg;
  return {
    ...(animal ? { everyClaimShown: true } : {}),
    ...(animal && typeof weight === 'number'
      ? { typicalWeightKg: weight }
      : {}),
    prompt: typeof prompt?.ar === 'string' ? prompt.ar : '',
    answers: [
      ...accepted,
      ...(typeof answerPayload?.correctValue === 'number'
        ? [String(answerPayload.correctValue)]
        : []),
      ...(right ? [right] : []),
    ],
    ...(options.length ? { options: options.map(labelOf) } : {}),
  };
}
