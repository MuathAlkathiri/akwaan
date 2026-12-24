import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import type { RoundBatch, RoundStop } from '../domain/autopilot.types';

/**
 * One hour's round of automatic generation. The hour is the `_id`, so two
 * servers that reach it together cannot both have it, and no index has to be
 * built before the first round.
 */
@Schema({ collection: 'engine_autopilot_rounds', versionKey: false })
export class EngineAutopilotRoundDocument {
  /** The UTC hour: `2026-12-24T09`. */
  @Prop({ type: String, required: true })
  _id!: string;

  @Prop({ type: Date, required: true })
  startedAt!: Date;

  @Prop({ type: Date, default: null })
  finishedAt!: Date | null;

  @Prop({ type: String, default: null })
  stop!: RoundStop | null;

  @Prop({ type: String, default: null })
  reason!: string | null;

  @Prop({ type: [Object], default: [] })
  batches!: RoundBatch[];
}

export const EngineAutopilotRoundSchema = SchemaFactory.createForClass(
  EngineAutopilotRoundDocument,
);
