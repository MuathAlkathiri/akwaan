import { guessKey } from '../../world-content/domain/eraser-content.policy';
import { normalizeAnswer } from '../../../common/utils/answer-normalization.util';
import {
  ChallengeAnswerMode,
  VoteConsensusRule,
} from '../../world-content/domain/world-content.constants';
import {
  CognitiveTask,
  CognitiveTaskType,
  ContentIdentity,
  ContentIdentityComparison,
  ComparisonReasonCode,
  IdentityDimensionMatch,
  MechanicPayloadIdentity,
  RawContentItemInput,
  SemanticFact,
  SemanticTarget,
} from './content-identity.types';
import { bombTextCardText } from './media-requirements';
import {
  arePictureKindsDistinct,
  pictureKindOf,
} from '../../world-content/domain/subject-presentation';

/**
 * Standard Arabic generic stems where the prompt text does not define the puzzle.
 * The puzzle identity lives in the options, relationships, or puzzle payload.
 */
const GENERIC_ODD_ONE_OUT_STEMS = [
  'ما العنصر الدخيل',
  'ما الكلمة الدخيلة',
  'الكلمة الدخيلة',
  'العنصر الدخيل',
  'ما الكلمة الشاذة',
  'الكلمة الشاذة',
  'اختر الكلمة الشاذة',
  'اختر العنصر الدخيل',
  'اي مما يلي لا ينتمي',
  'اي من التالي لا ينتمي',
  'اي من الخيارات لا ينتمي',
  'لا ينتمي للمجموعة',
  'اختر الشاذ',
  'ما هو الشاذ',
];

const GENERIC_MULTIPLE_CHOICE_STEMS = [
  'اختر الاجابة الصحيحة',
  'ما هي الاجابة الصحيحة',
  'ما الاجابة الصحيحة',
  'اي مما يلي صحيح',
  'اي من الخيارات التالية صحيح',
  'حدد الاجابة الصحيحة',
  'اختر الصواب',
  'ما هو الصواب',
];

const NORMALIZED_GENERIC_ODD_ONE_OUT_STEMS =
  GENERIC_ODD_ONE_OUT_STEMS.map(normalizeAnswer);

const NORMALIZED_GENERIC_MULTIPLE_CHOICE_STEMS =
  GENERIC_MULTIPLE_CHOICE_STEMS.map(normalizeAnswer);

/** Extract raw text from string or LocalizedText */
export function extractText(input: unknown): string {
  if (typeof input === 'string') return input.trim();
  if (input && typeof input === 'object') {
    const loc = input as { ar?: string; en?: string };
    return (loc.ar ?? loc.en ?? '').trim();
  }
  return '';
}

/** Clean asset URL to an invariant media subject key, independent of CDN host / protocol / query */
export function cleanMediaSubjectKey(urlOrSubject: string): string {
  if (!urlOrSubject) return '';
  try {
    // If it's a URL, extract the path basename without query/hash
    const parsed = new URL(urlOrSubject);
    const pathname = parsed.pathname;
    const segments = pathname.split('/').filter(Boolean);
    const last = segments[segments.length - 1] ?? '';
    // Strip file extension (.mp3, .jpg, etc.)
    return normalizeAnswer(last.replace(/\.[a-z0-9]+$/i, ''));
  } catch {
    // Not a valid URL, treat as direct string/identifier
    return normalizeAnswer(urlOrSubject);
  }
}

/** Check if a normalized prompt is a generic puzzle stem */
export function isGenericStemText(normalizedPrompt: string): boolean {
  if (!normalizedPrompt) return false;
  return (
    NORMALIZED_GENERIC_ODD_ONE_OUT_STEMS.some((stem) =>
      normalizedPrompt.includes(stem),
    ) ||
    NORMALIZED_GENERIC_MULTIPLE_CHOICE_STEMS.some((stem) =>
      normalizedPrompt.includes(stem),
    ) ||
    normalizedPrompt.includes('عنصر دخيل') ||
    normalizedPrompt.includes('كلمه دخيل') ||
    normalizedPrompt.includes('كلمه شاذ') ||
    normalizedPrompt.includes('لا ينتمي')
  );
}

/** Strip generic stem prefixes to expose underlying specific text */
export function stripGenericStem(normalizedPrompt: string): string {
  let cleaned = normalizedPrompt;
  for (const stem of [
    ...NORMALIZED_GENERIC_ODD_ONE_OUT_STEMS,
    ...NORMALIZED_GENERIC_MULTIPLE_CHOICE_STEMS,
  ]) {
    if (cleaned.startsWith(stem)) {
      cleaned = cleaned.slice(stem.length).trim();
    }
  }
  return cleaned;
}

/** Clean extracted subject string of boundary noise and particles */
export function cleanExtractedSubject(raw: string): string {
  let s = normalizeAnswer(raw);
  s = s.replace(
    /^(?:هو|هي|هما|هم|في|من|دوله|جمهوريه|مملكه|روايه|كتاب|سلسله|فيلم|مسلسل)\s+/,
    '',
  );
  s = s.replace(/\s+(?:هو|هي|تكون|يكون|يقع|تقع|يوجد|توجد|تقريبا|بالمتر)$/, '');
  return s.trim();
}

export const LANDMARK_CATEGORY_HEADS = [
  'برج',
  'متحف',
  'جامع',
  'مسجد',
  'كاتدرائيه',
  'كنيسه',
  'قصر',
  'قلعه',
  'حديقه',
  'منتزه',
  'مطار',
  'محطه',
  'جسر',
  'ميدان',
  'شارع',
  'سوق',
  'بحيره',
  'نهر',
  'جبل',
  'جامعه',
  'مكتبه',
  'استاد',
  'ملعب',
  'نافوره',
  'شلال',
  'جزيره',
  'كهف',
  'سد',
];

export function haveDistinctLandmarkCategories(
  subA: string,
  subB: string,
): boolean {
  const normA = normalizeAnswer(subA);
  const normB = normalizeAnswer(subB);
  const headA = LANDMARK_CATEGORY_HEADS.find(
    (h) => normA.startsWith(h) || normA.includes(` ${h} `),
  );
  const headB = LANDMARK_CATEGORY_HEADS.find(
    (h) => normB.startsWith(h) || normB.includes(` ${h} `),
  );
  return Boolean(headA && headB && headA !== headB);
}

/**
 * Deterministically extract the core factual relationship (subject and property)
 * tested by an Arabic factual question.
 */
export function extractSemanticFact(
  prompt: string,
  metadataSubject?: string,
): SemanticFact {
  if (metadataSubject) {
    const cleanSub = cleanExtractedSubject(metadataSubject);
    return {
      subject: cleanSub,
      property: 'explicit_subject',
      isExtracted: true,
    };
  }

  const norm = normalizeAnswer(prompt);

  // 1. Capital question patterns:
  // Standard: "ما هي عاصمة اليابان", "عاصمة دولة فرنسا هي", "ما عاصمة مصر"
  const capitalMatch = norm.match(/(?:عاصم[هة]\s+(?:دول[هة]\s+)?)(.+)/);
  if (capitalMatch && capitalMatch[1]) {
    const sub = cleanExtractedSubject(capitalMatch[1]);
    if (sub) {
      return {
        subject: sub,
        property: 'capital',
        isExtracted: true,
      };
    }
  }

  // Fronted capital: "فرنسا ما هي عاصمتها", "اليابان ما عاصمتها"
  const frontedCapitalMatch = norm.match(
    /^(.+?)\s+ما\s+(?:هي\s+)?عاصمت(?:ها|ه)$/,
  );
  if (frontedCapitalMatch && frontedCapitalMatch[1]) {
    const sub = cleanExtractedSubject(frontedCapitalMatch[1]);
    if (sub) {
      return {
        subject: sub,
        property: 'capital',
        isExtracted: true,
      };
    }
  }

  // 2. Location / City patterns:
  // Standard: "اين يقع برج ايفل", "اين تقع الكعبة", "في اي مدينه تقع نوتردام", "اين توجد الاهرامات"
  const locationMatch = norm.match(
    /(?:اين\s+(?:يقع|تقع|يوجد|توجد)|في\s+اي\s+(?:مدين[هة]|دول[هة]|مكان)\s+(?:يقع|تقع|يوجد|توجد)|موقع)\s+(.+)/,
  );
  if (locationMatch && locationMatch[1]) {
    const sub = cleanExtractedSubject(locationMatch[1]);
    if (sub) {
      return {
        subject: sub,
        property: 'location',
        isExtracted: true,
      };
    }
  }

  // Fronted location patterns: "برج ايفل اين يقع", "الكعبة اين تقع", "الاهرامات اين توجد"
  const frontedLocationMatch = norm.match(
    /^(.+?)\s+اين\s+(?:يقع|تقع|يوجد|توجد)$/,
  );
  if (frontedLocationMatch && frontedLocationMatch[1]) {
    const sub = cleanExtractedSubject(frontedLocationMatch[1]);
    if (sub) {
      return {
        subject: sub,
        property: 'location',
        isExtracted: true,
      };
    }
  }

  // 3. Currency patterns: "ما هي عملة اليابان", "عملة دولة اليابان هي"
  const currencyMatch = norm.match(/(?:عمل[هة]\s+(?:دول[هة]\s+)?)(.+)/);
  if (currencyMatch && currencyMatch[1]) {
    const sub = cleanExtractedSubject(currencyMatch[1]);
    if (sub) {
      return {
        subject: sub,
        property: 'currency',
        isExtracted: true,
      };
    }
  }

  // 4. Founder / Inventor / Author / Director
  const creatorMatch = norm.match(
    /(?:من\s+(?:هو\s+)?(?:مؤسس|موسس|مخترع|مؤلف|مولف|كاتب|مخرج|شاعر)|مؤسس|موسس|مخترع|مؤلف|مولف|كاتب)\s+(.+)/,
  );
  if (creatorMatch && creatorMatch[1]) {
    const sub = cleanExtractedSubject(creatorMatch[1]);
    if (sub) {
      return {
        subject: sub,
        property: 'creator',
        isExtracted: true,
      };
    }
  }

  return {
    subject: '',
    property: '',
    isExtracted: false,
  };
}

/**
 * Infer the CognitiveTask required of the player based on mechanic mode,
 * prompt semantics, and authoring context.
 */
