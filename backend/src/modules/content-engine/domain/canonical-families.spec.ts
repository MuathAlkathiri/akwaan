import {
  parseFamilyBlock,
  resolveCanonicalFamilies,
  validateFamilyCatalogParity,
  assertFamilyCatalogParity,
  extractFamilyTables,
  FamilyResolutionError,
  MechanicFitRating,
  isFamilyPausedFor,
} from './canonical-families';
import { AuthoringContextService } from '../application/authoring-context.service';
import { ConfigService } from '@nestjs/config';
import { resolve, join } from 'path';
import { readFileSync } from 'fs';

const block = (body: unknown) =>
  [
    '# Profile',
    '',
    '```akwaan-families',
    JSON.stringify(body, null, 2),
    '```',
    '',
  ].join('\n');

const VALID_FAMILY = {
  familyKey: 'plural-form',
  name: 'جمع الكلمات ومفرداتها المألوفة',
  description: 'التعرف السريع على صيغة الجمع المألوفة أو المفرد المقابل',
  playerSolve: 'استنتاج صيغة الجمع دون تعقيد',
  modality: 'morphology-lexical',
  scalability: 'HIGH',
  mechanicFit: {
    'moving-xo': 'EXCELLENT',
    'read-your-opponent': 'EXCELLENT',
    bomb: 'EXCELLENT',
    closest: 'DO_NOT_FORCE',
  } as Record<string, MechanicFitRating>,
  answerModes: ['multiple_choice'],
};

