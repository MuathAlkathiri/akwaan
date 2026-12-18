import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { normalizeAnswer } from '../../../common/utils/answer-normalization.util';
import { StartLaTahriqhaGameplay } from '../../live-game-sessions/application/start-la-tahriqha-gameplay.use-case';
import {
  GAMEPLAY_RUNTIME_REPOSITORY,
  GameplayRuntimeRepository,
} from '../../live-game-sessions/domain/gameplay-runtime.repository';
import { GameplayRuntimeState } from '../../live-game-sessions/domain/gameplay-runtime';
import {
  LA_TAHRIQHA_DISH_COUNT,
  LA_TAHRIQHA_GAMEPLAY_PLUGIN,
  LA_TAHRIQHA_MODE_KEY,
  LaTahriqhaChallengeResult,
  LaTahriqhaDishResult,
  LaTahriqhaPantryEntry,
} from '../../live-game-sessions/domain/la-tahriqha-gameplay.plugin';
import { ChallengeAnswerMode } from '../../world-content/domain/world-content.constants';
import type { AnswerLibraryEntry } from '../../world-content/domain/answer-autocomplete.policy';
import {
  laTahriqhaInputMode,
  validateLaTahriqhaPayload,
} from '../../world-content/domain/la-tahriqha-content.policy';
import { LaTahriqhaPayload } from '../../world-content/domain/world-content.types';
import { ContentItemRepository } from '../../world-content/persistence/content-item.repository';
import { MatchDomainError } from '../domain/match.errors';
import { AnswerAliasCatalogReader } from '../persistence/answer-alias-catalog.reader';
import {
  ChallengeLauncherRegistry,
  MatchChallengeCompletionSummary,
  MatchChallengeLaunchContext,
  MatchChallengeLauncher,
  MatchSelectableContentItem,
} from './challenge-launcher.registry';
import {
  sumByParticipant,
  tallyPlayerStats,
} from '../domain/challenge-player-stats';

/**
 * Typed play switch. Off (absent or anything but a true-ish value): only cards
 * dishes are drawn. On: only typed dishes are drawn. Never both in one launch.
 */
export const LA_TAHRIQHA_TYPED_PLAY_ENABLED = 'LA_TAHRIQHA_TYPED_PLAY_ENABLED';

const ARABIC_LETTER = /[\u0621-\u064A]/;

/**
 * The Food World's pantry: the answer-library entries of kind `ingredient`.
 * Key = canonicalKey, label = the first Arabic form (else the first form, else
 * the key), forms = every form. An entry whose key is not in normalized form,
 * or repeats an earlier key, is left out — the runtime refuses a pantry with
 * either, and one bad library row must not refuse the whole launch.
 */
export function laTahriqhaPantryOf(
  library: readonly AnswerLibraryEntry[],
): LaTahriqhaPantryEntry[] {
  const pantry: LaTahriqhaPantryEntry[] = [];
  const seen = new Set<string>();
  for (const entry of library) {
    const key = entry.canonicalKey;
    if (
      entry.kind !== 'ingredient' ||
      typeof key !== 'string' ||
      !key ||
      normalizeAnswer(key) !== key ||
      seen.has(key)
    ) {
      continue;
    }
    seen.add(key);
    const forms = (entry.forms ?? []).filter(
      (form): form is string => typeof form === 'string',
    );
    const label =
      forms.find((form) => ARABIC_LETTER.test(form))?.trim() ||
      forms.find((form) => form.trim())?.trim() ||
      key;
    pantry.push({ key, label, forms });
  }
  return pantry;
}

/**
 * How a "لا تحرقها" challenge is opened and how it hands its result back.
 *
 * Three dishes are drawn once and played to the end. The internal dish points —
 * 3, 4, 7 or a burn — never touch the Match score directly: they decide who won
 * this Signature, and the Match converges that single verdict once through the
 * canonical `challenge-win` path, exactly as every other mechanic does. A level
 * total is reported as a tie rather than broken by a fourth dish.
 */
