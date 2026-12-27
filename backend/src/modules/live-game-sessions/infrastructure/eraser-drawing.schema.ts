import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

/**
 * One round's drawing in «رسمسح», so a restarted server can go on with it.
 * The database deletes each one at its `expiresAt`: a drawing is only needed
 * while its match may still be played.
 */
@Schema({ collection: 'eraser_drawings', versionKey: false })
export class EraserDrawingDocument {
  /** `runtimeId:round:attempt`. */
  @Prop({ type: String, required: true }) _id!: string;
  /** An `EraserRoomSnapshot` as JSON: up to 4,000 operations, read whole. */
  @Prop({ type: String, required: true }) snapshot!: string;
  @Prop({ type: Date, required: true }) expiresAt!: Date;
}

export const EraserDrawingSchema = SchemaFactory.createForClass(
  EraserDrawingDocument,
);

EraserDrawingSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