describe('Canonical Families Parser & Resolver (Slice 1)', () => {
  const context = { worldKey: 'puzzles', scopeKey: 'wordplay-letters' };

  describe('1. Successful parsing of canonical approved families', () => {
    it('parses a valid akwaan-families block with all canonical metadata', () => {
      const text = block({
        version: 1,
        scope: 'puzzles.wordplay-letters',
        families: [VALID_FAMILY],
      });
      const parsed = parseFamilyBlock(
        text,
        'skills/wordplay/KNOWLEDGE.md',
        context,
      );
      expect(parsed).toHaveLength(1);
      expect(parsed[0]).toEqual({
        ...VALID_FAMILY,
        scopeKey: 'wordplay-letters',
        worldKey: 'puzzles',
        source: 'skills/wordplay/KNOWLEDGE.md',
      });
    });

    it('reads a paused family, its reason, and the mechanics it is paused for', () => {
      const parsed = parseFamilyBlock(
        block({
          version: 1,
          scope: 'puzzles.wordplay-letters',
          families: [
            {
              ...VALID_FAMILY,
              status: 'paused',
              pausedReason: ' not in the current selection ',
            },
            {
              ...VALID_FAMILY,
              familyKey: 'anagram-rearrange',
              pausedFor: ['closest', ' bomb '],
            },
          ],
        }),
        'skills/wordplay/KNOWLEDGE.md',
        context,
      );
      expect(parsed[0]).toMatchObject({
        status: 'paused',
        pausedReason: 'not in the current selection',
      });
      expect(parsed[0]).not.toHaveProperty('pausedFor');
      expect(parsed[1].pausedFor).toEqual(['bomb', 'closest']);
      expect(parsed[1]).not.toHaveProperty('status');
    });

    it.each([
      [{ status: 'retired' }, 'INVALID_FAMILY_STATUS'],
      [{ status: true }, 'INVALID_FAMILY_STATUS'],
      [{ pausedFor: 'bomb' }, 'INVALID_PAUSED_FOR'],
      [{ pausedFor: ['bomb', ''] }, 'INVALID_PAUSED_FOR'],
      [{ mechanicCapacity: {} }, 'INVALID_FAMILY_CAPACITY'],
      [{ mechanicCapacity: { marhala: 5 } }, 'INVALID_FAMILY_CAPACITY'],
      [{ mechanicCapacity: { bomb: 0 } }, 'INVALID_FAMILY_CAPACITY'],
      [
        { mechanicCapacity: { bomb: 5 }, capacity: 9 },
        'INVALID_FAMILY_CAPACITY',
      ],
    ])('fails closed on %j', (extra, code) => {
      try {
        parseFamilyBlock(
          block({
            version: 1,
            scope: 'puzzles.wordplay-letters',
            families: [{ ...VALID_FAMILY, ...extra }],
          }),
          'skills/wordplay/KNOWLEDGE.md',
          context,
        );
        throw new Error('expected the parser to refuse');
      } catch (err: unknown) {
        expect((err as FamilyResolutionError).code).toBe(code);
      }
    });

    it('reads a capacity per challenge', () => {
      const [family] = parseFamilyBlock(
        block({
          version: 1,
          scope: 'puzzles.wordplay-letters',
          families: [
            {
              ...VALID_FAMILY,
              mechanicCapacity: { 'read-your-opponent': 12, bomb: 3 },
            },
          ],
        }),
        'skills/wordplay/KNOWLEDGE.md',
        context,
      );
      expect(family.mechanicCapacity).toEqual({
        bomb: 3,
        'read-your-opponent': 12,
      });
      expect(family).not.toHaveProperty('capacity');
    });

    it('changes the catalog digest when a family is paused, and only then', () => {
      const resolveWith = (extra: Record<string, unknown>) =>
        resolveCanonicalFamilies(
          [
            {
              slot: 'knowledge',
              source: 'skills/wordplay/KNOWLEDGE.md',
              text: block({
                version: 1,
                scope: 'puzzles.wordplay-letters',
                families: [{ ...VALID_FAMILY, ...extra }],
              }),
            },
          ],
          context,
          { skipParityCheck: true },
        ).digest;
      const plain = resolveWith({});
      expect(resolveWith({ status: 'active' })).toBe(plain);
      expect(resolveWith({ status: 'paused' })).not.toBe(plain);
      expect(resolveWith({ pausedFor: ['bomb'] })).not.toBe(plain);
    });

    it('accepts valid alternative scope formatting (e.g. worldKey/scopeKey or scopeKey only)', () => {
      const text1 = block({
        version: 1,
        scope: 'puzzles/wordplay-letters',
        families: [VALID_FAMILY],
      });
      const text2 = block({
        version: 1,
        scope: 'wordplay-letters',
        families: [VALID_FAMILY],
      });
      expect(parseFamilyBlock(text1, 's1.md', context)).toHaveLength(1);
      expect(parseFamilyBlock(text2, 's2.md', context)).toHaveLength(1);
    });
  });

  describe('2. Stable identifiers and deterministic ordering', () => {
    it('sorts families alphabetically by familyKey regardless of declaration order', () => {
      const f1 = { ...VALID_FAMILY, familyKey: 'zebra-word' };
      const f2 = { ...VALID_FAMILY, familyKey: 'alpha-anagram' };
      const f3 = { ...VALID_FAMILY, familyKey: 'middle-pattern' };

      const catalog = resolveCanonicalFamilies(
        [
          {
            slot: 'knowledge',
            source: 'test.md',
            text: block({ version: 1, families: [f1, f2, f3] }),
          },
        ],
        context,
      );

      expect(catalog.families.map((f) => f.familyKey)).toEqual([
        'alpha-anagram',
        'middle-pattern',
        'zebra-word',
      ]);
    });

    it('produces an identical SHA-256 digest for identical family definitions regardless of input order', () => {
      const f1 = { ...VALID_FAMILY, familyKey: 'zebra-word' };
      const f2 = { ...VALID_FAMILY, familyKey: 'alpha-anagram' };

      const catalogA = resolveCanonicalFamilies(
        [
          {
            slot: 'knowledge',
            source: 'test.md',
            text: block({ version: 1, families: [f1, f2] }),
          },
        ],
        context,
      );
      const catalogB = resolveCanonicalFamilies(
        [
          {
            slot: 'knowledge',
            source: 'test.md',
            text: block({ version: 1, families: [f2, f1] }),
          },
        ],
        context,
      );

      expect(catalogA.digest).toBe(catalogB.digest);
      expect(catalogA.digest).toHaveLength(64);
    });
  });

  describe('3. Duplicate family identifiers', () => {
    it('fails closed when the same familyKey is declared twice in the same block', () => {
      const text = block({
        version: 1,
        families: [VALID_FAMILY, VALID_FAMILY],
      });
      expect(() => parseFamilyBlock(text, 'test.md', context)).toThrow(
        FamilyResolutionError,
      );
      expect(() => parseFamilyBlock(text, 'test.md', context)).toThrow(
        /DUPLICATE_FAMILY_KEY/,
      );
    });

    it('fails closed when the same familyKey is declared across multiple sections', () => {
      const s1 = {
        slot: 'scope',
        source: 'SCOPE.md',
        text: block({ version: 1, families: [VALID_FAMILY] }),
      };
      const s2 = {
        slot: 'knowledge',
        source: 'KNOWLEDGE.md',
        text: block({ version: 1, families: [VALID_FAMILY] }),
      };
      expect(() => resolveCanonicalFamilies([s1, s2], context)).toThrow(
        /DUPLICATE_FAMILY_KEY.*declared in both "SCOPE.md" and "KNOWLEDGE.md"/,
      );
    });
  });

  describe('4. Malformed structured family definitions', () => {
    it('fails closed on invalid JSON', () => {
      const malformed =
        '```akwaan-families\n{ "version": 1, unquotedKey: bad \n```';
      expect(() => parseFamilyBlock(malformed, 'test.md', context)).toThrow(
        FamilyResolutionError,
      );
      expect(() => parseFamilyBlock(malformed, 'test.md', context)).toThrow(
        /MALFORMED_JSON/,
      );
    });

    it('fails closed on unsupported version', () => {
      const text = block({ version: 2, families: [VALID_FAMILY] });
      expect(() => parseFamilyBlock(text, 'test.md', context)).toThrow(
        /UNSUPPORTED_VERSION/,
      );
    });

    it('fails closed when catalog is not a JSON object', () => {
      const text = '```akwaan-families\n["just", "an", "array"]\n```';
      expect(() => parseFamilyBlock(text, 'test.md', context)).toThrow(
        /INVALID_CATALOG_SHAPE/,
      );
    });

    it('fails closed when families is not an array', () => {
      const text = block({ version: 1, families: 'not-an-array' });
      expect(() => parseFamilyBlock(text, 'test.md', context)).toThrow(
        /INVALID_FAMILIES_ARRAY/,
      );
    });
  });

  describe('5. Missing required fields', () => {
    it('fails closed when familyKey is missing or empty', () => {
      const text = block({
        version: 1,
        families: [{ ...VALID_FAMILY, familyKey: '' }],
      });
      expect(() => parseFamilyBlock(text, 'test.md', context)).toThrow(
        /FAMILY_KEY_REQUIRED/,
      );
    });

    it('fails closed when name is missing or empty', () => {
      const text = block({
        version: 1,
        families: [{ ...VALID_FAMILY, name: '   ' }],
      });
      expect(() => parseFamilyBlock(text, 'test.md', context)).toThrow(
        /FAMILY_NAME_REQUIRED/,
      );
    });

    it('fails closed when description is missing or empty', () => {
      const text = block({
        version: 1,
        families: [{ ...VALID_FAMILY, description: '' }],
      });
      expect(() => parseFamilyBlock(text, 'test.md', context)).toThrow(
        /FAMILY_DESCRIPTION_REQUIRED/,
      );
    });
  });

  describe('6. Unknown or conflicting identifiers & invalid values', () => {
    it('fails closed when familyKey is not a valid kebab-case slug', () => {
      const text1 = block({
        version: 1,
        families: [{ ...VALID_FAMILY, familyKey: 'INVALID_UPPERCASE' }],
      });
      const text2 = block({
        version: 1,
        families: [{ ...VALID_FAMILY, familyKey: 'with spaces' }],
      });
      const text3 = block({
        version: 1,
        families: [{ ...VALID_FAMILY, familyKey: 'under_score' }],
      });
      expect(() => parseFamilyBlock(text1, 't.md', context)).toThrow(
        /INVALID_FAMILY_KEY/,
      );
      expect(() => parseFamilyBlock(text2, 't.md', context)).toThrow(
        /INVALID_FAMILY_KEY/,
      );
      expect(() => parseFamilyBlock(text3, 't.md', context)).toThrow(
        /INVALID_FAMILY_KEY/,
      );
    });

    it('fails closed when scope does not match context', () => {
      const text = block({
        version: 1,
        scope: 'football.world-cup',
        families: [VALID_FAMILY],
      });
      expect(() => parseFamilyBlock(text, 't.md', context)).toThrow(
        /SCOPE_MISMATCH/,
      );
    });

    it('fails closed on unknown mechanic fit rating', () => {
      const text = block({
        version: 1,
        families: [
          {
            ...VALID_FAMILY,
            mechanicFit: { 'read-your-opponent': 'AMAZING' },
          },
        ],
      });
      expect(() => parseFamilyBlock(text, 't.md', context)).toThrow(
        /INVALID_MECHANIC_FIT_RATING/,
      );
    });
  });

  describe('7. Compatibility with existing Scope profiles', () => {
    it('returns an empty catalog with valid digest when profile carries no structured block', () => {
      const result = resolveCanonicalFamilies(
        [
          { slot: 'scope', source: 'SCOPE.md', text: '# Just prose\nNo block' },
          { slot: 'knowledge', source: 'KNOWLEDGE.md', text: '# Knowledge' },
        ],
        context,
      );
      expect(result.families).toEqual([]);
      expect(result.structuredSources).toEqual([]);
      expect(result.digest).toHaveLength(64);
    });
  });

  describe('8. Integration with AuthoringContextService & Canonical wordplay-letters profile', () => {
    const ROOT = resolve(__dirname, '../../../../..');
    const service = new AuthoringContextService({
      get: (key: string) =>
        key === 'ENGINE_AUTHORING_ROOT' ? ROOT : undefined,
    } as unknown as ConfigService);

    it('resolves the real canonical wordplay-letters profile and parses all 28 families', () => {
      const resolved = service.resolve({
        mechanicKey: 'read-your-opponent',
        worldKey: 'puzzles',
        scopeKey: 'wordplay-letters',
      });

      expect(resolved.canonicalFamilies).toBeDefined();
      expect(resolved.canonicalFamilies.version).toBe(1);
      expect(resolved.canonicalFamilies.scopeKey).toBe('wordplay-letters');
      expect(resolved.canonicalFamilies.worldKey).toBe('puzzles');
      expect(resolved.canonicalFamilies.families).toHaveLength(28);

      const keys = resolved.canonicalFamilies.families.map((f) => f.familyKey);
      expect(keys).toEqual([
        'add-letter',
        'alphabet-counts',
        'alphabet-position',
        'anagram-rearrange',
        'antonym',
        'arabic-cipher-dhad',
        'bomb-first-letters',
        'classic-riddle',
        'column-words',
        'dot-shift',
        'dotless-disambiguation',
        'hidden-word',
        'letter-pattern-progression',
        'letter-subtraction-math',
        'odd-word-place',
        'palindrome-symmetry',
        'picture-initials',
        'plural-form',
        'proverb-completion',
        'remove-letter',
        'shared-letter-completion',
        'substitute-letter',
        'survivor-words',
        'word-completion',
        'word-inside-word',
        'word-ladder-mini',
        'word-paths',
        'wordle-single-guess',
      ]);

      // Every family has its canonical ratings and properties populated
      const anagram = resolved.canonicalFamilies.families.find(
        (f) => f.familyKey === 'anagram-rearrange',
      );
      expect(anagram).toBeDefined();
      expect(anagram?.modality).toBe('letter-permutation');
      expect(anagram?.mechanicFit?.['read-your-opponent']).toBe('EXCELLENT');
      expect(anagram?.mechanicFit?.['bomb']).toBe('GOOD');
      expect(anagram?.mechanicFit?.['closest']).toBe('DO_NOT_FORCE');
    });

    /**
     * The owner's 2026-11-24 selection, read off the real profiles: what the
     * allocator may actually draw for each mechanic. If a family is switched
     * on or off in a catalog, this is the test that says so.
     */
    describe('the 2026-11-24 product selection, from the real profiles', () => {
      const drawable = (scopeKey: string, mechanicKey: string) => {
        const { canonicalFamilies } = service.resolve({
          mechanicKey: 'closest',
          worldKey: 'puzzles',
          scopeKey,
        });
        return canonicalFamilies.families
          .filter(
            (family) =>
              family.mechanicFit?.[mechanicKey] !== 'DO_NOT_FORCE' &&
              !isFamilyPausedFor(family, mechanicKey),
          )
          .map((family) => family.familyKey)
          .sort();
      };

      it('numbers-estimation: مين أقرب draws five number families, the year line and three composed pictures', () => {
        expect(drawable('numbers-estimation', 'closest')).toEqual([
          'battery-level',
          'calendar-position',
          'colour-recall',
          'copy-the-mark',
          'everyday-quantities',
          'gathering-pairs',
          'occurrence-count',
          'quick-total',
          'tournament-matches',
        ]);
      });

      it('numbers-estimation: إكس أو المتحرك draws the five logic families', () => {
        const expected = [
          'age-trap',
          'colour-pattern-position',
          'deceptive-ratio',
          'must-be-true',
          'symbol-arithmetic',
        ];
        expect(drawable('numbers-estimation', 'moving-xo')).toEqual(expected);
      });

      it('every family the engine draws names several templates or its own capacity (2026-11-26)', () => {
        for (const scopeKey of ['numbers-estimation', 'wordplay-letters']) {
          const { families } = service.resolve({
            mechanicKey: 'closest',
            worldKey: 'puzzles',
            scopeKey,
          }).canonicalFamilies;
          const drawn = families.filter((family) => family.status !== 'paused');
          expect(drawn.length).toBeGreaterThan(8);
          for (const family of drawn) {
            const templates = family.variants?.length ?? 0;
            // Composed pictures have no author to brief; they carry a number.
            if (family.modality === 'composed-visual') {
              expect(family.capacity).toBeGreaterThan(0);
              continue;
            }
            expect(templates).toBeGreaterThanOrEqual(3);
            expect(
              new Set(family.variants!.map((variant) => variant.key)).size,
            ).toBe(templates);
          }
        }
      });

      it('the three visual Scopes draw only what the composer can draw', () => {
        expect(drawable('assembly-rotation', 'moving-xo')).toEqual([
          'cube-net-fold',
          'fold-and-punch',
          'mental-rotation-2d',
          'mirror-vs-rotation-discrim',
          'missing-puzzle-piece',
          'opposite-cube-faces',
          'orthographic-projection',
          'spatial-cube-count',
        ]);
        expect(drawable('paths-motion', 'moving-xo')).toEqual([
          'domino-cascade-chain',
          'electrical-switch-circuit',
          'gear-train-direction',
          'maze-exit-route',
          'one-way-traffic-flow',
          'shortest-path-grid',
          'wire-trace-terminal',
        ]);
        expect(drawable('observation-illusions', 'moving-xo')).toEqual([
          'overlapping-boundary-trace',
          'reflection-fidelity',
          'size-distortion-illusion',
          'spot-the-difference',
          'visual-asymmetry-detection',
          'visual-closure-fragment',
          'visual-match-scan',
        ]);
        // The other challenges draw families of their own (2026-11-27).
        const others: Record<string, Record<string, string[]>> = {
          'assembly-rotation': {
            'read-your-opponent': ['last-pipe-piece'],
            bomb: ['bomb-put-together'],
            closest: [
              'balance-point',
              'cube-pile-count',
              'cut-pieces',
              'fold-line',
              'rotation-degrees',
              'tiles-to-cover',
            ],
          },
          'paths-motion': {
            'read-your-opponent': ['mirror-beam'],
            bomb: ['bomb-thread-end'],
            closest: [
              'ball-bounce-count',
              'ball-drop-floor',
              'gear-turns',
              'key-door-route',
              'meeting-point',
              'pipe-flow-litres',
              'robot-stop',
              'thread-length',
              'travel-seconds',
            ],
          },
          'observation-illusions': {
            'read-your-opponent': ['count-changes'],
            bomb: ['bomb-what-is-it'],
            closest: [
              'clutter-count',
              'dots-estimate',
              'grid-squares',
              'length-illusion-ratio',
              'lines-meet',
              'odd-one-place',
            ],
          },
        };
        others['spot-the-error'] = {
          'moving-xo': ['broken-grid-pattern', 'broken-rule-step'],
          'read-your-opponent': ['false-scale', 'lying-guard'],
          bomb: ['bomb-odd-one-out'],
          closest: [
            'balance-missing',
            'mirrored-count',
            'pattern-break',
            'shadow-break',
            'total-off-by',
            'wrong-clock-minutes',
          ],
        };
        for (const [scopeKey, byMechanic] of Object.entries(others)) {
          for (const [mechanicKey, families] of Object.entries(byMechanic)) {
            expect(drawable(scopeKey, mechanicKey)).toEqual(families);
          }
        }
      });

      it('اقرأ خصمك shares no family with إكس أو المتحرك (2026-11-25)', () => {
        const ryoNumbers = drawable('numbers-estimation', 'read-your-opponent');
        const ryoWords = drawable('wordplay-letters', 'read-your-opponent');
        expect(ryoNumbers).toEqual([
          'direct-fraction',
          'everyday-conversions',
          'mental-arithmetic',
          'number-riddle',
          'sequence-next',
        ]);
        expect(ryoWords).toEqual([
          'antonym',
          'classic-riddle',
          'proverb-completion',
          'word-completion',
        ]);
        for (const [scopeKey, ryo] of [
          ['numbers-estimation', ryoNumbers],
          ['wordplay-letters', ryoWords],
        ] as const) {
          const xo = drawable(scopeKey, 'moving-xo');
          expect(ryo.filter((key) => xo.includes(key))).toEqual([]);
        }
      });

      it('wordplay-letters: إكس أو المتحرك draws one written family and two drawn, the slider two', () => {
        const expected = [
          'anagram-rearrange',
          'picture-initials',
          'wordle-single-guess',
        ];
        expect(drawable('wordplay-letters', 'moving-xo')).toEqual(expected);
        expect(drawable('wordplay-letters', 'closest')).toEqual([
          'alphabet-counts',
          'alphabet-position',
          'column-words',
          'odd-word-place',
          'survivor-words',
          'word-paths',
        ]);
      });

      it('القنبلة draws one drawn family in each Scope (2026-11-27)', () => {
        expect(drawable('numbers-estimation', 'bomb')).toEqual([
          'bomb-number-puzzles',
        ]);
        expect(drawable('wordplay-letters', 'bomb')).toEqual([
          'bomb-first-letters',
        ]);
      });

      it('keeps every earlier family in the library, paused with a reason', () => {
        for (const scopeKey of ['numbers-estimation', 'wordplay-letters']) {
          const { families } = service.resolve({
            mechanicKey: 'closest',
            worldKey: 'puzzles',
            scopeKey,
          }).canonicalFamilies;
          const paused = families.filter((f) => f.status === 'paused');
          expect(paused.length).toBeGreaterThan(10);
          for (const family of paused) expect(family.pausedReason).toBeTruthy();
        }
      });
    });

    it('leaves scopes without family catalogs with empty family catalogs', () => {
      // Any Scope that has not been given a catalog yet will do. This was
      // football/world-cup until 2026-11-28, when كرة القدم's nine Scopes were
      // catalogued; الرياضة is used now because it has no Signature assigned
      // (roadmap §16.2) and is therefore among the last in line. Repoint it at
      // another catalogue-less Scope when this one is organised.
      const resolved = service.resolve({
        mechanicKey: 'closest',
        worldKey: 'sports',
        scopeKey: 'ufc',
      });
      expect(resolved.canonicalFamilies.families).toEqual([]);
      expect(resolved.canonicalFamilies.structuredSources).toEqual([]);
    });

    it('computes stable contextHash and digest', () => {
      const res1 = service.resolve({
        mechanicKey: 'read-your-opponent',
        worldKey: 'puzzles',
        scopeKey: 'wordplay-letters',
      });
      const res2 = service.resolve({
        mechanicKey: 'read-your-opponent',
        worldKey: 'puzzles',
        scopeKey: 'wordplay-letters',
      });
      expect(res1.canonicalFamilies.digest).toBe(res2.canonicalFamilies.digest);
      expect(res1.contextHash).toBe(res2.contextHash);
    });
  });

  describe('9. Existing Effective Rules behavior remains independent', () => {
    const ROOT = resolve(__dirname, '../../../../..');
    const service = new AuthoringContextService({
      get: (key: string) =>
        key === 'ENGINE_AUTHORING_ROOT' ? ROOT : undefined,
    } as unknown as ConfigService);

    it('leaves effectiveRules untouched and functional', () => {
      const resolved = service.resolve({
        mechanicKey: 'read-your-opponent',
        worldKey: 'puzzles',
        scopeKey: 'wordplay-letters',
      });
      expect(resolved.effectiveRules).toBeDefined();
      expect(resolved.effectiveRules.rules.length).toBeGreaterThan(0);
      expect(
        resolved.effectiveRules.rules.some(
          (r) => r.id === 'ryo.answer-option-count',
        ),
      ).toBe(true);
    });
  });

  describe('10. Canonical Family Parity Validation (Part A)', () => {
    const ROOT = resolve(__dirname, '../../../../..');
    const scopePath = join(
      ROOT,
      'ai/.opencode/skills/worlds/puzzles/scopes/wordplay-letters/SCOPE.md',
    );
    const knowledgePath = join(
      ROOT,
      'ai/.opencode/skills/worlds/puzzles/scopes/wordplay-letters/KNOWLEDGE.md',
    );
    const scopeText = readFileSync(scopePath, 'utf8');
    const knowledgeText = readFileSync(knowledgePath, 'utf8');

    it('validates 100% parity on real canonical wordplay-letters profile', () => {
      const catalog = resolveCanonicalFamilies(
        [
          { slot: 'scope', source: scopePath, text: scopeText },
          { slot: 'knowledge', source: knowledgePath, text: knowledgeText },
        ],
        context,
      );

      const report = validateFamilyCatalogParity(catalog, [
        { slot: 'scope', source: scopePath, text: scopeText },
        { slot: 'knowledge', source: knowledgePath, text: knowledgeText },
      ]);

      expect(report.valid).toBe(true);
      expect(report.driftCount).toBe(0);
      expect(report.tablesFound).toBe(2);
      expect(report.authoritativeFamilyCount).toBe(28);
      expect(report.catalogFamilyCount).toBe(28);
      expect(report.verifiedFields).toEqual([
        'familyKey',
        'membership',
        'mechanicFit',
        'answerModes',
      ]);
      expect(report.limitations.length).toBeGreaterThan(0);
    });

    it('extracts family tables accurately from SCOPE and KNOWLEDGE markdown', () => {
      const scopeExtracted = extractFamilyTables(scopeText, 'SCOPE.md');
      const knowledgeExtracted = extractFamilyTables(
        knowledgeText,
        'KNOWLEDGE.md',
      );

      expect(scopeExtracted).toHaveLength(28);
      expect(knowledgeExtracted).toHaveLength(28);
      expect(scopeExtracted[0].familyKey).toBe('plural-form');
      expect(knowledgeExtracted[0].mechanicFit).toEqual({
        'moving-xo': 'EXCELLENT',
        'read-your-opponent': 'EXCELLENT',
        bomb: 'EXCELLENT',
        closest: 'DO_NOT_FORCE',
      });
    });

    it('detects missing families when table has a family not in catalog', () => {
      const catalog = resolveCanonicalFamilies(
        [
          { slot: 'scope', source: scopePath, text: scopeText },
          { slot: 'knowledge', source: knowledgePath, text: knowledgeText },
        ],
        context,
      );

      // Remove plural-form from catalog
      const mutatedCatalog = {
        ...catalog,
        families: catalog.families.filter((f) => f.familyKey !== 'plural-form'),
      };

      const report = validateFamilyCatalogParity(mutatedCatalog, [
        { slot: 'scope', source: scopePath, text: scopeText },
        { slot: 'knowledge', source: knowledgePath, text: knowledgeText },
      ]);

      expect(report.valid).toBe(false);
      expect(report.driftCount).toBeGreaterThanOrEqual(1);
      const missing = report.drifts.find(
        (d) => d.type === 'MISSING_IN_CATALOG' && d.familyKey === 'plural-form',
      );
      expect(missing).toBeDefined();

      expect(() =>
        assertFamilyCatalogParity(mutatedCatalog, [
          { slot: 'scope', source: scopePath, text: scopeText },
          { slot: 'knowledge', source: knowledgePath, text: knowledgeText },
        ]),
      ).toThrow(FamilyResolutionError);
    });

    it('detects extra families when catalog contains a family not declared in authoritative tables', () => {
      const catalog = resolveCanonicalFamilies(
        [
          { slot: 'scope', source: scopePath, text: scopeText },
          { slot: 'knowledge', source: knowledgePath, text: knowledgeText },
        ],
        context,
      );

      const mutatedCatalog = {
        ...catalog,
        families: [
          ...catalog.families,
          {
            ...VALID_FAMILY,
            familyKey: 'unapproved-invented-family',
            name: 'عائلة غير معتمدة',
            scopeKey: 'wordplay-letters',
            worldKey: 'puzzles',
            source: 'test.md',
          },
        ],
      };

      const report = validateFamilyCatalogParity(mutatedCatalog, [
        { slot: 'scope', source: scopePath, text: scopeText },
        { slot: 'knowledge', source: knowledgePath, text: knowledgeText },
      ]);

      expect(report.valid).toBe(false);
      const extra = report.drifts.find(
        (d) =>
          d.type === 'EXTRA_IN_CATALOG' &&
          d.familyKey === 'unapproved-invented-family',
      );
      expect(extra).toBeDefined();

      expect(() =>
        assertFamilyCatalogParity(mutatedCatalog, [
          { slot: 'scope', source: scopePath, text: scopeText },
          { slot: 'knowledge', source: knowledgePath, text: knowledgeText },
        ]),
      ).toThrow('PARITY_DRIFT:EXTRA_IN_CATALOG');
    });

    it('detects renamed identifiers between table and catalog', () => {
      const mutatedScopeText = scopeText.replace(
        '`plural-form`',
        '`plural-form-renamed`',
      );

      const catalog = resolveCanonicalFamilies(
        [
          { slot: 'scope', source: scopePath, text: scopeText },
          { slot: 'knowledge', source: knowledgePath, text: knowledgeText },
        ],
        context,
      );

      const report = validateFamilyCatalogParity(catalog, [
        { slot: 'scope', source: 'mutated-scope.md', text: mutatedScopeText },
      ]);

      expect(report.valid).toBe(false);
      expect(
        report.drifts.some(
          (d) =>
            d.type === 'MISSING_IN_CATALOG' &&
            d.familyKey === 'plural-form-renamed',
        ),
      ).toBe(true);
      expect(
        report.drifts.some(
          (d) => d.type === 'EXTRA_IN_CATALOG' && d.familyKey === 'plural-form',
        ),
      ).toBe(true);
    });

    it('detects mechanic compatibility rating drift', () => {
      const catalog = resolveCanonicalFamilies(
        [
          { slot: 'scope', source: scopePath, text: scopeText },
          { slot: 'knowledge', source: knowledgePath, text: knowledgeText },
        ],
        context,
      );

      // Drift bomb from EXCELLENT to LIMITED on plural-form
      const mutatedCatalog = {
        ...catalog,
        families: catalog.families.map((f) =>
          f.familyKey === 'plural-form'
            ? {
                ...f,
                mechanicFit: { ...f.mechanicFit, bomb: 'LIMITED' as const },
              }
            : f,
        ),
      };

      const report = validateFamilyCatalogParity(mutatedCatalog, [
        { slot: 'knowledge', source: knowledgePath, text: knowledgeText },
      ]);

      expect(report.valid).toBe(false);
      const fitDrift = report.drifts.find(
        (d) =>
          d.type === 'MECHANIC_FIT_MISMATCH' && d.familyKey === 'plural-form',
      );
      expect(fitDrift).toBeDefined();
      expect(fitDrift?.expected).toBe('EXCELLENT');
      expect(fitDrift?.actual).toBe('LIMITED');

      expect(() =>
        assertFamilyCatalogParity(mutatedCatalog, [
          { slot: 'knowledge', source: knowledgePath, text: knowledgeText },
        ]),
      ).toThrow('PARITY_DRIFT:MECHANIC_FIT_MISMATCH');
    });

    it('detects drift across multiple human-readable source tables', () => {
      const driftedKnowledgeText = knowledgeText.replace(
        '| 1 | `plural-form`',
        '| 1 | `plural-concept`',
      );

      const catalog = resolveCanonicalFamilies(
        [
          { slot: 'scope', source: scopePath, text: scopeText },
          { slot: 'knowledge', source: knowledgePath, text: knowledgeText },
        ],
        context,
      );

      const report = validateFamilyCatalogParity(catalog, [
        { slot: 'scope', source: 'SCOPE.md', text: scopeText },
        {
          slot: 'knowledge',
          source: 'KNOWLEDGE.md',
          text: driftedKnowledgeText,
        },
      ]);

      expect(report.valid).toBe(false);
      expect(
        report.drifts.some((d) => d.type === 'SOURCE_TABLE_MISMATCH'),
      ).toBe(true);
    });

    it('passes cleanly when no markdown tables exist (legacy or minimal scopes)', () => {
      const catalog = resolveCanonicalFamilies(
        [
          {
            slot: 'knowledge',
            source: 'minimal.md',
            text: block({ version: 1, families: [VALID_FAMILY] }),
          },
        ],
        context,
      );

      const report = validateFamilyCatalogParity(catalog, [
        {
          slot: 'knowledge',
          source: 'minimal.md',
          text: block({ version: 1, families: [VALID_FAMILY] }),
        },
      ]);

      expect(report.valid).toBe(true);
      expect(report.tablesFound).toBe(0);
      expect(report.driftCount).toBe(0);
    });

    it('reports explicit non-comparable field limitations', () => {
      const catalog = resolveCanonicalFamilies(
        [
          { slot: 'scope', source: scopePath, text: scopeText },
          { slot: 'knowledge', source: knowledgePath, text: knowledgeText },
        ],
        context,
      );

      const report = validateFamilyCatalogParity(catalog, [
        { slot: 'scope', source: scopePath, text: scopeText },
      ]);

      expect(report.limitations).toContain(
        'Narrative prose descriptions and player-solve summaries cannot be compared by string equality without brittle failures across editorial formatting.',
      );
    });
  });
});

