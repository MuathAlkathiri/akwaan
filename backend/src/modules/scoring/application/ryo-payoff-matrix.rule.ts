import { Injectable } from '@nestjs/common';
import { ScoreEventDraft } from '../domain/score-event';
import { ryoReadMatchedOutcome } from '../domain/ryo-read';
import {
  SCORING_RULE_IDS,
  ScoringRuleCalculator,
} from '../domain/scoring-rule';

export type RyoDecision = 'STEAL' | 'TRUST';

export interface RyoPayoffInput {
  answeringTeamId: string;
  opposingTeamId: string;
  contentItemId: string;
  itemIndex: number;
  selectedAnswer: string | number | null;
  correctAnswer: string | number;
  /** `null` when nobody read before the window closed. */
  decision: RyoDecision | null;
  correct: boolean;
}

@Injectable()
export class RyoPayoffMatrixRule implements ScoringRuleCalculator<RyoPayoffInput> {
  readonly ruleId = SCORING_RULE_IDS.RYO_PAYOFF_MATRIX;

  calculate(input: RyoPayoffInput): ScoreEventDraft[] {
    // Two questions, each worth one point, and nothing is ever taken away:
    // was the answer right (the answering team's point), and was the read right
    // (the reading team's point). "إيه" is the `STEAL` read — the answer will be
    // right — and "لا" is the `TRUST` read — it will not.
    //
    // The earlier matrix charged a wrong read a point and paid a right answer
    // only when it had been doubted. Players could not follow it, so the owner
    // replaced it (2026-12-22). Results saved under it keep the points they were
    // saved with, minus ones included.
    //
    // A missing read is `null`, never a default side: it pays nothing. So an
    // item can legitimately mint no event at all.
    const metadata = {
      answeringTeamId: input.answeringTeamId,
      opposingTeamId: input.opposingTeamId,
      contentItemId: input.contentItemId,
      itemIndex: input.itemIndex,
      selectedAnswer: input.selectedAnswer,
      correctAnswer: input.correctAnswer,
      opponentDecision: input.decision,
    };
    const events: ScoreEventDraft[] = [];
    if (
      input.decision &&
      ryoReadMatchedOutcome(input.decision, input.correct)
    ) {
      events.push({
        teamId: input.opposingTeamId,
        delta: 1,
        reason:
          input.decision === 'STEAL'
            ? 'ryo.steal.correct'
            : 'ryo.trust.correct',
        metadata,
      });
    }
    if (input.correct) {
      events.push({
        teamId: input.answeringTeamId,
        delta: 1,
        reason: 'ryo.answer.correct',
        metadata,
      });
    }
    return events;
  }
}
