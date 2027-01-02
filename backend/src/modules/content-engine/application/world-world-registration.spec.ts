import { ConfigService } from '@nestjs/config';
import { existsSync, readFileSync } from 'fs';
import { join, resolve } from 'path';
import { allocateCreativeSlots } from '../domain/creative-slot-allocator';
import {
  familyModalityOf,
  resolveMediaRequirements,
  TRAVEL_CALL_IMAGE_SLOT,
} from '../domain/media-requirements';
import {
  readPlaceRecords,
  travelCallPlacesPath,
} from '../domain/travel-call-places';
import { TRAVEL_CALL_MAP_KEYS } from '../../world-content/domain/travel-call-maps';
import {
  AuthoringContextService,
  AuthoringContextUnavailableError,
} from './authoring-context.service';
import {
  CANONICAL_CHALLENGE_TYPE_ALIASES,
  CANONICAL_SCOPE_ALIASES,
  CANONICAL_WORLD_ALIASES,
} from './authoring-target-aliases';
import { ContentEngineOrchestratorService } from './content-engine-orchestrator.service';
import { EngineCreditCheckService } from './engine-credit-check.service';

/**
 * «عالم الدول» (owner, 2026-12-22): eight regional Scopes and its Signature
 * رسالة من المسافر. The family is open only where a places list exists, so
 * the studio never offers a batch the engine cannot draw.
 */
const ROOT = resolve(__dirname, '../../../../..');
const MANIFEST = resolve(ROOT, 'ai/.opencode/authoring-manifest.json');
const describeIf = existsSync(MANIFEST) ? describe : describe.skip;
const FAMILY = 'traveller-place';

describeIf('عالم الدول registration', () => {
  const manifest = JSON.parse(readFileSync(MANIFEST, 'utf8')) as {
    worlds: Record<string, { scopes: string[] }>;
    mechanics: Record<string, { boundWorld?: string; status?: string }>;
  };
  const scopes = manifest.worlds.world.scopes;
  const service = new AuthoringContextService({
    get: (key: string) => (key === 'ENGINE_AUTHORING_ROOT' ? ROOT : undefined),
  } as unknown as ConfigService);
  const familiesOf = (scopeKey: string) =>
    service.resolveCanonicalFamiliesForScope({ worldKey: 'world', scopeKey })
      .families;

  it('names the World, its eight Scopes and its Signature as the studio shows them', () => {
    expect(scopes).toHaveLength(8);
    expect([...scopes].sort()).toEqual([...TRAVEL_CALL_MAP_KEYS].sort());
    expect(CANONICAL_WORLD_ALIASES.world).toEqual(
      expect.arrayContaining(['world', 'عالم الدول']),
    );
    for (const scopeKey of scopes) {
      expect(CANONICAL_SCOPE_ALIASES[scopeKey]?.[0]).toBe(scopeKey);
      expect(CANONICAL_SCOPE_ALIASES[scopeKey]?.length).toBeGreaterThan(1);
    }
    expect(CANONICAL_CHALLENGE_TYPE_ALIASES['travel-call']).toEqual(
      expect.arrayContaining(['travel-call', 'رسالة من المسافر']),
    );
  });

  it('keeps رسالة من المسافر in its own World', () => {
    expect(manifest.mechanics['travel-call'].boundWorld).toBe('world');
    expect(() =>
      service.resolve(
        {
          mechanicKey: 'travel-call',
          worldKey: 'cars',
          scopeKey: 'german-cars',
        },
        { quiet: true },
      ),
    ).toThrow(AuthoringContextUnavailableError);
  });

  it('opens the family exactly where a places list exists', () => {
    const open = scopes.filter((scopeKey) =>
      familiesOf(scopeKey).some(
        (family) => family.familyKey === FAMILY && family.status !== 'paused',
      ),
    );
    const listed = scopes.filter((scopeKey) =>
      existsSync(join(ROOT, travelCallPlacesPath(scopeKey))),
    );
    expect(open.sort()).toEqual(listed.sort());
    expect(open.length).toBe(5);
    // What the studio offers of a Scope is what its list holds.
    for (const scopeKey of open)
      expect({
        scopeKey,
        capacity: familiesOf(scopeKey)
          .filter((family) => family.familyKey === FAMILY)
          .map((family) => family.capacity),
      }).toEqual({
        scopeKey,
        capacity: [
          readPlaceRecords(
            JSON.parse(
              readFileSync(join(ROOT, travelCallPlacesPath(scopeKey)), 'utf8'),
            ),
          ).length,
        ],
      });
  });

  it('gives every slot of a batch the one family and one required photo', () => {
    const catalog = service.resolveCanonicalFamiliesForScope({
      worldKey: 'world',
      scopeKey: 'east-asia',
    });
    const { slots } = allocateCreativeSlots({
      worldKey: 'world',
      scopeKey: 'east-asia',
      mechanicKey: 'travel-call',
      count: 3,
      difficultyQuotas: { medium: 3 },
      catalog,
      seed: 'world-places',
    });
    expect(slots.map((slot) => slot.familyKey)).toEqual([
      FAMILY,
      FAMILY,
      FAMILY,
    ]);
    expect(
      resolveMediaRequirements({
        mechanicKey: 'travel-call',
        scopeKey: 'east-asia',
        familyModality: familyModalityOf({ assignedSlot: slots[0] }),
      }).map(({ slotKey, required }) => ({ slotKey, required })),
    ).toEqual([{ slotKey: TRAVEL_CALL_IMAGE_SLOT, required: true }]);
  });

  it('gives each of the five Scopes its families', () => {
    const fits: Record<string, string> = {
      [FAMILY]: 'travel-call',
      'country-capital': 'read-your-opponent',
      'country-borders': 'read-your-opponent',
      'country-phrase': 'read-your-opponent',
      'landmark-place': 'read-your-opponent',
      // The owner's new families (2026-12-26).
      'word-meaning': 'read-your-opponent',
      'own-name': 'read-your-opponent',
      ride: 'read-your-opponent',
      'what-year': 'closest',
      'country-numbers': 'closest',
      'country-line': 'closest',
      'country-colour-recall': 'closest',
      'country-currency': 'bomb',
      'country-flag': 'bomb',
      // Paused until its clips are chosen.
      'accent-mimic': 'closest',
    };
    const board = ['travel-call', 'read-your-opponent', 'closest', 'bomb'];
    const five = scopes.filter((scopeKey) =>
      existsSync(join(ROOT, travelCallPlacesPath(scopeKey))),
    );
    expect(five).toHaveLength(5);
    for (const scopeKey of five) {
      const families = familiesOf(scopeKey);
      expect(families.map((family) => family.familyKey).sort()).toEqual(
        Object.keys(fits)
          .filter(
            (key) =>
              key !== 'own-name' ||
              !['arab-countries', 'north-america'].includes(scopeKey),
          )
          .sort(),
      );
      // Each belongs to one challenge of the World's four, and is closed to
      // the rest.
      for (const family of families) {
        expect(family.status).toBe(
          family.familyKey === 'accent-mimic' ? 'paused' : 'active',
        );
        expect({ scopeKey, ...family.mechanicFit }).toEqual({
          scopeKey,
          ...Object.fromEntries(
            board.map((slug) => [
              slug,
              slug === fits[family.familyKey] ? 'EXCELLENT' : 'DO_NOT_FORCE',
            ]),
          ),
        });
      }
    }
  });

  it('keeps the other three Scopes on رسالة من المسافر only', () => {
    // They have no list of any kind yet, so nothing is open in them: neither
    // the travel family, which waits for its places, nor a question family.
    for (const scopeKey of ['eastern-europe', 'africa', 'south-america']) {
      expect(scopes).toContain(scopeKey);
      expect(familiesOf(scopeKey)).toEqual([]);
      expect(existsSync(join(ROOT, 'content-sources/world', scopeKey))).toBe(
        false,
      );
    }
  });

  it('ships the places with the server image', () => {
    expect(
      readFileSync(join(__dirname, '../../../../Dockerfile'), 'utf8'),
    ).toContain('/app/content-sources/world ./content-sources/world');
  });
});

