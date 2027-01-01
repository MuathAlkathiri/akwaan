import { SCORING_RULE_IDS } from '../../scoring/domain/scoring-rule';
import {
  ChallengeAnswerMode,
  ChallengeFamily,
  ChallengeItemStructure,
  RAKKIBHA_SLUG,
  ONE_CLUE_SLUG,
  TOP5_SLUG,
  COMBO_SLUG,
  BOMB_SLUG,
  MARHALA_SLUG,
  ODD_PIECE_SLUG,
  LAQATHA_SLUG,
  FIRST_NOTE_SLUG,
  EKSHIFNI_SLUG,
  LA_TAHRIQHA_SLUG,
  LA_TAHRIQHA_DEFAULT_DISH_SECONDS,
  ERASER_ROUND_SECONDS,
  ERASER_SLUG,
  TRAVEL_CALL_ROUND_SECONDS,
  TRAVEL_CALL_SLUG,
  MOVING_XO_SLUG,
  QASSA_ATHAR_SLUG,
} from './world-content.constants';
import { ChallengePresentation } from './world-content.types';

/**
 * Runtime-owned ChallengeType identity. Display copy, artwork, activation and
 * World assignment remain admin-owned; these fields must match executable code.
 */
export interface ProductionMechanicDefinition {
  slug: string;
  runtimeKey: string;
  family: ChallengeFamily;
  itemStructure: ChallengeItemStructure;
  answerMode: ChallengeAnswerMode;
  matchScoringRuleId: typeof SCORING_RULE_IDS.CHALLENGE_WIN;
  seed: {
    name: string;
    description: string;
    defaultPresentation: ChallengePresentation;
  };
}

const definition = (
  value: Omit<
    ProductionMechanicDefinition,
    'runtimeKey' | 'matchScoringRuleId'
  >,
): ProductionMechanicDefinition => ({
  ...value,
  runtimeKey: value.slug,
  matchScoringRuleId: SCORING_RULE_IDS.CHALLENGE_WIN,
});

