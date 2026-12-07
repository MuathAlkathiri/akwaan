import {
  ODD_PIECE_PROMPT_POOL,
  buildOddPieceFactualClaims,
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

  describe('buildOddPieceFactualClaims', () => {
    it('writes one existence claim per vehicle and nothing about generations or part provenance', () => {
      expect(
        buildOddPieceFactualClaims({
          targetVehicleLabel: 'Chevrolet Silverado 1500 (2019)',
          intruderVehicleLabel: ' Ford F-150 (2015) ',
        }),
      ).toEqual([
        'The Chevrolet Silverado 1500 (2019) is a real production car model.',
        'The Ford F-150 (2015) is a real production car model.',
      ]);
    });

    it('writes a single claim when both labels name the same car', () => {
      expect(
        buildOddPieceFactualClaims({
          targetVehicleLabel: 'Ford Mustang',
          intruderVehicleLabel: 'ford mustang',
        }),
      ).toEqual(['The Ford Mustang is a real production car model.']);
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