describe('a travel-call batch through the later stages', () => {
  const orchestrator = (over: { facts: unknown; places: unknown }) => {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars -- typed for mock.calls
    const updateOne = jest.fn((..._args: unknown[]) => ({
      exec: async () => ({ matchedCount: 1 }),
    }));
    const service = new ContentEngineOrchestratorService(
      { updateOne } as never,
      {
        holdsLease: async () => true,
        isCancellationRequested: async () => false,
      } as never,
      { reservationIds: async () => [] } as never,
      {} as never,
      {} as never,
      {} as never,
      over.facts as never,
      {} as never,
      {} as never,
      undefined,
      { get: () => undefined } as never,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      over.places as never,
    );
    return { service: service as unknown as Record<string, any>, updateOne };
  };
  const row = {
    _id: 'c1',
    candidateId: 'cand-1',
    status: 'screened_pass',
    factualClaims: ['clue'],
    draft: {
      answerPayload: { mode: 'travel_call' },
      mechanicPayload: { variant: 'travel-call' },
    },
    authoring: { travelCallPlace: { placeKey: 'mount-fuji' } },
  };

  it('settles facts against the article and never searches the web', async () => {
    const verify = jest.fn();
    const result = { state: 'SUPPORTED', claims: [], automaticAdvance: true };
    const { service, updateOne } = orchestrator({
      facts: { verify },
      places: { verify: () => result },
    });
    await service.verifyFacts(
      { jobId: 'job-1', worldKey: 'world', leaseEpoch: 1 },
      {},
      [row],
    );
    expect(verify).not.toHaveBeenCalled();
    expect(updateOne.mock.calls[0][1]).toMatchObject({
      $set: { factVerification: result },
    });
  });

  it('pays for no judgement of it: there is no question to read', () => {
    const { service } = orchestrator({ facts: {}, places: {} });
    expect(service.mayJudge(row)).toBe(false);
  });

  it('needs no search credit', async () => {
    const fetchImpl = jest.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ balance: 0 }),
    }));
    const env: Record<string, string> = {
      CONTENT_ENGINE_ENABLED: 'true',
      ENGINE_MEDIA_ENRICHMENT_ENABLED: 'true',
      ENGINE_EVIDENCE_RETRIEVAL_ENABLED: 'true',
      ENGINE_EVIDENCE_RETRIEVAL_PROVIDER: 'serper',
      ENGINE_MEDIA_DISCOVERY_SERPER_API_KEY: 'serper-travel',
    };
    const credits = new EngineCreditCheckService(
      { get: (key: string) => env[key] } as never,
      fetchImpl as never,
    );
    expect(
      await credits.spentSearchService({
        mechanicKey: 'travel-call',
        scopeKey: 'east-asia',
        slots: [{ familyKey: FAMILY, familyModality: 'image' }] as never,
      }),
    ).toBeNull();
  });
});
