import {
  spokenRivalsOf,
  type SpokenRivals,
} from '../../../common/utils/spoken-rivals.util';
import { normalizeAnswer } from '../../../common/utils/answer-normalization.util';
import {
  ChallengeAnswerMode,
  ContentItemStatus,
  ContentMediaType,
} from './world-content.constants';
import { WorldContentValidationError } from './world-content.errors';

/**
 * Bomb's authored bounds. World Content keeps no import edge into the legacy
 * question module, so the numbers live in this domain. Ten is the established
 * floor; the ceiling went from 15 to 30 so a fast game does not run out of
 * questions before a clock does (owner, 2026-12-27).
 */
export const BOMB_MIN_ITEMS = 10;
export const BOMB_MAX_ITEMS = 30;
/** What a Match plays when the stock allows it (owner, 2026-12-27). */
export const BOMB_ITEM_COUNT = 30;
export const BOMB_MAX_ANSWERS = 10;
/**
 * A text card can be right in many ways: «دولار، غير أمريكا» takes 26
 * countries, each with the spellings our players use. Every other item keeps
 * `BOMB_MAX_ANSWERS`.
 */
export const BOMB_TEXT_CARD_MAX_ANSWERS = 80;
export const BOMB_MAX_ANSWER_LENGTH = 120;
/** The longest sound a question may be (Music World, owner 2026-12-27). */
export const BOMB_MAX_CLIP_SECONDS = 3;

/**
 * Bomb authored content, expressed in the canonical World Content model.
 *
 * A Bomb challenge is an ordered run of 10–30 picture rounds. Rather than
 * inventing a payload that nests items inside one document, each item is an
 * ordinary ContentItem — one image in `media.assets`, its accepted answers in
 * `answerPayload.acceptedAnswers` — and the challenge is the ordered selection
 * of them. That is exactly how "مين اقرب" and "بدليل واحد" already work with
 * three items, so Bomb needs no new media format, no new schema, and no
 * migration: only a different cardinality.
 *
 * Order is the order of the selection. `contentItemIds` is gameplay order.
 *
 * The rules themselves are unchanged from the legacy Bomb policy — the same
 * bounds, the same normalization, the same duplicate rejection — because those
 * are established Bomb behaviour, not something this adaptation gets to decide.
 */
export interface BombAuthoredItem {
  id: string;
  prompt?: { ar?: string; en?: string };
  media?: {
    type?: string;
    assets?: Array<{ url?: string; altText?: string }>;
  };
  /** The picture with nothing taken off it, for after the answer. */
  revealMedia?: BombAuthoredItem['media'];
  answerPayload?: {
    mode?: string;
    acceptedAnswers?: string[];
  };
  status?: string;
  /** Its picture is a text the engine drew (`isTextCardPayload`). */
  textCard?: boolean;
  /** `mechanicPayload.drawTags`: its family's bank is a checked list. */
  drawTags?: readonly string[];
  /** Asked in black and white (`BLACK_AND_WHITE_PRESENTATION`). */
  grey?: boolean;
}

/**
 * Whether an item is a text card (D-140): its picture is a text the Content
 * Engine drew, kept as `mechanicPayload.bombTextCard.text`.
 */
export function isTextCardPayload(mechanicPayload: unknown): boolean {
  const text = (
    mechanicPayload as { bombTextCard?: { text?: unknown } } | null | undefined
  )?.bombTextCard?.text;
  return typeof text === 'string' && Boolean(text.trim());
}

/** The most names an item may accept: a text card's, or everyone else's. */
export const bombMaxAnswers = (textCard: boolean | undefined): number =>
  textCard ? BOMB_TEXT_CARD_MAX_ANSWERS : BOMB_MAX_ANSWERS;

export interface BombRuntimeMedia {
  type: 'none' | 'image' | 'audio';
  url?: string;
  altText?: string;
}

