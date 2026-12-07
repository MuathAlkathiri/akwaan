import {
  ODD_PIECE_PROMPT_POOL,
  buildOddPieceFallbackClaim,
  filterOddPieceFactualClaims,
  oddPieceLibrarySignature,
  selectOddPiecePrompt,
} from './odd-piece-prompt';

describe('odd-piece-prompt', () => {
  describe('ODD_PIECE_PROMPT_POOL', () => {
    it('contains exactly the three owner-approved neutral Arabic variants', () => {
      expect(ODD_PIECE_PROMPT_POOL).toEqual([
        'في هالصورة قطعة دخيلة من سيارة ثانية، حدّدها.',
        'فيه قطعة في الصورة ما تنتمي لهالسيارة، حدّدها.',
        'وحدة من القطع في الصورة دخيلة من سيارة ثانية، أشّر عليها.',
      ]);
    });

    it('never mentions locations, parts, counts, or cars', () => {
      const forbidden =
        /مقصورة|كونسول|لوحة|واجهة|أمام|خلف|داخل|زوج|مفتاح|جهاز|شاشة|مقود|مصباح|مصابيح|مصد|شبك/;
      for (const prompt of ODD_PIECE_PROMPT_POOL) {
        expect(prompt).not.toMatch(forbidden);
      }
    });
  });

  describe('selectOddPiecePrompt', () => {
    it('always returns a prompt from the pool and is deterministic for the same identities', () => {
      const input = {
        targetVehicleIdentity: 'ford-mustang-s550-2015',
        intruderPartIdentity: 'center-touchscreen',
      };
      const first = selectOddPiecePrompt(input);
      const second = selectOddPiecePrompt({
        targetVehicleIdentity: '  FORD-MUSTANG-S550-2015 ',
        intruderPartIdentity: ' CENTER-TOUCHSCREEN ',
      });
      expect(ODD_PIECE_PROMPT_POOL).toContain(first);
      expect(second).toBe(first);
    });

    it('varies across different vehicle/part combinations so batches are not one repeated line', () => {
      const inputs = [
        { targetVehicleIdentity: 'ford-mustang-s550', intruderPartIdentity: 'center-screen' },
        { targetVehicleIdentity: 'porsche-911-992', intruderPartIdentity: 'steering-wheel' },
        { targetVehicleIdentity: 'bmw-m4-g82', intruderPartIdentity: 'front-grille' },
        { targetVehicleIdentity: 'toyota-land-cruiser-300', intruderPartIdentity: 'headlight-pair' },
        { targetVehicleIdentity: 'mercedes-g-class-w463', intruderPartIdentity: 'gear-shifter' },
        { targetVehicleIdentity: 'nissan-gt-r-r35', intruderPartIdentity: 'taillight-pair' },
      ];
      const chosen = new Set(inputs.map(selectOddPiecePrompt));
      expect(chosen.size).toBeGreaterThan(1);
    });
  });

  describe('filterOddPieceFactualClaims', () => {
    it('drops edit/photo-state claims and keeps real-world car claims', () => {
      const claims = [
        // Real claims from staging job 6b16e11da5c86bd1e52599c0
        'The photographed interior is a Ford Mustang S550 (2015 model year).',
        'The vertical center touchscreen belongs to the Tesla Model 3 (2017 model year), not to the Mustang.',
        'The changed part is only the center screen; the rest of the dashboard is unchanged.',
        'Only the headlight pair is changed; the grille and bumper are unchanged.',
        'The steering wheel was swapped from a Porsche 911.',
        'The grille was composited onto the front bumper.',
        'The rest of the interior remains original.',
        'The photo has an edited dashboard.',
        'The image shows a replaced infotainment screen.',
        'The picture has a foreign part.',
      ];

      expect(
        filterOddPieceFactualClaims(claims, {
          targetVehicleLabel: 'Ford Mustang S550 (2015)',
          intruderVehicleLabel: 'Tesla Model 3 (2017)',
        }),
      ).toEqual([
        'The photographed interior is a Ford Mustang S550 (2015 model year).',
        'The vertical center touchscreen belongs to the Tesla Model 3 (2017 model year), not to the Mustang.',
      ]);
    });

    it('falls back to a single deterministic English car-only claim when all claims are dropped', () => {
      const filtered = filterOddPieceFactualClaims(
        [
          'The changed part is only the center screen; the rest of the dashboard is unchanged.',
          'Only the headlight pair is changed; the grille and bumper are unchanged.',
        ],
        {
          targetVehicleLabel: 'Ford Mustang S550',
          intruderVehicleLabel: 'Tesla Model 3',
        },
      );

      expect(filtered).toEqual([
        buildOddPieceFallbackClaim({
          targetVehicleLabel: 'Ford Mustang S550',
          intruderVehicleLabel: 'Tesla Model 3',
        }),
      ]);
      expect(filtered).toEqual([
        'The Ford Mustang S550 and the Tesla Model 3 are different vehicle models.',
      ]);
    });
  });

  describe('oddPieceLibrarySignature', () => {
    it('keys on targetVehicleIdentity + intruderVehicleIdentity + intruderPartIdentity', () => {
      expect(
        oddPieceLibrarySignature({
          prompt: { ar: ODD_PIECE_PROMPT_POOL[0] },
          answerPayload: { mode: 'odd_piece' },
          mechanicPayload: {
            targetVehicleIdentity: 'ford-mustang-s550',
            intruderVehicleIdentity: 'tesla-model-3',
            intruderPartIdentity: 'center-touchscreen',
          },
        }),
      ).toBe('odd-piece: ford-mustang-s550 + tesla-model-3 (center-touchscreen)');
    });

    it('returns null for non-odd-piece drafts or missing identities', () => {
      expect(
        oddPieceLibrarySignature({
          answerPayload: { mode: 'multiple_choice' },
        }),
      ).toBeNull();
      expect(
        oddPieceLibrarySignature({
          answerPayload: { mode: 'odd_piece' },
          mechanicPayload: { targetVehicleIdentity: 'ford-mustang-s550' },
        }),
      ).toBeNull();
    });
  });
});
