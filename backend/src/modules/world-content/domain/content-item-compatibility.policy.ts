import { validateEraserPayload } from './eraser-content.policy';
import { Injectable } from '@nestjs/common';
import { normalizeAnswer } from '../../../common/utils/answer-normalization.util';
import {
  areKeyWordsValid,
  holdsKeyWords,
} from '../../../common/utils/key-word-matching.util';
import { readMultipleChoicePayload } from './multiple-choice-payload';
import { ScopeCompatibilityPolicy } from './scope-compatibility.policy';
import {
  RAKKIBHA_TEAM_SIZES,
  RAKKIBHA_VARIANT,
  ContentItemStatus,
  ANSWER_MODE_COMPATIBLE_ITEM_MODES,
  ChallengeAnswerMode,
  ChallengeFamily,
  ContentMediaType,
  SESSION_REUSE_EXEMPT_FAMILIES,
  TOP5_ENTRY_COUNT,
  TOP5_RANKED_COUNT,
  TOP5_RANKS,
  TOP5_TRAP_COUNT,
  TOP5_VARIANT,
  ONE_CLUE_SLUG,
  COMBO_SLUG,
  BOMB_SLUG,
  MARHALA_CONSUMABLE_ITEM_MODES,
  MARHALA_OPTION_COUNT,
  MARHALA_SLUG,
  ODD_PIECE_SLUG,
  EKSHIFNI_SLUG,
  LA_TAHRIQHA_SLUG,
  ERASER_SLUG,
  TRAVEL_CALL_SLUG,
  QASSA_ATHAR_SLUG,
  ONE_CLUE_VALUES,
  LAQATHA_SLUG,
  MOVING_XO_SLUG,
  CONTENT_VIDEO_DIRECTORY,
  isRyoClipDuration,
  READ_YOUR_OPPONENT_SLUG,
  RETIRED_MECHANIC_SLUGS,
  RYO_CLIP_MAX_DURATION_MS,
  MOVING_XO_AUTHORING_ANSWER_MODES,
  FORWARD_PUZZLE_SCOPE_SLUGS,
  VISUAL_PUZZLE_SCOPE_SLUGS,
  LAQATHA_VALUES,
  FIRST_NOTE_SLUG,
  VoteConsensusRule,
  WorldContentStatus,
} from './world-content.constants';
import { issue } from './world-content.errors';
import { COMBO_STAGES, isComboStage } from './combo-content.policy';
import { answerKeyPayloadProblems } from './answer-autocomplete.policy';
import { isTextCardPayload, readBombItem } from './bomb-content.policy';
import {
  isMarhalaDifficulty,
  MARHALA_DIFFICULTY_LABELS,
} from './marhala-content.policy';
import {
  ContentAnswerOption,
  ContentAnswerPayload,
  ContentItemMedia,
  ContentItemView,
  ScopeView,
  ChallengeTypeView,
  WorldContentIssue,
  buildReadinessReport,
  ReadinessReport,
  RakkibhaPayload,
  Top5Payload,
  OneCluePayload,
  OddPieceHotspotPayload,
  LaqathaPayload,
  FirstNotePayload,
  EkshifniPayload,
  LaTahriqhaPayload,
  EraserPayload,
  TravelCallPayload,
  CLOSEST_COLOUR_HUE_MAX,
  CLOSEST_ANSWER_LABEL_MAX_LENGTH,
  CLOSEST_UNIT_PLURAL_MAX_LENGTH,
  CLOSEST_COLOUR_REVEAL_MAX_SECONDS,
  CLOSEST_PICTURE_SECONDS,
  CLOSEST_VOICE_MIMIC_MAX_SCORE,
  CLOSEST_VOICE_MIMIC_MIN_RECORD_SECONDS,
  CLOSEST_VOICE_MIMIC_MAX_RECORD_SECONDS,
  CLOSEST_VOICE_MIMIC_MAX_CLIP_SECONDS,
  CLOSEST_VALUE_DISPLAY_FORMATS,
  ClosestValueDisplayFormat,
} from './world-content.types';
import { validateOddPiecePayload } from './odd-piece-content.policy';
import {
  ekshifniImageIssue,
  validateEkshifniPayload,
} from './ekshifni-content.policy';
import { validateLaTahriqhaPayload } from './la-tahriqha-content.policy';
import { validateTravelCallPayload } from './travel-call-content.policy';
import { qassaAtharPayloadProblems } from '../../live-game-sessions/domain/qassa-athar-content';

/**
 * Fields the legacy question model carried that have no place in the new domain
 * (roadmap 0.2, 17). Rejected explicitly so a legacy import cannot smuggle the
 * old scoring vocabulary back in through a metadata bag.
 */
export const REJECTED_LEGACY_CONTENT_FIELDS = [
  'points',
  'score',
  'maxPoints',
  'difficulty',
  'correctAnswer',
  'wrongAnswers',
  'hostDecision',
  'approvedAnswer',
  'manualCorrect',
  'manualIncorrect',
  'winningTeam',
  'gameMode',
  'questionType',
] as const;

/** Challenges that put a video on the shared screen. */
const VIDEO_CHALLENGE_SLUGS: readonly string[] = [
  READ_YOUR_OPPONENT_SLUG,
  MOVING_XO_SLUG,
  ...RETIRED_MECHANIC_SLUGS,
];

const UPLOADED_CLIP_URL = new RegExp(
  `^/uploads/${CONTENT_VIDEO_DIRECTORY.join('/')}/[A-Za-z0-9-]+\\.mp4$`,
);

export interface ContentItemCompatibilityInput {
  item: ContentItemView;
  scope?: ScopeView;
  /** World status of the Scope's World, when known. */
  worldStatus?: WorldContentStatus;
  /** Every challenge type referenced by the item, keyed by id. */
  challengeTypes: Map<string, ChallengeTypeView>;
  /**
   * Whether this evaluation is judging an item that does not exist yet.
   *
   * Almost nothing cares, and nothing should care lightly: readiness is a
   * property of an item, not of how it arrived. The one approved exception is
   * the Closest interaction mode, where the rule deliberately differs by
   * authoring moment — new content must choose a slider mode, while content
   * authored before the slider existed stays valid and editable until somebody
   * decides its continuum.
   */
  authoring?: { isNewItem?: boolean };
}

/**
 * The single source of truth for whether a Content Item can be played
 * (roadmap 12, 13, 14). Controllers, DTOs, the migration, and the admin UI all
 * defer to this; none of them re-implement it.
 */
@Injectable()
export class ContentItemCompatibilityPolicy {
  evaluate(input: ContentItemCompatibilityInput): ReadinessReport {
    const blockers: WorldContentIssue[] = [];
    const warnings: WorldContentIssue[] = [];

    blockers.push(...this.validateScope(input));
    blockers.push(...this.validatePrompt(input.item));
    blockers.push(...this.validateAnswerPayload(input.item.answerPayload));
    blockers.push(...this.validateClosestSlider(input.item));

    const referenced = this.resolveChallengeTypes(input, blockers);
    blockers.push(...this.requireClosestInteractionMode(input, referenced));
    blockers.push(...this.validateChallengeCompatibility(input, referenced));
    blockers.push(...this.validateMedia(input.item));
    blockers.push(...this.validateVideoClip(input.item, referenced));
    blockers.push(...this.validateTop5Payload(input.item));
    blockers.push(...this.validateRakkibhaPayload(input.item, referenced));
    blockers.push(...this.validateOneCluePayload(input.item, referenced));
    blockers.push(...this.validateLaqathaPayload(input.item, referenced));
    blockers.push(...this.validateFirstNotePayload(input.item, referenced));
    blockers.push(...this.validateComboPayload(input.item, referenced));
    blockers.push(...this.validateAnswerKeyPayload(input.item));
    blockers.push(...this.validateBombItem(input.item, referenced));
    blockers.push(...this.validateMarhalaPayload(input.item, referenced));
    blockers.push(...this.validateOddPiecePayload(input.item, referenced));
    blockers.push(...this.validateEkshifniPayload(input.item, referenced));
    blockers.push(...this.validateLaTahriqhaPayload(input.item, referenced));
    blockers.push(...this.validateTravelCallPayload(input.item, referenced));
    blockers.push(...this.validateEraserPayload(input.item, referenced));
    blockers.push(...this.validateQassaAtharPayload(input.item, referenced));
    blockers.push(...this.validateMovingXoContent(input, referenced));
    warnings.push(...this.reuseWarnings(input.item, referenced));

    return buildReadinessReport(blockers, warnings);
  }

