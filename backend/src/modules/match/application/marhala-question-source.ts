import { Inject, Injectable, Logger, OnModuleInit } from '@nestjs/common';
import {
  MarhalaDrawOutcome,
  MarhalaDrawRequest,
  MarhalaQuestionSource,
  MarhalaQuestionSourceRegistry,
} from '../../live-game-sessions/application/marhala-question-source.registry';
import { MARHALA_MODE_KEY } from '../../live-game-sessions/domain/marhala-board';
import { MarhalaRuntimeQuestion } from '../../live-game-sessions/domain/marhala-gameplay.plugin';
import {
  LIVE_GAME_SESSION_REPOSITORY,
  LiveGameSessionRepository,
} from '../../live-game-sessions/domain/live-game-session.repository';
import {
  MARHALA_DIFFICULTIES,
  MarhalaDifficulty,
  marhalaDifficultyOf,
  normalizeMarhalaMedia,
} from '../../world-content/domain/marhala-content.policy';
import { ContentItemRepository } from '../../world-content/persistence/content-item.repository';
import { ScopeRepository } from '../../world-content/persistence/scope.repository';
import { WorldChallengeConfigurationRepository } from '../../world-content/persistence/world-challenge-configuration.repository';
import { MatchScreens } from '../domain/match.constants';
import { playsOnPhones, requirementsOnScreens } from '../domain/phones-content';
import { MATCH_CLOCK, MatchClock } from './match-clock';
import { buildAnswerGuard } from '../../../common/utils/answer-collision-guard.util';
import { C4_GUARDED_V1 } from '../../../common/utils/answer-matching.util';
import {
  isAliasExpansionEnabled,
  isTolerantAnswerMatchingEnabled,
} from '../../../common/utils/answer-matching-activation';
import { AnswerGuardCatalogReader } from '../persistence/answer-guard-catalog.reader';
import { AnswerAliasCatalogReader } from '../persistence/answer-alias-catalog.reader';
import {
  aliasesForScope,
  expandAcceptedAnswers,
  validateAliasEntry,
} from '../../world-content/domain/answer-alias.policy';
import { normalizeAnswer } from '../../../common/utils/answer-normalization.util';
import { replayedTurnSequence } from './match-replay-content';

/**
 * The longest a draw waits for its guard. Past it the question opens without
 * one — exact-only — rather than holding the team at an empty screen. Covers
 * what the read's own `maxTimeMS` cannot: a connection that never answers.
 */
export const ANSWER_GUARD_BUILD_BUDGET_MS = 2_000;

/** Resolves to `undefined` once the budget is spent, never rejects. */
function withinBudget<T>(work: Promise<T>, ms: number): Promise<T | undefined> {
  let timer: NodeJS.Timeout | undefined;
  const expired = new Promise<undefined>((resolve) => {
    timer = setTimeout(() => resolve(undefined), ms);
  });
  return Promise.race([work, expired]).finally(() => clearTimeout(timer));
}
import {
  MATCH_REPOSITORY,
  MatchRepository,
} from '../persistence/match.repository';
import { ContentExposureService } from './content-exposure.service';
import {
  MatchContentSelector,
  TURNS_PER_SCOPE,
  seededRandom,
  shuffle,
} from './match-content-selection.service';
import {
  MultipleChoiceOption,
  readMultipleChoicePayload,
} from '../../world-content/domain/multiple-choice-payload';
import {
  ChallengeAnswerMode,
  ContentItemStatus,
  MARHALA_OPTION_COUNT,
} from '../../world-content/domain/world-content.constants';

/**
 * The options in an order only this Match and item produce. Seeded, so a retried
 * draw shows the same order; done on the server so authored order never leaves it.
 */
export function shuffleOptions(
  options: MultipleChoiceOption[],
  seed: string,
): MultipleChoiceOption[] {
  return shuffle(options, seededRandom(seed));
}

/**
 * The options as a client sees them: shuffled, then renamed by position
 * ('o1'..'o4'), with the correct id renamed the same way. Authored ids are
 * written by people and tools and can follow a pattern (the correct one always
 * 'a'); an id by shuffled position carries nothing of the authored order. The
 * seed keeps the projection stable, so a reconnect or a redraw lines up.
 */
export function projectOptions(
  options: MultipleChoiceOption[],
  correctOptionId: string,
  seed: string,
): { options: MultipleChoiceOption[]; correctOptionId: string } {
  const shuffled = shuffleOptions(options, seed);
  const projected = shuffled.map((option, index) => ({
    ...option,
    id: `o${index + 1}`,
  }));
  const at = shuffled.findIndex((option) => option.id === correctOptionId);
  return { options: projected, correctOptionId: projected[at].id };
}