export function inferCognitiveTask(
  promptText: string,
  mode: ChallengeAnswerMode | string,
  familyKey?: string,
): CognitiveTask {
  const normPrompt = normalizeAnswer(promptText);
  const isGeneric = isGenericStemText(normPrompt);
  const stemStripped = stripGenericStem(normPrompt);

  let taskType: CognitiveTaskType = 'unknown';

  const isOddOneOut =
    NORMALIZED_GENERIC_ODD_ONE_OUT_STEMS.some((s) => normPrompt.includes(s)) ||
    normPrompt.includes('عنصر دخيل') ||
    normPrompt.includes('كلمه دخيل') ||
    normPrompt.includes('كلمه شاذ') ||
    normPrompt.includes('لا ينتمي');

  if (isOddOneOut) {
    taskType = 'odd_one_out';
  } else if (mode === ChallengeAnswerMode.CLOSEST) {
    taskType = 'numeric_estimate';
  } else if (mode === ChallengeAnswerMode.ONE_CLUE) {
    taskType = 'clue_deduction';
  } else if (mode === ChallengeAnswerMode.LAQATHA) {
    taskType = 'clue_progression';
  } else if (mode === ChallengeAnswerMode.ODD_PIECE) {
    taskType = 'visual_anomaly_detection';
  } else if (
    mode === ChallengeAnswerMode.TRAVEL_CALL ||
    mode === ChallengeAnswerMode.ERASER
  ) {
    taskType = 'clue_deduction';
  } else if (mode === ChallengeAnswerMode.LA_TAHRIQHA) {
    taskType = 'recipe_discrimination';
  } else if (mode === ChallengeAnswerMode.TOP_5) {
    taskType = 'ranked_selection';
  } else if (mode === ChallengeAnswerMode.FIRST_NOTE) {
    taskType = 'audio_recognition';
  } else if (mode === ChallengeAnswerMode.RYO) {
    taskType = 'bluff_prediction';
  } else if (mode === ChallengeAnswerMode.VOTE) {
    taskType = 'subjective_consensus';
  } else if (
    familyKey &&
    [
      'anagram',
      'dotless-disambiguation',
      'plural-form',
      'letter-math',
      'rhyme',
    ].includes(familyKey)
  ) {
    taskType = 'wordplay_transformation';
  } else if (mode === ChallengeAnswerMode.MULTIPLE_CHOICE) {
    taskType = isGeneric ? 'odd_one_out' : 'fact_recall';
  } else if (mode === ChallengeAnswerMode.MATCH) {
    taskType = 'fact_recall';
  }

  return {
    taskType,
    isGenericStem: isGeneric,
    normalizedStemPrompt: stemStripped,
    detail: familyKey ? `family:${familyKey}` : undefined,
  };
}

/**
 * Extract the SemanticTarget of the question.
 */
export function extractSemanticTarget(
  input: RawContentItemInput,
  normPrompt: string,
): SemanticTarget {
  const answer = input.answerPayload;
  const mode = answer?.mode;
  const rawPrompt = extractText(input.prompt);
  const semanticFact = extractSemanticFact(rawPrompt, input.metadata?.subject);
  const effectiveSubject = semanticFact.isExtracted
    ? semanticFact.subject
    : input.metadata?.subject
      ? normalizeAnswer(input.metadata.subject)
      : undefined;

  if (mode === ChallengeAnswerMode.MULTIPLE_CHOICE) {
    const options = answer?.options ?? [];
    const correctId = (answer?.correctOptionId ?? '').trim();
    const correctOpt = options.find((o) => (o.id ?? '').trim() === correctId);

    if (correctOpt) {
      const rawVal = extractText(correctOpt.label);
      const normVal = normalizeAnswer(rawVal);
      return {
        targetType: 'discrete_option',
        normalizedValue: normVal,
        rawValue: rawVal,
        subject: effectiveSubject,
        semanticFact,
      };
    }
    return {
      targetType: 'unspecified',
      normalizedValue: '',
      rawValue: null,
      semanticFact,
    };
  }

  if (mode === ChallengeAnswerMode.CLOSEST) {
    const reference = closestReferenceIdentity(input);
    if (reference) {
      return {
        targetType: 'target_entity',
        normalizedValue: reference,
        rawValue: reference,
        subject: effectiveSubject,
        semanticFact,
      };
    }
    if (typeof answer?.correctValue === 'number') {
      return {
        targetType: 'numeric_value',
        normalizedValue: String(answer.correctValue),
        rawValue: answer.correctValue,
        numericDetails: {
          value: answer.correctValue,
          tolerance: answer.acceptedTolerance,
        },
        subject: effectiveSubject,
        semanticFact,
      };
    }
    return {
      targetType: 'unspecified',
      normalizedValue: '',
      semanticFact,
    };
  }

  if (
    mode === ChallengeAnswerMode.MATCH ||
    mode === ChallengeAnswerMode.ONE_CLUE ||
    mode === ChallengeAnswerMode.LAQATHA ||
    mode === ChallengeAnswerMode.FIRST_NOTE
  ) {
    const accepted = (answer?.acceptedAnswers ?? [])
      .map((a) => normalizeAnswer(a))
      .filter(Boolean);
    if (accepted.length > 0) {
      return {
        targetType: 'accepted_answers',
        normalizedValue: accepted[0] ?? '',
        acceptedAnswers: accepted,
        subject: effectiveSubject,
        semanticFact,
      };
    }
    return {
      targetType: 'unspecified',
      normalizedValue: '',
      semanticFact,
    };
  }

  if (mode === ChallengeAnswerMode.ODD_PIECE) {
    const mech = input.mechanicPayload as
      | {
          targetVehicleIdentity?: string;
          targetVehicleLabel?: string;
        }
      | undefined;
    const rawVal =
      mech?.targetVehicleIdentity || mech?.targetVehicleLabel || '';
    if (rawVal) {
      return {
        targetType: 'target_entity',
        normalizedValue: normalizeAnswer(rawVal),
        rawValue: rawVal,
        subject: effectiveSubject,
        semanticFact,
      };
    }
    return {
      targetType: 'unspecified',
      normalizedValue: '',
      semanticFact,
    };
  }

  if (mode === ChallengeAnswerMode.TRAVEL_CALL) {
    const place = normalizeAnswer(
      extractText(
        (input.mechanicPayload as { placeName?: unknown } | undefined)
          ?.placeName,
      ),
    );
    return place
      ? {
          targetType: 'target_entity',
          normalizedValue: place,
          acceptedAnswers: [place],
          subject: place,
          semanticFact,
        }
      : { targetType: 'unspecified', normalizedValue: '', semanticFact };
  }

  if (mode === ChallengeAnswerMode.ERASER) {
    const { word } = (input.mechanicPayload ?? {}) as { word?: unknown };
    const key = typeof word === 'string' ? guessKey(word) : '';
    return key
      ? {
          targetType: 'target_entity',
          normalizedValue: key,
          acceptedAnswers: [key],
          subject: key,
          semanticFact,
        }
      : { targetType: 'unspecified', normalizedValue: '', semanticFact };
  }

  if (mode === ChallengeAnswerMode.LA_TAHRIQHA) {
    const mech = input.mechanicPayload as
      | {
          ingredients?: Array<{ label?: unknown; correct?: boolean }>;
        }
      | undefined;
    const correctIngs = (mech?.ingredients ?? [])
      .filter((i) => i.correct === true)
      .map((i) => normalizeAnswer(extractText(i.label)))
      .filter(Boolean)
      .sort();

    if (correctIngs.length > 0) {
      return {
        targetType: 'dish_recipe',
        normalizedValue: correctIngs.join('~'),
        acceptedAnswers: correctIngs,
        subject: normPrompt,
        semanticFact,
      };
    }
    return {
      targetType: 'unspecified',
      normalizedValue: '',
      semanticFact,
    };
  }

  if (mode === ChallengeAnswerMode.TOP_5) {
    const mech = input.mechanicPayload as
      | {
          entries?: Array<{ label?: unknown; rank?: number | null }>;
        }
      | undefined;
    const ranked = (mech?.entries ?? [])
      .filter((e) => typeof e.rank === 'number' && e.rank >= 1 && e.rank <= 5)
      .sort((a, b) => (a.rank ?? 0) - (b.rank ?? 0))
      .map((e) => normalizeAnswer(extractText(e.label)))
      .filter(Boolean);

    if (ranked.length > 0) {
      return {
        targetType: 'ordered_sequence',
        normalizedValue: ranked.join(' > '),
        acceptedAnswers: ranked,
        subject: effectiveSubject,
        semanticFact,
      };
    }
    return {
      targetType: 'unspecified',
      normalizedValue: '',
      semanticFact,
    };
  }

  return {
    targetType: 'unspecified',
    normalizedValue: '',
    semanticFact,
  };
}

/**
 * What a voice-mimic or colour-hue مين أقرب item is about. Their numbers say
 * nothing: every voice-mimic item targets 100 on 0..100 (D-129), and a hue
 * is shared by any two red things. Without this, approving Hulk's ultimate
 * made Groot's, The Thing's and Star-Lord's duplicates of it (staging batch
 * 6b15b760, 2026-12-06).
 */
export function closestReferenceIdentity(
  input: RawContentItemInput,
): string | null {
  const slider = (
    input.mechanicPayload as
      | {
          closestSlider?: {
            mode?: unknown;
            characterOrSource?: unknown;
            referenceTranscript?: unknown;
          };
        }
      | undefined
  )?.closestSlider;
  if (!slider) return null;
  if (slider.mode === 'voice-mimic') {
    const parts = [slider.characterOrSource, slider.referenceTranscript]
      .map((part) => (typeof part === 'string' ? normalizeAnswer(part) : ''))
      .filter(Boolean);
    return parts.length ? `voice:${parts.join('|')}` : null;
  }
  if (slider.mode === 'colour-hue') {
    const target = /Colour target:\s*(.+)/.exec(input.metadata?.notes ?? '');
    const part = target ? normalizeAnswer(target[1]) : '';
    return part ? `colour:${part}` : null;
  }
  return null;
}

/** What each asset shows: its declared subject, or else its file. */
const mediaKeysOf = (
  assets: NonNullable<RawContentItemInput['media']>['assets'],
): string[] =>
  (assets ?? []).flatMap((asset) => {
    const explicitSubject = asset.subject || asset.title || asset.label;
    if (explicitSubject) return [normalizeAnswer(explicitSubject)];
    return asset.url ? [cleanMediaSubjectKey(asset.url)] : [];
  });

/**
 * Extract the MechanicPayloadIdentity.
 */