describe('a Scope that pictures a game', () => {
  const ctx = { worldKey: 'video-games', scopeKey: 'example' };
  const section = (pictureSubject?: unknown) => ({
    slot: 'knowledge',
    source: 'KNOWLEDGE.md',
    text: block({
      version: 1,
      ...(pictureSubject === undefined ? {} : { pictureSubject }),
      families: [VALID_FAMILY],
    }),
  });

  it('carries its pictureSubject on the catalog, outside the families digest', () => {
    const plain = resolveCanonicalFamilies([section()], ctx, {
      skipParityCheck: true,
    });
    const game = resolveCanonicalFamilies(
      [
        section({
          realm: 'in-game',
          title: ' Example Quest ',
          example: 'Crystal Tower, Example Quest II',
        }),
      ],
      ctx,
      { skipParityCheck: true },
    );
    expect(plain.pictureSubject).toBeUndefined();
    expect(game.pictureSubject).toEqual({
      realm: 'in-game',
      title: 'Example Quest',
      example: 'Crystal Tower, Example Quest II',
    });
    // Approved plans pin the families digest; this field must not move it.
    expect(game.digest).toBe(plain.digest);
  });

  it('refuses a pictureSubject it cannot act on, rather than ignoring it', () => {
    for (const bad of [
      { realm: 'real-world', title: 'X' },
      { realm: 'in-game' },
      { realm: 'in-game', title: '   ' },
      'in-game',
    ]) {
      expect(() =>
        resolveCanonicalFamilies([section(bad)], ctx, {
          skipParityCheck: true,
        }),
      ).toThrow('INVALID_PICTURE_SUBJECT');
    }
  });
});