  /**
   * "الكومبو" needs one thing no shared field carries: which question of the run
   * the item is for. A Run rises through four stages in a fixed order, so an item
   * with no stage — or a stage outside the four — has no position to be played at.
   *
   * Checked here, at authoring time, against the same predicate the plan builder
   * uses. Without this an item saves cleanly and then fails at launch, which is
   * the worst possible moment to discover it.
   */
  private validateComboPayload(
    item: ContentItemView,
    challengeTypes: ChallengeTypeView[],
  ): WorldContentIssue[] {
    if (!challengeTypes.some((type) => type.slug === COMBO_SLUG)) return [];
    const raw = (item.mechanicPayload as { comboStage?: unknown } | undefined)
      ?.comboStage;
    if (!isComboStage(raw)) {
      return [
        issue(
          'COMBO_ITEM_STAGE_INVALID',
          `الكومبو requires mechanicPayload.comboStage to be one of ${COMBO_STAGES.join(', ')}`,
          { contentItemId: item.id, comboStage: raw ?? null },
        ),
      ];
    }
    return [];
  }

  /**
   * The optional explicit link to the answer library used by answer
   * autocomplete. Generic: any mechanic's item may carry it, and an item
   * without it keeps playing exactly as before.
   */
  private validateAnswerKeyPayload(item: ContentItemView): WorldContentIssue[] {
    return answerKeyPayloadProblems(
      item.mechanicPayload as Record<string, unknown> | undefined,
    ).map((message) =>
      issue('ANSWER_KEY_INVALID', message, {
        contentItemId: item.id,
      }),
    );
  }

  /**
   * "القنبلة" needs no payload of its own — a Bomb item is an ordinary picture
   * question — but it does need a *shape*: one image, an Arabic prompt, and
   * match-graded accepted answers.
   *
   * Checked here against the very same per-item function the launch path runs, so
   * an item this form accepts cannot fail a Bomb launch on its own shape. The
   * run-level rules (10–30 ordered distinct items) are deliberately not checked
   * here: one item can never satisfy them, and content shortage is a launch
   * concern the selector already reports.
   */
  private validateBombItem(
    item: ContentItemView,
    challengeTypes: ChallengeTypeView[],
  ): WorldContentIssue[] {
    if (!challengeTypes.some((type) => type.slug === BOMB_SLUG)) return [];
    const { problems } = readBombItem(
      {
        id: item.id,
        ...(item.prompt ? { prompt: item.prompt } : {}),
        ...(item.media ? { media: item.media as never } : {}),
        // The payload is a discriminated union; only its match variant carries
        // accepted answers, and a non-match mode is itself one of the problems
        // this function reports.
        answerPayload: item.answerPayload as {
          mode?: string;
          acceptedAnswers?: string[];
        },
        textCard: isTextCardPayload(item.mechanicPayload),
        // Deliberately no `status`. This asks whether the item's *shape* could
        // be played; the launch path separately refuses items that are not
        // READY. Passing the status here made every draft a blocker of itself:
        // a draft could never be judged fit to become READY because it was not
        // READY yet.
      },
      1,
    );
    return problems.map((problem) =>
      issue(problem.code, problem.message, { contentItemId: item.id }),
    );
  }

  /**
   * "المرحلة" needs the risk band of a question, because the team elects a
   * difficulty *before* the question is drawn and that choice decides how far a
   * correct answer can move them. An item with no difficulty has no pool to be
   * drawn from.
   *
   * Checked here against the same predicate the runtime draw uses, so an item this
   * form accepts cannot be one the draw refuses. Difficulty is Marhala's own
   * metadata — it says nothing about the item's Scope, and no Scope implies it.
   */
  private validateMarhalaPayload(
    item: ContentItemView,
    challengeTypes: ChallengeTypeView[],
  ): WorldContentIssue[] {
    if (!challengeTypes.some((type) => type.slug === MARHALA_SLUG)) return [];
    const raw = (
      item.mechanicPayload as { marhalaDifficulty?: unknown } | undefined
    )?.marhalaDifficulty;
    const issues: WorldContentIssue[] = [];
    if (item.answerPayload?.mode === ChallengeAnswerMode.MULTIPLE_CHOICE) {
      const choices = readMultipleChoicePayload(item.answerPayload, {
        exactCount: MARHALA_OPTION_COUNT,
      });
      if (!choices.ok) {
        issues.push(
          issue(
            'MARHALA_ITEM_CHOICES_INVALID',
            `المرحلة multiple-choice needs exactly ${MARHALA_OPTION_COUNT} distinct options and one correct option (${choices.reason})`,
            { contentItemId: item.id, reason: choices.reason },
          ),
        );
      }
    }
    if (!isMarhalaDifficulty(raw)) {
      return [
        ...issues,
        issue(
          'MARHALA_ITEM_DIFFICULTY_INVALID',
          `المرحلة requires mechanicPayload.marhalaDifficulty to be one of ${Object.keys(
            MARHALA_DIFFICULTY_LABELS,
          ).join(', ')}`,
          { contentItemId: item.id, marhalaDifficulty: (raw as never) ?? null },
        ),
      ];
    }
    return issues;
  }

  private validateOddPiecePayload(
    item: ContentItemView,
    challengeTypes: ChallengeTypeView[],
  ): WorldContentIssue[] {
    if (!challengeTypes.some((type) => type.slug === ODD_PIECE_SLUG)) return [];
    return validateOddPiecePayload(
      item.mechanicPayload as Partial<OddPieceHotspotPayload>,
    );
  }

  /**
   * "اكشفني" structure: one canonical celebrity image and its six reveal
   * regions, checked here against the very predicate the launcher runs, so an
   * item the Admin accepts cannot be rejected by the room on game night.
   */
  private validateEkshifniPayload(
    item: ContentItemView,
    challengeTypes: ChallengeTypeView[],
  ): WorldContentIssue[] {
    if (!challengeTypes.some((type) => type.slug === EKSHIFNI_SLUG)) return [];
    const imageProblem = ekshifniImageIssue(item.media);
    return [
      ...(imageProblem ? [imageProblem] : []),
      ...validateEkshifniPayload(
        item.mechanicPayload as Partial<EkshifniPayload>,
      ),
    ];
  }

  /**
   * "لا تحرقها" structure: one dish and its eight ingredient cards, five of
   * which belong in it. Checked here against the very predicate the launcher
   * runs, so a dish the Admin accepts cannot be refused by the room on game
   * night.
   */
  private validateLaTahriqhaPayload(
    item: ContentItemView,
    challengeTypes: ChallengeTypeView[],
  ): WorldContentIssue[] {
    if (!challengeTypes.some((type) => type.slug === LA_TAHRIQHA_SLUG))
      return [];
    return validateLaTahriqhaPayload(
      item.mechanicPayload as Partial<LaTahriqhaPayload>,
    );
  }

  /** «رسالة من المسافر»: one place, checked with the launcher's own rule. */
  private validateTravelCallPayload(
    item: ContentItemView,
    challengeTypes: ChallengeTypeView[],
  ): WorldContentIssue[] {
    if (!challengeTypes.some((type) => type.slug === TRAVEL_CALL_SLUG))
      return [];
    return validateTravelCallPayload(
      item.mechanicPayload as Partial<TravelCallPayload>,
      item.media,
    );
  }

  /** «رسمسح»: one word, checked with the launcher's own rule. */
  private validateEraserPayload(
    item: ContentItemView,
    challengeTypes: ChallengeTypeView[],
  ): WorldContentIssue[] {
    if (!challengeTypes.some((type) => type.slug === ERASER_SLUG)) return [];
    return validateEraserPayload(
      item.mechanicPayload as Partial<EraserPayload>,
      item.prompt,
    );
  }

  /**
   * «خمّن المخفي»: one animal, one value per column (D-136, D-138). The checks
   * that need the rest of the World (twins, shared names) run when the item is
   * published, in `ContentItemService`.
   */
  private validateQassaAtharPayload(
    item: ContentItemView,
    challengeTypes: ChallengeTypeView[],
  ): WorldContentIssue[] {
    if (!challengeTypes.some((type) => type.slug === QASSA_ATHAR_SLUG))
      return [];
    return qassaAtharPayloadProblems(item.mechanicPayload).map((problem) => ({
      code: 'QASSA_ATHAR_PAYLOAD_INVALID',
      message: problem.message,
      details: { field: problem.path },
    }));
  }

