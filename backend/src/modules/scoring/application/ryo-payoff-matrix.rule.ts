import { Injectable } from '@nestjs/common';
import { ScoreEventDraft } from '../domain/score-event';
import { ryoPointSide } from '../domain/ryo-read';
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
  /** Whether an answer counted at all; `correct` is false when none did. */
  answerSubmitted: boolean;
  correct: boolean;
}

@Injectable()
export class RyoPayoffMatrixRule implements ScoringRuleCalculator<RyoPayoffInput> {
  readonly ruleId = SCORING_RULE_IDS.RYO_PAYOFF_MATRIX;

  calculate(input: RyoPayoffInput): ScoreEventDraft[] {
    // One point a question: the reader's when the read was right, the
    // answerer's when it was not (`ryoPointSide`). Nothing is ever taken away,
    // and a question nobody touched mints no event at all.
    //
    // Results saved under an earlier rule keep the points they were saved with:
    // both teams at once, or none, from 2026-12-22, and a point taken away
    // before that.
    const metadata = {
      answeringTeamId: input.answeringTeamId,
      opposingTeamId: input.opposingTeamId,
      contentItemId: input.contentItemId,
      itemIndex: input.itemIndex,
      selectedAnswer: input.selectedAnswer,
      correctAnswer: input.correctAnswer,
      opponentDecision: input.decision,
    };
    const side = ryoPointSide(input);
    if (!side) return [];
    return [
      {
        teamId:
          side === 'reader' ? input.opposingTeamId : input.answeringTeamId,
        delta: 1,
        reason: side === 'reader' ? readerReason(input) : answererReason(input),
        metadata,
      },
    ];
  }
}

const readerReason = (input: RyoPayoffInput): string => {
  if (!input.answerSubmitted) return 'ryo.read.unanswered';
  return input.decision === 'STEAL' ? 'ryo.steal.correct' : 'ryo.trust.correct';
};

/** Only a right answer is ever called one: a wrong one can take the point too. */
const answererReason = (input: RyoPayoffInput): string => {
  if (input.correct) return 'ryo.answer.correct';
  return input.decision ? 'ryo.answer.misread' : 'ryo.answer.unread';
};