describe('the Animals Signature column', () => {
  /**
   * «خمّن المخفي» (`qassa-athar`, D-136) draws no family, but a Scope table
   * may rate it. Each of its headers lands on the key, so the parity check
   * compares that column instead of dropping it.
   */
  it.each([
    'خمّن المخفي',
    'خمن المخفي',
    'قصّ الأثر',
    'قص الأثر',
    '`qassa-athar`',
    'Qassa Athar',
  ])('reads the %s column as qassa-athar', (header) => {
    const text = [
      `| Family | ${header} | القنبلة |`,
      '|---|---|---|',
      '| animal-close-up | DO_NOT_FORCE | EXCELLENT |',
      '',
    ].join('\n');
    const [family] = extractFamilyTables(text, 'KNOWLEDGE.md');
    expect(family.mechanicFit).toEqual({
      'qassa-athar': 'DO_NOT_FORCE',
      bomb: 'EXCELLENT',
    });
  });
});

/**
 * `subjectPresentation` (owner, animals/wild, 2026-12-11): a picture family
 * may declare how it shows its subject, so that a close-up and a full photo
 * of one animal are two questions. Read only on an image family asked in the
 * match mode; absent, nothing about a family or its digest changes.
 */
describe('subjectPresentation on a family', () => {
  const context = { worldKey: 'animals', scopeKey: 'wild' };
  const PICTURE = {
    familyKey: 'animal-close-up',
    name: 'لقطة مقرّبة',
    description: 'جزء مكبّر من حيوان',
    evidenceType: 'image',
    imageAcquisition: 'retrieve',
    mechanicFit: { bomb: 'EXCELLENT' },
    answerModes: ['match'],
  };
  const parse = (family: Record<string, unknown>) =>
    parseFamilyBlock(
      block({ version: 1, scope: 'animals.wild', families: [family] }),
      'wild/KNOWLEDGE.md',
      context,
    );

  it('reads it from a match-mode picture family', () => {
    expect(
      parse({ ...PICTURE, subjectPresentation: 'close-up' })[0]
        .subjectPresentation,
    ).toBe('close-up');
    expect(parse(PICTURE)[0]).not.toHaveProperty('subjectPresentation');
  });

  it.each([
    ['not a slug', { subjectPresentation: 'Close Up' }],
    ['not a string', { subjectPresentation: 3 }],
    [
      'a text family',
      { subjectPresentation: 'close-up', evidenceType: 'none' },
    ],
    [
      'a multiple-choice family',
      { subjectPresentation: 'close-up', answerModes: ['multiple_choice'] },
    ],
    [
      'a family with a second answer mode',
      { subjectPresentation: 'close-up', answerModes: ['match', 'closest'] },
    ],
  ])('refuses one on %s', (_label, over) => {
    expect(() => parse({ ...PICTURE, ...over })).toThrow(
      /INVALID_FAMILY_SUBJECT_PRESENTATION/,
    );
  });

  it('changes the catalog digest only where it is declared', () => {
    const digest = (family: Record<string, unknown>) =>
      resolveCanonicalFamilies(
        [
          {
            slot: 'knowledge',
            source: 'wild/KNOWLEDGE.md',
            text: block({
              version: 1,
              scope: 'animals.wild',
              families: [family],
            }),
          },
        ],
        context,
      ).digest;
    expect(digest(PICTURE)).toBe(digest({ ...PICTURE }));
    expect(digest({ ...PICTURE, subjectPresentation: 'close-up' })).not.toBe(
      digest(PICTURE),
    );
  });
});