  private validateOneCluePayload(
    item: ContentItemView,
    challengeTypes: ChallengeTypeView[],
  ): WorldContentIssue[] {
    if (!challengeTypes.some((type) => type.slug === ONE_CLUE_SLUG)) return [];
    const raw = item.mechanicPayload as Partial<OneCluePayload> | undefined;
    const clues = Array.isArray(raw?.clues) ? raw.clues : [];
    if (
      clues.length !== ONE_CLUE_VALUES.length ||
      clues.some(
        (clue, index) =>
          clue?.order !== index + 1 ||
          clue?.value !== ONE_CLUE_VALUES[index] ||
          !clue?.text?.ar?.trim(),
      )
    ) {
      return [
        issue(
          'ONE_CLUE_STRUCTURE_INVALID',
          'One Clue requires exactly five ordered clues valued 5, 4, 3, 2, 1',
        ),
      ];
    }
    return [];
  }

  /**
   * "القطها" structure. Exactly five ordered clues valued 5..1, each playable:
   * a clue carries Arabic text, or media, or both — an empty clue has nothing to
   * reveal. Per-clue media rides through the one canonical media check, so an
   * answer-bearing malformed asset is caught here, at authoring time, against the
   * same predicate the launch path runs. The movie title is the item's MATCH
   * `acceptedAnswers`, validated by `validateAnswerPayload`, so it is not re-checked
   * here.
   */
  private validateLaqathaPayload(
    item: ContentItemView,
    challengeTypes: ChallengeTypeView[],
  ): WorldContentIssue[] {
    if (!challengeTypes.some((type) => type.slug === LAQATHA_SLUG)) return [];
    const raw = item.mechanicPayload as Partial<LaqathaPayload> | undefined;
    const clues = Array.isArray(raw?.clues) ? raw.clues : [];
    const issues: WorldContentIssue[] = [];
    if (
      clues.length !== LAQATHA_VALUES.length ||
      clues.some(
        (clue, index) =>
          clue?.order !== index + 1 ||
          clue?.value !== LAQATHA_VALUES[index] ||
          !this.laqathaClueHasContent(clue),
      )
    ) {
      issues.push(
        issue(
          'LAQATHA_STRUCTURE_INVALID',
          'القطها requires exactly five ordered clues valued 5, 4, 3, 2, 1, each with text or media',
          { contentItemId: item.id },
        ),
      );
    }
    for (const [index, clue] of clues.entries()) {
      issues.push(
        ...this.mediaBlockIssues(clue?.media, `القطها clue ${index + 1}`),
      );
    }
    return issues;
  }

  /** A القطها clue is playable when it carries Arabic text or a real media asset. */
  private laqathaClueHasContent(
    clue: LaqathaPayload['clues'][number] | undefined,
  ): boolean {
    if (clue?.text?.ar?.trim()) return true;
    const media = clue?.media;
    return Boolean(
      media &&
      media.type !== ContentMediaType.NONE &&
      media.assets?.some((asset) => asset.url?.trim()),
    );
  }

  private validateFirstNotePayload(
    item: ContentItemView,
    challengeTypes: ChallengeTypeView[],
  ): WorldContentIssue[] {
    if (!challengeTypes.some((type) => type.slug === FIRST_NOTE_SLUG))
      return [];
    const payload = item.mechanicPayload as
      Partial<FirstNotePayload> | undefined;
    const audio = item.media;
    if (
      payload?.variant !== 'first-note' ||
      !payload.contextualClue?.ar?.trim() ||
      audio?.type !== ContentMediaType.AUDIO ||
      audio.assets?.length !== 1 ||
      !audio.assets[0]?.url?.trim()
    ) {
      return [
        issue(
          'FIRST_NOTE_STRUCTURE_INVALID',
          'من أول نغمة requires one contextual clue and exactly one playable audio asset',
          { contentItemId: item.id },
        ),
      ];
    }
    return [];
  }

  /**
   * "ركّبها" structure. Only the parts a machine can decide are decided here:
   * three unique segments, merge options that cover every segment exactly once,
   * the two supported team sizes, and a recorded author safety confirmation.
   * Whether the split is *genuinely* unsolvable alone is the author's judgement.
   */
  private validateRakkibhaPayload(
    item: ContentItemView,
    challengeTypes: ChallengeTypeView[],
  ): WorldContentIssue[] {
    const raw = item.mechanicPayload as
      (Partial<RakkibhaPayload> & { variant?: string }) | undefined;
    const requiresRakkibha = challengeTypes.some(
      (type) => type.answerMode === ChallengeAnswerMode.RAKKIBHA,
    );
    if (!requiresRakkibha && raw?.variant !== RAKKIBHA_VARIANT) return [];
    if (raw?.variant !== RAKKIBHA_VARIANT) {
      return [
        issue(
          'RAKKIBHA_STRUCTURE_REQUIRED',
          'ركّبها requires the visual-assembly content pattern',
        ),
      ];
    }
    const issues: WorldContentIssue[] = [];

    if (!raw.instruction?.ar?.trim()) {
      issues.push(
        issue(
          'RAKKIBHA_INSTRUCTION_REQUIRED',
          'A neutral instruction is required',
        ),
      );
    }

    issues.push(
      ...this.mediaBlockIssues(raw.reference?.media, 'Rakkibha reference'),
    );
    const views = Array.isArray(raw.candidateViews) ? raw.candidateViews : [];
    if (views.length < 2) {
      issues.push(
        issue(
          'RAKKIBHA_CANDIDATE_VIEWS_REQUIRED',
          'At least two candidate-holder views are required',
        ),
      );
    }
    if (new Set(views.map((view) => view?.id)).size !== views.length) {
      issues.push(
        issue(
          'RAKKIBHA_CANDIDATE_VIEW_IDS_INVALID',
          'Candidate-holder view ids must be unique',
        ),
      );
    }
    let trueCandidates = 0;
    for (const view of views) {
      const candidates = Array.isArray(view?.candidates) ? view.candidates : [];
      if (candidates.length < 2 || candidates.length > 3) {
        issues.push(
          issue(
            'RAKKIBHA_CANDIDATE_COUNT_INVALID',
            'Each candidate holder needs two or three local candidates',
          ),
        );
      }
      if (
        new Set(candidates.map((candidate) => candidate?.localId)).size !==
        candidates.length
      ) {
        issues.push(
          issue(
            'RAKKIBHA_LOCAL_IDS_INVALID',
            'Local candidate ids must be unique within their holder view',
          ),
        );
      }
      for (const candidate of candidates) {
        if (!candidate?.canonicalIdentity?.trim())
          issues.push(
            issue(
              'RAKKIBHA_CANONICAL_IDENTITY_REQUIRED',
              'Every candidate needs a server-side canonical identity',
            ),
          );
        if (candidate?.canonicalIdentity === raw.correctCanonicalIdentity)
          trueCandidates += 1;
        issues.push(
          ...this.mediaBlockIssues(
            candidate?.media,
            `Rakkibha candidate ${candidate?.localId ?? '?'}`,
          ),
        );
      }
    }

    const teamSizes = Array.isArray(raw.supportedTeamSizes)
      ? [...raw.supportedTeamSizes].sort()
      : [];
    if (
      teamSizes.length !== RAKKIBHA_TEAM_SIZES.length ||
      teamSizes.some((size, index) => size !== RAKKIBHA_TEAM_SIZES[index])
    ) {
      issues.push(
        issue(
          'RAKKIBHA_TEAM_SIZES_INVALID',
          `Supported team sizes must be exactly ${RAKKIBHA_TEAM_SIZES.join(' and ')}`,
        ),
      );
    }

    if (!raw.correctCanonicalIdentity?.trim() || trueCandidates !== 1) {
      issues.push(
        issue(
          'RAKKIBHA_TRUE_CANDIDATE_INVALID',
          'Exactly one candidate globally must match the correct canonical identity',
        ),
      );
    }

    // Ready content must carry the confirmation; a draft may still be in progress.
    if (
      item.status === ContentItemStatus.READY &&
      raw.authorSafetyConfirmation !== true
    ) {
      issues.push(
        issue(
          'RAKKIBHA_SAFETY_CONFIRMATION_REQUIRED',
          'Confirm that no single player can solve the puzzle alone',
        ),
      );
    }

    return issues;
  }

