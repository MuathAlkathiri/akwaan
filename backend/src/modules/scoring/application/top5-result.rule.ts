import { Injectable } from '@nestjs/common';
import { ScoreEventDraft } from '../domain/score-event';
import {
  SCORING_RULE_IDS,
  ScoringRuleCalculator,
} from '../domain/scoring-rule';

export interface Top5ScoreInput {
  teamIds: [string, string];
  /** The challenge's own verdict; `null` when nobody finished it. */
  winnerTeamId: string | null;
  contentItemId: string;
  startingTeamId: string;
}

/**
 * Top 5 pays the Match exactly one point.
 *
 * The challenge decides who won — by its points, or by the last topic when they
 * are level — so the rule takes the verdict rather than a second opinion on it.
 */
@Injectable()
export class Top5ResultRule implements ScoringRuleCalculator<Top5ScoreInput> {
  readonly ruleId = SCORING_RULE_IDS.TOP5_RESULT;

  calculate(input: Top5ScoreInput): ScoreEventDraft[] {
    const { teamIds, winnerTeamId, contentItemId, startingTeamId } = input;
    if (!winnerTeamId || !teamIds.includes(winnerTeamId)) return [];
    return [
      {
        teamId: winnerTeamId,
        delta: 1,
        reason: 'top-5.win',
        metadata: { startingTeamId, contentItemId },
      },
    ];
  }
}
