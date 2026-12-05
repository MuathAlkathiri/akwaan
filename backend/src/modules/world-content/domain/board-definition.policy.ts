import { Injectable, Optional } from '@nestjs/common';
import { ChallengeLaunchabilityRegistry } from './challenge-launchability.registry';
import { ChallengeTypePolicy } from './challenge-type.policy';
import {
  ChallengeAnswerMode,
  ChallengeFamily,
  ChallengeItemStructure,
  WORLD_BOARD_SLOT_COUNT,
  WORLD_BOARD_SLOT_KEYS,
  WorldChallengeSlotKey,
  isRetiredMechanic,
} from './world-content.constants';
import { issue } from './world-content.errors';
import {
  ChallengeTypeView,
  WorldChallengeConfigurationView,
  WorldContentIssue,
  WorldView,
} from './world-content.types';

export interface BoardSlot {
  slotKey: WorldChallengeSlotKey;
  configurationId: string;
  challengeTypeId: string;
  challengeTypeSlug: string;
  family: ChallengeFamily;
  displayName: string;
  description?: string;
  itemStructure: ChallengeItemStructure;
  answerMode: ChallengeAnswerMode;
  scoringRuleId: string;
  sortOrder: number;
}

export interface BoardDefinition {
  worldId: string;
  slots: BoardSlot[];
  blockers: WorldContentIssue[];
  warnings: WorldContentIssue[];
}

export interface BoardDefinitionInput {
  world: WorldView;
  configurations: WorldChallengeConfigurationView[];
  challengeTypes: Map<string, ChallengeTypeView>;
}

/** The single policy for four generic positions and four distinct mechanics. */
@Injectable()
export class BoardDefinitionPolicy {
  constructor(
    private readonly challengeTypes: ChallengeTypePolicy,
    /**
     * Optional so a policy unit test can assert content rules without standing
     * up a runtime; the composed application always provides it.
     */
    @Optional()
    private readonly launchability?: ChallengeLaunchabilityRegistry,
  ) {}

  build(input: BoardDefinitionInput): BoardDefinition {
    const blockers: WorldContentIssue[] = [];
    const warnings: WorldContentIssue[] = [];
    const enabled = input.configurations
      .filter((configuration) => configuration.isEnabled)
      .sort((left, right) => left.sortOrder - right.sortOrder);

    const slots: BoardSlot[] = [];
    for (const configuration of enabled) {
      const challengeType = input.challengeTypes.get(
        configuration.challengeTypeId,
      );
      if (!challengeType) {
        blockers.push(
          issue(
            'CONFIGURED_CHALLENGE_TYPE_MISSING',
            'Every board slot must contain one mechanic.',
            {
              configurationId: configuration.id,
              challengeTypeId: configuration.challengeTypeId,
              slotKey: configuration.slotKey,
            },
          ),
        );
        continue;
      }
      // A retired mechanic keeps its launcher for runtimes already under way,
      // but a board holding one is not ready: no new Match may open it. Always
      // applied — it needs no runtime to answer — and reported instead of the
      // launcher blocker, so the author reads one honest reason.
      if (isRetiredMechanic(challengeType.slug)) {
        blockers.push(
          issue(
            'CHALLENGE_MECHANIC_RETIRED',
            'This board position holds a mechanic that has been switched off.',
            {
              configurationId: configuration.id,
              challengeTypeId: challengeType.id,
              challengeTypeSlug: challengeType.slug,
              slotKey: configuration.slotKey,
            },
          ),
        );
      } else if (
        // An enabled slot whose mechanic no runtime can launch is not a ready
        // board, however complete its content is. Content readiness stays a
        // separate judgement below: this one only answers "can a Match open it".
        this.launchability &&
        !this.launchability.supports(challengeType.slug)
      ) {
        blockers.push(
          issue(
            'CHALLENGE_LAUNCHER_NOT_IMPLEMENTED',
            'This board position holds a mechanic the game cannot run yet.',
            {
              configurationId: configuration.id,
              challengeTypeId: challengeType.id,
              challengeTypeSlug: challengeType.slug,
              slotKey: configuration.slotKey,
            },
          ),
        );
      }
      blockers.push(
        ...this.challengeTypes
          .assertUsableInBoard(challengeType)
          .map((problem) => this.withConfiguration(problem, configuration.id)),
        ...this.challengeTypes
          .validate(challengeType)
          .map((problem) => this.withConfiguration(problem, configuration.id)),
      );
      warnings.push(
        ...this.challengeTypes
          .warnings(challengeType)
          .map((problem) => this.withConfiguration(problem, configuration.id)),
      );
      slots.push({
        slotKey: configuration.slotKey,
        configurationId: configuration.id,
        challengeTypeId: challengeType.id,
        challengeTypeSlug: challengeType.slug,
        family: challengeType.family,
        displayName: configuration.displayName ?? challengeType.name,
        ...(configuration.description
          ? { description: configuration.description }
          : {}),
        itemStructure: challengeType.itemStructure,
        answerMode: challengeType.answerMode,
        scoringRuleId: challengeType.scoringRuleId,
        sortOrder: configuration.sortOrder,
      });
    }

    blockers.push(...this.validateComposition(enabled));
    return { worldId: input.world.id, slots, blockers, warnings };
  }

