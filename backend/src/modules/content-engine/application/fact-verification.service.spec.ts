import { FactEvidenceRetriever } from '../domain/fact-verification.types';
import { FactVerificationService } from './fact-verification.service';

describe('FactVerificationService', () => {
  const config = {
    get: (key: string) =>
      ({
        ENGINE_VERIFICATION_MAX_ATTEMPTS: '2',
        ENGINE_VERIFICATION_MAX_RESULTS: '5',
        ENGINE_VERIFICATION_MAX_CLAIMS: '8',
      })[key],
  } as never;
  const evidence = (
    relation: 'supports' | 'contradicts' | 'mentions',
    overrides: Record<string, unknown> = {},
  ) => ({
    sourceId: 'official:1',
    sourceName: 'Official source',
    url: 'https://example.test/source',
    excerpt: 'The retrieved source text.',
    retrievedAt: '2026-10-15T00:00:00.000Z',
    relation,
    ...overrides,
  });
  const service = (retrieve: FactEvidenceRetriever['retrieve']) =>
    new FactVerificationService(config, { retrieve });

  it.each([
    ['supports', 'SUPPORTED'],
    ['contradicts', 'CONTRADICTED'],
    ['mentions', 'UNSUPPORTED'],
  ] as const)('maps retrieved %s evidence to %s', async (relation, state) => {
    const result = await service(async () => [evidence(relation)]).verify([
      'answer-critical claim',
    ]);
    expect(result.state).toBe(state);
    expect(result.claims[0].evidence[0].url).toBe(
      'https://example.test/source',
    );
  });

  it('returns UNRESOLVED after bounded retrieval failures', async () => {
    const retrieve = jest.fn(async () => {
      throw new Error('network unavailable');
    });
    const result = await service(retrieve).verify(['claim']);
    expect(result.state).toBe('UNRESOLVED');
    expect(result.claims[0].attempts).toBe(2);
    expect(retrieve).toHaveBeenCalledTimes(2);
    // What the search said is kept, so a rate limit is told from a missing key.
    expect(result.claims[0]).toMatchObject({
      reason: 'RETRIEVAL_FAILED',
      failure: 'network unavailable',
    });
  });

  it('rejects fabricated or malformed citations instead of trusting them', async () => {
    const result = await service(async () => [
      evidence('supports', { sourceId: '', url: 'not-a-retrieved-url' }),
    ]).verify(['claim with https://invented.example citation']);
    expect(result.state).toBe('UNSUPPORTED');
    expect(result.claims[0].evidence).toEqual([]);
  });

  it('fails closed when no retrieval adapter is bound', async () => {
    const result = await new FactVerificationService(config).verify(['claim']);
    expect(result.state).toBe('UNRESOLVED');
    expect(result.automaticAdvance).toBe(false);
  });

  // Staging job 6b12f977a5c86bd1e5052ac3: three wrong claims about which game
  // and which kind went to review, because nothing read what was retrieved.
  describe('with an assessor reading the sources', () => {
    const assessorWith = (
      relate: (url: string) => 'supports' | 'contradicts' | 'mentions',
    ) => ({
      isAvailable: () => true,
      assess: jest.fn(async (input: { evidence: Array<{ url: string }> }) =>
        input.evidence.map((row) => ({ ...row, relation: relate(row.url) })),
      ),
    });
    const CLAIM =
      'Stealth Chopper is a killstreak helicopter in Call of Duty: Modern Warfare 2.';

    it('contradicts a claim the second search disproves, after a first search that only mentions it', async () => {
      const retrieve = jest.fn(async ({ attempt }: { attempt: number }) =>
        attempt === 1
          ? [
              evidence('mentions', {
                url: 'https://example.test/mw2-killstreaks',
              }),
            ]
          : [
              // Seen already: not read again.
              evidence('mentions', {
                url: 'https://example.test/mw2-killstreaks',
              }),
              evidence('mentions', {
                url: 'https://wiki.test/Stealth_Chopper',
              }),
            ],
      );
      const assessor = assessorWith((url) =>
        url.includes('wiki.test') ? 'contradicts' : 'mentions',
      );
      const result = await new FactVerificationService(
        config,
        { retrieve },
        assessor as never,
      ).verify([CLAIM], { jobId: 'job-1', candidateId: 'cand-1' });
      expect(result.state).toBe('CONTRADICTED');
      expect(result.claims[0].attempts).toBe(2);
      expect(result.claims[0].evidence.map((row) => row.url)).toEqual([
        'https://example.test/mw2-killstreaks',
        'https://wiki.test/Stealth_Chopper',
      ]);
      expect(assessor.assess).toHaveBeenNthCalledWith(
        2,
        expect.objectContaining({
          jobId: 'job-1',
          reservationKey: 'cand-1:0:2',
          claim: CLAIM,
          evidence: [
            expect.objectContaining({
              url: 'https://wiki.test/Stealth_Chopper',
            }),
          ],
        }),
      );
    });

    it('holds a claim the sources disagree on for a person, never SUPPORTED', async () => {
      const assessor = assessorWith((url) =>
        url.includes('cold-war') ? 'contradicts' : 'supports',
      );
      const result = await new FactVerificationService(
        config,
        {
          retrieve: async () => [
            evidence('mentions', { url: 'https://wiki.test/Stoner_63' }),
            evidence('mentions', { url: 'https://guide.test/cold-war/stoner' }),
          ],
        },
        assessor as never,
      ).verify(
        ['The Stoner 63 is a light machine gun in Call of Duty: Black Ops.'],
        {
          jobId: 'job-1',
          candidateId: 'cand-2',
        },
      );
      expect(result.state).toBe('UNRESOLVED');
      expect(result.claims[0].reason).toBe('RETRIEVED_EVIDENCE_CONFLICTS');
      expect(result.automaticAdvance).toBe(false);
    });

    it('does not pay to read without a candidate to charge it to', async () => {
      const assessor = assessorWith(() => 'supports');
      const result = await new FactVerificationService(
        config,
        { retrieve: async () => [evidence('mentions')] },
        assessor as never,
      ).verify([CLAIM]);
      expect(assessor.assess).not.toHaveBeenCalled();
      expect(result.state).toBe('UNSUPPORTED');
    });
  });

  it('does not treat an omitted answer-critical claim as verified', async () => {
    const result = await service(async () => [evidence('supports')]).verify([]);
    expect(result.state).toBe('UNRESOLVED');
    expect(result.automaticAdvance).toBe(false);
  });
});
