/**
 * Domain ports for Akwaan Content Engine's cloud media acquisition,
 * part segmentation, and image editing pipeline (Odd Piece V2).
 */

export const ENGINE_MEDIA_DISCOVERY_PROVIDER = Symbol(
  'ENGINE_MEDIA_DISCOVERY_PROVIDER',
);

export const ENGINE_IMAGE_SEGMENTATION_PROVIDER = Symbol(
  'ENGINE_IMAGE_SEGMENTATION_PROVIDER',
);

export const ENGINE_IMAGE_EDITING_PROVIDER = Symbol(
  'ENGINE_IMAGE_EDITING_PROVIDER',
);

export interface MediaDiscoveryQuery {
  query: string;
  minWidth?: number;
  minHeight?: number;
  limit?: number;
  allowedMimeTypes?: string[];
}

export interface MediaDiscoveryCandidate {
  imageUrl: string;
  sourcePageUrl: string;
  title: string;
  width: number;
  height: number;
  mimetype: string;
  byteSize?: number;
  licence?: string | null;
  artist?: string | null;
  provider: string;
}

export interface MediaDiscoveryProvider {
  readonly providerName: string;
  discoverImages(
    query: MediaDiscoveryQuery,
  ): Promise<MediaDiscoveryCandidate[]>;
}

export interface PartSegmentationInput {
  imageBytes: Buffer;
  imageMimetype: string;
  partPrompt: string;
}

export interface PartSegmentationResult {
  maskPngBytes: Buffer;
  width: number;
  height: number;
  confidence?: number;
  provider: string;
  model: string;
}

export interface ImageSegmentationProvider {
  readonly providerName: string;
  readonly modelName: string;
  segmentPart(input: PartSegmentationInput): Promise<PartSegmentationResult>;
}

export interface ImageEditInput {
  originalImageBytes: Buffer;
  originalMimetype: string;
  maskPngBytes: Buffer;
  referenceImageBytes?: Buffer;
  referenceMimetype?: string;
  instruction: string;
  editedRegion: string;
}

export interface ImageEditResult {
  imageBytes: Buffer;
  mimetype: string;
  provider: string;
  model: string;
  requestId?: string;
}

export interface ImageEditingProvider {
  readonly providerName: string;
  readonly modelName: string;
  editImage(input: ImageEditInput): Promise<ImageEditResult>;
}

export interface OddPieceMediaIntent {
  targetVehicleIdentity: string;
  targetVehicleLabel: string;
  intruderVehicleIdentity: string;
  intruderVehicleLabel: string;
  intruderPartIdentity: string;
  intruderPartLabel: string;
  viewType:
    | 'exterior-front'
    | 'exterior-rear'
    | 'exterior-side'
    | 'interior-cockpit';
  targetSearchQuery: string;
  intruderSearchQuery?: string;
  segmentationPrompt: string;
  editInstruction: string;
}

export class MediaProviderError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly cause?: unknown,
  ) {
    super(message);
    this.name = 'MediaProviderError';
  }
}
