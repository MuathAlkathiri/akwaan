/** A paid service whose balance a batch can run out of. */
export type CreditServiceName = 'serper' | 'brave' | 'openrouter';

/**
 * What a job says about a balance: `spent` when the service refused work for
 * lack of credit, `low` when it was under what the batch may need and the
 * batch ran anyway.
 */
export interface CreditNotice {
  service: CreditServiceName;
  state: 'spent' | 'low';
}
