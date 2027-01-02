import { Inject, Injectable, Logger, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  FACT_EVIDENCE_RETRIEVER,
  ClaimVerificationResult,
  FactEvidenceRetriever,
  FactEvidenceState,
  FactQuestion,
  FactVerificationResult,
  RetrievedFactEvidence,
} from '../domain/fact-verification.types';
import {
  asksWhichNever,
  isCurrentSource,
  isSocialSource,
  questionStatesNumberOf,
  writerDoubts,
} from '../domain/fact-question';
import { StepClock } from '../domain/step-clock';
import { FactEvidenceAssessorService } from './fact-evidence-assessor.service';

/** Which candidate a verification is for: names its paid reads. */
export interface FactVerificationContext {
  jobId: string;
  candidateId: string;
  /** What is asked and answered, so a side detail blocks nothing. */
  question?: FactQuestion;
  /** Claims a run that stopped had already checked: not paid for again. */
  checked?: readonly ClaimVerificationResult[];
  /** Told each claim's result as it is known. What it throws ends the check. */
  onChecked?: (results: ClaimVerificationResult[]) => Promise<void>;
  /** Paid reads an earlier run started, whose outcome was never stored. */
  startedReads?: ReadonlySet<string>;
}

/** Factual verification is retrieval-backed and independent from quality. */
@Injectable()
export class FactVerificationService {
  private readonly logger = new Logger(FactVerificationService.name);

  constructor(
    private readonly config: ConfigService,
    @Optional()
    @Inject(FACT_EVIDENCE_RETRIEVER)
    private readonly retriever?: FactEvidenceRetriever,
    @Optional()
    private readonly assessor?: FactEvidenceAssessorService,
  ) {}

  /**
   * With a context and an assessor, every retrieved source is read against
   * the claim before it counts; without them sources stay `mentions`, and a
   * claim can be UNSUPPORTED at best, as before.
   */
  async verify(
    claims: string[],
    context?: FactVerificationContext,
  ): Promise<FactVerificationResult> {
    const normalized = [...new Set(claims.map((claim) => claim.trim()))].filter(
      Boolean,
    );
    if (!normalized.length) {
      return { state: 'UNRESOLVED', claims: [], automaticAdvance: false };
    }
    const results: ClaimVerificationResult[] = [];
    const clock = new StepClock();
    for (const [index, claim] of normalized
      .slice(0, this.maxClaims())
      .entries()) {
      const known = context?.checked?.find((result) => result.claim === claim);
      results.push(
        known ?? (await this.verifyClaim(claim, context, index, clock)),
      );
      if (!known) await context?.onChecked?.([...results]);
    }
    if (context && clock.used)
      this.logger.log({
        event: 'engine_fact_timing',
        jobId: context.jobId,
        candidateId: context.candidateId,
        claims: results.length,
        ...clock.summary(),
      });
    if (normalized.length > this.maxClaims()) {
      results.push({
        claim: `[${normalized.length - this.maxClaims()} additional claims]`,
        state: 'UNRESOLVED',
        evidence: [],
        attempts: 0,
        reason: 'CLAIM_LIMIT_REACHED',
      });
    }
    // «Which one did they never make?» is right only if every other option is
    // real, and each needs its own claim: three real options and the «never».
    const question = context?.question;
    if (
      question?.options?.length &&
      asksWhichNever(question.prompt) &&
      normalized.length < question.options.length
    ) {
      results.push({
        claim: `[${question.options.length - normalized.length} options without a claim]`,
        state: 'UNRESOLVED',
        evidence: [],
        attempts: 0,
        reason: 'OPTIONS_WITHOUT_CLAIMS',
      });
    }
    const state = this.aggregate(
      results
        .filter((result) => result.critical !== false)
        .map((result) => result.state),
    );
    return {
      state,
      claims: results,
      automaticAdvance: state === 'SUPPORTED',
    };
  }

  private async verifyClaim(
    claim: string,
    context: FactVerificationContext | undefined,
    claimIndex: number,
    clock: StepClock,
  ): Promise<ClaimVerificationResult> {
    const result = await this.searchClaim(claim, context, claimIndex, clock);
    return context?.question && this.isSide(result, context.question)
      ? { ...result, critical: false }
      : result;
  }

  /**
   * A detail the question does not rest on: the year MSN Messenger closed,
   * under a picture that asks its name (kashkool trial 2026-12-29). Every
   * read must say so, and a number the question itself states never is one:
   * the glove sold in 2009, in a prompt that says 2010.
   */
  private isSide(
    result: ClaimVerificationResult,
    question: FactQuestion,
  ): boolean {
    return (
      !question.everyClaimShown &&
      result.evidence.length > 0 &&
      result.evidence.every((row) => row.claimIsSide === true) &&
      !questionStatesNumberOf(result.claim, question) &&
      !asksWhichNever(question.prompt)
    );
  }