export const PRODUCTION_MECHANICS: readonly ProductionMechanicDefinition[] = [
  definition({
    slug: ODD_PIECE_SLUG,
    family: ChallengeFamily.SIGNATURE,
    itemStructure: ChallengeItemStructure.DISCRETE_TRIPLE,
    answerMode: ChallengeAnswerMode.ODD_PIECE,
    seed: {
      name: 'القطعة الدخيلة',
      description:
        'أربع قطع بصرية: ثلاث من نفس السيارة وواحدة دخيلة، وأول فريق يحجز الإجابة يختار.',
      defaultPresentation: {
        inputType: 'phone-choice',
        // Configurable implementation/playtest value; Product has not fixed it.
        timerSeconds: 30,
        soundPack: null,
        revealStyle: null,
      },
    },
  }),
  definition({
    slug: 'read-your-opponent',
    family: ChallengeFamily.RYO,
    itemStructure: ChallengeItemStructure.DISCRETE_TRIPLE,
    answerMode: ChallengeAnswerMode.RYO,
    seed: {
      name: 'اقرأ خصمك',
      description: 'واحد يجاوب، والخصم يتوقع: جوابه بيطلع صح أو لا؟',
      defaultPresentation: {
        inputType: 'phone-choice',
        timerSeconds: 60,
        soundPack: null,
        revealStyle: null,
      },
    },
  }),
  definition({
    // "القنبلة" — a timed run of 10–30 pictures shared by both teams. One
    // continuous unit occupying a single board slot, like Top 5, rather than a
    // discrete triple: its internal item count is the mechanic's business.
    slug: BOMB_SLUG,
    // Shared Core, not a Signature (§16.1). The family axis is the *answer
    // system*, not shared-vs-exclusive: COOP is the family of automatically
    // resolved team mechanics, which is exactly what "مين اقرب" already is and
    // what Bomb is. Signature would claim an exclusivity Bomb must not have.
    family: ChallengeFamily.COOP,
    itemStructure: ChallengeItemStructure.CONTINUOUS,
    answerMode: ChallengeAnswerMode.MATCH,
    seed: {
      name: 'القنبلة',
      description:
        'سباق على الوقت: كل إجابة صحيحة تنقل القنبلة إلى الفريق الآخر.',
      defaultPresentation: {
        // Null, not zero: Bomb has no per-item timer at all — the clock it
        // runs on is the team clock the live session already owns.
        inputType: 'phone-text',
        timerSeconds: null,
        soundPack: null,
        revealStyle: null,
      },
    },
  }),
  definition({
    slug: 'closest',
    family: ChallengeFamily.COOP,
    itemStructure: ChallengeItemStructure.DISCRETE_TRIPLE,
    answerMode: ChallengeAnswerMode.CLOSEST,
    seed: {
      name: 'مين أقرب',
      description: 'يفوز الفريق صاحب التقدير الأقرب للإجابة الصحيحة.',
      defaultPresentation: {
        inputType: 'phone-number',
        timerSeconds: 45,
        soundPack: null,
        revealStyle: null,
      },
    },
  }),
  definition({
    slug: TOP5_SLUG,
    family: ChallengeFamily.SIGNATURE,
    itemStructure: ChallengeItemStructure.CONTINUOUS,
    answerMode: ChallengeAnswerMode.TOP_5,
    seed: {
      name: 'أفضل 5',
      description: 'اختيار وامتلاك عناصر القائمة الحقيقية من بين الفخاخ.',
      defaultPresentation: {
        inputType: 'shared-choice',
        timerSeconds: 15,
        soundPack: null,
        revealStyle: null,
      },
    },
  }),
  definition({
    slug: RAKKIBHA_SLUG,
    family: ChallengeFamily.COOP,
    itemStructure: ChallengeItemStructure.DISCRETE_TRIPLE,
    answerMode: ChallengeAnswerMode.RAKKIBHA,
    seed: {
      name: 'ركّبها',
      description: 'تجميع بصري تعاوني بين حامل الشكل الناقص وحاملي القطع.',
      defaultPresentation: {
        inputType: 'phone-text',
        timerSeconds: 45,
        soundPack: null,
        revealStyle: null,
      },
    },
  }),
  definition({
    // Moving XO draws one ordinary puzzle per turn for as long as its board
    // lasts. It therefore owns a continuous challenge lifecycle, but no custom
    // content shape: MOVING_XO answer compatibility resolves canonical MATCH
    // and MULTIPLE_CHOICE items through the generic content pattern.
    slug: MOVING_XO_SLUG,
    family: ChallengeFamily.SIGNATURE,
    itemStructure: ChallengeItemStructure.CONTINUOUS,
    answerMode: ChallengeAnswerMode.MOVING_XO,
    seed: {
      // Working label only; the final player-facing Arabic name is unresolved.
      name: 'Moving XO',
      description:
        'كل إجابة صحيحة تكسب الفريق حركة على لوحة 3×3 حتى الفوز بثلاث علامات متتالية.',
      defaultPresentation: {
        // The runtime selects answer controls by item mode, then uses the same
        // phone for cell placement. This is the existing discrete phone-input
        // presentation value; phone readiness itself belongs to the launcher.
        inputType: 'phone-choice',
        timerSeconds: 60,
        soundPack: null,
        revealStyle: null,
      },
    },
  }),
  definition({
    // "الكومبو" — the Anime Signature. Two Runs of four questions of rising
    // stage, one Run per team. One continuous unit occupying a single board
    // slot, like Bomb and Top 5: its internal question count is the mechanic's
    // business, and its stage progression lives on each item's
    // `mechanicPayload.comboStage`.
    slug: COMBO_SLUG,
    family: ChallengeFamily.SIGNATURE,
    itemStructure: ChallengeItemStructure.CONTINUOUS,
    answerMode: ChallengeAnswerMode.MATCH,
    seed: {
      name: 'الكومبو',
      description:
        'ثبت النقاط أو كمل الكومبو وخاطر بكل الرصيد، وخصمك يقدر يكسره عليك.',
      defaultPresentation: {
        inputType: 'phone-text',
        // Every question, every stage. The clock is not the difficulty lever.
        timerSeconds: 30,
        soundPack: null,
        revealStyle: null,
      },
    },
  }),
  definition({
    slug: ONE_CLUE_SLUG,
    family: ChallengeFamily.COOP,
    itemStructure: ChallengeItemStructure.DISCRETE_TRIPLE,
    answerMode: ChallengeAnswerMode.ONE_CLUE,
    seed: {
      name: 'بدليل واحد',
      description: 'خمسة أدلة متدرجة، وإجابة واحدة مقفلة لكل فريق.',
      defaultPresentation: {
        inputType: 'phone-text',
        timerSeconds: 7,
        soundPack: null,
        revealStyle: null,
      },
    },
  }),
  definition({
    // "القطها" — the Movies Signature (§16.5). A discrete triple of movie
    // questions, each a five-clue race; both teams play the same question and
    // race a «جاوب» claim, so the free-text answer is a MATCH payload.
    slug: LAQATHA_SLUG,
    family: ChallengeFamily.SIGNATURE,
    itemStructure: ChallengeItemStructure.DISCRETE_TRIPLE,
    answerMode: ChallengeAnswerMode.LAQATHA,
    seed: {
      name: 'القطها',
      description:
        'سباق تعرّف على الأفلام: خمسة أدلة متدرجة، وأول فريق يحجز الإجابة يجاوب.',
      defaultPresentation: {
        inputType: 'phone-text',
        // The clue cadence (10s per clue). The claim window (10s, the
        // LAQATHA_CLAIM_SECONDS rule) lives in code, not here; this is the
        // visible reveal rhythm.
        timerSeconds: 10,
        soundPack: null,
        revealStyle: null,
      },
    },
  }),
  definition({
    slug: FIRST_NOTE_SLUG,
    family: ChallengeFamily.SIGNATURE,
    itemStructure: ChallengeItemStructure.DISCRETE_TRIPLE,
    answerMode: ChallengeAnswerMode.FIRST_NOTE,
    seed: {
      name: 'من أول نغمة',
      description:
        'مزاد تعرّف على الأغاني: أقل مدة رابحة تسمع المقطع وتملك أولوية الإجابة.',
      defaultPresentation: {
        inputType: 'phone-text',
        timerSeconds: 15,
        soundPack: null,
        revealStyle: null,
      },
    },
  }),
  definition({
    // "اكشفني" — the Celebrities Signature (§16.9). A discrete triple of
    // celebrity photographs, each masked by six authored regions. Both teams
    // play the same picture and the answer race between them is open, so the
    // free-text celebrity name is a MATCH payload.
    slug: EKSHIFNI_SLUG,
    family: ChallengeFamily.SIGNATURE,
    itemStructure: ChallengeItemStructure.DISCRETE_TRIPLE,
    answerMode: ChallengeAnswerMode.EKSHIFNI,
    seed: {
      name: 'اكشفني',
      description:
        'ستة أجزاء مغطّاة على صورة مشهور: كل جزء تكشفونه يسهّل الصورة ويقلّل النقاط.',
      defaultPresentation: {
        inputType: 'phone-text',
        // Not an answer timer: اكشفني has no product clock on answering. This is
        // the technical safety window that keeps a stalled image from holding
        // the match, and it is playtest configuration.
        timerSeconds: 180,
        soundPack: null,
        revealStyle: null,
      },
    },
  }),
  definition({
    // "لا تحرقها" — the Food Signature (§16.10). A discrete triple of dishes,
    // each with eight ingredient cards. The five correct ingredients are the
    // answer, so the item answers in its own mode and carries no free text.
    slug: LA_TAHRIQHA_SLUG,
    family: ChallengeFamily.SIGNATURE,
    itemStructure: ChallengeItemStructure.DISCRETE_TRIPLE,
    answerMode: ChallengeAnswerMode.LA_TAHRIQHA,
    seed: {
      name: 'لا تحرقها',
      description:
        'ثمانية مكوّنات وطبق واحد: اختاروا من ثلاثة إلى خمسة مكوّنات صحيحة، ومكوّن واحد غلط يحرق الطبق.',
      defaultPresentation: {
        inputType: 'phone-choice',
        // The product baseline for one dish. Authors may give a harder dish its
        // own window; this is what a dish that says nothing gets.
        timerSeconds: LA_TAHRIQHA_DEFAULT_DISH_SECONDS,
        soundPack: null,
        revealStyle: null,
      },
    },
  }),
  definition({
    // «رسالة من المسافر» — the Countries Signature (§16.12). Three hidden places;
    // each round is one item, and its position is the answer.
    slug: TRAVEL_CALL_SLUG,
    family: ChallengeFamily.SIGNATURE,
    itemStructure: ChallengeItemStructure.DISCRETE_TRIPLE,
    answerMode: ChallengeAnswerMode.TRAVEL_CALL,
    seed: {
      name: 'رسالة من المسافر',
      description:
        'واحد مسافر يكتب لفريقه وين هو بدون الكلمات الممنوعة، وفريقه يحط الدبوس على الخريطة.',
      defaultPresentation: {
        inputType: 'phone-choice',
        timerSeconds: TRAVEL_CALL_ROUND_SECONDS,
        soundPack: null,
        revealStyle: null,
      },
    },
  }),
  definition({
    // «رسمسح» — the «كشكول» Signature. Continuous because it takes eight words,
    // two offered in each of four rounds, not one item a round.
    slug: ERASER_SLUG,
    family: ChallengeFamily.SIGNATURE,
    itemStructure: ChallengeItemStructure.CONTINUOUS,
    answerMode: ChallengeAnswerMode.ERASER,
    seed: {
      name: 'رسمسح',
      description:
        'واحد يرسم الكلمة وفريقه يخمّن، وواحد من الخصم يمسح الرسمة وهي تنرسم.',
      defaultPresentation: {
        inputType: 'phone-text',
        timerSeconds: ERASER_ROUND_SECONDS,
        soundPack: null,
        revealStyle: null,
      },
    },
  }),
  definition({
    // "المرحلة" — the Video Games Signature (§17). Continuous because a race runs
    // for however many questions it takes: its length is the mechanic's business,
    // not a board item budget, and it draws every one of them on demand.
    slug: MARHALA_SLUG,
    family: ChallengeFamily.SIGNATURE,
    itemStructure: ChallengeItemStructure.CONTINUOUS,
    answerMode: ChallengeAnswerMode.MATCH,
    seed: {
      name: 'المرحلة',
      description:
        'سباق على لوحة المرحلة: اختر مستوى الخطر، وأجب، وتحرّك — والقفزات والفخاخ تقرر الباقي.',
      defaultPresentation: {
        inputType: 'phone-text',
        // One clock for every difficulty. The risk a team elects is the movement
        // range, never the time, so the timer must not become a second lever.
        timerSeconds: 30,
        soundPack: null,
        revealStyle: null,
      },
    },
  }),
  definition({
    // «خمّن المخفي» — the Animals special challenge. Continuous: three rounds of
    // up to eight guesses. Each animal is a published MATCH item (D-138): its
    // name and accepted answers are what a guess names, and its
    // `mechanicPayload` carries the table's values.
    slug: QASSA_ATHAR_SLUG,
    family: ChallengeFamily.SIGNATURE,
    itemStructure: ChallengeItemStructure.CONTINUOUS,
    answerMode: ChallengeAnswerMode.MATCH,
    seed: {
      name: 'خمّن المخفي',
      description:
        'حيوان مخفي وجدول أدلة مشترك: كل تخمين يكشف دليل للفريقين، واللي يعرفه بدري ياخذ نقاط أكثر.',
      defaultPresentation: {
        inputType: 'phone-choice',
        timerSeconds: 60,
        soundPack: null,
        revealStyle: null,
      },
    },
  }),
];

export function productionMechanicDefinition(
  slug: string,
): ProductionMechanicDefinition | undefined {
  return PRODUCTION_MECHANICS.find((entry) => entry.slug === slug);
}

export function productionMechanicSystemFields(
  entry: ProductionMechanicDefinition,
): Record<string, string> {
  return {
    slug: entry.slug,
    family: entry.family,
    itemStructure: entry.itemStructure,
    answerMode: entry.answerMode,
    scoringRuleId: entry.matchScoringRuleId,
  };
}
