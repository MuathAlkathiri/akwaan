import { createHash } from 'crypto';
import { normalizeAnswer } from '../../../common/utils/answer-normalization.util';
import { playerTagOf } from '../../world-content/domain/draw-people';
import { bombMaxAnswers } from '../../world-content/domain/bomb-content.policy';
import {
  DRAW_TAG_MAX_LENGTH,
  DRAW_TAGS_MAX,
  drawTagsOf,
} from '../../world-content/domain/draw-tags';
import {
  CLOSEST_ANSWER_LABEL_MAX_LENGTH,
  CLOSEST_PICTURE_SECONDS,
  CLOSEST_UNIT_PLURAL_MAX_LENGTH,
} from '../../world-content/domain/world-content.types';
import { TEXT_CARD_MAX_LENGTH } from './bomb-text-card';
import {
  pinnedMediaOf,
  type CandidateAudioIntent,
  type CandidateMediaIntent,
  type PinnedMedia,
} from './candidate-media-intent';
import { FAMILY_BANK_ENTITY_PREFIX } from './content-identity.policy';
import {
  familyBankSoundOf,
  SOUND_LENGTH_TOLERANCE_SECONDS,
  type FamilyBankSound,
} from './sound-length';
import type { FamilyBankSong } from './song-sound';
import type {
  ClaimVerificationResult,
  FactVerificationResult,
} from './fact-verification.types';

/**
 * A family's fixed items, carried by the Scope's catalog (`"bank"` on the
 * family). The engine draws one entry per slot before the model is asked and
 * writes what the entry fixes over whatever the model wrote: the question
 * when the entry has one, the options of a multiple-choice question, the
 * number and slider of a «مين أقرب» question. The model words what is left.
 *
 * Why (animals/wild, rounds 1 and 2): the catalog stated the option rule —
 * no wrong option inside another, none the same thing as another, the
 * source's qualifier kept — and the model broke it in one question of three,
 * then two of three («الأسد الزعيم» beside «الذكر صاحب اللبدة», «الفواكه
 * وحدها» beside «النبات وأوراقه»). A rule a model is asked to follow is a
 * hope; options the engine writes are a fact. The same holds for a number's
 * wording («كم يوم تحمل أنثى الكنغر تقريبًا؟») and for which measures a batch
 * draws.
 *
 * Opt-in: a family without a bank is generated exactly as before.
 */
/**
 * The «مين أقرب» sliders a bank entry can fix (the catalog's
 * `closestSliderMode` values that carry a number).
 *
 * - `numeric-range` (the default when `mode` is absent): a bare number line.
 * - `numeric-references`: the same number line, its two ends named after two
 *   real references whose values are `min` and `max`; the target falls
 *   strictly between them. Stored as a `numeric-range` slider with anchors,
 *   which is how the runtime and the screen read it.
 * - `between-anchors`: a bare position line with a label at each end and no
 *   number anywhere, so no unit; the target is kept off its middle fifth.
 */
export const FAMILY_BANK_SLIDER_MODES = [
  'numeric-range',
  'numeric-references',
  'between-anchors',
] as const;
export type FamilyBankSliderMode = (typeof FAMILY_BANK_SLIDER_MODES)[number];

export interface FamilyBankSlider {
  /** Absent: `numeric-range`, as every bank written before the modes. */
  mode?: FamilyBankSliderMode;
  min: number;
  max: number;
  step: number;
  /** Required on a numeric slider; a `between-anchors` line shows none. */
  unit?: string;
  /** Beside `unit`: what 3 to 10 of it are called («7 دول», «11 دولة»). */
  unitPlural?: string;
  /**
   * The number is a year, shown as it is written (1994, not 1,994). Only on a
   * bare number line, and in place of the unit.
   */
  displayFormat?: 'calendar-year';
  /** `numeric-references` / `between-anchors`: the label at `min`. */
  leftAnchor?: string;
  /** `numeric-references` / `between-anchors`: the label at `max`. */
  rightAnchor?: string;
  /**
   * `between-anchors` only: the answer in words, shown on the reveal. The
   * bank writes it on the entry, beside `correctValue`.
   */
  answerLabel?: string;
  /**
   * A bare number line beside the entry's own `picture`: the picture is taken
   * away after this many whole seconds, before anyone answers.
   */
  pictureSeconds?: number;
}

/** A slider whose two ends carry labels. */
export const isAnchoredBankSlider = (slider: FamilyBankSlider): boolean =>
  slider.mode === 'numeric-references' || slider.mode === 'between-anchors';

/** One source's own words for the entry's fact, as Data recorded them. */
export interface FamilyBankReading {
  /** The source's name («Animal Diversity Web»). */
  source: string;
  url?: string;
  /** The page's wording, quoted. */
  quote: string;
}

export interface FamilyBankEntry {
  /** Never drawn again once the library holds it, in a manual batch too. */
  once?: boolean;
  /** Stable kebab-case key, unique in the family. */
  key: string;
  /** The template (variant key) this entry is drawn for; absent: any. */
  variant?: string;
  /**
   * What the item is about, in a sentence the model writes from. It is also
   * the item's concept: the engine writes it over the model's.
   */
  brief: string;
  /**
   * Names of the entry's subject («الغوريلا», «gorilla»). A draft whose own
   * concept (or own question, where the entry fixes none) names none of them
   * is about something else and is refused (animals/wild round 3: a gorilla
   * question was saved with the model's hyena concept and hyena claims).
   */
  subject?: string[];
  /**
   * The sources' own words for the fact. Given, they are the item's
   * `factualClaims` — what the fact check reads — instead of whatever the
   * model wrote (round 3: «commonly cited as about 62 km/h», a figure no
   * source states). A number entry must carry at least one.
   */
  readings?: FamilyBankReading[];
  /** The question, word for word, when its wording is not the model's. */
  prompt?: string;
  /**
   * القنبلة text card (D-140): the card's exact text, when authored explicitly
   * instead of embedded in `brief`. Non-empty, at most 160 characters.
   */
  cardText?: string;
  /** Multiple choice: the options, the correct one first. */
  options?: string[];
  /**
   * Multiple choice: why each wrong option tempts a player, in the order of
   * `options` after the correct one. Given, it is the item's
   * `distractorRationale` instead of the model's reasons (Families wrote
   * them with the option set).
   */
  reasons?: string[];
  /**
   * A typed answer (القنبلة): the names a player may type, the head first
   * (GTA «وجه الشخصية» 2026-12-12: «CJ», «Carl Johnson», «سي جي»). Given,
   * they are the item's `acceptedAnswers` instead of the model's, so a bomb
   * question's answer is the bank's as much as a multiple choice's options.
   */
  accepted?: string[];
  /**
   * Shared by questions that must not meet in one challenge, of this family
   * or another (`draw-tags.ts`): one of them would answer the other.
   */
  tags?: string[];
  /** The song that plays with the question (`BANK_SONG_FAMILY_KEYS`). */
  song?: FamilyBankSong;
  /**
   * A photo question: what its picture must show, and what must not be in
   * it. Given, the photo check goes by these words, whatever the writer of
   * the item wrote.
   */
  pictureShows?: string;
  pictureHides?: string[];
  /**
   * The exact picture the question is about, with the page that shows it: «how
   * many are in it?» is true of one file only. It is fetched as it is; nothing
   * is searched for and no other picture takes its place.
   */
  picture?: PinnedMedia;
  /**
   * The same picture with nothing taken off it, when `picture` hides what is
   * asked (a card without its rating). Written as the item's `revealMedia`:
   * the room sees it once the answer is settled.
   */
  wholePicture?: PinnedMedia;
  /**
   * «مين أقرب»: the exact recording the question is about. It plays only how
   * the sound begins; the whole of it is heard at the reveal, and its length
   * is the answer (`reveal-sound.ts`).
   */
  sound?: FamilyBankSound;
  /**
   * A colour question («تذكّر لون باص لندن»): the part of the photo whose
   * colour is the answer. Given, that part is measured, whatever part the
   * writer of the item named.
   */
  colourTargetPart?: string;
  /** «مين أقرب»: the answer on the slider. */
  correctValue?: number;
  slider?: FamilyBankSlider;
  /**
   * How hard the entry is, when Data rated it (GTA «وجه الشخصية»: how famous
   * the character is). Given, the planner prefers an entry at the slot's own
   * difficulty and the item carries the entry's. Absent: as before.
   */
  difficulty?: FamilyBankDifficulty;
}

