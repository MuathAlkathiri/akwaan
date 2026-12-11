import { ContentMediaType } from '../../world-content/domain/world-content.constants';
import {
  OddPieceHotspotImage,
  OddPieceNormalizedPoint,
} from '../../world-content/domain/world-content.types';

export type OddPieceV2SlotKey = 'original-image' | 'modified-image';

export interface BuildOddPieceHotspotImageInput {
  url: string;
  width: number;
  height: number;
  assetOrigin: 'authentic' | 'ai-edited';
  sourceUrl: string;
  editedRegion?: string;
  editModel?: string;
  licenceNote?: string;
}

export interface OddPieceV2HotspotInput {
  polygon: OddPieceNormalizedPoint[];
  /** The other instance of a paired part; a tap on either is correct. */
  secondaryPolygon?: OddPieceNormalizedPoint[];
  tolerance: number;
}

export function deriveImageOrientation(
  width: number,
  height: number,
): 'landscape' | 'portrait' | 'square' {
  if (width === height) return 'square';
  return width > height ? 'landscape' : 'portrait';
}

export function buildOddPieceHotspotImage(
  input: BuildOddPieceHotspotImageInput,
): OddPieceHotspotImage {
  return {
    media: {
      type: ContentMediaType.IMAGE,
      assets: [{ url: input.url }],
    },
    width: input.width,
    height: input.height,
    orientation: deriveImageOrientation(input.width, input.height),
    provenance: {
      assetOrigin: input.assetOrigin,
      sourceUrl: input.sourceUrl,
      ...(input.editedRegion !== undefined
        ? { editedRegion: input.editedRegion }
        : {}),
      ...(input.editModel !== undefined ? { editModel: input.editModel } : {}),
      ...(input.licenceNote !== undefined
        ? { licenceNote: input.licenceNote }
        : {}),
    },
  };
}

const slotFieldName = (
  slotKey: OddPieceV2SlotKey,
): 'originalImage' | 'modifiedImage' =>
  slotKey === 'original-image' ? 'originalImage' : 'modifiedImage';

export function buildOddPieceV2SlotDraftPatch(
  slotKey: OddPieceV2SlotKey,
  image: OddPieceHotspotImage,
  hotspot?: OddPieceV2HotspotInput,
): Record<string, unknown> {
  const patch: Record<string, unknown> = {
    [`draft.mechanicPayload.${slotFieldName(slotKey)}`]: image,
  };
  if (hotspot !== undefined) {
    patch['draft.mechanicPayload.hotspot'] = hotspot;
  }
  return patch;
}

export function applyOddPieceV2SlotToDraft(
  draft: Record<string, unknown>,
  slotKey: OddPieceV2SlotKey,
  image: OddPieceHotspotImage,
  hotspot?: OddPieceV2HotspotInput,
): Record<string, unknown> {
  const existingPayload =
    draft.mechanicPayload &&
    typeof draft.mechanicPayload === 'object' &&
    !Array.isArray(draft.mechanicPayload)
      ? (draft.mechanicPayload as Record<string, unknown>)
      : {};

  return {
    ...draft,
    mechanicPayload: {
      ...existingPayload,
      [slotFieldName(slotKey)]: image,
      ...(hotspot !== undefined ? { hotspot } : {}),
    },
  };
}
