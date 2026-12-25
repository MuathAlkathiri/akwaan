import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

/** The id of the only document. */
export const MEDIA_FETCH_LINK_ID = 'media-fetch';

/**
 * The owner's fetch service, as this server knows it: the SHA-256 of the one
 * token it accepts, and when the service last came. The token itself is made
 * on the owner's machine and stays there.
 */
@Schema({ collection: 'engine_media_fetch_link', versionKey: false })
export class EngineMediaFetchLinkDocument {
  /** Always `MEDIA_FETCH_LINK_ID`. */
  @Prop({ type: String, required: true })
  _id!: string;

  /** Null once revoked. */
  @Prop({ type: String, default: null })
  codeSha256!: string | null;

  @Prop({ type: Date, default: null })
  linkedAt!: Date | null;

  @Prop({ type: String, default: null })
  linkedBy!: string | null;

  @Prop({ type: Date, default: null })
  revokedAt!: Date | null;

  @Prop({ type: String, default: null })
  revokedBy!: string | null;

  /** The last time the service was let in. */
  @Prop({ type: Date, default: null })
  lastSeenAt!: Date | null;

  /** The last time somebody was turned away at the service's own routes. */
  @Prop({ type: Date, default: null })
  lastRefusedAt!: Date | null;
}

export const EngineMediaFetchLinkSchema = SchemaFactory.createForClass(
  EngineMediaFetchLinkDocument,
);