export const FAMILY_BANK_DIFFICULTIES = ['easy', 'medium', 'hard'] as const;
export type FamilyBankDifficulty = (typeof FAMILY_BANK_DIFFICULTIES)[number];

const KEY = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_OPTIONS = 4;
const MAX_UNIT_LENGTH = 40;
const MAX_ACCEPTED_LENGTH = 120;
/** The screen's limit on an anchor label (`CLOSEST_SLIDER_ANCHORS_INVALID`). */
const MAX_ANCHOR_LENGTH = 80;
/**
 * Half-width of the centre band a `between-anchors` target may not fall in,
 * as a share of the line. The screen's `CLOSEST_ANCHOR_CENTRE_BAND`, kept here
 * because the domain does not reach into the application layer: an entry the
 * screen would block is a catalog error, refused when the catalog is read.
 */
const ANCHOR_CENTRE_BAND = 0.1;

const text = (value: unknown): string | undefined =>
  typeof value === 'string' && value.trim() ? value.trim() : undefined;

const finite = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

/** Comparable words of an option: normalized, «ال» off every word. */
function optionWords(label: string): string[] {
  return normalizeAnswer(label)
    .split(' ')
    .map((word) => word.replace(/^ال(?=[؀-ۿ]{2})/u, ''))
    .filter(Boolean);
}

/**
 * The first pair `[inner, outer]` of option indexes where every word of one
 * option is in the longer other («الذكر» inside «الذكر صاحب اللبدة»). `null`
 * when every option stands apart. Two options that read the same are the
 * duplicate check's to report; two that mean the same thing in different
 * words are not caught here — that is what a fixed option set is for.
 */
export function nestedOptionPair(
  labels: readonly string[],
): [number, number] | null {
  const words = labels.map(optionWords);
  for (let i = 0; i < words.length; i += 1) {
    for (let j = 0; j < words.length; j += 1) {
      if (i === j || words[i].length === 0) continue;
      const outer = new Set(words[j]);
      if (
        words[i].length < words[j].length &&
        words[i].every((word) => outer.has(word))
      )
        return [i, j];
    }
  }
  return null;
}

/** On the slider's grid, from its minimum. */
function onStep(value: number, slider: FamilyBankSlider): boolean {
  const steps = (value - slider.min) / slider.step;
  return Math.abs(steps - Math.round(steps)) <= 1e-8;
}

/**
 * The family's bank as the catalog wrote it, checked; or the reason it
 * cannot be used. A bank that breaks its own rules is a catalog error, so the
 * family does not resolve rather than generate around it.
 */