export function extractMechanicPayloadIdentity(
  input: RawContentItemInput,
): MechanicPayloadIdentity {
  const answer = input.answerPayload;
  const mode = (answer?.mode ?? 'unknown') as ChallengeAnswerMode | string;

  // Media subjects extraction
  const questionPictureKeys = mediaKeysOf(input.media?.assets);
  const mediaSubjectKeys = [
    ...questionPictureKeys,
    ...mediaKeysOf(input.revealMedia?.assets),
  ];

  if (mode === ChallengeAnswerMode.VOTE) {
    const rawOptions = answer?.options;
    const options = (answer?.options ?? [])
      .map((option) => normalizeAnswer(extractText(option.label)))
      .filter(Boolean)
      .sort();
    return {
      answerMode: mode,
      structureKey: `vote:${answer?.consensusRule ?? ''}:${options.join('~')}`,
      voteStructureVerified:
        Object.values<string>(VoteConsensusRule).includes(
          answer?.consensusRule ?? '',
        ) &&
        (!rawOptions ||
          (rawOptions.length >= 2 &&
            options.length === rawOptions.length &&
            new Set(options).size === options.length &&
            rawOptions.every((option) => Boolean(option.id?.trim())) &&
            new Set(rawOptions.map((option) => option.id?.trim())).size ===
              rawOptions.length)),
      options,
      mediaSubjectKeys: mediaSubjectKeys.length ? mediaSubjectKeys : undefined,
    };
  }

  if (mode === ChallengeAnswerMode.MULTIPLE_CHOICE) {
    const options = (answer?.options ?? [])
      .map((o) => normalizeAnswer(extractText(o.label)))
      .filter(Boolean)
      .sort();

    return {
      answerMode: mode,
      structureKey: `mc:${options.join('~')}`,
      options,
      mediaSubjectKeys:
        mediaSubjectKeys.length > 0 ? mediaSubjectKeys : undefined,
      questionPictureKeys: questionPictureKeys.length
        ? questionPictureKeys
        : undefined,
      pictureSubject: normalizeAnswer(input.pictureSubject ?? '') || undefined,
    };
  }

  if (mode === ChallengeAnswerMode.CLOSEST) {
    const val =
      typeof answer?.correctValue === 'number' ? answer.correctValue : 0;
    const tol =
      typeof answer?.acceptedTolerance === 'number'
        ? answer.acceptedTolerance
        : 0;
    const reference = closestReferenceIdentity(input);
    return {
      answerMode: mode,
      structureKey: reference
        ? `closest:${reference}`
        : `closest:${val}:${tol}`,
      numericSpec: { value: val, tolerance: tol },
      mediaSubjectKeys:
        mediaSubjectKeys.length > 0 ? mediaSubjectKeys : undefined,
      questionPictureKeys: questionPictureKeys.length
        ? questionPictureKeys
        : undefined,
      pictureSubject: normalizeAnswer(input.pictureSubject ?? '') || undefined,
    };
  }

  if (
    mode === ChallengeAnswerMode.ONE_CLUE ||
    mode === ChallengeAnswerMode.LAQATHA
  ) {
    const mech = input.mechanicPayload as
      | {
          clues?: Array<{ order?: number; value?: number; text?: unknown }>;
        }
      | undefined;
    const clues = (mech?.clues ?? [])
      .map((c) => ({
        order: typeof c.order === 'number' ? c.order : 0,
        value: c.value,
        text: normalizeAnswer(extractText(c.text)),
      }))
      .sort((a, b) => a.order - b.order);

    return {
      answerMode: mode,
      structureKey: `clues:${clues.map((c) => `${c.order}#${c.text}`).join('|')}`,
      orderedClues: clues,
      mediaSubjectKeys:
        mediaSubjectKeys.length > 0 ? mediaSubjectKeys : undefined,
    };
  }

  if (mode === ChallengeAnswerMode.ODD_PIECE) {
    // One photograph of a real vehicle with one part swapped in from another.
    // Two puzzles are the same puzzle when the same part of the same vehicle
    // was replaced from the same donor.
    const mech = input.mechanicPayload as
      | {
          targetVehicleIdentity?: string;
          intruderVehicleIdentity?: string;
          intruderPartIdentity?: string;
        }
      | undefined;
    const pieces = [
      mech?.targetVehicleIdentity,
      mech?.intruderVehicleIdentity,
      mech?.intruderPartIdentity,
    ].map((value) => normalizeAnswer(value ?? ''));

    return {
      answerMode: mode,
      structureKey: `odd_piece:${pieces.join('~')}`,
      pieces: pieces.filter(Boolean),
      mediaSubjectKeys:
        mediaSubjectKeys.length > 0 ? mediaSubjectKeys : undefined,
    };
  }

  if (mode === ChallengeAnswerMode.LA_TAHRIQHA) {
    const mech = input.mechanicPayload as
      | {
          dishName?: unknown;
          ingredients?: Array<{ label?: unknown; correct?: boolean }>;
        }
      | undefined;
    const dish = normalizeAnswer(extractText(mech?.dishName));
    const correct = (mech?.ingredients ?? [])
      .filter((i) => i.correct === true)
      .map((i) => normalizeAnswer(extractText(i.label)))
      .filter(Boolean)
      .sort();
    const traps = (mech?.ingredients ?? [])
      .filter((i) => i.correct !== true)
      .map((i) => normalizeAnswer(extractText(i.label)))
      .filter(Boolean)
      .sort();

    return {
      answerMode: mode,
      structureKey: `la_tahriqha:c[${correct.join('~')}]|t[${traps.join('~')}]`,
      ingredients: { correct, traps, ...(dish ? { dish } : {}) },
      mediaSubjectKeys:
        mediaSubjectKeys.length > 0 ? mediaSubjectKeys : undefined,
    };
  }

  if (mode === ChallengeAnswerMode.TOP_5) {
    const ranking = rankingWords(
      (input.mechanicPayload as { title?: unknown } | undefined)?.title,
    );
    if (ranking) {
      return {
        answerMode: mode,
        structureKey: `${TOP5_RANKING_KEY}${ranking}`,
        mediaSubjectKeys:
          mediaSubjectKeys.length > 0 ? mediaSubjectKeys : undefined,
      };
    }
  }

  return {
    answerMode: mode,
    structureKey: `generic:${mode}`,
    mediaSubjectKeys:
      mediaSubjectKeys.length > 0 ? mediaSubjectKeys : undefined,
  };
}

/**
 * Build the complete ContentIdentity contract for any content item or draft.
 */
export function extractContentIdentity(
  input: RawContentItemInput,
): ContentIdentity {
  const rawPrompt = extractText(input.prompt);
  const normPrompt = normalizeAnswer(rawPrompt);
  const familyKey = input.metadata?.familyKey;
  const mode = input.answerPayload?.mode ?? 'unknown';

  const cognitiveTask = inferCognitiveTask(rawPrompt, mode, familyKey);
  const semanticTarget = extractSemanticTarget(input, normPrompt);
  const presentation = pictureKindOf(input.mechanicPayload, familyKey);
  const textCard = normalizeAnswer(
    bombTextCardText({ mechanicPayload: input.mechanicPayload }),
  );
  const mechanicPayload = {
    ...extractMechanicPayloadIdentity(input),
    ...(presentation ? { subjectPresentation: presentation } : {}),
    ...(textCard ? { textCard } : {}),
  };

  const fingerprint = `${cognitiveTask.taskType}:${semanticTarget.normalizedValue}:${mechanicPayload.structureKey}`;

  return {
    scopeKey: input.scopeKey,
    worldKey: input.worldKey,
    semanticTarget,
    cognitiveTask,
    mechanicPayload,
    fingerprint,
    metadata: {
      familyKey,
      tags: input.metadata?.tags,
      source: input.metadata?.source,
      subject: input.metadata?.subject,
      entityId: input.metadata?.entityId,
      rawPrompt,
    },
  };
}

/**
 * Compare two ContentIdentity objects deterministically across:
 * 1. Semantic Target
 * 2. Cognitive Task
 * 3. Mechanic Payload
 */
/**
 * لا تحرقها: how many of a dish's eight cards must differ for the same dish to
 * be a new question (owner, Gate 1, 2026-12-10).
 */
export const LA_TAHRIQHA_MIN_CHANGED_CARDS = 3;

/** How the composer marks an item's `metadata.entityId`. */
export const COMPOSED_ENTITY_PREFIX = 'composed:';

/**
 * How an item whose answer is a dataset record is marked
 * (`domain/sourced-numbers.ts`): `composed:numbers:<scope>:<game>:<metric>:<subject>`.
 */
/**
 * How a القنبلة item drawn from a Scope's `bomb-pictures.json` is marked
 * (`domain/bomb-pictures.ts`): `bomb-picture:<world>:<scope>:<key>`.
 */
export const BOMB_PICTURE_ENTITY_PREFIX = 'bomb-picture:';

/**
 * How a Music question asked by ear is marked (`domain/song-sound.ts`):
 * `composed:song-sound:<family>:<the songs it is spent by>`.
 */
export const SONG_SOUND_ENTITY_PREFIX = `${COMPOSED_ENTITY_PREFIX}song-sound:`;

/** The sound families no written question can repeat. */
const ASKED_ONLY_BY_EAR = new RegExp(
  `^${SONG_SOUND_ENTITY_PREFIX}(?:song-in-reverse|mixed-songs|where-is-the-song|oldest-by-ear|odd-singer-out):`,
);

const songSoundOf = (identity: ContentIdentity): string | null => {
  const entityId = identity.metadata?.entityId;
  return typeof entityId === 'string' &&
    entityId.startsWith(SONG_SOUND_ENTITY_PREFIX)
    ? entityId
    : null;
};

export const SOURCED_NUMBER_ENTITY_PREFIX = `${COMPOSED_ENTITY_PREFIX}numbers:`;

/** Latin names as the sourced entity id spells them: «PCJ 600» → `pcj-600`. */
export const sourcedSlug = (value: string): string =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/**
 * How an item written from a family's bank is marked (`familyBankEntityId` in
 * `domain/family-bank.ts`): `family-bank:<familyKey>:<entry key>`.
 */
export const FAMILY_BANK_ENTITY_PREFIX = 'family-bank:';

const bankEntryOf = (identity: ContentIdentity): string | null => {
  const entityId = identity.metadata?.entityId;
  return typeof entityId === 'string' &&
    entityId.startsWith(FAMILY_BANK_ENTITY_PREFIX)
    ? entityId
    : null;
};

/**
 * The families that show one old Ultimate Team card and ask its edition, or
 * one event card and ask its event, its player or its rating.
 */
const OLD_CARD_ENTRY = new RegExp(
  `^${FAMILY_BANK_ENTITY_PREFIX}(?:card-edition(?:-quick)?|event-card-(?:name(?:-quick)?|player|rating)):`,
);
export const isOldCardEntry = (entityId: string): boolean =>
  OLD_CARD_ENTRY.test(entityId);

/** One song in one family, as the engine marks it, heard or read. */
export const isSongEntity = (entityId: string): boolean =>
  entityId.startsWith(SONG_SOUND_ENTITY_PREFIX) ||
  /^family-bank:[^:]+:song-\d+$/.test(entityId);

/**
 * «بأي سنة نزلت؟» while the song plays: the entry names the song and the
 * words do not. A question that is read always quotes the song's name.
 */
const asksOfSongHeard = (
  { metadata }: ContentIdentity,
  bankEntry: string,
): boolean =>
  isSongEntity(bankEntry) &&
  typeof metadata?.rawPrompt === 'string' &&
  !metadata.rawPrompt.includes('«');

const sourcedEntityOf = (identity: ContentIdentity): string | null => {
  const entityId = identity.metadata?.entityId;
  return typeof entityId === 'string' &&
    entityId.startsWith(SOURCED_NUMBER_ENTITY_PREFIX)
    ? entityId
    : null;
};

/**
 * How an FC card question is marked (`fc-card-question.service.ts`):
 * `composed:fc:<angle>:<cardId>[:<stat or stars>]`.
 */
export const FC_CARD_ENTITY_PREFIX = `${COMPOSED_ENTITY_PREFIX}fc:`;

const fcCardEntityOf = (identity: ContentIdentity): string | null => {
  const entityId = identity.metadata?.entityId;
  return typeof entityId === 'string' &&
    entityId.startsWith(FC_CARD_ENTITY_PREFIX)
    ? entityId
    : null;
};

