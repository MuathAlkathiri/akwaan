import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

/**
 * One started mini game per phone, World and Riyadh day (owner, 2026-12-30).
 * Written when the game begins, so an invitation nobody answered costs
 * nothing. `phoneKey` is the hashed controller id, never the phone's own.
 */
@Schema({ collection: 'mini_match_days', versionKey: false })
export class MiniMatchDayDocument {
  @Prop({ required: true })
  phoneKey!: string;

  @Prop({ required: true })
  worldId!: string;

  @Prop({ required: true })
  day!: string;

  @Prop({ required: true })
  sessionId!: string;

  @Prop({ type: Date, required: true })
  createdAt!: Date;
}

export const MiniMatchDaySchema =
  SchemaFactory.createForClass(MiniMatchDayDocument);
MiniMatchDaySchema.index({ phoneKey: 1, worldId: 1, day: 1 }, { unique: true });
// Only today's row is ever asked about.
MiniMatchDaySchema.index({ createdAt: 1 }, { expireAfterSeconds: 172_800 });