/**
 * Animals/wild round 2: the catalog carries what the engine writes over the
 * model's — a picture family's names (`answers`), a family's fixed items
 * (`bank`) — and what a picture must be (`photographOnly`, a variant's
 * `pictureFraming`). Absent, nothing about a family or its digest changes.
 */
describe('answers, bank, photographOnly and pictureFraming on a family', () => {
  const context = { worldKey: 'animals', scopeKey: 'wild' };
  const PICTURE = {
    familyKey: 'animal-close-up',
    name: 'لقطة مقرّبة',
    description: 'جزء مكبّر من حيوان',
    evidenceType: 'image',
    imageAcquisition: 'retrieve',
    mechanicFit: { bomb: 'EXCELLENT' },
    answerModes: ['match'],
    variants: [
      { key: 'pattern', name: 'نقش', brief: 'نقش الجلد' },
      { key: 'face-detail', name: 'وجه', brief: 'جزء من الوجه' },
    ],
  };
  const MYTH = {
    familyKey: 'myth-or-fact',
    name: 'خرافة وإلا حقيقة',
    description: 'تصحيح خرافة',
    mechanicFit: { 'read-your-opponent': 'EXCELLENT' },
    answerModes: ['multiple_choice'],
  };
  const ZEBRA = {
    answer: 'الحمار الوحشي',
    accepted: ['زيبرا', 'Zebra'],
    search: 'Plains zebra',
    veryEasy: ['pattern'],
  };
  const LION = {
    key: 'lion-hunt',
    brief: 'Lionesses hunt',
    options: ['اللبوات', 'الذكر صاحب اللبدة'],
  };
  const parse = (family: Record<string, unknown>) =>
    parseFamilyBlock(
      block({ version: 1, scope: 'animals.wild', families: [family] }),
      'wild/KNOWLEDGE.md',
      context,
    );
  const digest = (family: Record<string, unknown>) =>
    resolveCanonicalFamilies(
      [
        {
          slot: 'knowledge',
          source: 'wild/KNOWLEDGE.md',
          text: block({
            version: 1,
            scope: 'animals.wild',
            families: [family],
          }),
        },
      ],
      context,
    ).digest;

  it('reads them where they belong', () => {
    const [picture] = parse({
      ...PICTURE,
      photographOnly: true,
      answers: [ZEBRA],
      variants: [
        { ...PICTURE.variants[0], pictureFraming: 'detail' },
        PICTURE.variants[1],
      ],
    });
    expect(picture.photographOnly).toBe(true);
    expect(picture.answers).toEqual([ZEBRA]);
    expect(picture.variants?.[0].pictureFraming).toBe('detail');
    expect(picture.variants?.[1]).not.toHaveProperty('pictureFraming');
    expect(parse({ ...MYTH, bank: [LION] })[0].bank).toEqual([LION]);
  });

  it('adds none of them to a family that declares none', () => {
    const [picture] = parse(PICTURE);
    for (const field of ['answers', 'bank', 'photographOnly'])
      expect(picture).not.toHaveProperty(field);
  });

  it.each([
    [
      'answers on a multiple-choice family',
      MYTH,
      { answers: [ZEBRA] },
      'INVALID_FAMILY_ANSWERS',
    ],
    [
      'answers naming an unknown template',
      PICTURE,
      { answers: [{ ...ZEBRA, veryEasy: ['x'] }] },
      'INVALID_FAMILY_ANSWERS',
    ],
    [
      'options in a picture family’s bank',
      PICTURE,
      { bank: [LION] },
      'INVALID_FAMILY_BANK',
    ],
    [
      'nested options in a bank',
      MYTH,
      { bank: [{ ...LION, options: ['الذكر', 'الذكر صاحب اللبدة'] }] },
      'INVALID_FAMILY_BANK',
    ],
    [
      'photographOnly false',
      PICTURE,
      { photographOnly: false },
      'INVALID_FAMILY_PHOTOGRAPH_ONLY',
    ],
    [
      'photographOnly on a text family',
      MYTH,
      { photographOnly: true },
      'INVALID_FAMILY_PHOTOGRAPH_ONLY',
    ],
    [
      'pictureFraming on a text family',
      MYTH,
      {
        variants: [
          { key: 'fix', name: 'x', brief: 'y', pictureFraming: 'detail' },
        ],
      },
      'INVALID_FAMILY_VARIANTS',
    ],
    [
      'an unknown pictureFraming',
      PICTURE,
      {
        variants: [
          { key: 'pattern', name: 'x', brief: 'y', pictureFraming: 'tight' },
        ],
      },
      'INVALID_FAMILY_VARIANTS',
    ],
  ])('refuses %s', (_label, family, over, code) => {
    expect(() => parse({ ...family, ...over })).toThrow(new RegExp(code));
  });

  it('changes the catalog digest only where they are declared', () => {
    expect(digest(PICTURE)).toBe(digest({ ...PICTURE }));
    expect(digest({ ...PICTURE, photographOnly: true })).not.toBe(
      digest(PICTURE),
    );
    expect(digest({ ...PICTURE, answers: [ZEBRA] })).not.toBe(digest(PICTURE));
    expect(digest({ ...MYTH, bank: [LION] })).not.toBe(digest(MYTH));
  });
});
