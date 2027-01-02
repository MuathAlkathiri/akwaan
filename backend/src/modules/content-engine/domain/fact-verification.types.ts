export const FACT_EVIDENCE_RETRIEVER = Symbol('FACT_EVIDENCE_RETRIEVER');

export const FACT_EVIDENCE_STATES = [
  'SUPPORTED',
  'CONTRADICTED',
  'UNSUPPORTED',
  'UNRESOLVED',
] as const;
export type FactEvidenceState = (typeof FACT_EVIDENCE_STATES)[number];

export interface RetrievedFactEvidence {
  sourceId: string;
  sourceName: string;
  url: string;
  excerpt: string;
  retrievedAt: string;
  /** Assigned by the retrieval adapter after inspecting the actual source. */
  relation: 'supports' | 'contradicts' | 'mentions';
  /** The day the page carries, where the search gave one. */
  publishedAt?: string;
  /** The reader calls it the word of whoever sets the fact, not a report. */
  official?: boolean;
  /** Said of the claim by the reader of this source: its value can change. */
  claimChanges?: boolean;
  /** Said of the claim by the reader: the question stands without it. */
  claimIsSide?: boolean;
}

/** What a claim is read for: whether the answer rests on it. */
export interface FactQuestion {
  prompt: string;
  answers: string[];
  /** Every option of a multiple-choice question, the right one included. */
  options?: string[];
  /**
   * «خمّن المخفي»: every claim is a clue the players are shown, so none is a
   * side detail, whatever the animal's name.
   */
  everyClaimShown?: boolean;
  /** «خمّن المخفي»: the typical adult weight the game shows, approximate. */
  typicalWeightKg?: number;
}

/**
 * Adapter boundary for the existing research/cache stack.
 * Implementations may use KnowledgeAcquisitionCoordinatorService/Wigolo, but
 * must return retrieved source text, never model-invented citations.
 */
export interface FactEvidenceRetriever {
  retrieve(input: {
    claim: string;
    attempt: number;
    maxResults: number;
    /** The value can change: ask for what holds now, not for this number. */
    current?: boolean;
  }): Promise<RetrievedFactEvidence[]>;
}

export interface ClaimVerificationResult {
  claim: string;
  state: FactEvidenceState;
  evidence: RetrievedFactEvidence[];
  attempts: number;
  reason: string;
  /** `false`: recorded, but the answer does not rest on it, so it blocks nothing. */
  critical?: boolean;
  /**
   * With RETRIEVAL_FAILED: what the search said, e.g. "Brave Search responded
   * 429". Without it a failed search and a missing key look the same.
   */
  failure?: string;
}

export interface FactVerificationResult {
  state: FactEvidenceState;
  claims: ClaimVerificationResult[];
  automaticAdvance: boolean;
}