/**
 * How an أفضل 5 card drawn from a ranked table is marked
 * (`football/top5-facts.ts`): `composed:top5:<table>:<the day it was read>`.
 */
const TOP5_TABLE_ENTITY_PREFIX = `${COMPOSED_ENTITY_PREFIX}top5:`;

/** The table alone: read again on another day, it asks the same question. */
const top5TableOf = (identity: ContentIdentity): string | null => {
  const entityId = identity.metadata?.entityId;
  return typeof entityId === 'string' &&
    entityId.startsWith(TOP5_TABLE_ENTITY_PREFIX)
    ? entityId
        .slice(TOP5_TABLE_ENTITY_PREFIX.length)
        .replace(/:\d{4}-\d{2}-\d{2}$/, '')
    : null;
};

/** Every answer an item accepts, folded: its accepted forms and its target. */
const answerForms = (identity: ContentIdentity): Set<string> =>
  new Set(
    [
      ...(identity.semanticTarget.acceptedAnswers ?? []),
      identity.semanticTarget.normalizedValue ?? '',
    ]
      .map((answer) => normalizeAnswer(answer))
      .filter(Boolean),
  );

/** Whether an item's prompt names the subject of a sourced record. */
const promptNamesSourcedSubject = (
  identity: ContentIdentity,
  sourcedEntityId: string,
): boolean => {
  const subject = sourcedEntityId.slice(sourcedEntityId.lastIndexOf(':') + 1);
  if (!subject) return true;
  const prompt =
    (typeof identity.metadata?.rawPrompt === 'string'
      ? identity.metadata.rawPrompt
      : '') +
    ' ' +
    (identity.cognitiveTask?.normalizedStemPrompt ?? '');
  return `-${sourcedSlug(prompt)}-`.includes(`-${subject}-`);
};

/**
 * «هذا القميص …», «هالشعار …»: words that point at the picture shown. «هذا
 * الموسم» points at a time, and «هالاند» is a name. Read on a folded prompt.
 */
const POINTS_AT_PICTURE =
  /(?:^|\s)(?:[وفبلك]?هذ[اهي](?!\s+ال(?:موسم|سنه|عام|شهر|اسبوع|يوم)(?=\s|$))|هال(?!اند|يوود|وين|يبيل)\p{L}{2,})(?=\s|$)/u;

/**
 * Whether a مين أقرب question asks for a number about a photograph, found or
 * still to be found. Drawn pictures, bank entries and cards carry an entity,
 * and voices and colours are read by their part: each has its own check.
 */
export const asksNumberOfPicture = ({
  mechanicPayload,
  metadata,
  cognitiveTask,
}: ContentIdentity): boolean =>
  mechanicPayload.answerMode === ChallengeAnswerMode.CLOSEST &&
  !metadata?.entityId &&
  !/^closest:(?:voice|colour):/.test(mechanicPayload.structureKey) &&
  Boolean(
    mechanicPayload.questionPictureKeys?.length ||
    mechanicPayload.pictureSubject,
  ) &&
  POINTS_AT_PICTURE.test(cognitiveTask.normalizedStemPrompt ?? '');

/** One file, or two requests for one subject. */
const showsSamePicture = (a: ContentIdentity, b: ContentIdentity): boolean => {
  const [left, right] = [a.mechanicPayload, b.mechanicPayload];
  return (
    (left.pictureSubject !== undefined &&
      left.pictureSubject === right.pictureSubject) ||
    Boolean(
      left.questionPictureKeys?.some((key) =>
        right.questionPictureKeys?.includes(key),
      ),
    )
  );
};

/**
 * «الكثبان الرملية هذي وين؟», asked of its own picture with a family's fixed
 * options: the words and the options repeat by design (`earth-or-mars`).
 */
const asksChoiceOfPicture = ({
  mechanicPayload,
  metadata,
  cognitiveTask,
}: ContentIdentity): boolean =>
  mechanicPayload.answerMode === ChallengeAnswerMode.MULTIPLE_CHOICE &&
  !metadata?.entityId &&
  Boolean(
    mechanicPayload.questionPictureKeys?.length ||
    mechanicPayload.pictureSubject,
  ) &&
  POINTS_AT_PICTURE.test(cognitiveTask.normalizedStemPrompt ?? '');

const PICTURE_SUBJECT_FILLER = new Set(['the', 'of', 'on', 'in', 'at', 'and']);

const pictureWords = (subject: string): string[] =>
  subject
    .split(/[^\p{L}\p{N}]+/u)
    .filter((word) => word && !PICTURE_SUBJECT_FILLER.has(word));

/**
 * Whether two such pictures are known to show different things: other files,
 * and subjects that are not one inside the other («Namib Dune», «Namib Dune on
 * Mars»). A side that cannot be compared proves nothing.
 */
const showsOtherPicture = (a: ContentIdentity, b: ContentIdentity): boolean => {
  if (showsSamePicture(a, b)) return false;
  const [left, right] = [a.mechanicPayload, b.mechanicPayload];
  if (left.pictureSubject && right.pictureSubject) {
    const [one, two] = [left.pictureSubject, right.pictureSubject].map(
      pictureWords,
    );
    return (
      one.some((word) => !two.includes(word)) &&
      two.some((word) => !one.includes(word))
    );
  }
  return Boolean(
    left.questionPictureKeys?.length && right.questionPictureKeys?.length,
  );
};

/** Words of a question that say what it is about: no short particles. */
const questionWords = (identity: ContentIdentity): Set<string> =>
  new Set(
    (identity.cognitiveTask.normalizedStemPrompt ?? '')
      .split(/[^\p{L}\p{N}]+/u)
      .filter((word) => word.length >= 3),
  );

/** «المنتخبات», «للأهداف» and «بالألقاب» are read as the word itself. */
const withoutArticle = (word: string): string =>
  word.replace(/^(?:[وفبك]?ال|لل)(?=\p{L}{3})/u, '');

/** Opens the structure key of an أفضل 5 card whose title says what it ranks. */
const TOP5_RANKING_KEY = 'top_5:';

/** Words a ranking's title carries that say nothing about what it ranks. */
const RANKING_FILLER = new Set(['في', 'من', 'على', '5'].map(normalizeAnswer));

/**
 * What an أفضل 5 card ranks: the words of the title players read, in no order.
 * «في تاريخ …» is left out: a ranking that names no season is for all time.
 */
const rankingWords = (title: unknown): string => {
  const words = normalizeAnswer(extractText(title))
    .split(/[^\p{L}\p{N}]+/u)
    .filter((word) => word && !RANKING_FILLER.has(word))
    .map(withoutArticle)
    .filter((word) => !word.startsWith('تاريخ'));
  return [...new Set(words)].sort().join(' ');
};

/**
 * Words that say which quantity a مين أقرب question asks for. The film or game
 * it is asked about («…», and its other name in brackets) is left out: two
 * numbers from one film are two questions. The article and what is joined to
 * it are folded, so «بالبطولة» and «بطولة» are one word.
 */
const quantityWords = (identity: ContentIdentity): Set<string> => {
  const raw = identity.metadata?.rawPrompt ?? '';
  return new Set(
    normalizeAnswer(raw.replace(/«[^»]*»|\([^)]*\)/g, ' '))
      .split(/[^\p{L}\p{N}]+/u)
      .filter((word) => word.length >= 3)
      .map(withoutArticle),
  );
};

/** Shared words, as a share of the shorter question, that make two alike. */
const SHARED_WORDING_RATIO = 0.5;

/**
 * What two items without a resolvable target visibly share. `NONE` needs
 * evidence on both sides — words to compare — so an item that cannot be read
 * at all still goes to a person rather than being called distinct.
 */
function sharedEvidence(
  a: ContentIdentity,
  b: ContentIdentity,
): 'ANSWER' | 'WORDING' | 'NONE' | 'UNREADABLE' {
  const answers = (identity: ContentIdentity) =>
    (identity.semanticTarget.acceptedAnswers ?? [])
      .map((answer) => normalizeAnswer(answer))
      .filter(Boolean);
  const answersB = new Set(answers(b));
  if (answers(a).some((answer) => answersB.has(answer))) return 'ANSWER';
  const wordsA = questionWords(a);
  const wordsB = questionWords(b);
  if (wordsA.size < 3 || wordsB.size < 3) return 'UNREADABLE';
  let shared = 0;
  for (const word of wordsA) if (wordsB.has(word)) shared += 1;
  return shared / Math.min(wordsA.size, wordsB.size) >= SHARED_WORDING_RATIO
    ? 'WORDING'
    : 'NONE';
}

/** The same, for two numeric questions of one family with one number. */
const SAME_QUANTITY_RATIO = 0.4;

/**
 * Whether two مين أقرب questions of one family may ask for one quantity. Too
 * few words to tell counts as yes: silence is not proof of a difference.
 */
function mayAskSameQuantity(a: ContentIdentity, b: ContentIdentity): boolean {
  const wordsA = quantityWords(a);
  const wordsB = quantityWords(b);
  const shorter = Math.min(wordsA.size, wordsB.size);
  if (shorter < 3) return true;
  const shared = [...wordsA].filter((word) => wordsB.has(word)).length;
  return shared / shorter >= SAME_QUANTITY_RATIO;
}

