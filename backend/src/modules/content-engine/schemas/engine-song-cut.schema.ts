import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

/**
 * A store preview kept once, so a song used in many questions is fetched
 * once. The rights are the preview's own: advisory, not cleared (D-012).
 */
@Schema({ collection: 'engine_song_cuts', timestamps: true })
export class EngineSongCutDocument {
  @Prop({ type: Number, required: true, unique: true }) trackId!: number;
  /** The kept file («/uploads/…»). */
  @Prop({ type: String, required: true }) url!: string;
  @Prop({ type: String, required: true }) sourceUrl!: string;
  @Prop({ type: String, required: true }) licenceNote!: string;
}

export const EngineSongCutSchema = SchemaFactory.createForClass(
  EngineSongCutDocument,
);
