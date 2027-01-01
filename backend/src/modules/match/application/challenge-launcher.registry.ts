import { Injectable } from '@nestjs/common';
import { GameplayRuntimeState } from '../../live-game-sessions/domain/gameplay-runtime';
import { WorldChallengeSlotKey } from '../../world-content/domain/world-content.constants';
import { MatchChallengeReadinessRequirement } from '../domain/match-challenge-readiness';
import { MatchDomainError } from '../domain/match.errors';
import { OddPieceDifficulty } from '../../world-content/domain/world-content.types';

export type { MatchChallengeReadinessRequirement };

/**
 * One ContentItem, as the Match's content selection sees it.
 *
 * Narrow on purpose: a launcher declares which items its runtime will accept
 * without reaching into a persistence document, and the selector cannot pick an
 * item the runtime would then reject.
 */
export interface MatchSelectableContentItem {
  id: string;
  worldId: string;
  scopeId: string;
  answerMode: string;
  /** Scope identity needed by mechanics with Scope-level runtime safeguards. */
  scopeSlug?: string;
  /** Generic ContentItem fields used by a launcher's runtime-safe predicate. */
  prompt?: unknown;
  answerPayload?: unknown;
  media?: unknown;
  /** «القطها» only: one of the film's clues is a sound or a clip. */
  soundClue?: boolean;
  /** `mechanicPayload.variant`, when the mechanic authored one. */
  mechanicVariant?: string;
  /**
   * «لا تحرقها» only: `mechanicPayload.inputMode`, with absent read as
   * `cards`. Set on every la-tahriqha item, absent on every other.
   */
  laTahriqhaInputMode?: 'cards' | 'typed';
  /** `mechanicPayload.authorSafetyConfirmation`, when the mechanic requires it. */
  authorSafetyConfirmation?: boolean;
  /** `mechanicPayload.comboStage`, when the mechanic authored a Combo stage. */
  comboStage?: number;
  /** "المرحلة" risk band, from `mechanicPayload.marhalaDifficulty`. */
  marhalaDifficulty?: string;
  /** Set when the item carries the القطعة الدخيلة payload; anything else is unplayable. */
  oddPieceVersion?: 2;
  /** Difficulty tier, one of each per launch. */
  oddPieceDifficulty?: OddPieceDifficulty;
  /** `mechanicPayload.closestSlider.mode`, when authored for «مين أقرب». */
  closestSliderMode?: string;
  /**
   * `mechanicPayload.subjectPresentation`, written by the Content Engine for
   * a family whose Scope declared one (animals/wild: `close-up`,
   * `full-photo`), or the family's own kind of picture (`pictureKindOf`).
   * Absent on every other item.
   */
  subjectPresentation?: string;
  /**
   * `mechanicPayload.drawTags`, written by the Content Engine from a family's
   * bank: two items that share one never meet in a challenge (draw-tags.ts).
   */
  drawTags?: string[];
  /**
   * The song it is about (`songTagsOf`): one of its questions is not drawn
   * after another in the same World of a match.
   */
  songTags?: string[];
  /**
   * References to everyone it shows or plays (`drawPeopleOf`): a match asks
   * about each of them once while it can.
   */
  people?: string[];
  /** القنبلة only: the item is a text card, which may accept many names. */
  textCard?: boolean;
  /** «رسالة من المسافر» only: `mechanicPayload.countryIso3`. */
  travelCallCountry?: string;
  /** «رسمسح» only: the word, to know whether the character can draw it. */
  eraserWord?: string;
  /**
   * `metadata.familyKey`: the question family it was written in. A challenge
   * asks different families while it can. Absent: a family of its own.
   */
  familyKey?: string;
  /**
   * «احتياطي»: drawn only when this account's unseen non-reserve items cannot
   * fill the challenge. Absent means non-reserve.
   */
  isFallback?: boolean;
}

/**
 * What one mechanic needs before it can be launched.
 *
 * The launcher is the single source of truth for this. Nothing downstream — no
 * controller, no frontend, no switch statement over slugs — restates how many
 * items a mechanic plays, which items it can play, or whether it can resolve
 * without the players' phones.
 */
