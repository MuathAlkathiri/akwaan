import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

/**
 * A voice take its player agreed to keep and publish. Nothing here says who
 * the player is: no name, no participant id.
 */
@Schema({ collection: 'saved_voice_clips', versionKey: false })
export class SavedVoiceClip {
  /** The live take's own id, so a second yes cannot make a second record. */
  @Prop({ type: String, required: true })
  _id!: string;

  @Prop({ type: String, required: true })
  sessionId!: string;

  @Prop({ type: String, required: true })
  itemId!: string;

  /** The question as it was played; it may be edited or deleted later. */
  @Prop({ type: String, default: '' })
  prompt!: string;

  @Prop({ type: String, default: null })
  worldId!: string | null;

  @Prop({ type: String, default: null })
  scopeId!: string | null;

  @Prop({ type: String, default: null })
  scopeName!: string | null;

  /** Null when the judge could not score the item. */
  @Prop({ type: Number, default: null })
  score!: number | null;

  @Prop({ type: Number, default: null })
  durationMs!: number | null;

  @Prop({ type: String, required: true })
  mimeType!: string;

  /** Where the file is. Never leaves the server. */
  @Prop({ type: String, required: true })
  objectKey!: string;

  @Prop({ type: Date, required: true })
  consentAt!: Date;

  /** Which wording the player said yes to. */
  @Prop({ type: String, required: true })
  consentVersion!: string;
}

export const SavedVoiceClipSchema =
  SchemaFactory.createForClass(SavedVoiceClip);
SavedVoiceClipSchema.index({ consentAt: -1 });
