/**
 * How much of the photo the segmentation mask may cover for each part.
 *
 * The edit model may repaint everything inside the mask, so a mask that
 * swallows the whole front fascia lets it smear the bumper and add lights
 * (staging batch 6b171f96, Camaro grille). A tighter cap fails the item
 * before the paid edit instead.
 */
const PART_MAX_AREA_RATIO: Readonly<Record<string, number>> = {
  'front-grille': 0.15,
  'headlights-pair': 0.12,
  'taillights-pair': 0.12,
  'rear-diffuser': 0.15,
  'wheel-rim': 0.25,
};

/** Fallback cap for parts without their own entry (matches the geometry default). */
export const ODD_PIECE_DEFAULT_MAX_MASK_AREA_RATIO = 0.45;

/** The mask may be this many times the part's estimated frame share. */
export const ODD_PIECE_MASK_TO_PART_SHARE_FACTOR = 3;

/** Never cap below this, so a low share estimate cannot block a real mask. */
export const ODD_PIECE_MIN_MASK_CAP = 0.06;

export function oddPieceMaxMaskAreaRatio(input: {
  partIdentity: string;
  partFrameShare?: number | null;
}): number {
  const part = input.partIdentity.trim().toLowerCase();
  const partCap =
    PART_MAX_AREA_RATIO[part] ?? ODD_PIECE_DEFAULT_MAX_MASK_AREA_RATIO;
  const share = input.partFrameShare;
  if (typeof share !== 'number' || !Number.isFinite(share) || share <= 0) {
    return partCap;
  }
  const shareCap = Math.max(
    ODD_PIECE_MIN_MASK_CAP,
    share * ODD_PIECE_MASK_TO_PART_SHARE_FACTOR,
  );
  return Math.min(partCap, shareCap);
}