export interface BombRuntimeItem {
  /** This item's own question, not the run's. */
  prompt: string;
  media?: BombRuntimeMedia;
  /**
   * Kept for backward compatibility with older Bomb runtime consumers.
   * Equal to image URL when media type is image, or empty string otherwise.
   */
  imageUrl: string;
  altText: string;
  acceptedAnswers: string[];
  /**
   * The whole picture, which takes the asked one's place once the question is
   * closed. It shows the answer: private until then, like the answers.
   */
  revealUrl?: string;
  /** Answered with a country or a currency: no other one may win it. */
  rivals?: SpokenRivals;
  /** Its picture loses its colours until the answer is out. */
  grey?: true;
}

/** Every failure surfaces as a coded issue so the admin sees what to fix. */
function reject(code: string, message: string): never {
  throw new WorldContentValidationError([{ code, message }], message);
}

/** Resolves and validates media according to Bomb's multimodal contract. */
function mediaOf(
  item: BombAuthoredItem,
  position: number,
): { problem?: BombItemProblem; media: BombRuntimeMedia } {
  const type = item.media?.type ?? ContentMediaType.NONE;

  if (type === ContentMediaType.NONE || !item.media) {
    return { media: { type: 'none' } };
  }

  if (type === ContentMediaType.IMAGE) {
    const asset = item.media.assets?.[0];
    const url = asset?.url?.trim();
    if (!url) {
      return {
        problem: {
          code: 'BOMB_ITEM_IMAGE_URL_REQUIRED',
          message: `Item ${position} has image media type but is missing a valid image URL.`,
        },
        media: { type: 'image' },
      };
    }
    return {
      media: {
        type: 'image',
        url,
        altText: asset?.altText?.trim() ?? '',
      },
    };
  }

  if (type === ContentMediaType.AUDIO) {
    const asset = item.media.assets?.[0];
    const url = asset?.url?.trim();
    if (!url) {
      return {
        problem: {
          code: 'BOMB_ITEM_AUDIO_URL_REQUIRED',
          message: `Item ${position} has audio media type but is missing a valid audio URL.`,
        },
        media: { type: 'audio' },
      };
    }
    return {
      media: {
        type: 'audio',
        url,
        altText: asset?.altText?.trim() ?? '',
      },
    };
  }

  return {
    problem: {
      code: 'BOMB_ITEM_MEDIA_UNSUPPORTED',
      message: `Item ${position} has media type '${type}' which is not supported in Bomb (supported: none, image, audio).`,
    },
    media: { type: 'none' },
  };
}

/** The whole picture behind one that was asked with something taken off. */
function revealUrlOf(
  item: BombAuthoredItem,
  asked: BombRuntimeMedia,
): string | undefined {
  const url =
    item.revealMedia?.type === ContentMediaType.IMAGE
      ? item.revealMedia.assets?.[0]?.url?.trim()
      : undefined;
  return asked.type === 'image' && url && url !== asked.url ? url : undefined;
}

/** One coded reason an authored Bomb item cannot be played. */
export interface BombItemProblem {
  code: string;
  message: string;
}

/**
 * The **per-item** half of the Bomb contract, and the only home for it.
 *
 * Authoring validates one item at a time; a launch validates the ordered run.
 * Both ask this same function, which is what guarantees the invariant that
 * matters: an item the admin form accepted cannot later fail a launch because of
 * its own shape. Only the run-level rules — the 10–30 count and distinctness —
 * live in `buildBombRuntimeItems`, because a single item cannot satisfy them.
 *
 * Returns the runtime projection when the item is playable, so the launch path
 * derives its values from the same pass that validated them.
 */