/**
 * Draws "المرحلة" questions, one at a time, when a team has chosen a difficulty.
 *
 * Lives on the Match side because everything the draw needs lives here: the
 * owner account, the occurrence's Scopes, the shared selector and the exposure
 * ledger. It registers itself into the runtime's question-source registry, so the
 * dependency arrow stays match → live-game-sessions and no cycle exists.
 *
 * There is no deck and no lookahead. Each call draws exactly one item, reserves
 * it, and hands it over; the runtime committing it is what spends it.
 */
@Injectable()
export class MarhalaQuestionSourceProvider
  implements MarhalaQuestionSource, OnModuleInit
{
  readonly name = 'match-marhala-question-source';
  private readonly logger = new Logger(MarhalaQuestionSourceProvider.name);

  constructor(
    private readonly registry: MarhalaQuestionSourceRegistry,
    @Inject(MATCH_REPOSITORY) private readonly matches: MatchRepository,
    @Inject(LIVE_GAME_SESSION_REPOSITORY)
    private readonly sessions: LiveGameSessionRepository,
    private readonly selector: MatchContentSelector,
    private readonly exposures: ContentExposureService,
    private readonly items: ContentItemRepository,
    private readonly configurations: WorldChallengeConfigurationRepository,
    @Inject(MATCH_CLOCK) private readonly clock: MatchClock,
    private readonly guardCatalog: AnswerGuardCatalogReader,
    private readonly aliasCatalog: AnswerAliasCatalogReader,
    private readonly scopes: ScopeRepository,
  ) {}

  onModuleInit(): void {
    this.registry.register(this);
  }

  /**
   * One unseen item at the requested difficulty, reserved for this Match.
   *
   * Difficulty is a **hard filter**: a Hard request that cannot be satisfied comes
   * back as unavailable, never as an easier question wearing a Hard label.
   */
  async draw(request: MarhalaDrawRequest): Promise<MarhalaDrawOutcome> {
    const context = await this.context(request.sessionId);
    // No visible binding yet: unknown, never "empty". See MarhalaDrawOutcome.
    if (!context) return { kind: 'unknown' };
    if (context.replay) return this.drawReplayed(context, request);

    const pool = await this.eligible(context, request.playedContentItemIds);
    const atDifficulty = pool.get(request.difficulty) ?? [];
    if (!atDifficulty.length) {
      // Nothing at the chosen difficulty. Report what *is* still playable so the
      // runtime can withdraw the choice rather than downgrade it.
      const available = MARHALA_DIFFICULTIES.filter(
        (difficulty) => (pool.get(difficulty) ?? []).length > 0,
      );
      return available.length
        ? { kind: 'unavailable', available: [...available] }
        : { kind: 'exhausted' };
    }

    // The shared selector picks, seeded by Match and board position — so a retried
    // draw over the same pool re-picks the *same* item rather than burning a
    // second one, which is what makes this safe under repeated execution.
    const [chosen] = await this.selector.select({
      matchId: context.matchId,
      occurrenceIndex: context.occurrenceIndex,
      worldId: context.worldId,
      selectedScopeIds: context.selectedScopeIds,
      slotKey: context.slotKey,
      challengeTypeId: context.challengeTypeId,
      requirements: requirementsOnScreens(
        {
          contentItemCount: 1,
          requiresPhones: true,
          // The hard difficulty filter, declared to the shared selector rather than
          // applied afterwards, so the draw can never hand back the wrong band.
          isPlayableItem: (item) =>
            item.marhalaDifficulty === request.difficulty,
        },
        context.screens,
      ),
      // Everything this race has already shown is off the table for the rest of it.
      usedContentItemIds: [...request.playedContentItemIds],
      exposureScope: {
        ownerAccountId: context.ownerAccountId,
        challengeTypeKey: MARHALA_MODE_KEY,
        matchId: context.matchId,
      },
      now: this.clock.now(),
      // Two turns per Scope, then the next one: variety, and both teams meet
      // the same Scope.
      scopeTurn: {
        turnNumber: request.turnNumber,
        turnsPerScope: TURNS_PER_SCOPE,
      },
      matchContentItemIds: [
        ...context.matchContentItemIds,
        ...request.playedContentItemIds,
      ],
    });
    // The pool said there was one and the selector disagreed. That is a
    // disagreement to retry, not a depletion to act on.
    if (!chosen) return { kind: 'unknown' };

    const { lost } = await this.exposures.reserve(
      {
        ownerAccountId: context.ownerAccountId,
        challengeTypeKey: MARHALA_MODE_KEY,
        matchId: context.matchId,
      },
      [chosen],
      this.clock.now(),
    );
    if (lost.length) {
      // A concurrent Match of the same account took it between the read and the
      // claim. Never repeat content: report availability and let the team choose
      // again rather than serving something already spoken for.
      const available = MARHALA_DIFFICULTIES.filter(
        (difficulty) => (pool.get(difficulty) ?? []).length > 0,
      );
      return available.length
        ? { kind: 'unavailable', available: [...available] }
        : { kind: 'exhausted' };
    }

    const hydrated = await this.hydrate(
      chosen,
      request.difficulty,
      context.matchId,
    );
    // An item that cannot be reduced to a playable question is a data defect;
    // the turn stays visibly pending rather than ending the race over it.
    if (!hydrated) return { kind: 'unknown' };
    const question = await this.withAnswerGuard(hydrated, context.worldId);
    this.logger.log({
      event: 'marhala_question_drawn',
      matchId: context.matchId,
      difficulty: request.difficulty,
      turnNumber: request.turnNumber,
      contentItemId: chosen,
    });
    return { kind: 'question', question };
  }

  /** Which difficulties have at least one eligible unseen item right now. */
  async availability(input: {
    sessionId: string;
    playedContentItemIds: readonly string[];
  }): Promise<MarhalaDifficulty[] | undefined> {
    const context = await this.context(input.sessionId);
    if (!context) return undefined;
    if (context.replay) {
      const left = await this.replayedRemaining(
        context.replay,
        input.playedContentItemIds,
      );
      return MARHALA_DIFFICULTIES.filter((difficulty) =>
        left.some((item) => item.difficulty === difficulty),
      );
    }
    const pool = await this.eligible(context, input.playedContentItemIds);
    return MARHALA_DIFFICULTIES.filter(
      (difficulty) => (pool.get(difficulty) ?? []).length > 0,
    );
  }

  /**
   * A replay's turn: the next recorded question at the chosen difficulty, in
   * the order the original Match showed them (owner, 2026-12-21). Nothing is
   * drawn or reserved. When the recording runs out, the race ends exactly as
   * it would with an empty catalogue.
   */
  private async drawReplayed(
    context: MarhalaDrawContext,
    request: MarhalaDrawRequest,
  ): Promise<MarhalaDrawOutcome> {
    const left = await this.replayedRemaining(
      context.replay ?? [],
      request.playedContentItemIds,
    );
    const next = left.find((item) => item.difficulty === request.difficulty);
    if (!next) {
      const available = MARHALA_DIFFICULTIES.filter((difficulty) =>
        left.some((item) => item.difficulty === difficulty),
      );
      return available.length
        ? { kind: 'unavailable', available: [...available] }
        : { kind: 'exhausted' };
    }
    const hydrated = await this.hydrate(
      next.id,
      request.difficulty,
      context.matchId,
    );
    if (!hydrated) return { kind: 'unknown' };
    const question = await this.withAnswerGuard(hydrated, context.worldId);
    this.logger.log({
      event: 'marhala_question_replayed',
      matchId: context.matchId,
      difficulty: request.difficulty,
      turnNumber: request.turnNumber,
      contentItemId: next.id,
    });
    return { kind: 'question', question };
  }

  /** The recorded questions not yet played here that can still be played. */
  private async replayedRemaining(
    recorded: readonly string[],
    played: readonly string[],
  ): Promise<Array<{ id: string; difficulty: MarhalaDifficulty }>> {
    const spentHere = new Set(played);
    const left: Array<{ id: string; difficulty: MarhalaDifficulty }> = [];
    for (const id of recorded) {
      if (spentHere.has(id)) continue;
      const item = await this.items.findById(id);
      if (!item || item.status !== ContentItemStatus.READY) continue;
      const difficulty = marhalaDifficultyOf(item.mechanicPayload);
      if (difficulty) left.push({ id, difficulty });
    }
    return left;
  }

  /**
   * The eligible pool, grouped by difficulty.
   *
   * One content query for the occurrence and one exposure read over exactly those
   * candidates, then grouped — so availability for all three difficulties costs the
   * same as asking about one, and the account's history is never loaded whole.
   */
  private async eligible(
    context: MarhalaDrawContext,
    played: readonly string[],
  ): Promise<Map<MarhalaDifficulty, string[]>> {
    const documents = await this.items.listPlayableForOccurrence({
      worldId: context.worldId,
      scopeIds: context.selectedScopeIds,
      challengeTypeId: context.challengeTypeId,
    });
    const spentHere = new Set(played);
    const candidates = documents
      // A level whose only questions are sounds is not offered on phones.
      .filter(
        ({ media }) => context.screens === 'tv' || playsOnPhones({ media }),
      )
      .map((document) => ({
        id: String(document._id),
        difficulty: marhalaDifficultyOf(document.mechanicPayload),
      }))
      .filter(
        (
          candidate,
        ): candidate is { id: string; difficulty: MarhalaDifficulty } =>
          candidate.difficulty !== undefined && !spentHere.has(candidate.id),
      );

    const selectable = new Set(
      await this.exposures.selectable(
        {
          ownerAccountId: context.ownerAccountId,
          challengeTypeKey: MARHALA_MODE_KEY,
          matchId: context.matchId,
        },
        candidates.map((candidate) => candidate.id),
        this.clock.now(),
      ),
    );

    const grouped = new Map<MarhalaDifficulty, string[]>();
    for (const candidate of candidates) {
      if (!selectable.has(candidate.id)) continue;
      grouped.set(candidate.difficulty, [
        ...(grouped.get(candidate.difficulty) ?? []),
        candidate.id,
      ]);
    }
    return grouped;
  }

  /**
   * Expand reviewed aliases and build the collision guard at draw time. Both
   * catalogs are World-scoped and read under one budget. Missing or incomplete
   * reads keep the authored answers; the typo guard is attached only when its
   * separate server switch is enabled.
   */
  private async withAnswerGuard(
    question: MarhalaRuntimeQuestion,
    worldId: string,
  ): Promise<MarhalaRuntimeQuestion> {
    const tolerant = isTolerantAnswerMatchingEnabled(MARHALA_MODE_KEY);
    const aliases = isAliasExpansionEnabled(MARHALA_MODE_KEY);
    if (!tolerant && !aliases) return question;
    // Multiple choice is judged by option id: there is no typed answer to guard.
    if (question.options || !question.acceptedAnswers) return question;
    try {
      const reads = await withinBudget(
        Promise.all([
          this.guardCatalog.readyMatchAnswers(worldId),
          aliases
            ? this.aliasCatalog.forWorld(worldId)
            : Promise.resolve(undefined),
        ]),
        ANSWER_GUARD_BUILD_BUDGET_MS,
      );
      // An incomplete collision domain cannot safely expand an answer.
      if (!reads || !reads[0] || (aliases && !reads[1])) return question;
      const [domain, entries] = reads;
      if (entries?.some((entry) => validateAliasEntry(entry).length))
        return question;
      const expanded = aliases
        ? expandAcceptedAnswers(
            question.acceptedAnswers,
            // Only the names of this question's Scope: نيفا in another Scope
            // is another character and must not widen this answer.
            aliasesForScope(entries ?? [], question.scopeId),
          )
        : { expanded: [...question.acceptedAnswers], applied: [] };
      // Explicit human aliases may include numbers or uppercase abbreviations.
      // isProtectedAnswer restricts inferred typo tolerance, never this expansion.
      const authoredKeys = new Set(
        question.acceptedAnswers.map(normalizeAnswer),
      );
      const additions = expanded.expanded.filter(
        (form) => !authoredKeys.has(normalizeAnswer(form)),
      );
      const built = buildAnswerGuard({
        itemId: question.contentItemId,
        acceptedAnswers: question.acceptedAnswers,
        expandedAnswers: additions,
        domain,
        reviewedEquivalences: entries?.flatMap(
          (entry) => entry.reviewedEquivalences ?? [],
        ),
        config: C4_GUARDED_V1,
      });
      if (built.status !== 'ready') return question;
      if (
        aliases &&
        built.reviewPairs.some((pair) => pair.answer === pair.otherAnswer)
      )
        this.logger.warn({
          event: 'marhala_answer_alias_review_pairs',
          contentItemId: question.contentItemId,
          pairs: built.reviewPairs.filter(
            (pair) => pair.answer === pair.otherAnswer,
          ),
        });
      return {
        ...question,
        acceptedAnswers: [...built.acceptedAnswers],
        ...(tolerant ? { answerGuard: built.guard } : {}),
      };
    } catch (error) {
      // A guard is an allowance, never a requirement: without one the question
      // is still played, exactly.
      this.logger.warn({
        event: 'marhala_answer_guard_unavailable',
        contentItemId: question.contentItemId,
        error: error instanceof Error ? error.message : String(error),
      });
      return question;
    }
  }

  /** Reduce a persisted item to what the runtime plays. */
  private async hydrate(
    contentItemId: string,
    difficulty: MarhalaDifficulty,
    matchId: string,
  ): Promise<MarhalaRuntimeQuestion | undefined> {
    const item = await this.items.findById(contentItemId);
    if (!item) return undefined;
    if (
      (item.answerPayload as { mode?: string } | undefined)?.mode ===
      ChallengeAnswerMode.MULTIPLE_CHOICE
    ) {
      const choices = readMultipleChoicePayload(item.answerPayload, {
        exactCount: MARHALA_OPTION_COUNT,
      });
      if (!choices.ok) return undefined;
      const media = normalizeMarhalaMedia(item.media);
      const scopeName = await this.scopeNameOf(String(item.scopeId));
      return {
        contentItemId,
        scopeId: String(item.scopeId),
        ...(scopeName ? { scopeName } : {}),
        difficulty,
        prompt: item.prompt,
        ...(media.type !== 'none' ? { media } : {}),
        // Shuffled and renamed by position: neither authored order nor
        // authored ids reach a client.
        ...projectOptions(
          choices.options,
          choices.correctOptionId,
          `${matchId}:${contentItemId}:options`,
        ),
      };
    }
    const accepted = (item.answerPayload as { acceptedAnswers?: string[] })
      .acceptedAnswers;
    if (!accepted?.length) return undefined;
    const media = normalizeMarhalaMedia(item.media);
    const scopeName = await this.scopeNameOf(String(item.scopeId));
    return {
      contentItemId,
      scopeId: String(item.scopeId),
      // The badge's name travels with the question: it is drawn after launch,
      // when the launch-time Scope naming has long run.
      ...(scopeName ? { scopeName } : {}),
      difficulty,
      prompt: item.prompt,
      ...(media.type !== 'none' ? { media } : {}),
      acceptedAnswers: accepted,
    };
  }

  /** A Scope's public name, or nothing: a missing name costs a badge, never a turn. */
  private async scopeNameOf(scopeId: string): Promise<string | undefined> {
    try {
      const scope = await this.scopes.findById(scopeId);
      const name = scope?.name ? String(scope.name).trim() : '';
      return name || undefined;
    } catch {
      return undefined;
    }
  }

  /** The Match, the occurrence and the owner this runtime belongs to. */
  private async context(
    sessionId: string,
  ): Promise<MarhalaDrawContext | undefined> {
    const [match, session] = await Promise.all([
      this.matches.findActiveBySessionId(sessionId),
      this.sessions.findById(sessionId),
    ]);
    const challenge = match?.currentChallenge;
    if (!match || !session || !challenge) return undefined;
    if (challenge.challengeKey !== MARHALA_MODE_KEY) return undefined;
    const occurrence = match.occurrences.find(
      (candidate) => candidate.index === challenge.occurrenceIndex,
    );
    if (!occurrence) return undefined;
    // The Match records which *mechanic* a slot plays, not its ChallengeType id,
    // so the id comes from the World's own board configuration — the same record
    // the launch resolved its launcher through.
    const configuration = await this.configurations.findByWorldAndSlot(
      occurrence.worldId,
      challenge.slotKey,
    );
    if (!configuration) return undefined;
    return {
      matchId: match.id,
      ownerAccountId: session.controllerActorId,
      occurrenceIndex: challenge.occurrenceIndex,
      slotKey: challenge.slotKey,
      worldId: occurrence.worldId,
      screens: match.screens,
      challengeTypeId: String(configuration.challengeTypeId),
      selectedScopeIds: match.selectedScopeIds(challenge.occurrenceIndex),
      matchContentItemIds: match.playedContentItemIds(),
      ...(match.isReplay ? { replay: replayedTurnSequence(match) ?? [] } : {}),
    };
  }
}

interface MarhalaDrawContext {
  matchId: string;
  ownerAccountId: string;
  occurrenceIndex: number;
  slotKey: MarhalaDrawContextSlot;
  worldId: string;
  screens: MatchScreens;
  challengeTypeId: string;
  selectedScopeIds: string[];
  /** What the Match asked before this challenge. */
  matchContentItemIds: string[];
  /** Set on a replay: the only questions this position may serve, in order. */
  replay?: string[];
}

type MarhalaDrawContextSlot = Parameters<
  MatchContentSelector['select']
>[0]['slotKey'];