  private async searchClaim(
    claim: string,
    context: FactVerificationContext | undefined,
    claimIndex: number,
    clock: StepClock,
  ): Promise<ClaimVerificationResult> {
    const { retriever, assessor } = this;
    if (!retriever) {
      return {
        claim,
        state: 'UNRESOLVED',
        evidence: [],
        attempts: 0,
        reason: 'EVIDENCE_RETRIEVER_UNAVAILABLE',
      };
    }
    // Nothing is paid to look up what its own writer was not sure of.
    if (writerDoubts(claim)) {
      return {
        claim,
        state: 'UNRESOLVED',
        evidence: [],
        attempts: 0,
        reason: 'WRITER_DOUBTS_CLAIM',
      };
    }
    const evidence: RetrievedFactEvidence[] = [];
    let attempts = 0;
    let retrievalFailed = false;
    let failure: string | undefined;
    // A post is kept for the owner to read, and decides nothing either way.
    const decisive = () =>
      evidence.filter(
        (row) => row.relation !== 'mentions' && !isSocialSource(row),
      );
    // WhatsApp's «30 seconds» was SUPPORTED by old pages while its help page
    // says 90: a value that can change needs a source that speaks for today.
    const changes = () => evidence.some((row) => row.claimChanges);
    const settled = () =>
      decisive().some((row) => !changes() || isCurrentSource(row));
    for (let attempt = 1; attempt <= this.maxAttempts(); attempt += 1) {
      attempts = attempt;
      try {
        const rows = await clock.time('search', () =>
          retriever.retrieve({
            claim,
            attempt,
            maxResults: this.maxResults(),
            ...(changes() ? { current: true } : {}),
          }),
        );
        // Each attempt may add up to maxResults sources it has not seen: a
        // second search in other words is only worth making if what it finds
        // can count (a first search of "X in <wrong game>" fills the cap with
        // pages about the wrong game).
        const seen = new Set(evidence.map((row) => row.url));
        const fresh = rows
          .filter((row) => this.isRetrievedEvidence(row) && !seen.has(row.url))
          .slice(0, this.maxResults());
        evidence.push(
          ...(context && assessor?.isAvailable() && fresh.length
            ? await clock.time('read', () =>
                assessor.assess({
                  jobId: context.jobId,
                  reservationKey: `${context.candidateId}:${claimIndex}:${attempt}`,
                  claim,
                  evidence: fresh,
                  ...(context.question ? { question: context.question } : {}),
                  ...(context.startedReads
                    ? { startedReads: context.startedReads }
                    : {}),
                }),
              )
            : fresh),
        );
        if (settled()) break;
      } catch (error) {
        // Recorded, not swallowed: on 2026-12-05 forty Call of Duty claims
        // failed here with nothing in the logs to say why.
        retrievalFailed = true;
        failure = (error instanceof Error ? error.message : String(error))
          .replace(/\s+/g, ' ')
          .slice(0, 200);
        this.logger.warn({
          event: 'engine_fact_retrieval_failed',
          jobId: context?.jobId,
          candidateId: context?.candidateId,
          attempt,
          failure,
        });
      }
    }
    const contradicts = decisive().filter(
      (row) => row.relation === 'contradicts',
    );
    const supporting = decisive().some((row) => row.relation === 'supports');
    // Sources that disagree are a question for a person, not a verdict: a
    // Black Ops Cold War weapon page "contradicted" that the Stoner 63 is in
    // Black Ops while the Call of Duty Wiki said it is.
    if (contradicts.length && supporting) {
      return {
        claim,
        state: 'UNRESOLVED',
        evidence,
        attempts,
        reason: 'RETRIEVED_EVIDENCE_CONFLICTS',
      };
    }
    if (decisive().length && !settled()) {
      return {
        claim,
        state: 'UNRESOLVED',
        evidence,
        attempts,
        reason: 'CHANGING_VALUE_WITHOUT_CURRENT_SOURCE',
      };
    }
    if (contradicts.length) {
      return {
        claim,
        state: 'CONTRADICTED',
        evidence,
        attempts,
        reason: 'RETRIEVED_EVIDENCE_CONTRADICTS_CLAIM',
      };
    }
    if (supporting) {
      return {
        claim,
        state: 'SUPPORTED',
        evidence,
        attempts,
        reason: 'RETRIEVED_EVIDENCE_SUPPORTS_CLAIM',
      };
    }
    if (evidence.some((row) => row.relation !== 'mentions')) {
      return {
        claim,
        state: 'UNRESOLVED',
        evidence,
        attempts,
        reason: 'ONLY_SOCIAL_SOURCES',
      };
    }
    if (retrievalFailed && !evidence.length) {
      return {
        claim,
        state: 'UNRESOLVED',
        evidence: [],
        attempts,
        reason: 'RETRIEVAL_FAILED',
        ...(failure ? { failure } : {}),
      };
    }
    return {
      claim,
      state: 'UNSUPPORTED',
      evidence,
      attempts,
      reason: evidence.length
        ? 'EVIDENCE_ONLY_MENTIONS_CLAIM'
        : 'NO_RETRIEVED_EVIDENCE',
    };
  }

  private isRetrievedEvidence(value: RetrievedFactEvidence): boolean {
    if (
      !value?.sourceId?.trim() ||
      !value.sourceName?.trim() ||
      !value.excerpt?.trim() ||
      !value.retrievedAt?.trim()
    ) {
      return false;
    }
    try {
      const url = new URL(value.url);
      return url.protocol === 'https:' || url.protocol === 'http:';
    } catch {
      return false;
    }
  }

  private aggregate(states: FactEvidenceState[]): FactEvidenceState {
    // Side details alone prove nothing about the answer.
    if (!states.length) return 'UNRESOLVED';
    if (states.includes('CONTRADICTED')) return 'CONTRADICTED';
    if (states.includes('UNRESOLVED')) return 'UNRESOLVED';
    if (states.includes('UNSUPPORTED')) return 'UNSUPPORTED';
    return 'SUPPORTED';
  }

  private maxAttempts(): number {
    return this.integer('ENGINE_VERIFICATION_MAX_ATTEMPTS', 2, 1, 4);
  }

  private maxResults(): number {
    return this.integer('ENGINE_VERIFICATION_MAX_RESULTS', 5, 1, 10);
  }

  private maxClaims(): number {
    return this.integer('ENGINE_VERIFICATION_MAX_CLAIMS', 8, 1, 20);
  }

  private integer(key: string, fallback: number, min: number, max: number) {
    const parsed = Number(this.config.get<string>(key));
    return Number.isInteger(parsed)
      ? Math.max(min, Math.min(max, parsed))
      : fallback;
  }
}