  /**
   * The Top 5 content contract, enforced here and nowhere else.
   *
   * Exactly ten entries, exactly five of them ranked 1..5 with no repeats, and
   * therefore exactly five traps. Ids and normalised labels must be unique, so a
   * reveal can never show the same thing twice and an ownership record can never
   * be ambiguous about which entry it refers to.
   */
  private validateTop5Payload(item: ContentItemView): WorldContentIssue[] {
    if (item.answerPayload?.mode !== ChallengeAnswerMode.TOP_5) return [];
    const raw = item.mechanicPayload as
      | (Partial<Omit<Top5Payload, 'variant'>> & { variant?: string })
      | undefined;
    if (!raw || raw.variant !== TOP5_VARIANT) {
      return [
        issue(
          'TOP5_VARIANT_INVALID',
          `Top 5 content must declare the "${TOP5_VARIANT}" variant`,
        ),
      ];
    }
    const issues: WorldContentIssue[] = [];
    if (!raw.title?.trim())
      issues.push(issue('TOP5_TITLE_REQUIRED', 'Top 5 title is required'));
    if (!raw.instruction?.trim())
      issues.push(
        issue('TOP5_INSTRUCTION_REQUIRED', 'Player instructions are required'),
      );
    if (!raw.rankingBasis?.trim())
      issues.push(
        issue(
          'TOP5_RANKING_BASIS_REQUIRED',
          'An objective ranking basis is required',
        ),
      );
    if (!raw.sourceLabel?.trim())
      issues.push(
        issue('TOP5_SOURCE_REQUIRED', 'An authoritative source is required'),
      );
    if (!raw.sourceUrl?.trim())
      issues.push(
        issue(
          'TOP5_SOURCE_URL_REQUIRED',
          'An authoritative source URL is required',
        ),
      );
    if (!raw.asOfDate?.trim())
      issues.push(
        issue('TOP5_AS_OF_DATE_REQUIRED', 'The ranking data date is required'),
      );

    const entries = Array.isArray(raw.entries) ? raw.entries : [];
    if (entries.length !== TOP5_ENTRY_COUNT)
      issues.push(
        issue(
          'TOP5_ENTRY_COUNT_INVALID',
          `Top 5 requires exactly ${TOP5_ENTRY_COUNT} entries`,
          { received: entries.length },
        ),
      );
    const ids = entries.map((entry) => entry?.id?.trim());
    if (ids.some((id) => !id) || new Set(ids).size !== entries.length)
      issues.push(
        issue(
          'TOP5_DUPLICATE_ENTRY_ID',
          'Entry ids must be present and unique',
        ),
      );
    const labels = entries.map((entry) => normalizeAnswer(entry?.label ?? ''));
    if (
      labels.some((label) => !label) ||
      new Set(labels).size !== labels.length
    )
      issues.push(
        issue(
          'TOP5_DUPLICATE_ENTRY_LABEL',
          'Entry labels must be present and unique',
        ),
      );
    // `undefined` is not `null`: an author who forgot to classify an entry must
    // not silently become an author who declared it a trap.
    if (entries.some((entry) => entry?.rank === undefined))
      issues.push(
        issue(
          'TOP5_RANK_MISSING',
          'Every entry must declare a rank of 1..5 or null for a trap',
        ),
      );
    const ranked = entries.filter(
      (entry) => entry?.rank !== null && entry?.rank !== undefined,
    );
    const traps = entries.filter((entry) => entry?.rank === null);
    if (ranked.length !== TOP5_RANKED_COUNT)
      issues.push(
        issue(
          'TOP5_RANKED_COUNT_INVALID',
          `Exactly ${TOP5_RANKED_COUNT} entries must carry a rank`,
          { received: ranked.length },
        ),
      );
    if (traps.length !== TOP5_TRAP_COUNT)
      issues.push(
        issue(
          'TOP5_TRAP_COUNT_INVALID',
          `Exactly ${TOP5_TRAP_COUNT} entries must be traps`,
          { received: traps.length },
        ),
      );
    const ranks = ranked
      .map((entry) => Number(entry.rank))
      .sort((left, right) => left - right);
    if (ranks.join(',') !== TOP5_RANKS.join(','))
      issues.push(
        issue(
          'TOP5_RANKS_INVALID',
          `Ranks must be exactly ${TOP5_RANKS.join(', ')} with no repeats`,
          { ranks },
        ),
      );
    return issues;
  }

  /**
   * Roadmap 6.4: Relational prompts survive repeated sessions, everything else
   * is consumed on use. The future rotation engine asks this, not a component.
   */
  isSessionReuseExempt(families: ChallengeFamily[]): boolean {
    return (
      families.length > 0 &&
      families.every((family) => SESSION_REUSE_EXEMPT_FAMILIES.includes(family))
    );
  }

  defaultReuseAcrossSessions(families: ChallengeFamily[]): boolean {
    return this.isSessionReuseExempt(families);
  }

  /** Guards the boundary against legacy point/difficulty style fields. */
  findLegacyFields(raw: Record<string, unknown>): WorldContentIssue[] {
    return REJECTED_LEGACY_CONTENT_FIELDS.filter(
      (field) => raw[field] !== undefined,
    ).map((field) =>
      issue(
        'LEGACY_FIELD_NOT_SUPPORTED',
        `"${field}" belongs to the legacy question model and is not part of the World Content domain`,
        { field },
      ),
    );
  }

  private validateScope(
    input: ContentItemCompatibilityInput,
  ): WorldContentIssue[] {
    if (!input.scope) {
      return [
        issue('CONTENT_SCOPE_MISSING', 'The referenced Scope does not exist', {
          scopeId: input.item.scopeId,
        }),
      ];
    }
    const issues: WorldContentIssue[] = [];
    if (input.scope.worldId !== input.item.worldId) {
      issues.push(
        issue(
          'CONTENT_WORLD_SCOPE_MISMATCH',
          "A Content Item's denormalized World must match its Scope's World",
          {
            scopeId: input.scope.id,
            scopeWorldId: input.scope.worldId,
            itemWorldId: input.item.worldId,
          },
        ),
      );
    }
    if (input.scope.status === WorldContentStatus.ARCHIVED) {
      issues.push(
        issue(
          'CONTENT_SCOPE_ARCHIVED',
          'Content cannot be made ready inside an archived Scope',
          { scopeId: input.scope.id },
        ),
      );
    }
    if (input.worldStatus === WorldContentStatus.ARCHIVED) {
      issues.push(
        issue(
          'CONTENT_WORLD_ARCHIVED',
          'Content cannot be made ready inside an archived World',
          { worldId: input.item.worldId },
        ),
      );
    }
    return issues;
  }

  private validatePrompt(item: ContentItemView): WorldContentIssue[] {
    if (item.prompt?.ar?.trim()) return [];
    return [
      issue('CONTENT_PROMPT_REQUIRED', 'An Arabic prompt is required', {
        contentItemId: item.id,
      }),
    ];
  }

  private resolveChallengeTypes(
    input: ContentItemCompatibilityInput,
    blockers: WorldContentIssue[],
  ): ChallengeTypeView[] {
    const resolved: ChallengeTypeView[] = [];
    const seen = new Set<string>();
    for (const challengeTypeId of input.item.compatibleChallengeTypeIds) {
      if (seen.has(challengeTypeId)) {
        blockers.push(
          issue(
            'DUPLICATE_COMPATIBLE_CHALLENGE_TYPE',
            'A challenge type is listed twice as compatible',
            { challengeTypeId },
          ),
        );
        continue;
      }
      seen.add(challengeTypeId);
      const challengeType = input.challengeTypes.get(challengeTypeId);
      if (!challengeType) {
        blockers.push(
          issue(
            'COMPATIBLE_CHALLENGE_TYPE_MISSING',
            'A compatible challenge type does not exist',
            { challengeTypeId },
          ),
        );
        continue;
      }
      resolved.push(challengeType);
    }
    if (!resolved.length) {
      blockers.push(
        issue(
          'CONTENT_WITHOUT_COMPATIBLE_CHALLENGE_TYPE',
          'A Content Item must be compatible with at least one challenge type',
          { contentItemId: input.item.id },
        ),
      );
    }
    return resolved;
  }

