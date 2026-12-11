import { validateOddPieceHotspotPayload } from '../../world-content/domain/odd-piece-content.policy';
import { OddPieceHotspotPayload } from '../../world-content/domain/world-content.types';
import {
  applyOddPieceV2SlotToDraft,
  buildOddPieceHotspotImage,
  buildOddPieceV2SlotDraftPatch,
  deriveImageOrientation,
} from './odd-piece-v2-draft.builder';

describe('odd-piece-v2-draft.builder', () => {
  const originalImage = buildOddPieceHotspotImage({
    url: 'https://cdn.example.com/puzzles/item-01-orig.jpg',
    width: 1600,
    height: 900,
    assetOrigin: 'authentic',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Sample_car_orig.jpg',
    licenceNote: 'CC BY-SA 4.0',
  });

  const modifiedImage = buildOddPieceHotspotImage({
    url: 'https://cdn.example.com/puzzles/item-01-mod.jpg',
    width: 1600,
    height: 900,
    assetOrigin: 'ai-edited',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Sample_car_orig.jpg',
    editedRegion: 'front-grille',
    editModel: 'fal/flux-kontext-pro',
    licenceNote: 'Derived from CC BY-SA 4.0',
  });

  const hotspot = {
    polygon: [
      { x: 0.35, y: 0.48 },
      { x: 0.62, y: 0.48 },
      { x: 0.62, y: 0.64 },
      { x: 0.35, y: 0.64 },
    ],
    tolerance: 0.04,
  };

  it('derives landscape, portrait, and square orientations from dimensions', () => {
    expect(deriveImageOrientation(1600, 900)).toBe('landscape');
    expect(deriveImageOrientation(900, 1600)).toBe('portrait');
    expect(deriveImageOrientation(1024, 1024)).toBe('square');
  });

  it('builds canonical OddPieceHotspotImage objects for authentic and ai-edited assets', () => {
    expect(originalImage).toEqual({
      media: {
        type: 'image',
        assets: [{ url: 'https://cdn.example.com/puzzles/item-01-orig.jpg' }],
      },
      width: 1600,
      height: 900,
      orientation: 'landscape',
      provenance: {
        assetOrigin: 'authentic',
        sourceUrl: 'https://commons.wikimedia.org/wiki/File:Sample_car_orig.jpg',
        licenceNote: 'CC BY-SA 4.0',
      },
    });

    expect(modifiedImage.provenance).toEqual({
      assetOrigin: 'ai-edited',
      sourceUrl: 'https://commons.wikimedia.org/wiki/File:Sample_car_orig.jpg',
      editedRegion: 'front-grille',
      editModel: 'fal/flux-kontext-pro',
      licenceNote: 'Derived from CC BY-SA 4.0',
    });
  });

  it('produces exact Mongo $set dot-paths for original-image and modified-image slots', () => {
    expect(
      buildOddPieceV2SlotDraftPatch('original-image', originalImage),
    ).toEqual({
      'draft.mechanicPayload.originalImage': originalImage,
    });

    expect(
      buildOddPieceV2SlotDraftPatch('modified-image', modifiedImage, hotspot),
    ).toEqual({
      'draft.mechanicPayload.modifiedImage': modifiedImage,
      'draft.mechanicPayload.hotspot': hotspot,
    });
  });

  it('applies both slots immutably and produces a payload that passes validateOddPieceHotspotPayload', () => {
    const baseDraft: Record<string, unknown> = {
      prompt: { ar: 'حدد القطعة الدخيلة في هذه السيارة' },
      mechanicPayload: {
        variant: 'odd-piece',
        version: 2,
        difficulty: 'medium',
        targetVehicleIdentity: 'toyota-land-cruiser-300',
        targetVehicleLabel: 'تويوتا لاندكروزر 300',
        intruderVehicleIdentity: 'bmw-x7',
        intruderVehicleLabel: 'بي إم دبليو X7',
        intruderPartIdentity: 'kidney-grille',
        intruderPartLabel: 'الشبك الأمامي',
      },
    };

    const withOriginal = applyOddPieceV2SlotToDraft(
      baseDraft,
      'original-image',
      originalImage,
    );
    const completeDraft = applyOddPieceV2SlotToDraft(
      withOriginal,
      'modified-image',
      modifiedImage,
      hotspot,
    );

    // Pure / immutable: baseDraft and withOriginal were not mutated.
    expect(
      (baseDraft.mechanicPayload as Record<string, unknown>).originalImage,
    ).toBeUndefined();
    expect(
      (withOriginal.mechanicPayload as Record<string, unknown>).modifiedImage,
    ).toBeUndefined();

    const issues = validateOddPieceHotspotPayload(
      completeDraft.mechanicPayload as Partial<OddPieceHotspotPayload>,
    );
    expect(issues).toEqual([]);
  });
});