export interface MatchChallengeLaunchRequirements {
  /**
   * Exactly this many distinct ContentItems, chosen by the server — or at least
   * this many, when `preferredContentItemCount` asks for more.
   */
  contentItemCount: number;
  /**
   * How many items to draw when the unseen pool allows it. With this set,
   * `contentItemCount` is the floor: a pool between the two plays what it has,
   * and only a pool under the floor is refused (or counted as spent).
   */
  preferredContentItemCount?: number;
  /**
   * Minimum selectable inventory required to begin, without drawing or reserving
   * that inventory. On-demand mechanics use this independently of
   * `contentItemCount`, which remains zero so launch never builds a deck.
   */
  minimumUsableContentItems?: number;
  /**
   * About how many items one play shows, for an on-demand mechanic that states
   * no minimum or one that draws more than it usually shows. Stock planning only (the Content Engine's production list):
   * nothing about a launch or a draw reads it.
   */
  typicalContentItemCount?: number;
  /**
   * For an on-demand mechanic: how many recorded questions a replay needs to
   * play this position at all. Below it the position is «غير متاح» in the
   * replay. Absent means one (owner, 2026-12-21).
   */
  replayMinimumItems?: number;
  /**
   * True when the mechanic cannot resolve without private input from connected
   * player phones. Every currently implemented mechanic is phone-required.
   */
  requiresPhones: boolean;
  /**
   * The phone conditions the runtime needs. Present exactly when
   * `requiresPhones` is true, and authoritative: a launch re-checks it server side.
   */
  readiness?: MatchChallengeReadinessRequirement;
  /**
   * Stratified selection, for a mechanic whose items are not interchangeable.
   *
   * Most mechanics draw N items and treat them as equivalent, so the Scope
   * spread is the only balancing rule needed. "الكومبو" cannot: its Run rises
   * through four authored stages and it needs exactly two items at each, one per
   * team. Declaring the strata here keeps that in the one component that owns
   * content selection instead of giving the mechanic a private draw.
   *
   * The Scope spread still applies *within* each stratum.
   */
  selectionStrata?: {
    /** Which stratum an item belongs to, or undefined if none. */
    stratumOf(item: MatchSelectableContentItem): string | number | undefined;
    /** Every stratum that must be satisfied. */
    strata: ReadonlyArray<string | number>;
    /** How many items to draw from each stratum. */
    perStratum: number;
  };

  /**
   * Optional upper cap on how many items matching `predicate` may be included
   * in one challenge draw (e.g. at most 1 `voice-mimic` item out of 3 in
   * «مين أقرب», D-129). Once `max` matching items have been chosen, further
   * matching candidates are skipped; if fewer than `contentItemCount` items can
   * be drawn under the cap, selection fails cleanly with an insufficient-content
   * error.
   */
  maxMatchingItems?: {
    predicate(item: MatchSelectableContentItem): boolean;
    max: number;
    /**
     * Optional soft floor: when set (<= max), draw up to this many matching
     * items first (preferring fresh over reserve) before filling the remaining
     * slots normally. If fewer matching items exist in the pool, draws whatever
     * is available without failing.
     */
    preferAtLeast?: number;
    /**
     * Optional: matching items stand one in this many through the draw, the
     * first item never one of them, and more than that share are left out
     * while enough others remain for the challenge (`mixMatchingItems`).
     */
    oneIn?: number;
  };

  /**
   * Items that must not meet in one draw: two that share a subject key when
   * either of them is guarded. Only a guarded item ever makes the draw skip
   * one, so a pool with none draws exactly as without this. Like the cap
   * above, a pool that cannot fill the challenge under it fails cleanly with
   * an insufficient-content error.
   *
   * القنبلة: a close-up and a full photo of one animal are two questions, but
   * never both in one bomb (owner, animals/wild, 2026-12-11). «رسالة من
   * المسافر»: one country, whole or by a landmark, once in a play. A bank's
   * own pairs: `DRAW_TAG_GUARD`.
   */
  subjectGuard?: {
    keysOf(item: MatchSelectableContentItem): string[];
    guards(item: MatchSelectableContentItem): boolean;
  };

  /**
   * Eligibility beyond "ready, in this World, in this occurrence's Scopes, and
   * compatible with this mechanic" — the mechanic's own payload contract.
   */
  isPlayableItem?(item: MatchSelectableContentItem): boolean;
  /** Its sound is played by the player's own phone when there is no TV. */
  playsSoundOnPhones?: boolean;
}

/** Two items that share a draw tag never meet (draw-tags.ts). */
export const DRAW_TAG_GUARD: NonNullable<
  MatchChallengeLaunchRequirements['subjectGuard']
> = {
  keysOf: (item) => item.drawTags ?? [],
  guards: (item) => Boolean(item.drawTags?.length),
};

/** What a launcher needs in order to start a mechanic for one board slot. */
export interface MatchChallengeLaunchContext {
  sessionId: string;
  actorId: string;
  matchId: string;
  occurrenceIndex: number;
  worldId: string;
  slotKey: WorldChallengeSlotKey;
  challengeTypeId: string;
  challengeTypeSlug: string;
  contentItemIds: string[];
  /**
   * The team that goes first where one team has to. It is the team that picked
   * the position (owner, 2026-12-26) unless a launch names another; absent only
   * when the Match knows no picking team, and then the first team opens.
   */
  startingTeamId?: string;
  /**
   * The team that picked this position on the board, whoever pressed launch —
   * a phone or the big screen. Always filled from the Match when it knows.
   * It moves the room past held reveals; `startingTeamId` says who opens.
   */
  pickingTeamId?: string;
  /**
   * The phone that picked this position, when one did — the Match picker read
   * before the launch. Bomb lets this phone press its own Start.
   */
  pickerParticipantId?: string;
  /**
   * How many challenges of this same mechanic this Match has already played.
   * A mechanic that rotates a team role per challenge (Bomb's automatic
   * holder) counts from it, so each new challenge moves to the next player.
   */
  playedBefore?: number;
  /**
   * Set when this launch replays a finished Match: the deck is what the
   * original showed and may be shorter than a fresh one (owner, 2026-12-21).
   */
  replay?: boolean;
}