export function parseFamilyBank(
  raw: unknown,
  family: { answerModes?: readonly string[]; variantKeys: readonly string[] },
): { entries: FamilyBankEntry[] } | { error: string } {
  if (!Array.isArray(raw) || raw.length === 0)
    return { error: 'bank must be a non-empty array' };
  const multipleChoice = family.answerModes?.includes('multiple_choice');
  const closest = family.answerModes?.includes('closest');
  const match = family.answerModes?.includes('match');
  const entries: FamilyBankEntry[] = [];
  const keys = new Set<string>();
  for (const [index, item] of raw.entries()) {
    const at = `bank[${index}]`;
    if (!item || typeof item !== 'object')
      return { error: `${at} must be an object` };
    const value = item as Record<string, unknown>;
    const key = text(value.key);
    if (!key || !KEY.test(key) || keys.has(key))
      return { error: `${at} needs a unique kebab-case key` };
    keys.add(key);
    const brief = text(value.brief);
    if (!brief) return { error: `${at} (${key}) needs a brief` };
    const variant = text(value.variant);
    if (
      value.variant !== undefined &&
      (!variant || !family.variantKeys.includes(variant))
    )
      return {
        error: `${at} (${key}) names a variant the family does not have`,
      };
    if (value.prompt !== undefined && !text(value.prompt))
      return { error: `${at} (${key}) has an empty prompt` };
    let cardText: string | undefined;
    if (value.cardText !== undefined) {
      const parsedCardText = text(value.cardText);
      if (!parsedCardText || parsedCardText.length > TEXT_CARD_MAX_LENGTH)
        return {
          error: `${at} (${key}) needs a non-empty cardText of at most ${TEXT_CARD_MAX_LENGTH} characters`,
        };
      cardText = parsedCardText;
    }
    let subject: string[] | undefined;
    if (value.subject !== undefined) {
      const names = Array.isArray(value.subject) ? value.subject.map(text) : [];
      if (!names.length || names.some((name) => !name))
        return {
          error: `${at} (${key}) needs a non-empty list of subject names`,
        };
      subject = names as string[];
    }
    let readings: FamilyBankReading[] | undefined;
    if (value.readings !== undefined) {
      const rows = Array.isArray(value.readings) ? value.readings : [];
      const parsed = rows.map((row) => {
        const reading = (row ?? {}) as Record<string, unknown>;
        const source = text(reading.source);
        const quote = text(reading.quote);
        const url = text(reading.url);
        if (!source || !quote) return null;
        if (reading.url !== undefined && !(url && /^https:\/\//i.test(url)))
          return null;
        return { source, ...(url ? { url } : {}), quote };
      });
      if (!parsed.length || parsed.some((reading) => !reading))
        return {
          error: `${at} (${key}) needs readings of {source, quote, url?} with an https url`,
        };
      readings = parsed as FamilyBankReading[];
    }
    if (
      value.difficulty !== undefined &&
      !FAMILY_BANK_DIFFICULTIES.includes(
        value.difficulty as FamilyBankDifficulty,
      )
    )
      return {
        error: `${at} (${key}) has a difficulty other than easy, medium or hard`,
      };
    let tags: string[] | undefined;
    if (value.tags !== undefined) {
      const words = Array.isArray(value.tags) ? value.tags.map(text) : [];
      if (
        !words.length ||
        words.length > DRAW_TAGS_MAX ||
        words.some((tag) => !tag || tag.length > DRAW_TAG_MAX_LENGTH)
      )
        return {
          error: `${at} (${key}) needs 1 to ${DRAW_TAGS_MAX} tags of at most ${DRAW_TAG_MAX_LENGTH} characters`,
        };
      tags = words as string[];
    }
    let song: FamilyBankSong | undefined;
    if (value.song !== undefined) {
      const named = (value.song ?? {}) as Record<string, unknown>;
      const { trackId } = named;
      const title = text(named.title);
      const singer = text(named.singer);
      if (
        !Number.isInteger(trackId) ||
        Number(trackId) <= 0 ||
        !title ||
        !singer
      )
        return {
          error: `${at} (${key}) needs a song of {trackId, title, singer}`,
        };
      const check = text(named.check);
      song = {
        trackId: Number(trackId),
        title,
        singer,
        ...(check ? { check } : {}),
      };
    }
    const pictureShows = text(value.pictureShows);
    const pictureHides = Array.isArray(value.pictureHides)
      ? value.pictureHides.map(text)
      : [];
    if (
      (value.pictureShows !== undefined && !pictureShows) ||
      (value.pictureHides !== undefined &&
        (!pictureHides.length || pictureHides.some((thing) => !thing)))
    )
      return {
        error: `${at} (${key}) needs a sentence on what its picture shows and a list of what it must not`,
      };
    const picture = pinnedMediaOf(value.picture);
    if (value.picture !== undefined && !picture)
      return {
        error: `${at} (${key}) needs a picture of {url, pageUrl, licence, author?} with https addresses`,
      };
    const wholePicture = pinnedMediaOf(value.wholePicture);
    if (
      value.wholePicture !== undefined &&
      (!wholePicture || !picture || wholePicture.url === picture.url)
    )
      return {
        error: `${at} (${key}) needs a wholePicture like its picture, at another address, and only beside one`,
      };
    const sound = familyBankSoundOf(value.sound);
    if (
      value.sound !== undefined &&
      (!sound ||
        picture ||
        !finite(value.correctValue) ||
        Math.abs(sound.fullSeconds - value.correctValue) >
          SOUND_LENGTH_TOLERANCE_SECONDS)
    )
      return {
        error: `${at} (${key}) needs a sound of {youtubeVideoId, startSeconds, fullSeconds} whose full length is within half a second of its correctValue`,
      };
    const colourTargetPart = text(value.colourTargetPart);
    if (value.colourTargetPart !== undefined && !colourTargetPart)
      return {
        error: `${at} (${key}) names no part of its picture to measure`,
      };
    const entry: FamilyBankEntry = {
      key,
      ...(variant ? { variant } : {}),
      ...(value.difficulty !== undefined
        ? { difficulty: value.difficulty as FamilyBankDifficulty }
        : {}),
      brief,
      ...(subject ? { subject } : {}),
      ...(readings ? { readings } : {}),
      ...(text(value.prompt) ? { prompt: text(value.prompt) } : {}),
      ...(cardText ? { cardText } : {}),
      ...(tags ? { tags } : {}),
      ...(song ? { song } : {}),
      ...(pictureShows ? { pictureShows } : {}),
      ...(pictureHides.length
        ? { pictureHides: pictureHides as string[] }
        : {}),
      ...(picture ? { picture } : {}),
      ...(wholePicture ? { wholePicture } : {}),
      ...(sound ? { sound } : {}),
      ...(colourTargetPart ? { colourTargetPart } : {}),
    };

    if (value.options !== undefined) {
      if (!multipleChoice)
        return {
          error: `${at} (${key}) has options on a family that is not multiple choice`,
        };
      const options = Array.isArray(value.options)
        ? value.options.map(text)
        : [];
      if (
        options.length < 2 ||
        options.length > MAX_OPTIONS ||
        options.some((option) => !option)
      )
        return {
          error: `${at} (${key}) needs 2 to ${MAX_OPTIONS} non-empty options`,
        };
      const labels = options as string[];
      if (new Set(labels.map(normalizeAnswer)).size !== labels.length)
        return { error: `${at} (${key}) has two options that read the same` };
      const nested = nestedOptionPair(labels);
      if (nested)
        return {
          error: `${at} (${key}): «${labels[nested[0]]}» is contained in «${labels[nested[1]]}»`,
        };
      entry.options = labels;
    }
    if (value.accepted !== undefined) {
      if (!match)
        return {
          error: `${at} (${key}) has accepted answers on a family not answered by match`,
        };
      if (entry.options)
        return {
          error: `${at} (${key}) has both options and accepted answers`,
        };
      const names = Array.isArray(value.accepted)
        ? value.accepted.map(text)
        : [];
      const maxAccepted = bombMaxAnswers(Boolean(cardText));
      if (
        names.length < 1 ||
        names.length > maxAccepted ||
        names.some((name) => !name || name.length > MAX_ACCEPTED_LENGTH)
      )
        return {
          error: `${at} (${key}) needs 1 to ${maxAccepted} accepted answers of at most ${MAX_ACCEPTED_LENGTH} characters`,
        };
      if (new Set(names).size !== names.length)
        return { error: `${at} (${key}) lists an accepted answer twice` };
      entry.accepted = names as string[];
    }
    if (value.reasons !== undefined) {
      const reasons = Array.isArray(value.reasons)
        ? value.reasons.map(text)
        : [];
      if (
        !entry.options ||
        reasons.length !== entry.options.length - 1 ||
        reasons.some((reason) => !reason)
      )
        return {
          error: `${at} (${key}) needs one reason per wrong option`,
        };
      entry.reasons = reasons as string[];
    }

    const answerLabel = text(value.answerLabel);
    if (
      value.answerLabel !== undefined &&
      (!answerLabel ||
        answerLabel.length > CLOSEST_ANSWER_LABEL_MAX_LENGTH ||
        (value.slider as { mode?: unknown } | undefined)?.mode !==
          'between-anchors')
    )
      return {
        error: `${at} (${key}): an answerLabel is the answer in words of a between-anchors slider, at most ${CLOSEST_ANSWER_LABEL_MAX_LENGTH} characters`,
      };

    if (value.correctValue !== undefined || value.slider !== undefined) {
      if (!closest)
        return {
          error: `${at} (${key}) has a number on a family that is not closest`,
        };
      const slider = value.slider as
        | (Partial<Omit<FamilyBankSlider, 'mode'>> & { mode?: unknown })
        | undefined;
      if (
        slider?.mode !== undefined &&
        !FAMILY_BANK_SLIDER_MODES.includes(slider.mode as FamilyBankSliderMode)
      )
        return {
          error: `${at} (${key}) has a slider mode other than ${FAMILY_BANK_SLIDER_MODES.join(', ')}`,
        };
      const mode = slider?.mode as FamilyBankSliderMode | undefined;
      const anchored =
        mode === 'numeric-references' || mode === 'between-anchors';
      const unit = text(slider?.unit);
      const unitPlural = text(slider?.unitPlural);
      if (
        !finite(value.correctValue) ||
        !slider ||
        !finite(slider.min) ||
        !finite(slider.max) ||
        !finite(slider.step) ||
        slider.step <= 0 ||
        slider.min >= slider.max
      )
        return {
          error: `${at} (${key}) needs a correctValue and a slider {min, max, step, unit}`,
        };
      if (
        slider.unitPlural !== undefined &&
        (!unit ||
          !unitPlural ||
          unitPlural.length > CLOSEST_UNIT_PLURAL_MAX_LENGTH ||
          mode === 'between-anchors')
      )
        return {
          error: `${at} (${key}): a unitPlural goes beside the unit of a number, in at most ${CLOSEST_UNIT_PLURAL_MAX_LENGTH} characters`,
        };
      const year = slider.displayFormat === 'calendar-year';
      if (
        slider.displayFormat !== undefined &&
        (!year || anchored || slider.unit !== undefined)
      )
        return {
          error: `${at} (${key}): a slider's displayFormat is calendar-year, on a bare number line without a unit`,
        };
      // A position line shows no number at all; every other slider does, and
      // a year is the one number that needs no unit.
      if (year) {
        if (
          !Number.isInteger(value.correctValue) ||
          !Number.isInteger(slider.min) ||
          !Number.isInteger(slider.step)
        )
          return { error: `${at} (${key}): a year is a whole number` };
      } else if (mode === 'between-anchors') {
        if (slider.unit !== undefined)
          return {
            error: `${at} (${key}): a between-anchors slider shows no number, so it takes no unit`,
          };
      } else if (!unit || unit.length > MAX_UNIT_LENGTH) {
        return {
          error: `${at} (${key}) needs a correctValue and a slider {min, max, step, unit}`,
        };
      }
      const { pictureSeconds } = slider;
      if (
        pictureSeconds !== undefined &&
        (!picture ||
          anchored ||
          !Number.isInteger(pictureSeconds) ||
          pictureSeconds < CLOSEST_PICTURE_SECONDS.min ||
          pictureSeconds > CLOSEST_PICTURE_SECONDS.max)
      )
        return {
          error: `${at} (${key}): pictureSeconds is ${CLOSEST_PICTURE_SECONDS.min} to ${CLOSEST_PICTURE_SECONDS.max} whole seconds, on a bare number line beside the entry's own picture`,
        };
      const leftAnchor = text(slider.leftAnchor);
      const rightAnchor = text(slider.rightAnchor);
      if (anchored) {
        if (
          !leftAnchor ||
          !rightAnchor ||
          leftAnchor === rightAnchor ||
          leftAnchor.length > MAX_ANCHOR_LENGTH ||
          rightAnchor.length > MAX_ANCHOR_LENGTH
        )
          return {
            error: `${at} (${key}): a ${mode} slider needs two distinct leftAnchor and rightAnchor labels of at most ${MAX_ANCHOR_LENGTH} characters`,
          };
      } else if (
        slider.leftAnchor !== undefined ||
        slider.rightAnchor !== undefined
      ) {
        return {
          error: `${at} (${key}): only a numeric-references or between-anchors slider names its ends`,
        };
      }
      const checked: FamilyBankSlider = {
        ...(mode ? { mode } : {}),
        min: slider.min,
        max: slider.max,
        step: slider.step,
        ...(unit && mode !== 'between-anchors' ? { unit } : {}),
        ...(unitPlural ? { unitPlural } : {}),
        ...(year ? { displayFormat: 'calendar-year' as const } : {}),
        ...(anchored ? { leftAnchor, rightAnchor } : {}),
        ...(answerLabel ? { answerLabel } : {}),
        ...(pictureSeconds !== undefined ? { pictureSeconds } : {}),
      };
      if (
        value.correctValue < checked.min ||
        value.correctValue > checked.max ||
        !onStep(value.correctValue, checked)
      )
        return {
          error: `${at} (${key}): ${value.correctValue} is not on its slider`,
        };
      // The two references are the ends; the answer is a third thing.
      if (
        mode === 'numeric-references' &&
        !(checked.min < value.correctValue && value.correctValue < checked.max)
      )
        return {
          error: `${at} (${key}): ${value.correctValue} must fall strictly between its two references`,
        };
      // A mark left in the middle of a bare line must not win.
      if (
        mode === 'between-anchors' &&
        Math.abs(value.correctValue - (checked.min + checked.max) / 2) <=
          (checked.max - checked.min) * ANCHOR_CENTRE_BAND
      )
        return {
          error: `${at} (${key}): ${value.correctValue} sits in the middle fifth of its line`,
        };
      // The number is checked against what the sources say, never against a
      // sentence the model wrote about it.
      if (!readings)
        return {
          error: `${at} (${key}): a number needs the readings that state it`,
        };
      entry.correctValue = value.correctValue;
      entry.slider = checked;
    }
    entries.push(entry);
  }
  return { entries };
}

export interface FamilyBankPlan {
  familyKey: string;
  entry: FamilyBankEntry;
  /**
   * The template the slot moves to: the drawn entry's, when no entry was left
   * for the slot's own. The caller re-templates the slot (`slotTemplateFields`)
   * so its question and settings are the entry's.
   */
  variantKey?: string;
}

const pick = <T>(items: readonly T[], seed: string): T =>
  items[
    parseInt(createHash('sha256').update(seed).digest('hex').slice(0, 8), 16) %
      items.length
  ];

/**
 * One entry per slot of a family with a bank, seeded by job and slot, never
 * the same entry twice in a batch and, while another is left, none the
 * library already holds. A slot whose family has a bank and no entry left
 * for its template is reported; the caller refuses the batch before anything
 * is spent.
 */
/** The family's shape `planFamilyBank` reads beyond its bank. */
interface BankFamily {
  familyKey: string;
  bank?: FamilyBankEntry[];
  storeFed?: true;
  factRecipe?: { opensWithFacts?: true };
  mechanicFit?: Readonly<Record<string, string>>;
  pausedFor?: readonly string[];
  variants?: ReadonlyArray<{
    key: string;
    status?: string;
    pausedFor?: readonly string[];
  }>;
}

/**
 * Whether `variantKey` is a template no bank entry is for, open only to
 * challenges every banked template is closed to. A template paused outright,
 * or one sharing a challenge with a banked template, is not: a slot forced
 * onto it is refused rather than written from nothing.
 */
function isOtherHome(family: BankFamily, variantKey?: string): boolean {
  const variant = family.variants?.find((v) => v.key === variantKey);
  if (!variant || variant.status === 'paused') return false;
  const open = (template: NonNullable<BankFamily['variants']>[number]) =>
    Object.entries(family.mechanicFit ?? {})
      .filter(
        ([mechanic, fit]) =>
          fit !== 'DO_NOT_FORCE' &&
          !family.pausedFor?.includes(mechanic) &&
          template.status !== 'paused' &&
          !template.pausedFor?.includes(mechanic),
      )
      .map(([mechanic]) => mechanic);
  const bankedKeys = new Set((family.bank ?? []).map((entry) => entry.variant));
  const banked = (family.variants ?? []).filter((v) => bankedKeys.has(v.key));
  const mine = open(variant);
  return (
    mine.length > 0 &&
    banked.length > 0 &&
    mine.every((mechanic) =>
      banked.every((template) => !open(template).includes(mechanic)),
    )
  );
}

/** Whether a slot of this family is written from its bank (`planFamilyBank`). */
function drawsFromBank(
  family: BankFamily | undefined,
  variantKey?: string,
): family is BankFamily {
  // Its facts and nothing else: one stopped after the batch was approved
  // leaves the slot empty, and never to a model's memory.
  if (family?.storeFed || family?.factRecipe?.opensWithFacts) return true;
  if (!family?.bank?.length) return false;
  const serves = family.bank.some(
    (entry) => !entry.variant || !variantKey || entry.variant === variantKey,
  );
  // A template no entry is written for, on another challenge than every
  // banked template, is the family's other home (D-114): its slot is
  // generated as before. God of War `hidden-boss` banks «في أي جزء؟» for
  // المرحلة, and its portrait keeps the bomb's picture search.
  return serves || !isOtherHome(family, variantKey);
}

/**
 * Whether the bank fixes every one of the batch's questions, so the model only
 * words them. One creative slot makes the batch creative: it is one call.
 */
export function isBankDirectBatch(
  families: ReadonlyArray<BankFamily> | undefined,
  slots:
    | ReadonlyArray<
        { familyKey?: string | null; variantKey?: string } | undefined
      >
    | undefined,
  count: number,
): boolean {
  const batch = slots?.slice(0, count) ?? [];
  return (
    count > 0 &&
    batch.length === count &&
    batch.every((slot) =>
      drawsFromBank(
        families?.find((family) => family.familyKey === slot?.familyKey),
        slot?.variantKey,
      ),
    )
  );
}

/**
 * A template a batch may draw a bank entry of: declared, not paused, and open
 * to the batch's challenge. An entry written for no template is always open.
 */
export function isBankTemplateOpen(
  family: Pick<BankFamily, 'variants'>,
  variantKey: string | undefined,
  mechanicKey?: string,
): boolean {
  return (
    !variantKey ||
    Boolean(
      family.variants?.some(
        (variant) =>
          variant.key === variantKey &&
          variant.status !== 'paused' &&
          !(mechanicKey && variant.pausedFor?.includes(mechanicKey)),
      ),
    )
  );
}

/** In how many of these questions each FIFA player is, by their cards' tag. */
export function playerUsesOf(drafts: readonly unknown[]): Map<string, number> {
  const uses = new Map<string, number>();
  for (const draft of drafts) {
    const payload = (draft as { mechanicPayload?: unknown } | null | undefined)
      ?.mechanicPayload;
    const player = playerTagOf(drawTagsOf(payload));
    if (player) uses.set(player, (uses.get(player) ?? 0) + 1);
  }
  return uses;
}

export function planFamilyBank(input: {
  families: ReadonlyArray<BankFamily>;
  slots: ReadonlyArray<
    | { familyKey?: string | null; variantKey?: string; difficulty?: string }
    | undefined
  >;
  seed: string;
  /** `familyKey:entryKey` of entries already in the library. */
  used?: ReadonlySet<string>;
  /** The batch's challenge: an entry of a template closed to it is never drawn. */
  mechanicKey?: string;
  /** Never repeat: a slot with no unused entry left stays unplanned. */
  freshOnly?: boolean;
  /**
   * Questions of the Scope each FIFA player is in, live or waiting, by the tag
   * of their cards (`playerTagOf`).
   */
  playerUses?: ReadonlyMap<string, number>;
}): { plans: Map<number, FamilyBankPlan>; unplanned: number[] } {
  const plans = new Map<number, FamilyBankPlan>();
  const unplanned: number[] = [];
  const taken = new Set<string>();
  const subjects = new Set<string>();
  const players = new Map(input.playerUses);
  const usesOf = (entry: FamilyBankEntry): number =>
    players.get(playerTagOf(entry.tags) ?? '') ?? 0;
  input.slots.forEach((slot, ordinal) => {
    const family = input.families.find(
      (candidate) => candidate.familyKey === slot?.familyKey,
    );
    if (!drawsFromBank(family, slot?.variantKey)) return;
    const serves = (entry: FamilyBankEntry) =>
      !entry.variant || !slot?.variantKey || entry.variant === slot.variantKey;
    const free = (family.bank ?? []).filter((entry) => !taken.has(entry.key));
    const fresh = (entry: FamilyBankEntry) =>
      !input.used?.has(familyBankEntityId(family.familyKey, entry.key));
    const again = (entry: FamilyBankEntry) => !entry.once || fresh(entry);
    const own = free.filter(serves);
    const other = free.filter(
      (entry) =>
        !serves(entry) &&
        isBankTemplateOpen(family, entry.variant, input.mechanicKey),
    );
    // The slot's own template first. When it has nothing left, another open
    // template of the family before giving up (a small template rotated more
    // often than it holds: FAMILY_BANK_EXHAUSTED, 2026-12-14). An entry the
    // library does not hold yet comes before one it does, in either: a
    // reused entry is a duplicate of a published item. `freshOnly` never
    // draws one it does.
    const unseen =
      [
        own.filter(fresh),
        other.filter(fresh),
        ...(input.freshOnly ? [] : [own.filter(again), other.filter(again)]),
      ].find((group) => group.length > 0) ?? [];
    // Two entries about one animal (two rhino facts) are not drawn into one
    // batch while an entry about another is left.
    const otherSubject = unseen.filter(
      (entry) => !entry.subject?.length || !subjects.has(entry.subject[0]),
    );
    const apart = otherSubject.length ? otherSubject : unseen;
    // And the cards of the player asked about least, before the difficulty:
    // one player on card after card reads as one question (owner, 2027-01-01).
    const fewest = Math.min(...apart.map(usesOf));
    const spread = apart.filter((entry) => usesOf(entry) === fewest);
    // An entry rated at the slot's difficulty first, while one is left: a
    // famous face for an easy slot, a side character for a hard one.
    const level = spread.filter(
      (entry) => entry.difficulty && entry.difficulty === slot?.difficulty,
    );
    const pool = level.length ? level : spread;
    // Only a bank with no entry left for any open template refuses the slot.
    if (!pool.length) {
      unplanned.push(ordinal);
      return;
    }
    // The longest sound first, whoever makes it: a short one is guessed by
    // everybody (owner, 2026-12-31).
    const longest = unseen.reduce<FamilyBankEntry | undefined>(
      (best, one) =>
        (one.sound?.fullSeconds ?? 0) > (best?.sound?.fullSeconds ?? 0)
          ? one
          : best,
      undefined,
    );
    const entry = longest ?? pick(pool, `${input.seed}:${ordinal}`);
    taken.add(entry.key);
    if (entry.subject?.length) subjects.add(entry.subject[0]);
    const player = playerTagOf(entry.tags);
    if (player) players.set(player, (players.get(player) ?? 0) + 1);
    plans.set(ordinal, {
      familyKey: family.familyKey,
      entry,
      ...(entry.variant && !serves(entry) ? { variantKey: entry.variant } : {}),
    });
  });
  return { plans, unplanned };
}

export function familyBankEntityId(
  familyKey: string,
  entryKey: string,
): string {
  return `${FAMILY_BANK_ENTITY_PREFIX}${familyKey}:${entryKey}`;
}

/**
 * The entry's own names for the media library to be asked with (GTA prod job
 * 6b1dc16f83296ae0acc28773, 2026-12-13: the Admin's «Ganton» map was not
 * found, because the model wrote the picture's subject as «Ganton locator map
 * GTA San Andreas»). `names` are the entry's subject names and its answer
 * (the first accepted spelling): asked before the model's subject. `aliases`
 * are the other accepted spellings («Starfish», «CJ»): short, so asked only
 * after the model's subject, never ahead of a main name.
 */
export function familyBankLibraryNames(entry: FamilyBankEntry): {
  names: string[];
  aliases: string[];
} {
  const clean = (values: readonly string[] | undefined) =>
    (values ?? []).map((value) => value.trim()).filter(Boolean);
  const names = [
    ...new Set([...clean(entry.subject), ...clean(entry.accepted).slice(0, 1)]),
  ];
  const aliases = clean(entry.accepted)
    .slice(1)
    .filter((alias) => !names.includes(alias));
  return { names, aliases: [...new Set(aliases)] };
}

/**
 * The exact picture or recording an entry is about, as the media step reads
 * it. Neither is searched for, and nothing else is taken in its place.
 */
export function familyBankMediaIntents(entry: FamilyBankEntry): {
  mediaIntent?: CandidateMediaIntent;
  audioIntent?: CandidateAudioIntent;
} {
  const subject = entry.subject?.[0] ?? entry.brief;
  const { picture, sound } = entry;
  return {
    ...(picture
      ? {
          mediaIntent: {
            slotKey: 'item-image',
            subject,
            kind: 'other' as const,
            mustNotShow: [],
            pinned: picture,
            exactPicture: true,
          },
        }
      : {}),
    ...(sound
      ? {
          audioIntent: {
            slotKey: 'item-audio',
            subject,
            cue: entry.brief,
            sourceContext: `https://www.youtube.com/watch?v=${sound.youtubeVideoId}`,
            pinnedClip: {
              key: entry.key,
              youtubeVideoId: sound.youtubeVideoId,
              startSeconds: sound.startSeconds,
              durationSeconds: sound.fullSeconds,
              exactLength: true,
            },
          },
        }
      : {}),
  };
}

/** What the model is told about its slot. */
export function familyBankBrief(entry: FamilyBankEntry): string {
  return [
    `This slot is the catalog bank entry «${entry.key}»: ${entry.brief}. Write about this entry only.`,
    entry.subject?.length
      ? `Its subject is «${entry.subject[0]}»: name it in your concept; a draft about another subject is refused.`
      : '',
    entry.prompt
      ? `The question is fixed; write it exactly: «${entry.prompt}».`
      : '',
    entry.options
      ? `The options are fixed and the engine writes them: ${entry.options
          .map((option, i) => `«${option}»${i === 0 ? ' (correct)' : ''}`)
          .join('، ')}. Return them as given, the first one correct.`
      : '',
    entry.accepted
      ? `The answer is fixed and the engine writes it: ${entry.accepted
          .map((name) => `«${name}»`)
          .join('، ')}. Return them as acceptedAnswers, the first one the answer.`
      : '',
    entry.slider && entry.correctValue !== undefined
      ? entry.slider.mode === 'between-anchors'
        ? `The answer is position ${entry.correctValue} on a bare line from «${entry.slider.leftAnchor}» (${entry.slider.min}) to «${entry.slider.rightAnchor}» (${entry.slider.max}); the engine writes it and the line. Write no number in the question.`
        : entry.slider.mode === 'numeric-references'
          ? `The answer is ${entry.correctValue} ${entry.slider.unit}, between the references «${entry.slider.leftAnchor}» (${entry.slider.min}) and «${entry.slider.rightAnchor}» (${entry.slider.max}); the engine writes it and the slider (step ${entry.slider.step}).`
          : `The answer is ${entry.slider.unit ? `${entry.correctValue} ${entry.slider.unit}` : `the year ${entry.correctValue}`}; the engine writes it and the slider (${entry.slider.min} to ${entry.slider.max}, step ${entry.slider.step}).`
      : '',
  ]
    .filter(Boolean)
    .join(' ');
}

/**
 * The item's claims for the fact check: each source's own words, named and
 * linked; the brief where the entry records no reading.
 */
export function familyBankClaims(entry: FamilyBankEntry): string[] {
  if (!entry.readings?.length) return [entry.brief];
  return entry.readings.map(
    (reading) =>
      `${reading.source}${reading.url ? ` (${reading.url})` : ''}: «${reading.quote}»`,
  );
}

const BRIEF_CARD_TEXT = /نص البطاقة\s*\(cardText\)\s*حرفيًا:\s*«([^»]+)»/;

/**
 * The card text of a Bomb text-card bank entry: `entry.cardText` when given,
 * otherwise extracted from `entry.brief` via `نص البطاقة (cardText) حرفيًا: «...»`.
 * Returns `undefined` when missing, empty, or longer than `TEXT_CARD_MAX_LENGTH`.
 */
export function bankEntryCardText(entry: FamilyBankEntry): string | undefined {
  const explicit = text(entry.cardText);
  if (explicit) {
    return explicit.length <= TEXT_CARD_MAX_LENGTH ? explicit : undefined;
  }
  const match = entry.brief.match(BRIEF_CARD_TEXT);
  const extracted = match ? text(match[1]) : undefined;
  if (!extracted || extracted.length > TEXT_CARD_MAX_LENGTH) return undefined;
  return extracted;
}

const BANK_CLAIM_FORMAT = /^([^:(]+?)(?:\s*\((https?:\/\/[^)]+)\))?:\s*«(.+)»$/s;

/** Why a question's facts were not searched for: its bank already holds their source. */
export const FACT_SOURCE_VERIFIED_BANK = 'FACT_SOURCE_VERIFIED_BANK';

/**
 * Facts settled by the bank the question came from, so nobody searches the web
 * for them again (owner, 2026-12-16): a family bank entry with sourced
 * readings, or a clip or song a person pinned (`bankDirect`,
 * `factsFromBank`). Null for anything else, and for an entry that records no
 * source, which is checked as before.
 */
export function verifyBankDirectCandidate(input: {
  authoring?: unknown;
  factualClaims?: readonly string[] | null;
  families?: ReadonlyArray<{
    familyKey: string;
    bank?: readonly FamilyBankEntry[];
  }>;
}): FactVerificationResult | null {
  const authoring = input.authoring as {
    bankDirect?: unknown;
    factsFromBank?: unknown;
    familyBankEntry?: unknown;
    assignedSlot?: { familyKey?: unknown };
  } | null;
  if (!authoring) return null;

  const familyKey = text(authoring.assignedSlot?.familyKey);
  const entryKey = text(authoring.familyBankEntry);
  if (familyKey && entryKey && input.families?.length) {
    const entry = input.families
      .find((family) => family.familyKey === familyKey)
      ?.bank?.find((candidate) => candidate.key === entryKey);
    const needed = entry?.slider ? closestBankDirectReadings(entry.slider) : 1;
    if (entry?.readings && entry.readings.length >= needed) {
      const claims: ClaimVerificationResult[] = entry.readings.map(
        (reading, index) => ({
          claim: `${reading.source}${reading.url ? ` (${reading.url})` : ''}: «${reading.quote}»`,
          state: 'SUPPORTED',
          evidence: [
            {
              sourceId: `family-bank:${familyKey}:${entry.key}:${index}`,
              sourceName: reading.source,
              url: reading.url ?? '',
              excerpt: reading.quote,
              retrievedAt: '',
              relation: 'supports',
            },
          ],
          attempts: 0,
          reason: FACT_SOURCE_VERIFIED_BANK,
        }),
      );
      return {
        state: 'SUPPORTED',
        claims,
        automaticAdvance: true,
      };
    }
  }

  if (authoring.bankDirect !== true && authoring.factsFromBank !== true) {
    return null;
  }
  const rawClaims = (input.factualClaims ?? [])
    .map((claim) => text(claim))
    .filter((claim): claim is string => Boolean(claim));
  if (rawClaims.length >= (authoring.factsFromBank === true ? 1 : 2)) {
    const claims: ClaimVerificationResult[] = rawClaims.map((claim, index) => {
      const parsed = claim.match(BANK_CLAIM_FORMAT);
      const sourceName = parsed ? parsed[1].trim() : 'family-bank';
      const url = parsed?.[2]?.trim() ?? '';
      const excerpt = parsed ? parsed[3].trim() : claim;
      return {
        claim,
        state: 'SUPPORTED',
        evidence: [
          {
            sourceId: `family-bank:${familyKey ?? 'bank'}:${entryKey ?? 'entry'}:${index}`,
            sourceName,
            url,
            excerpt,
            retrievedAt: '',
            relation: 'supports',
          },
        ],
        attempts: 0,
        reason: FACT_SOURCE_VERIFIED_BANK,
      };
    });
    return {
      state: 'SUPPORTED',
      claims,
      automaticAdvance: true,
    };
  }

  return null;
}

export const FAMILY_BANK_OFF_SUBJECT = 'FAMILY_BANK_OFF_SUBJECT';

/** What the engine records on the candidate about the draft's subject. */
export interface FamilyBankSubjectStamp {
  status: 'matched' | 'off-subject';
  /** What the model wrote, kept for the reviewer when it is refused. */
  modelConcept?: string;
  modelPrompt?: string;
  /**
   * A matched stamp's note about something else, overruled because the entry
   * fixed the whole question. What else the model wrote beside such a note is
   * dropped by the generator.
   */
  ignoredConcept?: string;
}

/**
 * Whether the model wrote about the entry's subject: its own concept, and
 * its own question where neither the entry nor the slot's template fixes
 * one, must each name the subject. A missing concept is not a wrong one: the
 * fixed text alone is enough. `undefined` for an entry that names no subject
 * (nothing to compare).
 *
 * `fixedPrompt` is the question the slot's template fixed (the variant's
 * `prompt`), which the screen already holds the item to
 * (`FIXED_PROMPT_NOT_USED`). Such a question is not the model's, and for a
 * Bomb text card it must not name the subject: «وش اسم الكرتون؟» asks for
 * the very name the subject is (D-140; spacetoon, prod 2026-12-13).
 *
 * An entry that fixes the question and its answer (the options, or a
 * «مين أقرب» number on its slider) is not blocked by the note alone: the
 * item is the bank's word for word, its concept and claims included, so a stray note reaches nobody (disney-pixar, prod 2026-12-22:
 * `dp-sw-heart` refused for a WALL-E note, `dp-mi-night` for another spelling
 * of its film). What a player could still see is the picture or sound the
 * model asked for: `shown` is its wording, and it must name the subject.
 * On a Bank-Direct item the note is the entry's own brief: no model wrote it,
 * so it is not recorded as ignored (Movies «مين أقرب», prod 2026-12-22: 80 of
 * 85 questions refused for briefs that do not name the film).
 */
export function familyBankSubjectCheck(
  entry: FamilyBankEntry,
  written: { concept?: unknown; prompt?: unknown; shown?: string[] },
  fixedPrompt?: string,
): FamilyBankSubjectStamp | undefined {
  if (!entry.subject?.length) return undefined;
  const names = entry.subject.map(normalizeAnswer).filter(Boolean);
  const mentions = (value: string) => {
    const said = normalizeAnswer(value);
    return names.some((name) => said.includes(name));
  };
  const concept =
    typeof written.concept === 'string' ? written.concept.trim() : '';
  const promptText = (() => {
    const value = written.prompt as { ar?: unknown } | string | undefined;
    const raw =
      typeof value === 'string'
        ? value
        : typeof value?.ar === 'string'
          ? value.ar
          : '';
    return raw.trim();
  })();
  // A draft with no concept of its own says nothing off-subject: the item's
  // text is then what decides, and an entry that fixes its question text
  // fixes the subject with it (the concept is the entry's brief either way).
  const conceptOk = concept ? mentions(concept) : true;
  const promptFixed =
    entry.prompt !== undefined || Boolean(fixedPrompt?.trim());
  const promptOk = promptFixed || (Boolean(promptText) && mentions(promptText));
  if (conceptOk && promptOk) return { status: 'matched' };
  const answerFixed =
    Boolean(entry.options?.length) ||
    Boolean(entry.slider && entry.correctValue !== undefined);
  const wholeQuestionFixed = Boolean(entry.prompt) && answerFixed;
  const shown = written.shown?.filter((value) => value.trim()) ?? [];
  if (wholeQuestionFixed && (!shown.length || shown.some(mentions)))
    return concept === entry.brief.trim()
      ? { status: 'matched' }
      : { status: 'matched', ignoredConcept: concept.slice(0, 300) };
  return {
    status: 'off-subject',
    ...(concept ? { modelConcept: concept.slice(0, 300) } : {}),
    ...(!promptFixed && promptText
      ? { modelPrompt: promptText.slice(0, 300) }
      : {}),
  };
}

type OptionLike = { id?: unknown; label?: { ar?: unknown } | unknown };

const optionsOf = (draft: Record<string, unknown>): OptionLike[] => {
  const options = (draft.answerPayload as { options?: unknown } | undefined)
    ?.options;
  return Array.isArray(options) ? (options as OptionLike[]) : [];
};

const labelOf = (option: OptionLike): string => {
  const label = option.label as { ar?: unknown } | string | undefined;
  return typeof label === 'string'
    ? label
    : typeof label?.ar === 'string'
      ? label.ar
      : '';
};

/**
 * The model's reasons for each wrong option, moved to the ids the engine's
 * options carry. A reason is kept only for an option the engine kept, by its
 * wording; the rest are dropped rather than pinned to the wrong option.
 */
export function remapDistractorRationale(
  rationale: unknown,
  before: Record<string, unknown>,
  after: Record<string, unknown>,
): unknown {
  if (!Array.isArray(rationale)) return rationale;
  const oldLabel = new Map(
    optionsOf(before).map((option) => [
      String(option.id ?? '').trim(),
      normalizeAnswer(labelOf(option)),
    ]),
  );
  const newId = new Map(
    optionsOf(after).map((option) => [
      normalizeAnswer(labelOf(option)),
      String(option.id ?? '').trim(),
    ]),
  );
  const correct = (after.answerPayload as { correctOptionId?: unknown })
    ?.correctOptionId;
  const seen = new Set<string>();
  const kept: unknown[] = [];
  for (const entry of rationale as Array<{ optionId?: unknown }>) {
    const label = oldLabel.get(String(entry?.optionId ?? '').trim());
    const id = label ? newId.get(label) : undefined;
    if (!id || id === correct || seen.has(id)) continue;
    seen.add(id);
    kept.push({ ...entry, optionId: id });
  }
  return kept;
}

/**
 * The entry's own reasons for its wrong options, on the ids the engine's
 * options carry in this draft; `undefined` for an entry without reasons.
 */
export function familyBankRationale(
  entry: FamilyBankEntry,
  applied: Record<string, unknown>,
): Array<{ optionId: string; why: string }> | undefined {
  if (!entry.options || !entry.reasons) return undefined;
  const idOf = new Map(
    optionsOf(applied).map((option) => [
      labelOf(option),
      String(option.id ?? '').trim(),
    ]),
  );
  // A reason whose option is not on the draft is dropped, never pinned to
  // an empty id: the screen reads the gap as incomplete coverage (a
  // warning), where an empty id would be an unknown option (blocking).
  return entry.reasons.flatMap((why, index) => {
    const optionId = idOf.get(entry.options![index + 1]);
    return optionId ? [{ optionId, why }] : [];
  });
}

/**
 * How a colour question's draft says which part of its photo is measured: the
 * reviewer reads it, and the duplicate rule tells two such questions by it.
 */
export const colourTargetNote = (part: string): string =>
  `Colour target: ${part}`;

/**
 * The draft with what the entry fixes written over the model's: the prompt,
 * the options (in an order seeded by the slot, so the right one is not
 * always first) and the correct option, the accepted answers of a typed
 * answer, the number and the slider, or the part of a photo to measure.
 */
export function applyFamilyBankEntry(
  draft: Record<string, unknown>,
  entry: FamilyBankEntry,
  seed: string,
): Record<string, unknown> {
  let next: Record<string, unknown> = { ...draft };
  if (entry.prompt) next.prompt = { ar: entry.prompt };
  if (entry.options) {
    const order = entry.options
      .map((label, index) => ({
        label,
        index,
        rank: createHash('sha256').update(`${seed}:${index}`).digest('hex'),
      }))
      .sort((a, b) => a.rank.localeCompare(b.rank));
    const ids = ['a', 'b', 'c', 'd'];
    next.answerPayload = {
      mode: 'multiple_choice',
      options: order.map(({ label }, position) => ({
        id: ids[position],
        label: { ar: label },
      })),
      correctOptionId: ids[order.findIndex(({ index }) => index === 0)],
    };
  }
  if (entry.accepted)
    next.answerPayload = {
      mode: 'match',
      acceptedAnswers: [...entry.accepted],
    };
  if (entry.slider && entry.correctValue !== undefined) {
    const payload =
      next.mechanicPayload && typeof next.mechanicPayload === 'object'
        ? (next.mechanicPayload as Record<string, unknown>)
        : {};
    next = {
      ...next,
      answerPayload: { mode: 'closest', correctValue: entry.correctValue },
      mechanicPayload: {
        ...payload,
        closestSlider: familyBankClosestSlider(entry.slider),
      },
    };
  }
  if (entry.wholePicture)
    next.revealMedia = {
      type: 'image',
      assets: [{ url: entry.wholePicture.url }],
    };
  if (entry.colourTargetPart)
    next.metadata = {
      ...(next.metadata as Record<string, unknown> | undefined),
      notes: colourTargetNote(entry.colourTargetPart),
    };
  return next;
}

/**
 * The stored `closestSlider` for a bank slider, in the shape the screen and
 * the runtime read: a position line keeps its own mode and shows no unit; a
 * reference slider is a numeric line carrying its two named ends.
 */
export function familyBankClosestSlider(
  slider: FamilyBankSlider,
): Record<string, unknown> {
  if (slider.mode === 'between-anchors') {
    return {
      mode: 'between-anchors',
      min: slider.min,
      max: slider.max,
      step: slider.step,
      leftAnchor: slider.leftAnchor,
      rightAnchor: slider.rightAnchor,
      ...(slider.answerLabel ? { answerLabel: slider.answerLabel } : {}),
    };
  }
  return {
    mode: 'numeric-range',
    min: slider.min,
    max: slider.max,
    step: slider.step,
    ...(slider.unit ? { unit: slider.unit } : {}),
    ...(slider.unitPlural ? { unitPlural: slider.unitPlural } : {}),
    ...(slider.displayFormat ? { displayFormat: slider.displayFormat } : {}),
    ...(slider.mode === 'numeric-references'
      ? { leftAnchor: slider.leftAnchor, rightAnchor: slider.rightAnchor }
      : {}),
    ...(slider.pictureSeconds !== undefined
      ? { pictureSeconds: slider.pictureSeconds }
      : {}),
  };
}

/** The `closestSliderMode` a bank slider answers, as the catalog names it. */
export function familyBankSliderMode(
  slider: FamilyBankSlider,
): FamilyBankSliderMode {
  return slider.mode ?? 'numeric-range';
}

/**
 * Sourced readings a «مين أقرب» Bank-Direct item needs. A bare number is one
 * fact; a slider with two named ends is three (each end, and the target), the
 * same bar the model path holds a reference slider to
 * (`CLOSEST_REFERENCE_CLAIMS_REQUIRED`).
 */
export function closestBankDirectReadings(slider: FamilyBankSlider): number {
  return isAnchoredBankSlider(slider) ? 3 : 1;
}

/**
 * Whether an entry fixes a whole «مين أقرب» item on its own: the question,
 * the number, the slider and enough sourced readings. Such a slot needs no
 * model (Bank-Direct).
 */
export function isClosestBankDirectEntry(entry: FamilyBankEntry): boolean {
  return Boolean(
    text(entry.prompt) &&
    entry.correctValue !== undefined &&
    entry.slider &&
    (entry.readings?.length ?? 0) >= closestBankDirectReadings(entry.slider),
  );
}

/**
 * Whether an entry fixes a whole «اقرأ خصمك» question on its own: the
 * question, its four options with a reason for each wrong one, and what it is
 * about with a source that says so. Such a slot needs no model (Bank-Direct).
 */
export function isRyoBankDirectEntry(entry: FamilyBankEntry): boolean {
  return Boolean(
    text(entry.prompt) &&
    entry.options?.length === MAX_OPTIONS &&
    entry.reasons?.length === MAX_OPTIONS - 1 &&
    entry.readings?.length &&
    entry.subject?.length &&
    !entry.slider &&
    !entry.accepted,
  );
}

/**
 * Whether an entry fixes a whole القنبلة question on its own: its question,
 * its picture, the answers taken and a source. Such a slot needs no model.
 */
export function isBombPictureBankDirectEntry(entry: FamilyBankEntry): boolean {
  return Boolean(
    text(entry.prompt) &&
    entry.picture &&
    entry.accepted?.length &&
    entry.readings?.length &&
    entry.subject?.length,
  );
}
