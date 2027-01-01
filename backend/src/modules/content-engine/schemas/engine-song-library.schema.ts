import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTypes } from 'mongoose';
import {
  SONG_LIBRARY_FLAGS,
  SONG_LIBRARY_STATUSES,
  type SongLibraryFlag,
  type SongLibraryLyric,
  type SongLibraryRecord,
  type SongLibraryStatus,
} from '../domain/song-library';
import type { SongViralPart } from '../domain/song-sources';

/**
 * A song the owner decides on once, for every Music challenge.
 *
 * Kept in the database and not in code, because songs are added often and a
 * release restarts live rooms. A rejected song stays, so it is not proposed
 * again. No audio is kept: `previewUrl` is the store's.
 */
@Schema({ collection: 'engine_song_library', timestamps: true })
export class EngineSongLibraryDocument implements SongLibraryRecord {
  @Prop({ type: String, required: true }) scopeKey!: string;
  @Prop({ type: Number, required: true }) trackId!: number;
  @Prop({ type: Number, required: true }) artistId!: number;
  @Prop({ type: String, default: null }) titleAr!: string | null;
  @Prop({ type: String, default: null }) titleSource!: string | null;
  @Prop({ type: String, required: true }) titleStore!: string;
  @Prop({ type: [String], default: [] }) alternates!: string[];
  @Prop({ type: String, required: true }) singerAr!: string;
  @Prop({ type: String, required: true }) singerLatin!: string;
  @Prop({ type: Number, default: null }) year!: number | null;
  @Prop({ type: String, default: null }) yearSource!: string | null;
  @Prop({ type: SchemaTypes.Mixed, required: true })
  fame!: SongLibraryRecord['fame'];
  @Prop({ type: String, enum: SONG_LIBRARY_STATUSES, default: 'proposed' })
  status!: SongLibraryStatus;
  @Prop({ type: [String], enum: SONG_LIBRARY_FLAGS, default: [] })
  flags!: SongLibraryFlag[];
  @Prop({ type: SchemaTypes.Mixed, default: null })
  lyric!: SongLibraryLyric | null;
  @Prop({ type: String, default: null }) previewUrl!: string | null;
  @Prop({ type: Boolean, default: false }) trendOnly!: boolean;
  @Prop({ type: SchemaTypes.Mixed, default: null })
  viralPart!: SongViralPart | null;
  /** The recipe that found it, for a song the engine found. */
  @Prop({ type: String, default: null }) foundBy!: string | null;
  /** The Admin's id, or the script that carried the owner's choices. */
  @Prop({ type: String, default: null }) decidedBy!: string | null;
  @Prop({ type: Date, default: null }) decidedAt!: Date | null;
}

export type EngineSongLibraryEntry =
  HydratedDocument<EngineSongLibraryDocument>;
export const EngineSongLibrarySchema = SchemaFactory.createForClass(
  EngineSongLibraryDocument,
);

EngineSongLibrarySchema.index({ scopeKey: 1, trackId: 1 }, { unique: true });
EngineSongLibrarySchema.index({ status: 1, scopeKey: 1, 'fame.days': -1 });
