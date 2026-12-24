import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HOLD_STATES, type Hold } from '../domain/autopilot.types';

/**
 * A cell the hourly round has judged, or a family it stopped there. The `_id`
 * is `world/scope/mechanic`, with `/family` after it for a family.
 */
@Schema({ collection: 'engine_autopilot_holds', versionKey: false })
export class EngineAutopilotHoldDocument implements Hold {
  @Prop({ type: String, required: true })
  _id!: string;

  @Prop({ type: String, required: true })
  worldKey!: string;

  @Prop({ type: String, required: true })
  scopeKey!: string;

  @Prop({ type: String, required: true })
  mechanicKey!: string;

  @Prop({ type: String, default: null })
  familyKey!: string | null;

  @Prop({ type: String, default: null })
  familyName!: string | null;

  @Prop({ type: String, required: true, enum: HOLD_STATES })
  state!: Hold['state'];

  @Prop({ type: Date, default: null })
  until!: Date | null;

  @Prop({ type: String, default: null })
  reasonCode!: string | null;

  @Prop({ type: Number, required: true, default: 0 })
  failures!: number;

  @Prop({ type: Date, default: null })
  judgedThrough!: Date | null;

  @Prop({ type: Date, default: null })
  clearedAt!: Date | null;

  @Prop({ type: Object, default: null })
  detail!: Hold['detail'];
}

export const EngineAutopilotHoldSchema = SchemaFactory.createForClass(
  EngineAutopilotHoldDocument,
);