  isBoardReady(definition: BoardDefinition): boolean {
    return definition.blockers.length === 0;
  }

  hasRelationalChallenge(definition: BoardDefinition): boolean {
    return definition.slots.some(
      (slot) => slot.family === ChallengeFamily.RELATIONAL,
    );
  }

  private validateComposition(
    enabled: WorldChallengeConfigurationView[],
  ): WorldContentIssue[] {
    const issues: WorldContentIssue[] = [];
    if (enabled.length !== WORLD_BOARD_SLOT_COUNT) {
      issues.push(
        issue(
          'BOARD_SLOT_COUNT_MISMATCH',
          `World must contain exactly ${WORLD_BOARD_SLOT_COUNT} enabled mechanics.`,
          { expected: WORLD_BOARD_SLOT_COUNT, actual: enabled.length },
        ),
      );
    }

    const slotCounts = new Map<WorldChallengeSlotKey, number>();
    const challengeTypeCounts = new Map<string, number>();
    for (const configuration of enabled) {
      if (!WORLD_BOARD_SLOT_KEYS.includes(configuration.slotKey)) {
        issues.push(
          issue(
            'INVALID_BOARD_SLOT_KEY',
            'Every board slot must contain one mechanic.',
            {
              configurationId: configuration.id,
              slotKey: configuration.slotKey,
            },
          ),
        );
      } else {
        slotCounts.set(
          configuration.slotKey,
          (slotCounts.get(configuration.slotKey) ?? 0) + 1,
        );
      }
      challengeTypeCounts.set(
        configuration.challengeTypeId,
        (challengeTypeCounts.get(configuration.challengeTypeId) ?? 0) + 1,
      );
    }

    for (const slotKey of WORLD_BOARD_SLOT_KEYS) {
      const count = slotCounts.get(slotKey) ?? 0;
      if (count === 0) {
        issues.push(
          issue(
            'BOARD_SLOT_EMPTY',
            'Every board slot must contain one mechanic.',
            { slotKey },
          ),
        );
      } else if (count > 1) {
        issues.push(
          issue(
            'DUPLICATE_BOARD_SLOT',
            'Every board position may be used only once.',
            { slotKey, actual: count },
          ),
        );
      }
    }

    for (const [challengeTypeId, count] of challengeTypeCounts) {
      if (count > 1) {
        issues.push(
          issue(
            'DUPLICATE_BOARD_CHALLENGE_TYPE',
            'Duplicate mechanics are not allowed in the same World.',
            { challengeTypeId, actual: count },
          ),
        );
      }
    }
    return issues;
  }

  private withConfiguration(
    problem: WorldContentIssue,
    configurationId: string,
  ): WorldContentIssue {
    return {
      ...problem,
      details: { ...(problem.details ?? {}), configurationId },
    };
  }
}