@Injectable()
export class LaTahriqhaChallengeLauncher
  implements MatchChallengeLauncher, OnModuleInit
{
  readonly key = LA_TAHRIQHA_MODE_KEY;
  readonly launchRequirements = {
    contentItemCount: LA_TAHRIQHA_DISH_COUNT,
    requiresPhones: true,
    readiness: {
      minParticipantsPerTeam: 1,
      requiresBothTeams: true,
      requiresTeamAssignment: true,
      requiresConnectedPresence: true,
    },
    // Read at draw time, so flipping the switch needs no new launcher. A
    // pool with too few dishes of the active mode reports not enough items.
    isPlayableItem: (item: MatchSelectableContentItem) =>
      item.answerMode === ChallengeAnswerMode.LA_TAHRIQHA &&
      (item.laTahriqhaInputMode ?? 'cards') ===
        (this.typedPlayEnabled() ? 'typed' : 'cards'),
  };

  /**
   * The pantry, read once per launch: `validateLaunch` and `launch` receive
   * the same context object, and the entry goes with it.
   */
  private readonly pantries = new WeakMap<
    MatchChallengeLaunchContext,
    Promise<LaTahriqhaPantryEntry[] | undefined>
  >();

  constructor(
    private readonly registry: ChallengeLauncherRegistry,
    private readonly startLaTahriqha: StartLaTahriqhaGameplay,
    @Inject(GAMEPLAY_RUNTIME_REPOSITORY)
    private readonly runtimes: GameplayRuntimeRepository,
    private readonly config: ConfigService,
    private readonly answerLibrary: AnswerAliasCatalogReader,
    private readonly items: ContentItemRepository,
  ) {}

  /** Absent or falsy keeps typed dishes out of play. Default is off. */
  typedPlayEnabled(): boolean {
    const raw = this.config
      .get<string>(LA_TAHRIQHA_TYPED_PLAY_ENABLED)
      ?.trim()
      .toLowerCase();
    return raw === 'true' || raw === '1' || raw === 'yes' || raw === 'on';
  }

  private pantryFor(
    context: MatchChallengeLaunchContext,
  ): Promise<LaTahriqhaPantryEntry[] | undefined> {
    let pantry = this.pantries.get(context);
    if (!pantry) {
      pantry = this.answerLibrary
        .autocompleteLibrary(context.worldId)
        .then((library) => {
          const entries = library ? laTahriqhaPantryOf(library) : [];
          return entries.length ? entries : undefined;
        });
      this.pantries.set(context, pantry);
    }
    return pantry;
  }

  private async requirePantry(
    context: MatchChallengeLaunchContext,
  ): Promise<LaTahriqhaPantryEntry[]> {
    const pantry = await this.pantryFor(context);
    if (!pantry) {
      throw new MatchDomainError(
        'LA_TAHRIQHA_PANTRY_UNAVAILABLE',
        'The World ingredient library could not be read for typed لا تحرقها',
      );
    }
    return pantry;
  }

  onModuleInit(): void {
    this.registry.register(this);
  }

  supports(input: { challengeTypeSlug: string; runtimeKey?: string }): boolean {
    return (
      input.runtimeKey === LA_TAHRIQHA_MODE_KEY ||
      input.challengeTypeSlug === LA_TAHRIQHA_MODE_KEY
    );
  }

  async validateLaunch(context: MatchChallengeLaunchContext): Promise<void> {
    if (
      context.contentItemIds.length !== LA_TAHRIQHA_DISH_COUNT ||
      new Set(context.contentItemIds).size !== LA_TAHRIQHA_DISH_COUNT
    ) {
      throw new MatchDomainError(
        'LA_TAHRIQHA_REQUIRES_THREE_DISHES',
        'لا تحرقها needs exactly three distinct dishes',
      );
    }
    // Cards launches are checked by the start use-case, exactly as before.
    if (!this.typedPlayEnabled()) return;
    const pantry = await this.requirePantry(context);
    const pantryKeys = new Set(pantry.map((entry) => entry.key));
    const documents = await Promise.all(
      context.contentItemIds.map((id) => this.items.findById(id)),
    );
    for (const document of documents) {
      const payload = document?.mechanicPayload as
        Partial<LaTahriqhaPayload> | undefined;
      if (!document || laTahriqhaInputMode(payload) !== 'typed') {
        throw new MatchDomainError(
          'LA_TAHRIQHA_INPUT_MODE_MISMATCH',
          'With typed play on, every لا تحرقها dish must be a typed dish',
        );
      }
      // The full typed contract against this launch's pantry: a key the
      // library has lost, a staple, or an ingredient named in the dish title.
      const problems = validateLaTahriqhaPayload(payload, pantryKeys);
      if (problems.length) {
        throw new MatchDomainError(problems[0].code, problems[0].message);
      }
    }
  }

  async launch(
    context: MatchChallengeLaunchContext,
  ): Promise<{ runtimeId: string }> {
    await this.startLaTahriqha.execute({
      sessionId: context.sessionId,
      actorId: context.actorId,
      worldId: context.worldId,
      slotKey: context.slotKey,
      contentItemIds: context.contentItemIds,
      ...(this.typedPlayEnabled()
        ? { pantry: await this.requirePantry(context) }
        : {}),
    });
    const runtime = await this.runtimes.findBySessionId(context.sessionId);
    if (!runtime) {
      throw new MatchDomainError(
        'LA_TAHRIQHA_RUNTIME_NOT_CREATED',
        'The لا تحرقها runtime was not created',
      );
    }
    return { runtimeId: runtime.id };
  }

  /** Delegated to the mechanic, which alone knows what it has presented. */
  presentedContentItemIds(input: {
    runtime: GameplayRuntimeState;
    orderedContentItemIds: readonly string[];
  }): string[] {
    const runtimeState = input.runtime.runtimeState;
    if (!runtimeState || !LA_TAHRIQHA_GAMEPLAY_PLUGIN.presentedContentItemIds)
      return [];
    // Fair-start: selection is not exposure. Until gameplay is activated the
    // first dish has not been shown to anyone, so it is not spent — an abort
    // before activation returns all three. Keyed off the plugin's own opt-in.
    if (
      LA_TAHRIQHA_GAMEPLAY_PLUGIN.deadline?.source === 'runtime-state' &&
      LA_TAHRIQHA_GAMEPLAY_PLUGIN.deadline.requiresPresentationActivation &&
      !input.runtime.presentationActivatedAt
    ) {
      return [];
    }
    return LA_TAHRIQHA_GAMEPLAY_PLUGIN.presentedContentItemIds({
      runtimeState,
      roundState: input.runtime.activeRound?.modeState ?? {},
      orderedContentItemIds: input.orderedContentItemIds,
    });
  }

  detectTerminal(runtime: GameplayRuntimeState): boolean {
    return runtime.runtimeState?.phase === 'completed';
  }

  buildCompletionSummary(
    runtime: GameplayRuntimeState,
  ): MatchChallengeCompletionSummary {
    const dishes = this.parseDishes(runtime.runtimeState?.resultsJson);
    const outcome = this.parseOutcome(runtime.runtimeState?.resultJson);
    const totals =
      outcome?.totals ??
      dishes.reduce<Record<string, number>>((running, dish) => {
        for (const team of dish.teams) {
          running[team.teamId] = (running[team.teamId] ?? 0) + team.points;
        }
        return running;
      }, {});
    return {
      challengeKey: this.key,
      winnerTeamId: outcome?.winnerTeamId ?? null,
      mechanicSummary: totals,
      details: {
        dishesPlayed: dishes.length,
        dishes,
        mechanicTotals: totals,
        // The two things that make a لا تحرقها recap readable at a glance: how
        // often somebody reached for the fifth card and got it, and how often
        // one wrong card cost a whole dish.
        burns: dishes.reduce(
          (count, dish) =>
            count + dish.teams.filter((team) => team.burned).length,
          0,
        ),
        perfectDishes: dishes.reduce(
          (count, dish) =>
            count + dish.teams.filter((team) => team.perfect).length,
          0,
        ),
        tie: outcome?.tie ?? false,
        // The dish captain committed the cards: a dish that scored is their
        // right answer, and its points are «شيف العزايم».
        playerStats: tallyPlayerStats(
          dishes.flatMap((dish) =>
            dish.teams.map((team) => ({
              participantId: team.captainParticipantId,
              correct: !team.burned && team.points > 0,
              at: dish.resolvedAt,
            })),
          ),
        ),
        titleStat: sumByParticipant(
          dishes.flatMap((dish) =>
            dish.teams.map((team) => ({
              participantId: team.captainParticipantId,
              value: team.points,
            })),
          ),
        ),
      },
    };
  }

  private parseDishes(value: unknown): LaTahriqhaDishResult[] {
    if (typeof value !== 'string') return [];
    try {
      const parsed: unknown = JSON.parse(value);
      return Array.isArray(parsed) ? (parsed as LaTahriqhaDishResult[]) : [];
    } catch {
      return [];
    }
  }

  private parseOutcome(value: unknown): LaTahriqhaChallengeResult | undefined {
    if (typeof value !== 'string') return undefined;
    try {
      return JSON.parse(value) as LaTahriqhaChallengeResult;
    } catch {
      return undefined;
    }
  }
}
