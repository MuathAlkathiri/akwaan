import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTypes } from 'mongoose';
import type {
  CandidateMediaRights,
  MediaVisualCheck,
} from '../domain/candidate-media-plan';
import type { EngineMediaLibraryApproval } from '../domain/library-growth';
import type {
  EngineMediaLibraryProvenance,
  EngineMediaLibraryVehicle,
} from '../domain/vehicle-photo';

/**
 * A picture an Admin has chosen, once, to stand for a named subject.
 *
 * Search finds whatever the world happens to publish; some subjects — a club's
 * crest above all — are not there to be found, or are there in forms that give
 * the answer away. The library is the answer to both: the Admin uploads the
 * right picture one time, and every later question about that subject uses it
 * without searching.
 *
 * Since 2026-12-16 it also grows by itself: a picture found for a question the
 * owner approved and published is kept here too (`approval` says where).
 */
@Schema({ collection: 'engine_media_library', timestamps: true })
export class EngineMediaLibraryDocument {
  /** As an encyclopedia files it, in Latin script: "Leicester City F.C.". */
  @Prop({ type: String, required: true }) name!: string;
  @Prop({ type: String, default: null }) nameAr!: string | null;
  @Prop({ type: [String], default: [] }) aliases!: string[];
  /** One of `BOMB_IMAGE_KINDS`, or `'vehicle-photo'` for odd-piece car photos. */
  @Prop({ type: String, required: true }) kind!: string;
  /**
   * Every name the subject goes by, reduced to comparable words. Matching is
   * on these, so "Leicester City FC" and "Leicester City F.C." are one key.
   */
  @Prop({ type: [String], required: true }) keys!: string[];
  @Prop({ type: SchemaTypes.Mixed, required: true }) asset!: {
    url: string;
    mimetype: string;
    width: number;
    height: number;
    sha256: string;
  };
  /** Optional vehicle tagging metadata; set only for `kind: 'vehicle-photo'`. */
  @Prop({ type: SchemaTypes.Mixed, default: undefined })
  vehicle?: EngineMediaLibraryVehicle;
  /** Optional source provenance (e.g. bulk owner ZIP import). */
  @Prop({ type: SchemaTypes.Mixed, default: undefined })
  provenance?: EngineMediaLibraryProvenance;
  /** Set only on a picture saved from an approved question. */
  @Prop({ type: SchemaTypes.Mixed, default: undefined })
  approval?: EngineMediaLibraryApproval;
  /** Rights as observed at approval; never a clearance. */
  @Prop({ type: SchemaTypes.Mixed, default: undefined })
  rights?: CandidateMediaRights;
  /** The clean look already paid for, reused instead of looking again. */
  @Prop({ type: SchemaTypes.Mixed, default: undefined })
  visualCheck?: MediaVisualCheck | null;
  @Prop({ type: String, required: true }) createdBy!: string;
  @Prop({ type: String, required: true }) createdByEmail!: string;
}

export type EngineMediaLibraryEntry =
  HydratedDocument<EngineMediaLibraryDocument>;
export const EngineMediaLibrarySchema = SchemaFactory.createForClass(
  EngineMediaLibraryDocument,
);

EngineMediaLibrarySchema.index({ kind: 1, keys: 1 });
EngineMediaLibrarySchema.index({ kind: 1, name: 1 }, { unique: true });
EngineMediaLibrarySchema.index({ 'asset.sha256': 1 });
EngineMediaLibrarySchema.index({ createdAt: -1 });
EngineMediaLibrarySchema.index({
  kind: 1,
  'vehicle.make': 1,
  'vehicle.model': 1,
  'vehicle.view': 1,
});