  private validateChallengeCompatibility(
    input: ContentItemCompatibilityInput,
    referenced: ChallengeTypeView[],
  ): WorldContentIssue[] {
    const issues: WorldContentIssue[] = [];
    const itemMode = input.item.answerPayload?.mode;
    for (const challengeType of referenced) {
      if (
        input.scope &&
        !ScopeCompatibilityPolicy.isChallengeTypeAllowed(
          input.scope,
          challengeType.id,
        )
      ) {
        issues.push(
          issue(
            'CHALLENGE_TYPE_EXCLUDED_BY_SCOPE',
            `"${challengeType.name}" is excluded by the Scope "${input.scope.name}"`,
            { challengeTypeId: challengeType.id, scopeId: input.scope.id },
          ),
        );
      }
      if (challengeType.status === WorldContentStatus.ARCHIVED) {
        issues.push(
          issue(
            'COMPATIBLE_CHALLENGE_TYPE_ARCHIVED',
            `"${challengeType.name}" is archived and cannot consume new content`,
            { challengeTypeId: challengeType.id },
          ),
        );
      }
      const supported =
        challengeType.slug === MARHALA_SLUG
          ? MARHALA_CONSUMABLE_ITEM_MODES
          : (ANSWER_MODE_COMPATIBLE_ITEM_MODES[challengeType.answerMode] ?? []);
      if (itemMode && !supported.includes(itemMode)) {
        issues.push(
          issue(
            'ANSWER_PAYLOAD_INCOMPATIBLE_WITH_CHALLENGE',
            `"${challengeType.name}" resolves ${challengeType.answerMode} answers and cannot consume a ${itemMode} payload`,
            {
              challengeTypeId: challengeType.id,
              challengeAnswerMode: challengeType.answerMode,
              itemAnswerMode: itemMode,
              supported,
            },
          ),
        );
      }
    }
    return issues;
  }

  private validateMedia(item: ContentItemView): WorldContentIssue[] {
    // No challenge-side media requirement exists: media belongs to the
    // ContentItem, so one mechanic plays text, image, audio, and video alike.
    return this.mediaBlockIssues(item.media, 'content media');
  }

  /**
   * A video is only as playable as the challenges that know how to show one.
   * Every other mechanic narrows it to no media and would ask about a clip
   * nobody saw, so the item is refused there rather than on game night.
   *
   * «اقرأ خصمك» also waits for the clip to end before the question opens, so
   * its clip must have passed the upload (playable everywhere) and must carry
   * the length that upload read.
   */
  private validateVideoClip(
    item: ContentItemView,
    challengeTypes: ChallengeTypeView[],
  ): WorldContentIssue[] {
    if (item.media?.type !== ContentMediaType.VIDEO) return [];
    const issues = challengeTypes
      .filter((type) => !VIDEO_CHALLENGE_SLUGS.includes(type.slug))
      .map((type) =>
        issue(
          'CONTENT_VIDEO_CHALLENGE_UNSUPPORTED',
          `"${type.slug}" cannot show a video clip`,
          { contentItemId: item.id, challengeTypeSlug: type.slug },
        ),
      );
    if (!challengeTypes.some((type) => type.slug === READ_YOUR_OPPONENT_SLUG)) {
      return issues;
    }
    const assets = item.media.assets ?? [];
    const [clip] = assets;
    if (assets.length !== 1 || !UPLOADED_CLIP_URL.test(clip?.url ?? '')) {
      issues.push(
        issue(
          'RYO_CLIP_UPLOAD_REQUIRED',
          'اقرأ خصمك needs exactly one clip, uploaded from the content form',
          { contentItemId: item.id },
        ),
      );
    }
    if (!isRyoClipDuration(clip?.durationMs)) {
      issues.push(
        issue(
          'RYO_CLIP_DURATION_INVALID',
          `The clip needs its length, up to ${RYO_CLIP_MAX_DURATION_MS / 1000} seconds; upload it again`,
          { contentItemId: item.id },
        ),
      );
    }
    return issues;
  }

  /**
   * The one canonical media check, reused for the item's own media and for any
   * per-view media a mechanic attaches (e.g. a ركّبها private segment). `where`
   * only labels the issue detail; the rules are identical everywhere.
   */
  private mediaBlockIssues(
    media: ContentItemMedia | undefined,
    where: string,
  ): WorldContentIssue[] {
    const issues: WorldContentIssue[] = [];
    if (!media) return issues;
    if (!Object.values(ContentMediaType).includes(media.type)) {
      issues.push(
        issue('INVALID_CONTENT_MEDIA_TYPE', 'Media type is not supported', {
          mediaType: media.type,
          where,
        }),
      );
    }
    if (media.type !== ContentMediaType.NONE && !media.assets?.length) {
      issues.push(
        issue(
          'CONTENT_MEDIA_ASSETS_REQUIRED',
          `Media type "${media.type}" requires at least one asset`,
          { mediaType: media.type, where },
        ),
      );
    }
    if (media.assets?.some((asset) => !asset.url?.trim())) {
      issues.push(
        issue(
          'CONTENT_MEDIA_ASSET_URL_REQUIRED',
          'Every media asset needs a URL',
          {
            where,
          },
        ),
      );
    }
    return issues;
  }

  private reuseWarnings(
    item: ContentItemView,
    referenced: ChallengeTypeView[],
  ): WorldContentIssue[] {
    if (!referenced.length) return [];
    const families = referenced.map((challengeType) => challengeType.family);
    const exempt = this.isSessionReuseExempt(families);
    if (exempt && !item.isReusableAcrossSessions) {
      return [
        issue(
          'RELATIONAL_CONTENT_SHOULD_BE_REUSABLE',
          'Relational-only content is normally reusable across sessions',
          { contentItemId: item.id },
        ),
      ];
    }
    if (!exempt && item.isReusableAcrossSessions) {
      return [
        issue(
          'NON_RELATIONAL_CONTENT_MARKED_REUSABLE',
          'Content that is not Relational-only is normally consumed after one session',
          {
            contentItemId: item.id,
            families: [...new Set(families)],
          },
        ),
      ];
    }
    return [];
  }

  private validateAnswerPayload(
    payload: ContentAnswerPayload | undefined,
  ): WorldContentIssue[] {
    if (!payload || typeof payload !== 'object') {
      return [
        issue(
          'ANSWER_PAYLOAD_REQUIRED',
          'A Content Item requires an answer payload',
        ),
      ];
    }
    switch (payload.mode) {
      case ChallengeAnswerMode.MULTIPLE_CHOICE:
        return [
          ...this.validateOptions(payload.options, 2),
          ...this.validateCorrectOption(
            payload.options,
            payload.correctOptionId,
          ),
        ];
      case ChallengeAnswerMode.CLOSEST:
        return this.validateNumeric(
          payload.correctValue,
          payload.acceptedTolerance,
        );
      case ChallengeAnswerMode.MATCH:
        return [
          ...this.validateAcceptedAnswers(payload.acceptedAnswers),
          ...this.validateKeyWords(payload.keyWords, payload.acceptedAnswers),
        ];
      case ChallengeAnswerMode.VOTE:
        return [
          ...(payload.options ? this.validateOptions(payload.options, 2) : []),
          ...(Object.values(VoteConsensusRule).includes(payload.consensusRule)
            ? []
            : [
                issue(
                  'INVALID_VOTE_CONSENSUS_RULE',
                  `Consensus rule must be one of: ${Object.values(VoteConsensusRule).join(', ')}`,
                  { consensusRule: payload.consensusRule },
                ),
              ]),
        ];
      case ChallengeAnswerMode.SPLIT:
        return [
          ...this.validateSplitPayload(payload.splitPayload),
          ...this.validateAcceptedAnswers(payload.acceptedAnswers),
        ];
      case ChallengeAnswerMode.RYO:
        return this.validateRyoPayload(payload);
      case ChallengeAnswerMode.TOP_5:
      case ChallengeAnswerMode.ODD_PIECE:
      // "لا تحرقها" keeps its whole answer in the mechanic payload — the five
      // correct ingredient cards — so there is nothing here to check twice. The
      // dish itself is validated by `validateLaTahriqhaPayload` above.
      case ChallengeAnswerMode.LA_TAHRIQHA:
      // «رسالة من المسافر»: the position in the mechanic payload is the answer.
      case ChallengeAnswerMode.TRAVEL_CALL:
      // «رسمسح»: so is its word.
      case ChallengeAnswerMode.ERASER:
        return [];
      default:
        return [
          issue(
            'UNKNOWN_ANSWER_PAYLOAD_MODE',
            'Answer payload discriminator is not a supported answer mode',
            { mode: (payload as { mode?: unknown }).mode },
          ),
        ];
    }
  }