export function readBombItem(
  item: BombAuthoredItem,
  position: number,
): { problems: BombItemProblem[]; value: BombRuntimeItem | null } {
  const problem = (code: string, message: string) => ({
    problems: [{ code, message }],
    value: null,
  });

  if (item.status && item.status !== ContentItemStatus.READY) {
    return problem(
      'BOMB_ITEM_NOT_READY',
      `Item ${position} is not ready and cannot be played.`,
    );
  }

  const { problem: mediaProblem, media } = mediaOf(item, position);
  if (mediaProblem) {
    return { problems: [mediaProblem], value: null };
  }

  if (
    item.answerPayload?.mode &&
    item.answerPayload.mode !== ChallengeAnswerMode.MATCH
  ) {
    return problem(
      'BOMB_ITEM_ANSWER_MODE_INVALID',
      `Item ${position} must use a match answer; Bomb grades typed text.`,
    );
  }

  const authored = item.answerPayload?.acceptedAnswers ?? [];
  const maxAnswers = bombMaxAnswers(item.textCard);
  if (!authored.length || authored.length > maxAnswers) {
    return problem(
      'BOMB_ITEM_ANSWERS_INVALID',
      `Item ${position} needs 1–${maxAnswers} accepted answers.`,
    );
  }

  // Normalized here, once, so gameplay compares like with like. Two spellings
  // that normalize to the same string are a duplicate, not two answers.
  const seen = new Set<string>();
  const acceptedAnswers: string[] = [];
  for (const raw of authored) {
    const display = String(raw ?? '').trim();
    const normalized = normalizeAnswer(display);
    if (!normalized || display.length > BOMB_MAX_ANSWER_LENGTH) {
      return problem(
        'BOMB_ITEM_ANSWER_INVALID',
        `Item ${position} has an answer that is empty or longer than ${BOMB_MAX_ANSWER_LENGTH} characters.`,
      );
    }
    if (seen.has(normalized)) {
      return problem(
        'BOMB_ITEM_ANSWER_DUPLICATE',
        `Item ${position} repeats the same answer.`,
      );
    }
    seen.add(normalized);
    acceptedAnswers.push(display);
  }

  const prompt = item.prompt?.ar?.trim();
  if (!prompt) {
    return problem(
      'BOMB_ITEM_PROMPT_REQUIRED',
      `Item ${position} needs an Arabic prompt.`,
    );
  }

  const rivals = spokenRivalsOf(acceptedAnswers, item.drawTags);
  const revealUrl = revealUrlOf(item, media);
  return {
    problems: [],
    value: {
      prompt,
      media,
      imageUrl: media.type === 'image' ? (media.url ?? '') : '',
      altText: media.altText ?? '',
      acceptedAnswers,
      ...(revealUrl ? { revealUrl } : {}),
      ...(rivals ? { rivals } : {}),
      ...(item.grey && media.type === 'image' ? { grey: true as const } : {}),
    },
  };
}

/**
 * Validate an ordered Bomb selection and reduce it to the runtime item list.
 *
 * Returns the shape the existing Bomb plugin already expects, so the domain
 * plugin never learns what a ContentItem is — the adapter boundary lives here.
 *
 * A replay plays only the pictures the original showed, however few, so it
 * alone may start below the authored minimum.
 */
export function buildBombRuntimeItems(
  items: BombAuthoredItem[],
  options: { replay?: boolean } = {},
): BombRuntimeItem[] {
  const minimum = options.replay ? 1 : BOMB_MIN_ITEMS;
  if (items.length < minimum || items.length > BOMB_MAX_ITEMS) {
    reject(
      'BOMB_ITEM_COUNT_INVALID',
      `Bomb needs ${minimum}–${BOMB_MAX_ITEMS} ordered items, received ${items.length}.`,
    );
  }

  if (new Set(items.map((item) => item.id)).size !== items.length) {
    reject(
      'BOMB_ITEMS_NOT_DISTINCT',
      'A Bomb challenge cannot play the same item twice.',
    );
  }

  return items.map((item, index) => {
    const { problems, value } = readBombItem(item, index + 1);
    if (!value) reject(problems[0].code, problems[0].message);
    return value;
  });
}
