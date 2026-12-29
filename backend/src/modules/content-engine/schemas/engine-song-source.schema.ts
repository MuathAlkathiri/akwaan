import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { SchemaTypes } from 'mongoose';

/** A page is asked again after this long at most. */
const KEPT_SECONDS = 30 * 24 * 60 * 60;

/**
 * What a site answered when the engine looked for songs, already reduced to
 * the fields used, so that no page is asked twice and a restart loses nothing.
 */
@Schema({ collection: 'engine_song_source_answers' })
export class EngineSongSourceAnswerDocument {
  @Prop({ type: String, required: true, unique: true }) key!: string;
  @Prop({ type: SchemaTypes.Mixed, default: null }) value!: unknown;
  @Prop({ type: Date, required: true }) readAt!: Date;
}
export const EngineSongSourceAnswerSchema = SchemaFactory.createForClass(
  EngineSongSourceAnswerDocument,
);
EngineSongSourceAnswerSchema.index(
  { readAt: 1 },
  { expireAfterSeconds: KEPT_SECONDS },
);

export const SONG_SINGER_STATUSES = [
  'proposed',
  'confirmed',
  'rejected',
] as const;
export type SongSingerStatus = (typeof SONG_SINGER_STATUSES)[number];

/**
 * A singer met often in the Saudi chart and on no list. The Scope is only a
 * suggestion until a person confirms it; a refused one is not proposed again.
 */
@Schema({ collection: 'engine_song_singers', timestamps: true })
export class EngineSongSingerDocument {
  /** The name folded, as `foldedTitle` does. */
  @Prop({ type: String, required: true, unique: true }) key!: string;
  @Prop({ type: String, required: true }) nameLatin!: string;
  /** Null until a person writes it, unless the chart gives it in Arabic. */
  @Prop({ type: String, default: null }) nameAr!: string | null;
  @Prop({ type: [Number], default: [] }) artistIds!: number[];
  @Prop({ type: [String], default: [] }) names!: string[];
  @Prop({ type: String, default: null }) suggestedScopeKey!: string | null;
  @Prop({ type: String, default: null }) scopeKey!: string | null;
  @Prop({ type: SchemaTypes.Mixed, required: true })
  evidence!: { songs: number; days: number; examples: string[] };
  @Prop({ type: String, enum: SONG_SINGER_STATUSES, default: 'proposed' })
  status!: SongSingerStatus;
  @Prop({ type: String, default: null }) decidedBy!: string | null;
  @Prop({ type: Date, default: null }) decidedAt!: Date | null;
}
export const EngineSongSingerSchema = SchemaFactory.createForClass(
  EngineSongSingerDocument,
);
EngineSongSingerSchema.index({ status: 1, scopeKey: 1 });