  /**
   * New Closest content must choose how it is played.
   *
   * `legacy` — an item with no `closestSlider` at all — is backward
   * compatibility for the catalog that was authored before the slider existed,
   * and it stays playable and editable forever. It is not an option for
   * something being authored now: the runtime falls back to the bare number
   * input whenever the key is absent, so allowing a new item to omit it is how
   * a catalog quietly re-fills with content the slider can never reach.
   *
   * Deliberately keyed off the referenced mechanic's own answer mode rather
   * than a slug, so a Closest ChallengeType under any slug is covered — and a
   * numeric item authored only for RYO, which also accepts CLOSEST items and
   * renders no slider, is correctly left alone.
   *
   * There is no default range and no derivation here on purpose. The blocker
   * asks the author to decide; it never decides for them.
   */
  private requireClosestInteractionMode(
    input: ContentItemCompatibilityInput,
    challengeTypes: ChallengeTypeView[],
  ): WorldContentIssue[] {
    if (!input.authoring?.isNewItem) return [];
    if (input.item.answerPayload?.mode !== ChallengeAnswerMode.CLOSEST)
      return [];
    const playedAsClosest = challengeTypes.some(
      (challengeType) =>
        challengeType.answerMode === ChallengeAnswerMode.CLOSEST,
    );
    if (!playedAsClosest) return [];
    const slider = (
      input.item.mechanicPayload as { closestSlider?: unknown } | undefined
    )?.closestSlider;
    if (slider !== undefined) return [];
    return [
      issue(
        'CLOSEST_SLIDER_MODE_REQUIRED',
        'A new مين أقرب item must choose numeric-range, between-anchors, colour-hue or voice-mimic; the legacy number input is kept only for content authored before the slider',
      ),
    ];
  }

  private validateClosestSlider(item: ContentItemView): WorldContentIssue[] {
    if (item.answerPayload?.mode !== ChallengeAnswerMode.CLOSEST) return [];
    const slider = (
      item.mechanicPayload as
        { closestSlider?: Record<string, unknown> } | undefined
    )?.closestSlider;
    // Deliberate legacy compatibility: absence keeps the existing number input.
    if (slider === undefined) return [];
    const issues: WorldContentIssue[] = [];
    const min = slider.min;
    const max = slider.max;
    const step = slider.step;
    const target = item.answerPayload.correctValue;
    if (
      typeof min !== 'number' ||
      !Number.isFinite(min) ||
      typeof max !== 'number' ||
      !Number.isFinite(max) ||
      min >= max
    ) {
      issues.push(
        issue(
          'CLOSEST_SLIDER_RANGE_INVALID',
          'Closest slider min and max must be finite and min must be less than max',
        ),
      );
    } else if (target < min || target > max) {
      issues.push(
        issue(
          'CLOSEST_SLIDER_TARGET_OUT_OF_RANGE',
          'Closest target must be inside the authored slider range',
        ),
      );
    }
    if (
      step !== undefined &&
      (typeof step !== 'number' || !Number.isFinite(step) || step <= 0)
    ) {
      issues.push(
        issue(
          'CLOSEST_SLIDER_STEP_INVALID',
          'Closest slider step must be a positive finite number',
        ),
      );
    } else if (
      typeof step === 'number' &&
      typeof min === 'number' &&
      Number.isFinite(min) &&
      Math.abs((target - min) / step - Math.round((target - min) / step)) > 1e-8
    ) {
      issues.push(
        issue(
          'CLOSEST_SLIDER_TARGET_STEP_INVALID',
          'Closest target must align with the authored slider step',
        ),
      );
    }
    if (slider.mode === 'numeric-range') {
      const left =
        typeof slider.leftAnchor === 'string' ? slider.leftAnchor.trim() : '';
      const right =
        typeof slider.rightAnchor === 'string' ? slider.rightAnchor.trim() : '';
      if (
        (left || right) &&
        (!left ||
          !right ||
          left === right ||
          left.length > 80 ||
          right.length > 80)
      )
        issues.push(
          issue(
            'CLOSEST_SLIDER_ANCHORS_INVALID',
            'Numeric references need two distinct labels of at most 80 characters',
          ),
        );
      if (
        left &&
        right &&
        typeof min === 'number' &&
        typeof max === 'number' &&
        typeof target === 'number' &&
        !(min < target && target < max)
      )
        issues.push(
          issue(
            'CLOSEST_REFERENCE_TARGET_INVALID',
            'The target must fall strictly between the two numeric references',
          ),
        );
      const displayFormat = slider.displayFormat;
      if (
        displayFormat !== undefined &&
        !CLOSEST_VALUE_DISPLAY_FORMATS.includes(
          displayFormat as ClosestValueDisplayFormat,
        )
      )
        issues.push(
          issue(
            'CLOSEST_SLIDER_DISPLAY_FORMAT_INVALID',
            `Closest slider display format must be one of: ${CLOSEST_VALUE_DISPLAY_FORMATS.join(', ')}`,
          ),
        );
      // A calendar year is a value, not an amount of anything. Carrying a unit
      // is exactly what turned «1930» into «1930 سنة» on a player's phone.
      if (displayFormat === 'calendar-year' && slider.unit !== undefined)
        issues.push(
          issue(
            'CLOSEST_SLIDER_YEAR_UNIT_FORBIDDEN',
            'A calendar-year Closest slider takes no unit: the number is the year',
          ),
        );
      if (
        slider.unit !== undefined &&
        (typeof slider.unit !== 'string' || slider.unit.trim().length > 40)
      )
        issues.push(
          issue(
            'CLOSEST_SLIDER_UNIT_INVALID',
            'Closest slider unit must be at most 40 characters',
          ),
        );
      // Optional: it stands in for the unit from 3 to 10, so it needs one.
      if (
        slider.unitPlural !== undefined &&
        (typeof slider.unitPlural !== 'string' ||
          !slider.unitPlural.trim() ||
          slider.unitPlural.trim().length > CLOSEST_UNIT_PLURAL_MAX_LENGTH ||
          typeof slider.unit !== 'string' ||
          !slider.unit.trim())
      )
        issues.push(
          issue(
            'CLOSEST_SLIDER_UNIT_PLURAL_INVALID',
            `The plural of a Closest unit goes beside its unit, in 1 to ${CLOSEST_UNIT_PLURAL_MAX_LENGTH} characters`,
          ),
        );
      const shown = slider.pictureSeconds;
      if (
        shown !== undefined &&
        (typeof shown !== 'number' ||
          !Number.isInteger(shown) ||
          shown < CLOSEST_PICTURE_SECONDS.min ||
          shown > CLOSEST_PICTURE_SECONDS.max)
      )
        issues.push(
          issue(
            'CLOSEST_PICTURE_SECONDS_INVALID',
            `The picture is shown for a whole number of seconds from ${CLOSEST_PICTURE_SECONDS.min} to ${CLOSEST_PICTURE_SECONDS.max}`,
          ),
        );
      if (
        shown !== undefined &&
        (item.media?.type !== ContentMediaType.IMAGE ||
          !item.media.assets?.[0]?.url?.trim())
      )
        issues.push(
          issue(
            'CLOSEST_PICTURE_REQUIRED',
            'A question whose picture is taken away needs a picture',
          ),
        );
    } else if (slider.mode === 'between-anchors') {
      const left =
        typeof slider.leftAnchor === 'string' ? slider.leftAnchor.trim() : '';
      const right =
        typeof slider.rightAnchor === 'string' ? slider.rightAnchor.trim() : '';
      if (
        !left ||
        !right ||
        left === right ||
        left.length > 80 ||
        right.length > 80
      )
        issues.push(
          issue(
            'CLOSEST_SLIDER_ANCHORS_INVALID',
            'Closest slider needs distinct anchor labels of at most 80 characters',
          ),
        );
      // Optional: the answer in words for the reveal («22 فبراير»). Empty is
      // the same as absent; anything else must be short text.
      if (
        slider.answerLabel !== undefined &&
        slider.answerLabel !== null &&
        (typeof slider.answerLabel !== 'string' ||
          slider.answerLabel.trim().length > CLOSEST_ANSWER_LABEL_MAX_LENGTH)
      )
        issues.push(
          issue(
            'CLOSEST_SLIDER_ANSWER_LABEL_INVALID',
            `Closest answer label must be text of at most ${CLOSEST_ANSWER_LABEL_MAX_LENGTH} characters`,
          ),
        );
    } else if (slider.mode === 'colour-hue') {
      // The wheel is the range: 0 and 360 are one red, and the runtime
      // measures distance around it. An authored sub-range would make that
      // arithmetic wrong, so the bounds are not the author's to choose.
      if (min !== 0 || max !== CLOSEST_COLOUR_HUE_MAX)
        issues.push(
          issue(
            'CLOSEST_COLOUR_RANGE_INVALID',
            'A colour question spans the whole wheel: min 0 and max 360',
          ),
        );
      if (target >= CLOSEST_COLOUR_HUE_MAX)
        issues.push(
          issue(
            'CLOSEST_COLOUR_TARGET_INVALID',
            'The correct hue must be at least 0 and below 360',
          ),
        );
      const reveal = slider.revealSeconds;
      if (
        reveal !== undefined &&
        (typeof reveal !== 'number' ||
          !Number.isInteger(reveal) ||
          reveal < 1 ||
          reveal > CLOSEST_COLOUR_REVEAL_MAX_SECONDS)
      )
        issues.push(
          issue(
            'CLOSEST_COLOUR_REVEAL_INVALID',
            `The colour picture is shown for a whole number of seconds from 1 to ${CLOSEST_COLOUR_REVEAL_MAX_SECONDS}`,
          ),
        );
      // Nothing to remember without a picture: the colour is in the image.
      if (item.media?.type !== 'image' || !item.media.assets?.[0]?.url?.trim())
        issues.push(
          issue(
            'CLOSEST_COLOUR_IMAGE_REQUIRED',
            'A colour question needs the picture whose colour is being remembered',
          ),
        );
    } else if (slider.mode === 'voice-mimic') {
      // «تقليد الصوت» (D-129): similarity is scored on a fixed 0–100 scale
      // where 100 is an exact match, so both bounds and target are fixed.
      if (min !== 0 || max !== CLOSEST_VOICE_MIMIC_MAX_SCORE)
        issues.push(
          issue(
            'CLOSEST_VOICE_RANGE_INVALID',
            `A voice-mimic question uses a 0 to ${CLOSEST_VOICE_MIMIC_MAX_SCORE} similarity score: min 0 and max ${CLOSEST_VOICE_MIMIC_MAX_SCORE}`,
          ),
        );
      if (target !== CLOSEST_VOICE_MIMIC_MAX_SCORE)
        issues.push(
          issue(
            'CLOSEST_VOICE_TARGET_INVALID',
            `A voice-mimic target must be ${CLOSEST_VOICE_MIMIC_MAX_SCORE}`,
          ),
        );
      if (slider.clipKind !== 'speech' && slider.clipKind !== 'sound-effect')
        issues.push(
          issue(
            'CLOSEST_VOICE_CLIP_KIND_INVALID',
            'A voice-mimic clipKind must be speech or sound-effect',
          ),
        );
      const maxRecordSeconds = slider.maxRecordSeconds;
      if (
        maxRecordSeconds !== undefined &&
        (typeof maxRecordSeconds !== 'number' ||
          !Number.isInteger(maxRecordSeconds) ||
          maxRecordSeconds < CLOSEST_VOICE_MIMIC_MIN_RECORD_SECONDS ||
          maxRecordSeconds > CLOSEST_VOICE_MIMIC_MAX_RECORD_SECONDS)
      )
        issues.push(
          issue(
            'CLOSEST_VOICE_RECORD_SECONDS_INVALID',
            `A voice-mimic maxRecordSeconds must be a whole number of seconds from ${CLOSEST_VOICE_MIMIC_MIN_RECORD_SECONDS} to ${CLOSEST_VOICE_MIMIC_MAX_RECORD_SECONDS}`,
          ),
        );
      const clipSeconds = slider.clipSeconds;
      if (
        clipSeconds !== undefined &&
        (typeof clipSeconds !== 'number' ||
          !Number.isFinite(clipSeconds) ||
          clipSeconds <= 0 ||
          clipSeconds > CLOSEST_VOICE_MIMIC_MAX_CLIP_SECONDS)
      )
        issues.push(
          issue(
            'CLOSEST_VOICE_CLIP_SECONDS_INVALID',
            `A voice-mimic clipSeconds must be above 0 and at most ${CLOSEST_VOICE_MIMIC_MAX_CLIP_SECONDS}`,
          ),
        );
      const hasAudioAsset =
        item.media?.type === ContentMediaType.AUDIO &&
        Array.isArray(item.media.assets) &&
        item.media.assets.some(
          (asset) =>
            typeof asset?.url === 'string' && asset.url.trim().length > 0,
        );
      if (!hasAudioAsset)
        issues.push(
          issue(
            'CLOSEST_VOICE_AUDIO_REQUIRED',
            'A voice-mimic question needs an audio reference clip',
          ),
        );
    } else {
      issues.push(
        issue(
          'CLOSEST_SLIDER_MODE_INVALID',
          'Closest slider mode must be numeric-range, between-anchors, colour-hue or voice-mimic',
        ),
      );
    }
    return issues;
  }

