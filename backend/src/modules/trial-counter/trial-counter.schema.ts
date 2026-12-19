import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import type { TrialEvent, TrialSource } from './trial-counter.domain';

/**
 * How many times one thing happened on the solo trial in one day. Totals only:
 * no visitor, address, device or identifier of any kind is kept.
 */
@Schema({ collection: 'trial_counters', versionKey: false })
export class TrialCounter {
  /** `YYYY-MM-DD` in Riyadh. */
  @Prop({ type: String, required: true })
  day!: string;

  @Prop({ type: String, required: true })
  packId!: string;

  @Prop({ type: Number, required: true })
  version!: number;

  @Prop({ type: String, required: true })
  source!: TrialSource;

  @Prop({ type: String, required: true })
  event!: TrialEvent;

  @Prop({ type: Number, required: true, default: 0 })
  count!: number;
}

export const TrialCounterSchema = SchemaFactory.createForClass(TrialCounter);
TrialCounterSchema.index(
  { day: 1, packId: 1, version: 1, source: 1, event: 1 },
  { unique: true },
);