export interface MatchChallengeCompletionSummary {
  challengeKey: string;
  /**
   * Who the mechanic says won. The Match records this verbatim and never
   * derives it — a winner is the mechanic's own conclusion, and a frontend must
   * never be in a position to compute a different one.
   */
  winnerTeamId?: string | null;
  /**
   * The mechanic's own margin, e.g. `{ 'team-a': 3, 'team-b': 2 }`. Carried onto
   * the Match point as provenance — it explains why this team won — and never
   * summed into the Match scoreboard.
   */
  mechanicSummary?: Record<string, unknown>;
  /** Mechanic-shaped, client-safe facts for the Match result card. */
  details: Record<string, unknown>;
}

/**
 * Adapter between one Match board slot and one existing mechanic runtime.
 *
 * A launcher owns none of the mechanic: it delegates startup to the mechanic's
 * existing use case and only reports back the runtime id, whether that runtime has
 * finished, and a summary. Content validation, runtime creation, team rotation,
 * timers, scoring, and plugin state all stay where they already live.
 */
export interface MatchChallengeLauncher {
  readonly key: string;
  /** How much content this mechanic plays, and whether it needs phones. */
  readonly launchRequirements: MatchChallengeLaunchRequirements;
  supports(input: { challengeTypeSlug: string; runtimeKey?: string }): boolean;
  /** Cardinality and any launcher-specific preconditions. */
  validateLaunch(context: MatchChallengeLaunchContext): Promise<void>;
  launch(context: MatchChallengeLaunchContext): Promise<{ runtimeId: string }>;
  detectTerminal(runtime: GameplayRuntimeState): boolean;
  /**
   * Which of this challenge's content items a player has actually been shown.
   *
   * Optional and additive: a launcher that does not answer never spends content,
   * which is the safe default. It delegates to its own plugin — the mechanic is
   * the only thing that knows the difference between a plan and a presentation,
   * and **selection is not exposure**. A Combo run that ends at Q2 leaves six
   * planned questions unseen; a Bomb clock that expires at item 7 leaves the rest
   * unseen. Only what was reached may be burned.
   *
   * `orderedContentItemIds` is the Match's own ordered binding, for mechanics
   * whose runtime deliberately carries no content ids and answers by position.
   */
  presentedContentItemIds?(input: {
    runtime: GameplayRuntimeState;
    orderedContentItemIds: readonly string[];
    /** Now, for a mechanic whose item counts only after a moment on screen. */
    now?: Date;
  }): string[];
  buildCompletionSummary(
    runtime: GameplayRuntimeState,
  ): MatchChallengeCompletionSummary;
}

/**
 * The Match-level registry of playable mechanics.
 *
 * Only mechanics with a registered launcher are launchable. Nothing is ever
 * auto-completed or skipped: an unregistered mechanic is reported as
 * `configured_but_unimplemented` and refuses to launch.
 */
@Injectable()
export class ChallengeLauncherRegistry {
  private readonly launchers = new Map<string, MatchChallengeLauncher>();

  register(launcher: MatchChallengeLauncher): void {
    if (this.launchers.has(launcher.key)) {
      throw new MatchDomainError(
        'CHALLENGE_LAUNCHER_ALREADY_REGISTERED',
        `A launcher is already registered for "${launcher.key}"`,
      );
    }
    this.launchers.set(launcher.key, launcher);
  }

  keys(): string[] {
    return [...this.launchers.keys()];
  }

  /** The launcher that supports a configured mechanic, if one exists. */
  find(input: {
    challengeTypeSlug: string;
    runtimeKey?: string;
  }): MatchChallengeLauncher | undefined {
    return [...this.launchers.values()].find((launcher) =>
      launcher.supports(input),
    );
  }

  byKey(key: string): MatchChallengeLauncher | undefined {
    return this.launchers.get(key);
  }

  require(input: {
    challengeTypeSlug: string;
    runtimeKey?: string;
  }): MatchChallengeLauncher {
    const launcher = this.find(input);
    if (!launcher) {
      throw new MatchDomainError(
        'CHALLENGE_NOT_LAUNCHABLE',
        `No launcher is registered for the "${input.challengeTypeSlug}" mechanic`,
      );
    }
    return launcher;
  }
}