  private validateRyoPayload(
    payload: Extract<ContentAnswerPayload, { mode: ChallengeAnswerMode.RYO }>,
  ): WorldContentIssue[] {
    // Roadmap 6.1: an RYO prompt is either multiple choice or numeric estimate,
    // and never open free text.
    if (payload.options && payload.options.length) {
      return [
        ...this.validateOptions(payload.options, 2),
        ...this.validateCorrectOption(payload.options, payload.correctOptionId),
      ];
    }
    if (payload.correctValue === undefined) {
      return [
        issue(
          'RYO_PAYLOAD_INCOMPLETE',
          'An RYO item needs either multiple-choice options or a numeric estimate target',
        ),
      ];
    }
    return this.validateNumeric(
      payload.correctValue,
      payload.acceptedTolerance,
    );
  }

  private validateOptions(
    options: ContentAnswerOption[] | undefined,
    minimum: number,
  ): WorldContentIssue[] {
    if (!Array.isArray(options) || options.length < minimum) {
      return [
        issue(
          'ANSWER_OPTIONS_REQUIRED',
          `At least ${minimum} answer options are required`,
          { provided: options?.length ?? 0 },
        ),
      ];
    }
    const issues: WorldContentIssue[] = [];
    const ids = new Set<string>();
    for (const option of options) {
      if (!option?.id?.trim()) {
        issues.push(
          issue('ANSWER_OPTION_ID_REQUIRED', 'Every answer option needs an id'),
        );
        continue;
      }
      if (ids.has(option.id)) {
        issues.push(
          issue(
            'DUPLICATE_ANSWER_OPTION_ID',
            'Answer option ids must be unique',
            { optionId: option.id },
          ),
        );
      }
      ids.add(option.id);
      if (!option.label?.ar?.trim()) {
        issues.push(
          issue(
            'ANSWER_OPTION_LABEL_REQUIRED',
            'Every answer option needs an Arabic label',
            { optionId: option.id },
          ),
        );
      }
    }
    return issues;
  }

  private validateCorrectOption(
    options: ContentAnswerOption[] | undefined,
    correctOptionId: string | undefined,
  ): WorldContentIssue[] {
    if (!correctOptionId?.trim()) {
      return [
        issue(
          'CORRECT_OPTION_REQUIRED',
          'A multiple-choice item must name its correct option',
        ),
      ];
    }
    if ((options ?? []).some((option) => option.id === correctOptionId)) {
      return [];
    }
    return [
      issue(
        'CORRECT_OPTION_NOT_IN_OPTIONS',
        'The correct option must exist in the option list',
        { correctOptionId },
      ),
    ];
  }

