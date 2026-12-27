import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { MAX_TASTE_NOTE_LENGTH } from '../domain/owner-taste-notes';

/** A note as it was before an edit. A first note has no writer and no time. */
export interface TasteNoteVersion {
  text: string;
  updatedBy: string | null;
  updatedAt: Date | null;
}

/**
 * The owner's taste in one World, or in every World (`all`), in their own
 * words. A World with no document uses its first note
 * (`domain/owner-taste-notes.ts`).
 */
@Schema({ collection: 'engine_taste_notes' })
export class EngineTasteNoteDocument implements TasteNoteVersion {
  @Prop({ type: String, required: true }) worldKey!: string;
  /** Empty: the owner wants no note here. */
  @Prop({ type: String, default: '', maxlength: MAX_TASTE_NOTE_LENGTH })
  text!: string;
  /** The Admin's id. */
  @Prop({ type: String, required: true }) updatedBy!: string;
  /** Also what an edit must name, so it never lands on a newer note. */
  @Prop({ type: Date, required: true }) updatedAt!: Date;
  /** Newest first, five at most. */
  @Prop({
    type: [{ _id: false, text: String, updatedBy: String, updatedAt: Date }],
    default: [],
  })
  previous!: TasteNoteVersion[];
}

export const EngineTasteNoteSchema = SchemaFactory.createForClass(
  EngineTasteNoteDocument,
);
EngineTasteNoteSchema.index({ worldKey: 1 }, { unique: true });