export function compareContentIdentities(
  a: ContentIdentity,
  b: ContentIdentity,
): ContentIdentityComparison {
  const isCrossScope = Boolean(
    a.scopeKey && b.scopeKey && a.scopeKey !== b.scopeKey,
  );

  // 0. A close-up and a full photo of one animal are two questions (owner,
  // animals/wild, 2026-12-11): in القنبلة the picture is the question. Only
  // items whose family declared a presentation in the catalog carry one, and
  // only two of them from the same Scope with different presentations are
  // decided here; the same presentation twice, or an item without one, goes
  // on to every check below exactly as before. The one exception is a family
  // whose picture is a kind of its own (a shadow, a pair of eyes): it is
  // another question than any other picture (owner, 2026-12-27). The other half of the ruling
  // — never both in one bomb — is the bomb draw's (BombChallengeLauncher).
  const presentationA = a.mechanicPayload.subjectPresentation;
  const presentationB = b.mechanicPayload.subjectPresentation;
  if (
    arePictureKindsDistinct(presentationA, presentationB) &&
    a.scopeKey &&
    a.scopeKey === b.scopeKey
  ) {
    return {
      result: 'DISTINCT',
      reasonCode: 'DISTINCT_SUBJECT_PRESENTATION',
      explanation: `"${presentationA ?? 'ordinary'}" and "${presentationB ?? 'ordinary'}" pictures of one subject are different questions.`,
      dimensions: {
        semanticTarget: 'UNKNOWN',
        cognitiveTask:
          a.cognitiveTask.taskType === b.cognitiveTask.taskType
            ? 'MATCH'
            : 'MISMATCH',
        mechanicPayload: 'MISMATCH',
      },
      isCrossScope,
    };
  }

  // 0a'. The Music World's sound questions share their words and even their
  // answer («أي وحدة الأقدم؟» → «المقطع الأول»): the songs heard are the
  // question, and the entity id names them.
  const soundA = songSoundOf(a);
  const soundB = songSoundOf(b);
  // One song asked in one way is one question, whatever stands beside it.
  if (soundA && soundA === soundB) {
    return {
      result: 'DUPLICATE',
      reasonCode: 'SAME_SONG_SOUND',
      explanation: 'Both items ask the same thing by ear of the same song.',
      dimensions: {
        semanticTarget: 'MATCH',
        cognitiveTask: 'MATCH',
        mechanicPayload: 'UNKNOWN',
      },
      isCrossScope,
    };
  }
  // The same song reversed, mixed, placed or read about is another question
  // (owner, 2026-12-31). Only these families decide it against an item that is
  // not asked by ear: a number asked by ear may be asked in writing too.
  if (
    (soundA && soundB) ||
    (soundA && ASKED_ONLY_BY_EAR.test(soundA)) ||
    (soundB && ASKED_ONLY_BY_EAR.test(soundB))
  ) {
    return {
      result: 'DISTINCT',
      reasonCode: 'DISTINCT_SONG_SOUND',
      explanation:
        'What is asked by ear is the question, and the other item does not ask it.',
      dimensions: {
        semanticTarget: 'UNKNOWN',
        cognitiveTask:
          a.cognitiveTask.taskType === b.cognitiveTask.taskType
            ? 'MATCH'
            : 'MISMATCH',
        mechanicPayload: 'MISMATCH',
      },
      isCrossScope,
    };
  }

  // 0b. Two different pictures the owner picked are two questions, even with
  // one answer: in a picture-file family (bomb-pictures.json) the picture is
  // the question — two HUD shots of Resident Evil 6 (prod job 6b247189,
  // 2026-12-18). The same picture twice goes on to the checks below.
  const pictureA = a.metadata?.entityId;
  const pictureB = b.metadata?.entityId;
  if (
    typeof pictureA === 'string' &&
    typeof pictureB === 'string' &&
    pictureA.startsWith(BOMB_PICTURE_ENTITY_PREFIX) &&
    pictureB.startsWith(BOMB_PICTURE_ENTITY_PREFIX) &&
    pictureA !== pictureB
  ) {
    return {
      result: 'DISTINCT',
      reasonCode: 'DISTINCT_OWNER_PICTURE',
      explanation:
        'Both items show a picture the owner picked, and the pictures differ; the picture is the question.',
      dimensions: {
        semanticTarget: 'UNKNOWN',
        cognitiveTask:
          a.cognitiveTask.taskType === b.cognitiveTask.taskType
            ? 'MATCH'
            : 'MISMATCH',
        mechanicPayload: 'MISMATCH',
      },
      isCrossScope,
    };
  }

  // Subjective prompts have no objective answer key. Compare their prompt
  // evidence without declaring unknown relationships distinct.
  if (
    a.cognitiveTask.taskType === 'subjective_consensus' ||
    b.cognitiveTask.taskType === 'subjective_consensus' ||
    a.mechanicPayload.answerMode === ChallengeAnswerMode.VOTE ||
    b.mechanicPayload.answerMode === ChallengeAnswerMode.VOTE
  ) {
    const promptA = a.cognitiveTask.normalizedStemPrompt;
    const promptB = b.cognitiveTask.normalizedStemPrompt;
    const usable = (prompt: string, identity: ContentIdentity) =>
      prompt.length >= 12 &&
      prompt.split(/\s+/).length >= 3 &&
      !identity.cognitiveTask.isGenericStem;
    const comparable = usable(promptA, a) && usable(promptB, b);
    const bothVote =
      a.mechanicPayload.answerMode === ChallengeAnswerMode.VOTE &&
      b.mechanicPayload.answerMode === ChallengeAnswerMode.VOTE;
    const hasMedia = Boolean(
      a.mechanicPayload.mediaSubjectKeys?.length ||
      b.mechanicPayload.mediaSubjectKeys?.length,
    );
    const samePrompt = comparable && promptA === promptB;
    const conflictingIdentity = (['subject', 'entityId'] as const).some(
      (key) => {
        const left = a.metadata?.[key];
        const right = b.metadata?.[key];
        return Boolean(
          left && right && normalizeAnswer(left) !== normalizeAnswer(right),
        );
      },
    );
    const duplicate =
      samePrompt &&
      bothVote &&
      a.mechanicPayload.voteStructureVerified === true &&
      b.mechanicPayload.voteStructureVerified === true &&
      !hasMedia &&
      !conflictingIdentity &&
      a.mechanicPayload.structureKey === b.mechanicPayload.structureKey;
    const overlap = samePrompt;
    return {
      result: duplicate
        ? 'DUPLICATE'
        : overlap
          ? 'POTENTIAL_OVERLAP'
          : 'INCONCLUSIVE',
      reasonCode: duplicate
        ? 'IDENTICAL_GAMEPLAY_TASK'
        : 'UNSUPPORTED_MECHANIC_COMPARISON',
      explanation: duplicate
        ? 'Identical specific subjective prompts ask the same question.'
        : overlap
          ? 'Identical prompts require review because the gameplay identities differ or cannot be confirmed.'
          : 'Subjective comparison is inconclusive; no meaningful prompt overlap was established.',
      dimensions: {
        semanticTarget: 'UNKNOWN',
        cognitiveTask: bothVote ? 'MATCH' : 'MISMATCH',
        mechanicPayload: 'UNKNOWN',
      },
      isCrossScope,
    };
  }

  // رسمسح asks for every word the same way, so the word is the whole question.
  if (
    a.mechanicPayload.answerMode === ChallengeAnswerMode.ERASER &&
    b.mechanicPayload.answerMode === ChallengeAnswerMode.ERASER &&
    a.semanticTarget.normalizedValue &&
    b.semanticTarget.normalizedValue
  ) {
    const same =
      a.semanticTarget.normalizedValue === b.semanticTarget.normalizedValue;
    return {
      result: same ? 'DUPLICATE' : 'DISTINCT',
      reasonCode: same ? 'SAME_ANSWER_SUBJECT' : 'DISTINCT_WORD',
      explanation: same
        ? 'Both ask for the same word to be drawn.'
        : 'Two different words are two different drawings.',
      dimensions: {
        semanticTarget: same ? 'MATCH' : 'MISMATCH',
        cognitiveTask: 'MATCH',
        mechanicPayload: 'UNKNOWN',
      },
      isCrossScope,
    };
  }

  // رسالة من المسافر asks every place the same way, so the place is the whole
  // question: the same one is a repeat whatever its clues say.
  if (
    a.mechanicPayload.answerMode === ChallengeAnswerMode.TRAVEL_CALL &&
    b.mechanicPayload.answerMode === ChallengeAnswerMode.TRAVEL_CALL &&
    a.semanticTarget.normalizedValue &&
    b.semanticTarget.normalizedValue
  ) {
    const same =
      a.semanticTarget.normalizedValue === b.semanticTarget.normalizedValue;
    return {
      result: same ? 'DUPLICATE' : 'DISTINCT',
      reasonCode: same ? 'SAME_ANSWER_SUBJECT' : 'DISTINCT_PLACE',
      explanation: same
        ? 'Both messages are from the same place.'
        : 'Two different places are two different questions.',
      dimensions: {
        semanticTarget: same ? 'MATCH' : 'MISMATCH',
        cognitiveTask: 'MATCH',
        mechanicPayload: 'UNKNOWN',
      },
      isCrossScope,
    };
  }

  // أفضل 5: the question is the ranking, and the names on the card are only
  // its answer. The same five clubs lead «النقاط», «الانتصارات» and «الأهداف»,
  // and those are three questions (owner, ENGINE-OWNER-FLOW §3). One table is
  // one ranking on whatever day it was read; so is one title.
  const rankingA = a.mechanicPayload.structureKey;
  const rankingB = b.mechanicPayload.structureKey;
  if (
    rankingA.startsWith(TOP5_RANKING_KEY) &&
    rankingB.startsWith(TOP5_RANKING_KEY)
  ) {
    const table = top5TableOf(a);
    const same =
      (table !== null && table === top5TableOf(b)) || rankingA === rankingB;
    return {
      result: same ? 'DUPLICATE' : 'DISTINCT',
      reasonCode: same ? 'SAME_RANKING' : 'DISTINCT_RANKING',
      explanation: same
        ? 'Both cards ask for the same ranking.'
        : 'Two rankings are two questions, even with the same names.',
      dimensions: {
        semanticTarget: 'UNKNOWN',
        cognitiveTask: 'MATCH',
        mechanicPayload: same ? 'MATCH' : 'MISMATCH',
      },
      isCrossScope,
    };
  }

  // 1a. لا تحرقها (owner, Gate 1, 2026-12-10): a dish is its name and its
  // eight cards. Two different dishes are two questions. The same dish comes
  // back as a new question only when at least three of its eight cards
  // differ; fewer, and the room is playing the same dish again.
  if (
    a.mechanicPayload.answerMode === ChallengeAnswerMode.LA_TAHRIQHA &&
    b.mechanicPayload.answerMode === ChallengeAnswerMode.LA_TAHRIQHA &&
    a.mechanicPayload.ingredients &&
    b.mechanicPayload.ingredients
  ) {
    const left = a.mechanicPayload.ingredients;
    const right = b.mechanicPayload.ingredients;
    const dimensions: IdentityDimensionMatch = {
      semanticTarget: 'UNKNOWN',
      cognitiveTask: 'MATCH',
      mechanicPayload: 'UNKNOWN',
    };
    if (left.dish && right.dish && left.dish !== right.dish) {
      return {
        result: 'DISTINCT',
        reasonCode: 'DISTINCT_DISH_CARD_SET',
        explanation: 'Two different dishes are two different questions.',
        dimensions,
        isCrossScope,
      };
    }
    const cardsOf = (side: typeof left) =>
      new Set([...side.correct, ...side.traps]);
    const cardsA = cardsOf(left);
    const cardsB = cardsOf(right);
    const shared = [...cardsA].filter((card) => cardsB.has(card)).length;
    const changed = Math.max(cardsA.size, cardsB.size) - shared;
    return changed >= LA_TAHRIQHA_MIN_CHANGED_CARDS
      ? {
          result: 'DISTINCT',
          reasonCode: 'DISTINCT_DISH_CARD_SET',
          explanation: `The same dish with ${changed} of its cards changed is a new question (owner: three or more).`,
          dimensions,
          isCrossScope,
        }
      : {
          result: 'DUPLICATE',
          reasonCode: 'SAME_DISH_FEW_CARDS_CHANGED',
          explanation: `The same dish with only ${changed} card(s) changed is the same question (owner: at least three must differ).`,
          dimensions,
          isCrossScope,
        };
  }

  // 1b. A number taken from a dataset record is that record. Twenty price
  // questions written from one template ask about twenty records, and are
  // twenty different questions; the same record twice is the same question,
  // whatever the wording. Against an item written any other way, only one
  // that names the record's subject can be asking the same thing.
  const sourcedA = sourcedEntityOf(a);
  const sourcedB = sourcedEntityOf(b);
  if (sourcedA || sourcedB) {
    const dimensions = {
      semanticTarget: 'UNKNOWN' as const,
      cognitiveTask:
        a.cognitiveTask.taskType === b.cognitiveTask.taskType
          ? ('MATCH' as const)
          : ('MISMATCH' as const),
      mechanicPayload: 'UNKNOWN' as const,
    };
    if (sourcedA && sourcedB) {
      return sourcedA === sourcedB
        ? {
            result: 'DUPLICATE',
            reasonCode: 'SAME_SOURCED_RECORD',
            explanation:
              'Both items take their answer from the same dataset record.',
            dimensions,
            isCrossScope,
          }
        : {
            result: 'DISTINCT',
            reasonCode: 'DISTINCT_SOURCED_RECORD',
            explanation:
              'Each item takes its answer from a different dataset record.',
            dimensions,
            isCrossScope,
          };
    }
    const sourced = (sourcedA ?? sourcedB)!;
    const other = sourcedA ? b : a;
    if (!promptNamesSourcedSubject(other, sourced)) {
      return {
        result: 'DISTINCT',
        reasonCode: 'DISTINCT_SOURCED_RECORD',
        explanation:
          'One item takes its answer from a dataset record whose subject the other item does not name.',
        dimensions,
        isCrossScope,
      };
    }
  }

  // 1b'. A مين أقرب question written from a family's bank is its entry. Two
  // entries of «أرقام من الشاشة» whose answers are both 7 ask for two
  // different numbers; the family and the number they share prove nothing
  // (production, 2026-12-22: 11 approved Movies questions refused). The entry
  // decides before the wording does, since one template words many entries;
  // the same words twice are still the same question, unless a song plays
  // under them: two songs of 1995 are two questions.
  const bankA = bankEntryOf(a);
  const bankB = bankEntryOf(b);
  if (
    bankA &&
    bankB &&
    bankA !== bankB &&
    a.mechanicPayload.answerMode === ChallengeAnswerMode.CLOSEST &&
    b.mechanicPayload.answerMode === ChallengeAnswerMode.CLOSEST &&
    (a.cognitiveTask.normalizedStemPrompt !==
      b.cognitiveTask.normalizedStemPrompt ||
      (asksOfSongHeard(a, bankA) && asksOfSongHeard(b, bankB)))
  ) {
    return {
      result: 'DISTINCT',
      reasonCode: 'DISTINCT_BANK_ENTRY',
      explanation:
        'Each item is written from a different entry of a verified bank.',
      dimensions: {
        semanticTarget: 'UNKNOWN',
        cognitiveTask: 'MISMATCH',
        mechanicPayload: 'UNKNOWN',
      },
      isCrossScope,
    };
  }

  // 1b''. «هذا القميص لُبس في أي موسم؟» is asked of its picture, and a year is
  // not its subject. Two pictures are two questions even when both answers are
  // 2019: الهلال's home and away shirts (production, 2026-12-23: the second was
  // accepted by the owner and refused here). The same picture twice goes on.
  if (
    asksNumberOfPicture(a) &&
    asksNumberOfPicture(b) &&
    !showsSamePicture(a, b)
  ) {
    return {
      result: 'DISTINCT',
      reasonCode: 'DISTINCT_PICTURE',
      explanation:
        'Each question asks for a number about its own picture, and the pictures differ.',
      dimensions: {
        semanticTarget: 'UNKNOWN',
        cognitiveTask: 'MATCH',
        mechanicPayload: 'MISMATCH',
      },
      isCrossScope,
    };
  }

  // 1b'''. The same of a choice: «الكثبان الرملية هذي وين؟» over a dune on
  // Mars was refused beside one over a dune on Earth, as one puzzle with two
  // answers (kk1230c-earth-or-mars, 2026-12-30). القنبلة never met this: its
  // answers are typed, so two answers are two questions there. One picture or
  // one subject twice goes on, and so do two different sets of options.
  if (
    asksChoiceOfPicture(a) &&
    asksChoiceOfPicture(b) &&
    a.mechanicPayload.structureKey === b.mechanicPayload.structureKey &&
    showsOtherPicture(a, b)
  ) {
    return {
      result: 'DISTINCT',
      reasonCode: 'DISTINCT_PICTURE',
      explanation:
        'Each question asks what its own picture shows, and the pictures differ.',
      dimensions: {
        semanticTarget: 'UNKNOWN',
        cognitiveTask: 'MATCH',
        mechanicPayload: 'MISMATCH',
      },
      isCrossScope,
    };
  }

  // 1b''''. «هذي البطاقة من أي جزء؟» is one sentence over many old FIFA cards,
  // and its answers repeat (an edition, an event): the card shown is the question.
  // Each bank entry is one card, so two entries are two questions.
  if (
    bankA &&
    bankB &&
    bankA !== bankB &&
    isOldCardEntry(bankA) &&
    isOldCardEntry(bankB)
  ) {
    return {
      result: 'DISTINCT',
      reasonCode: 'DISTINCT_OWNER_PICTURE',
      explanation: 'Each question is asked of its own card.',
      dimensions: {
        semanticTarget: 'UNKNOWN',
        cognitiveTask: 'MATCH',
        mechanicPayload: 'MISMATCH',
      },
      isCrossScope,
    };
  }

  // 1c. An FC card question is the card the engine drew. Its prompt is two
  // or three words («هالبطاقة لمين؟») over a picture, so its wording says
  // nothing; read against a question with no resolvable target it was held
  // as a possible repeat of three «اجمعوا نصفي الدليل» game-mode questions
  // that share nothing with it (production job 6b157787…, owner 2026-12-06).
  // The same drawing twice is the same question. Otherwise only a question
  // with the same answer — the same player — can be asking the same thing,
  // and that one goes on to the checks below.
  const fcA = fcCardEntityOf(a);
  const fcB = fcCardEntityOf(b);
  if (fcA || fcB) {
    const dimensions = {
      semanticTarget: 'UNKNOWN' as const,
      cognitiveTask:
        a.cognitiveTask.taskType === b.cognitiveTask.taskType
          ? ('MATCH' as const)
          : ('MISMATCH' as const),
      mechanicPayload: 'UNKNOWN' as const,
    };
    if (fcA && fcA === fcB)
      return {
        result: 'DUPLICATE',
        reasonCode: 'SAME_FC_CARD_QUESTION',
        explanation:
          'Both items ask the same question of the same FC card drawn by the engine.',
        dimensions,
        isCrossScope,
      };
    const formsB = answerForms(b);
    if (![...answerForms(a)].some((answer) => formsB.has(answer)))
      return {
        result: 'DISTINCT',
        reasonCode: 'DISTINCT_FC_CARD',
        explanation:
          'One item is an FC card question and the two share no answer: a different card or a different question.',
        dimensions,
        isCrossScope,
      };
  }

  // 2. Missing or Ambiguous Information Checks
  const isTargetMissingA =
    a.semanticTarget.targetType === 'unspecified' ||
    !a.semanticTarget.normalizedValue;
  const isTargetMissingB =
    b.semanticTarget.targetType === 'unspecified' ||
    !b.semanticTarget.normalizedValue;

  if (isTargetMissingA || isTargetMissingB) {
    // A missing target is a reason to look at what the two items do share,
    // not a verdict. Flagging every pair made one published item with no
    // resolvable target «similar» to every new question in its Scope: a
    // question on the P90's magazine in Modern Warfare 2 was held as a
    // possible repeat of three «اجمعوا نصفي الدليل» items about Nuketown,
    // Black Ops and Captain Price (owner, 2026-12-05).
    const evidence = sharedEvidence(a, b);
    if (evidence === 'NONE') {
      return {
        result: 'DISTINCT',
        reasonCode: 'NO_SHARED_EVIDENCE',
        explanation:
          'One item has no resolvable semantic target, and the two share neither an accepted answer nor the wording of their question.',
        dimensions: {
          semanticTarget: 'UNKNOWN',
          cognitiveTask:
            a.cognitiveTask.taskType === b.cognitiveTask.taskType
              ? 'MATCH'
              : 'MISMATCH',
          mechanicPayload: 'UNKNOWN',
        },
        isCrossScope,
      };
    }
    return {
      result: 'POTENTIAL_OVERLAP',
      reasonCode: 'MISSING_SEMANTIC_TARGET',
      explanation:
        'One or both items lack a deterministically resolvable semantic target; cannot safely confirm distinction.',
      dimensions: {
        semanticTarget: 'UNKNOWN',
        cognitiveTask:
          a.cognitiveTask.taskType === b.cognitiveTask.taskType
            ? 'MATCH'
            : 'MISMATCH',
        mechanicPayload: 'UNKNOWN',
      },
      isCrossScope,
    };
  }

  // 3. Dimensional Evaluation

  // 3.1 Cognitive Task
  let taskMatch: IdentityDimensionMatch['cognitiveTask'] = 'MISMATCH';
  if (a.cognitiveTask.taskType === b.cognitiveTask.taskType) {
    if (a.cognitiveTask.taskType === 'odd_one_out') {
      taskMatch = 'MATCH';
    } else if (a.cognitiveTask.taskType === 'numeric_estimate') {
      // In numeric estimation, check if prompt asks for the same subject/quantity
      const promptA = a.cognitiveTask.normalizedStemPrompt;
      const promptB = b.cognitiveTask.normalizedStemPrompt;
      const hasSameFamily =
        Boolean(a.metadata?.familyKey) &&
        a.metadata?.familyKey === b.metadata?.familyKey;
      if (promptA === promptB || (bankA && bankA === bankB)) {
        taskMatch = 'MATCH';
      } else if (hasSameFamily) {
        // A family is a kind of question, not a question. Its items ask for
        // one quantity only when their wording says so; otherwise the shared
        // number is a coincidence the challenge's own rule reads
        // (`applyDuplicateRule`).
        taskMatch = mayAskSameQuantity(a, b) ? 'MATCH' : 'OVERLAP';
      } else {
        // Different numeric questions (e.g. continents vs days)
        taskMatch = 'MISMATCH';
      }
    } else if (a.cognitiveTask.taskType === 'fact_recall') {
      const promptA = a.cognitiveTask.normalizedStemPrompt;
      const promptB = b.cognitiveTask.normalizedStemPrompt;
      const factA = a.semanticTarget.semanticFact;
      const factB = b.semanticTarget.semanticFact;

      if (promptA === promptB) {
        taskMatch = 'MATCH';
      } else if (factA?.isExtracted && factB?.isExtracted) {
        if (
          factA.property === factB.property &&
          factA.subject === factB.subject
        ) {
          taskMatch = 'MATCH';
        } else {
          taskMatch = 'MISMATCH';
        }
      } else {
        taskMatch = 'OVERLAP';
      }
    } else {
      taskMatch = 'MATCH';
    }
  }

  // 3.2 Semantic Target (evaluated independently of cognitive task)
  let targetMatch: IdentityDimensionMatch['semanticTarget'] = 'MISMATCH';
  if (
    a.semanticTarget.targetType === 'numeric_value' &&
    b.semanticTarget.targetType === 'numeric_value'
  ) {
    if (a.semanticTarget.normalizedValue === b.semanticTarget.normalizedValue) {
      targetMatch = 'MATCH';
    } else {
      targetMatch = 'MISMATCH';
    }
  } else if (
    a.semanticTarget.normalizedValue &&
    b.semanticTarget.normalizedValue &&
    a.semanticTarget.normalizedValue === b.semanticTarget.normalizedValue
  ) {
    targetMatch = 'MATCH';
  } else if (
    a.semanticTarget.acceptedAnswers &&
    b.semanticTarget.acceptedAnswers &&
    a.semanticTarget.acceptedAnswers.some((ans) =>
      b.semanticTarget.acceptedAnswers?.includes(ans),
    )
  ) {
    targetMatch = 'OVERLAP';
  }

  // 3.3 Mechanic Payload
  let payloadMatch: IdentityDimensionMatch['mechanicPayload'] = 'MISMATCH';

  // Check Clue Progression Order (where order matters)
  if (
    (a.mechanicPayload.answerMode === ChallengeAnswerMode.ONE_CLUE ||
      a.mechanicPayload.answerMode === ChallengeAnswerMode.LAQATHA) &&
    (b.mechanicPayload.answerMode === ChallengeAnswerMode.ONE_CLUE ||
      b.mechanicPayload.answerMode === ChallengeAnswerMode.LAQATHA)
  ) {
    const cluesA = a.mechanicPayload.orderedClues ?? [];
    const cluesB = b.mechanicPayload.orderedClues ?? [];

    if (cluesA.length === cluesB.length && cluesA.length > 0) {
      const textsA = cluesA.map((c) => c.text);
      const textsB = cluesB.map((c) => c.text);
      const isSameOrder = textsA.every((t, i) => t === textsB[i]);
      const isReordered =
        !isSameOrder &&
        [...textsA].sort().join('~') === [...textsB].sort().join('~');

      if (isSameOrder || isReordered) {
        payloadMatch = 'MATCH';
      } else {
        const commonClues = textsA.filter((t) => textsB.includes(t));
        payloadMatch = commonClues.length > 0 ? 'OVERLAP' : 'MISMATCH';
      }
    }
  } else if (
    a.mechanicPayload.answerMode === ChallengeAnswerMode.MULTIPLE_CHOICE &&
    b.mechanicPayload.answerMode === ChallengeAnswerMode.MULTIPLE_CHOICE
  ) {
    const optsA = a.mechanicPayload.options ?? [];
    const optsB = b.mechanicPayload.options ?? [];

    if (optsA.length === optsB.length && optsA.length > 0) {
      const isExactMatch = optsA.every((opt, i) => opt === optsB[i]);
      if (isExactMatch) {
        payloadMatch = 'MATCH';
      } else {
        const overlap = optsA.filter((opt) => optsB.includes(opt)).length;
        payloadMatch = overlap > 0 ? 'OVERLAP' : 'MISMATCH';
      }
    }
  } else if (
    a.mechanicPayload.structureKey === b.mechanicPayload.structureKey
  ) {
    payloadMatch = 'MATCH';
  }

  // Media Subject Equivalence (Asset URLs differ, but media subject / asset identifier matches)
  if (
    a.mechanicPayload.mediaSubjectKeys &&
    b.mechanicPayload.mediaSubjectKeys &&
    a.mechanicPayload.mediaSubjectKeys.length > 0 &&
    b.mechanicPayload.mediaSubjectKeys.length ===
      b.mechanicPayload.mediaSubjectKeys.length
  ) {
    const mediaMatch = a.mechanicPayload.mediaSubjectKeys.every((key) =>
      b.mechanicPayload.mediaSubjectKeys?.includes(key),
    );
    if (mediaMatch && payloadMatch === 'MISMATCH') {
      payloadMatch = 'MATCH';
    }
  }

  const dimensions: IdentityDimensionMatch = {
    semanticTarget: targetMatch,
    cognitiveTask: taskMatch,
    mechanicPayload: payloadMatch,
  };

  // 4. Decision Synthesis

  // 4.0 Two different drawings by the engine are two different puzzles.
  // A composed item is identified by its drawing: «أي دائرة خيطها يوصل
  // للنجمة؟ — الحمراء» is asked of every thread picture whose red thread
  // ends at the star, and each of them is traced afresh. Only the composer
  // writes this prefix, so nothing else is exempted from the checks below.
  const composedA = a.metadata?.entityId;
  const composedB = b.metadata?.entityId;
  if (
    typeof composedA === 'string' &&
    typeof composedB === 'string' &&
    composedA.startsWith(COMPOSED_ENTITY_PREFIX) &&
    composedB.startsWith(COMPOSED_ENTITY_PREFIX) &&
    composedA !== composedB
  ) {
    return {
      result: 'DISTINCT',
      reasonCode: 'DISTINCT_COMPOSED_DRAWING',
      explanation:
        'Both items are drawn by the engine and their drawings differ; the same words over a different picture is a different puzzle.',
      dimensions,
      isCrossScope,
    };
  }
  // And one drawing under the same words is one puzzle, whatever number its
  // answer is stored under: a family may come to count its line another way.
  if (
    typeof composedA === 'string' &&
    composedA.startsWith(COMPOSED_ENTITY_PREFIX) &&
    composedA === composedB &&
    a.mechanicPayload.answerMode === ChallengeAnswerMode.CLOSEST &&
    b.mechanicPayload.answerMode === ChallengeAnswerMode.CLOSEST &&
    a.cognitiveTask.normalizedStemPrompt ===
      b.cognitiveTask.normalizedStemPrompt
  ) {
    return {
      result: isCrossScope ? 'POTENTIAL_OVERLAP' : 'DUPLICATE',
      reasonCode: isCrossScope
        ? 'CROSS_SCOPE_ADVISORY'
        : 'SAME_COMPOSED_DRAWING',
      explanation:
        'Both items ask the same words over the same drawing by the engine; only the number its answer is stored under can differ.',
      dimensions,
      isCrossScope,
    };
  }

  // 4.1 Distinct Cognitive Tasks / Different Factual Relationships
  if (taskMatch === 'MISMATCH') {
    if (a.semanticTarget.normalizedValue !== b.semanticTarget.normalizedValue) {
      return {
        result: 'DISTINCT',
        reasonCode: 'DISTINCT_SEMANTIC_TARGET',
        explanation:
          'Semantic targets are distinct; the gameplay solves for different answers or entities.',
        dimensions,
        isCrossScope,
      };
    }

    const factA = a.semanticTarget.semanticFact;
    const factB = b.semanticTarget.semanticFact;

    // Check if authoritative entity metadata establishes a genuine distinction
    const hasAuthoritativeEntityDistinction = Boolean(
      (a.metadata?.entityId &&
        b.metadata?.entityId &&
        a.metadata.entityId !== b.metadata.entityId) ||
      (a.metadata?.subject &&
        b.metadata?.subject &&
        a.metadata.subject !== b.metadata.subject &&
        !a.metadata.subject.includes(b.metadata.subject) &&
        !b.metadata.subject.includes(a.metadata.subject)),
    );

    if (factA?.isExtracted && factB?.isExtracted) {
      // 1. Same extracted property, differing subject strings
      if (factA.property === factB.property) {
        if (hasAuthoritativeEntityDistinction) {
          return {
            result: 'DISTINCT',
            reasonCode: 'DISTINCT_FACTUAL_RELATIONSHIP',
            explanation: `Authoritative entity metadata confirms distinct subjects ("${factA.subject}" vs "${factB.subject}") for property "${factA.property}".`,
            dimensions,
            isCrossScope,
          };
        }

        // For location questions with proven distinct landmark category heads and disjoint words
        if (
          factA.property === 'location' &&
          haveDistinctLandmarkCategories(factA.subject, factB.subject) &&
          !factA.subject.includes(factB.subject) &&
          !factB.subject.includes(factA.subject)
        ) {
          return {
            result: 'DISTINCT',
            reasonCode: 'DISTINCT_FACTUAL_RELATIONSHIP',
            explanation: `Proven different landmark entities: "${factA.subject}" vs "${factB.subject}" for location "${a.semanticTarget.normalizedValue}".`,
            dimensions,
            isCrossScope,
          };
        }

        // Differing subject strings without authoritative entity distinction cannot be proven distinct (e.g. أمريكا vs الولايات المتحدة, الهاتف vs التليفون)
        return {
          result: 'POTENTIAL_OVERLAP',
          reasonCode: 'UNCERTAIN_FACTUAL_RELATIONSHIP',
          explanation: `Same target answer and property "${factA.property}", but differing extracted subjects ("${factA.subject}" vs "${factB.subject}"); deterministic string comparison cannot verify entity distinction.`,
          dimensions,
          isCrossScope,
        };
      }

      // 2. Differing extracted properties
      const isKnownDistinctPropertyPair =
        (factA.property === 'capital' && factB.property === 'location') ||
        (factA.property === 'location' && factB.property === 'capital') ||
        (factA.property === 'currency' && factB.property === 'creator') ||
        (factA.property === 'creator' && factB.property === 'currency') ||
        (factA.property === 'capital' && factB.property === 'creator') ||
        (factA.property === 'creator' && factB.property === 'capital') ||
        (factA.property === 'location' && factB.property === 'creator') ||
        (factA.property === 'creator' && factB.property === 'location');

      const isNeitherGenericExplicit =
        factA.property !== 'explicit_subject' &&
        factB.property !== 'explicit_subject';

      if (
        isKnownDistinctPropertyPair &&
        isNeitherGenericExplicit &&
        factA.subject !== factB.subject &&
        !factA.subject.includes(factB.subject) &&
        !factB.subject.includes(factA.subject)
      ) {
        return {
          result: 'DISTINCT',
          reasonCode: 'DISTINCT_FACTUAL_RELATIONSHIP',
          explanation: `Proven different factual relationships: "${factA.subject}" (${factA.property}) vs "${factB.subject}" (${factB.property}).`,
          dimensions,
          isCrossScope,
        };
      }

      // Differing property labels without proven task difference (e.g. explicit_subject vs capital)
      return {
        result: 'POTENTIAL_OVERLAP',
        reasonCode: 'UNCERTAIN_FACTUAL_RELATIONSHIP',
        explanation: `Same target answer with differing property labels ("${factA.property}" vs "${factB.property}"); deterministic evidence cannot confirm distinct gameplay tasks.`,
        dimensions,
        isCrossScope,
      };
    }

    if (a.cognitiveTask.taskType === 'fact_recall') {
      return {
        result: 'POTENTIAL_OVERLAP',
        reasonCode: 'UNCERTAIN_FACTUAL_RELATIONSHIP',
        explanation:
          'Same target answer with differing question phrasing where factual equivalence cannot be deterministically proven.',
        dimensions,
        isCrossScope,
      };
    }

    return {
      result: 'DISTINCT',
      reasonCode: 'DISTINCT_COGNITIVE_TASK',
      explanation:
        'Cognitive tasks are materially different; gameplay requires different reasoning, inference, or calculation.',
      dimensions,
      isCrossScope,
    };
  }

  // 4.2 Generic Prompt Stems with Different Payloads (e.g. «ما العنصر الدخيل؟» with different options)
  if (a.cognitiveTask.isGenericStem && b.cognitiveTask.isGenericStem) {
    if (payloadMatch === 'MISMATCH') {
      return {
        result: 'DISTINCT',
        reasonCode: 'DISTINCT_PUZZLE_PAYLOAD',
        explanation:
          'Generic prompt stem is shared, but the puzzle payload (options/relationships) is completely distinct.',
        dimensions,
        isCrossScope,
      };
    }
  }

  // 4.2b Odd Piece V2: every item shares one of a small pool of neutral
  // prompts, so identity lives in (targetVehicleIdentity, intruderVehicleIdentity,
  // intruderPartIdentity). Different host cars fall through to 4.5
  // (DISTINCT_SEMANTIC_TARGET); same host car with a different intruder or part
  // is a distinct puzzle rather than an ambiguous overlap.
  if (
    a.mechanicPayload.answerMode === ChallengeAnswerMode.ODD_PIECE &&
    b.mechanicPayload.answerMode === ChallengeAnswerMode.ODD_PIECE &&
    targetMatch !== 'MISMATCH' &&
    payloadMatch === 'MISMATCH'
  ) {
    return {
      result: 'DISTINCT',
      reasonCode: 'DISTINCT_PUZZLE_PAYLOAD',
      explanation:
        'Odd-piece items share the same host vehicle but differ in intruder vehicle or intruder part.',
      dimensions,
      isCrossScope,
    };
  }

  // 4.3 Clue Progression Mechanics (One Clue, Laqatha)
  if (
    (a.mechanicPayload.answerMode === ChallengeAnswerMode.ONE_CLUE ||
      a.mechanicPayload.answerMode === ChallengeAnswerMode.LAQATHA) &&
    (b.mechanicPayload.answerMode === ChallengeAnswerMode.ONE_CLUE ||
      b.mechanicPayload.answerMode === ChallengeAnswerMode.LAQATHA)
  ) {
    if (targetMatch === 'MATCH') {
      const cluesA = a.mechanicPayload.orderedClues ?? [];
      const cluesB = b.mechanicPayload.orderedClues ?? [];
      const textsA = cluesA.map((c) => c.text);
      const textsB = cluesB.map((c) => c.text);
      const sortedA = [...textsA].sort().join('~');
      const sortedB = [...textsB].sort().join('~');

      if (sortedA === sortedB && sortedA.length > 0) {
        if (isCrossScope) {
          return {
            result: 'POTENTIAL_OVERLAP',
            reasonCode: 'CROSS_SCOPE_ADVISORY',
            explanation:
              'Identical clue challenge matches across different Scopes; returned as advisory potential overlap.',
            dimensions: {
              semanticTarget: 'MATCH',
              cognitiveTask: 'MATCH',
              mechanicPayload: 'MATCH',
            },
            isCrossScope,
          };
        }
        const isSameOrder = textsA.every((t, i) => t === textsB[i]);
        return {
          result: 'DUPLICATE',
          reasonCode: isSameOrder
            ? 'IDENTICAL_GAMEPLAY_TASK'
            : 'SAME_CLUES_REORDERED_PROGRESSION',
          explanation: isSameOrder
            ? 'Identical clues and progression order for the same target.'
            : 'Identical clues with reordered progression for the same target; progression reordering is a difficulty variation, not new content.',
          dimensions: {
            semanticTarget: 'MATCH',
            cognitiveTask: 'MATCH',
            mechanicPayload: 'MATCH',
          },
          isCrossScope,
        };
      }

      // Check partial overlap
      const commonClues = textsA.filter((t) => textsB.includes(t));
      if (commonClues.length > 0) {
        return {
          result: 'POTENTIAL_OVERLAP',
          reasonCode: 'PARTIAL_CLUE_OVERLAP',
          explanation:
            'Same target with partially overlapping clues; deterministic evidence cannot confirm full duplicate or distinct.',
          dimensions: {
            semanticTarget: 'MATCH',
            cognitiveTask: 'MATCH',
            mechanicPayload: 'OVERLAP',
          },
          isCrossScope,
        };
      }

      // Same target, but completely different clues
      return {
        result: 'POTENTIAL_OVERLAP',
        reasonCode: 'SAME_TARGET_DIFFERENT_CLUES',
        explanation:
          'Same semantic target with completely different clues; requires qualitative review to confirm independence.',
        dimensions: {
          semanticTarget: 'MATCH',
          cognitiveTask: 'MATCH',
          mechanicPayload: 'MISMATCH',
        },
        isCrossScope,
      };
    } else {
      return {
        result: 'DISTINCT',
        reasonCode: 'DISTINCT_SEMANTIC_TARGET',
        explanation: 'Different semantic target in clue challenge.',
        dimensions: {
          semanticTarget: 'MISMATCH',
          cognitiveTask: taskMatch,
          mechanicPayload: 'MISMATCH',
        },
        isCrossScope,
      };
    }
  }

  // 4.4 Same Puzzle Structure with Conflicting Answer Key (Contradiction)
  if (
    a.mechanicPayload.answerMode === ChallengeAnswerMode.MULTIPLE_CHOICE &&
    b.mechanicPayload.answerMode === ChallengeAnswerMode.MULTIPLE_CHOICE &&
    taskMatch === 'MATCH' &&
    payloadMatch === 'MATCH' &&
    targetMatch === 'MISMATCH'
  ) {
    if (isCrossScope) {
      return {
        result: 'POTENTIAL_OVERLAP',
        reasonCode: 'CROSS_SCOPE_ADVISORY',
        explanation:
          'Identical puzzle structure offered across different Scopes with a conflicting answer key; returned as non-blocking advisory contradiction.',
        dimensions,
        isCrossScope,
      };
    }

    return {
      result: 'DUPLICATE',
      reasonCode: 'SAME_PUZZLE_CONFLICTING_ANSWER',
      explanation:
        'Identical puzzle structure offered with a conflicting answer key; represents an authoring contradiction.',
      dimensions,
      isCrossScope,
    };
  }

  // 4.5 Distinct Semantic Targets
  if (targetMatch === 'MISMATCH') {
    return {
      result: 'DISTINCT',
      reasonCode: 'DISTINCT_SEMANTIC_TARGET',
      explanation:
        'Semantic targets are distinct; the gameplay solves for different answers or entities.',
      dimensions,
      isCrossScope,
    };
  }

  // 4.6 Multiple Choice Trivia: Distractor Variance for Same Fact
  if (
    a.mechanicPayload.answerMode === ChallengeAnswerMode.MULTIPLE_CHOICE &&
    b.mechanicPayload.answerMode === ChallengeAnswerMode.MULTIPLE_CHOICE &&
    a.cognitiveTask.taskType === 'fact_recall' &&
    b.cognitiveTask.taskType === 'fact_recall' &&
    targetMatch === 'MATCH' &&
    taskMatch === 'MATCH'
  ) {
    if (isCrossScope) {
      return {
        result: 'POTENTIAL_OVERLAP',
        reasonCode: 'CROSS_SCOPE_ADVISORY',
        explanation:
          'Identical factual question matches across different Scopes; returned as advisory potential overlap.',
        dimensions,
        isCrossScope,
      };
    }

    const optsA = a.mechanicPayload.options ?? [];
    const optsB = b.mechanicPayload.options ?? [];
    const isOptionsExactMatch =
      optsA.length === optsB.length &&
      optsA.every((opt, i) => opt === optsB[i]);
    const rawPromptA = a.metadata?.rawPrompt ?? '';
    const rawPromptB = b.metadata?.rawPrompt ?? '';

    let reasonCode: ComparisonReasonCode;
    if (isOptionsExactMatch) {
      reasonCode =
        rawPromptA !== rawPromptB
          ? 'SAME_TASK_REWORDED_PROMPT'
          : 'SAME_PUZZLE_REORDERED_OPTIONS';
    } else {
      reasonCode = 'SAME_FACT_DIFFERENT_DISTRACTORS';
    }

    return {
      result: 'DUPLICATE',
      reasonCode,
      explanation: isOptionsExactMatch
        ? 'Identical factual task and option set.'
        : 'Identical factual task and correct answer; distractor variation does not create a new gameplay task.',
      dimensions: {
        semanticTarget: 'MATCH',
        cognitiveTask: 'MATCH',
        mechanicPayload: isOptionsExactMatch ? 'MATCH' : 'OVERLAP',
      },
      isCrossScope,
    };
  }

  // 4.7 Uncertain Factual Relationship (Same answer, but differing descriptions without proven relation)
  const factA = a.semanticTarget.semanticFact;
  const factB = b.semanticTarget.semanticFact;
  if (
    targetMatch === 'MATCH' &&
    taskMatch === 'OVERLAP' &&
    (!factA?.isExtracted || !factB?.isExtracted)
  ) {
    return {
      result: 'POTENTIAL_OVERLAP',
      reasonCode: 'UNCERTAIN_FACTUAL_RELATIONSHIP',
      explanation:
        'Same target answer but questions use differing descriptions where factual equivalence cannot be deterministically proven.',
      dimensions,
      isCrossScope,
    };
  }

  // 4.6 Full Dimension Match -> Duplicate or Cross-Scope Advisory
  if (
    targetMatch === 'MATCH' &&
    taskMatch === 'MATCH' &&
    payloadMatch === 'MATCH'
  ) {
    if (isCrossScope) {
      return {
        result: 'POTENTIAL_OVERLAP',
        reasonCode: 'CROSS_SCOPE_ADVISORY',
        explanation:
          'Identical gameplay task matches across different Scopes; returned as advisory potential overlap.',
        dimensions,
        isCrossScope,
      };
    }

    // Determine precise reason code within Scope
    let reasonCode: ComparisonReasonCode = 'IDENTICAL_GAMEPLAY_TASK';
    const rawPromptA = a.metadata?.rawPrompt ?? '';
    const rawPromptB = b.metadata?.rawPrompt ?? '';

    if (rawPromptA && rawPromptB && rawPromptA !== rawPromptB) {
      reasonCode = 'SAME_TASK_REWORDED_PROMPT';
    } else if (
      a.mechanicPayload.options &&
      b.mechanicPayload.options &&
      a.mechanicPayload.structureKey === b.mechanicPayload.structureKey
    ) {
      reasonCode = 'SAME_PUZZLE_REORDERED_OPTIONS';
    }

    // Check media URL variation
    if (
      a.mechanicPayload.mediaSubjectKeys &&
      b.mechanicPayload.mediaSubjectKeys &&
      a.mechanicPayload.mediaSubjectKeys.length > 0
    ) {
      reasonCode = 'SAME_MEDIA_DIFFERENT_URL';
    }

    return {
      result: 'DUPLICATE',
      reasonCode,
      explanation:
        'Sufficient evidence that the same gameplay task is repeated across semantic target, cognitive task, and payload.',
      dimensions,
      isCrossScope,
    };
  }

  // 4.7 Partial Overlaps / Ambiguous Evidence
  return {
    result: 'POTENTIAL_OVERLAP',
    reasonCode: 'AMBIGUOUS_EVIDENCE',
    explanation:
      'Meaningful similarity exists across target or payload, but deterministic evidence cannot safely resolve it.',
    dimensions,
    isCrossScope,
  };
}