  private validateNumeric(
    correctValue: unknown,
    acceptedTolerance: unknown,
  ): WorldContentIssue[] {
    const issues: WorldContentIssue[] = [];
    if (typeof correctValue !== 'number' || !Number.isFinite(correctValue)) {
      issues.push(
        issue(
          'NUMERIC_ANSWER_REQUIRED',
          'A closest-answer item needs a finite numeric target',
          { correctValue },
        ),
      );
    }
    if (acceptedTolerance !== undefined) {
      if (
        typeof acceptedTolerance !== 'number' ||
        !Number.isFinite(acceptedTolerance) ||
        acceptedTolerance < 0
      ) {
        issues.push(
          issue(
            'INVALID_ANSWER_TOLERANCE',
            'Accepted tolerance must be a finite number of zero or more',
            { acceptedTolerance },
          ),
        );
      }
    }
    return issues;
  }

  /**
   * `match` answers are player-entered text resolved automatically against this
   * list using the one shared Arabic normalizer (roadmap 6.5, 13). Normalizing
   * here is what makes two visually different spellings a duplicate.
   */
  private validateAcceptedAnswers(
    acceptedAnswers: string[] | undefined,
  ): WorldContentIssue[] {
    if (!Array.isArray(acceptedAnswers) || !acceptedAnswers.length) {
      return [
        issue(
          'ACCEPTED_ANSWERS_REQUIRED',
          'At least one accepted answer is required for automatic text matching',
        ),
      ];
    }
    const issues: WorldContentIssue[] = [];
    const normalized = new Set<string>();
    for (const answer of acceptedAnswers) {
      const value = typeof answer === 'string' ? normalizeAnswer(answer) : '';
      if (!value) {
        issues.push(
          issue(
            'EMPTY_ACCEPTED_ANSWER',
            'Accepted answers cannot be blank after normalization',
            { answer },
          ),
        );
        continue;
      }
      if (normalized.has(value)) {
        issues.push(
          issue(
            'DUPLICATE_ACCEPTED_ANSWER',
            'Two accepted answers normalize to the same value',
            { answer, normalized: value },
          ),
        );
      }
      normalized.add(value);
    }
    return issues;
  }

  /** Key words that the item's own answer does not hold would judge it wrong. */
  private validateKeyWords(
    keyWords: string[] | undefined,
    acceptedAnswers: string[] | undefined,
  ): WorldContentIssue[] {
    // Null is how Mongoose may hand back a list that was never written.
    if (keyWords === undefined || keyWords === null) return [];
    const answers = Array.isArray(acceptedAnswers) ? acceptedAnswers : [];
    return areKeyWordsValid(keyWords) &&
      answers.every((answer) => holdsKeyWords(answer, keyWords, answers))
      ? []
      : [
          issue(
            'KEY_WORDS_INVALID',
            'Key words need 2 to 5 single words, all of them in every accepted answer',
            { keyWords },
          ),
        ];
  }

  private validateSplitPayload(splitPayload: unknown): WorldContentIssue[] {
    const fragments = (splitPayload as { fragments?: unknown })?.fragments;
    if (!Array.isArray(fragments) || fragments.length < 2) {
      return [
        issue(
          'SPLIT_PAYLOAD_REQUIRES_FRAGMENTS',
          'Split content needs at least two fragments so no single player can answer alone',
          { fragmentCount: Array.isArray(fragments) ? fragments.length : 0 },
        ),
      ];
    }
    const issues: WorldContentIssue[] = [];
    const seats = new Set<number>();
    for (const fragment of fragments as Array<Record<string, unknown>>) {
      const seat = fragment?.seat;
      const clue = fragment?.clue as { ar?: string } | undefined;
      if (typeof seat !== 'number' || !Number.isInteger(seat) || seat < 1) {
        issues.push(
          issue(
            'INVALID_SPLIT_FRAGMENT_SEAT',
            'Every split fragment needs a whole seat number of one or more',
            { seat },
          ),
        );
      } else if (seats.has(seat)) {
        issues.push(
          issue(
            'DUPLICATE_SPLIT_FRAGMENT_SEAT',
            'Two split fragments target the same seat, so the information is not actually split',
            { seat },
          ),
        );
      } else {
        seats.add(seat);
      }
      if (!clue?.ar?.trim()) {
        issues.push(
          issue(
            'SPLIT_FRAGMENT_CLUE_REQUIRED',
            'Every split fragment needs an Arabic clue',
            { seat },
          ),
        );
      }
    }
    return issues;
  }
  /**
   * Moving XO plays an ordinary ContentItem — no `mechanicPayload`, no bespoke
   * schema. What it does have is a set of surface constraints that make some
   * otherwise-valid items unplayable. The runtime rejects and recovers from a
   * stale invalid row defensively, but the refusal still belongs here, at READY,
   * where an author can fix it before it distorts launch inventory.
   *
   * Scoped to items actually compatible with the mechanic. An item that no
   * Moving XO ChallengeType references is none of this method's business.
   */
  private validateMovingXoContent(
    input: ContentItemCompatibilityInput,
    challengeTypes: ChallengeTypeView[],
  ): WorldContentIssue[] {
    if (!challengeTypes.some((type) => type.slug === MOVING_XO_SLUG)) return [];
    const item = input.item;
    const issues: WorldContentIssue[] = [];
    const mode = item.answerPayload?.mode;

    // The draw only ever asks the item for a binary verdict, and only two modes
    // can give it one through a phone showing answer controls alone.
    if (
      !(MOVING_XO_AUTHORING_ANSWER_MODES as readonly string[]).includes(
        mode as string,
      )
    ) {
      issues.push(
        issue(
          'MOVING_XO_ANSWER_MODE_UNSUPPORTED',
          `Moving XO content must be ${MOVING_XO_AUTHORING_ANSWER_MODES.join(' or ')}`,
          { contentItemId: item.id, answerMode: mode ?? null },
        ),
      );
    } else if (mode === ChallengeAnswerMode.MATCH) {
      // `normalizeAnswer` folds the alef family, ة/ه, ى/ي, diacritics and a
      // leading ال — but not digits. ٧ and 7 stay different strings, so a
      // player typing the numeral their keyboard offers loses the turn on a
      // correct answer. Numbers belong in multiple_choice; this is an authoring
      // rule, not a normalizer change, because the normalizer is shared by
      // every mechanic and is not Moving XO's to widen.
      const numeric = item.answerPayload.acceptedAnswers?.filter((answer) =>
        /\p{Nd}/u.test(answer ?? ''),
      );
      if (numeric?.length) {
        issues.push(
          issue(
            'MOVING_XO_MATCH_ANSWER_NUMERIC',
            'Moving XO match answers cannot contain digits, which the Arabic normalizer does not fold — use multiple_choice',
            { contentItemId: item.id, acceptedAnswers: numeric },
          ),
        );
      }
    }

    const slug = input.scope?.slug;
    // A missing Scope is already CONTENT_SCOPE_MISSING; nothing to add here.
    if (!slug) return issues;

    if (!(FORWARD_PUZZLE_SCOPE_SLUGS as readonly string[]).includes(slug)) {
      issues.push(
        issue(
          'MOVING_XO_SCOPE_NOT_FORWARD',
          `Moving XO content must sit on a forward Puzzles Scope (${FORWARD_PUZZLE_SCOPE_SLUGS.join(', ')})`,
          { contentItemId: item.id, scopeId: input.scope?.id, scopeSlug: slug },
        ),
      );
    }

    // Three Scopes are definitionally visual: their own boundary says the image
    // *is* the puzzle. A declared media type with an empty asset list is intent,
    // and a host cannot play an intent — so the asset must be resolved, not
    // merely promised. The mixed Scopes stay family-led and review-enforced,
    // because no Puzzle Family identifier is persisted to check against.
    if ((VISUAL_PUZZLE_SCOPE_SLUGS as readonly string[]).includes(slug)) {
      const resolved = item.media?.assets?.some((asset) => asset.url?.trim());
      if (item.media?.type === ContentMediaType.NONE || !resolved) {
        issues.push(
          issue(
            'PUZZLE_SCOPE_REQUIRES_MEDIA',
            `Scope "${slug}" is definitionally visual and needs a resolved media asset before READY`,
            {
              contentItemId: item.id,
              scopeSlug: slug,
              mediaType: item.media?.type ?? null,
            },
          ),
        );
      }
    }

    return issues;
  }
}
