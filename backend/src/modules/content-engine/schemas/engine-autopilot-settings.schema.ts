import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import type { AutopilotSettingsPatch } from '../domain/autopilot.types';

/**
 * What the owner changed on the automatic generation panel: one document that
 * holds only the fields ever changed. No field has a default here, not even an
 * empty list, or the first save would write down values nobody chose; the
 * starting values are in `autopilot-settings.ts`.
 */
@Schema({ collection: 'engine_autopilot_settings', versionKey: false })
export class EngineAutopilotSettingsDocument implements AutopilotSettingsPatch {
  /** Always `autopilot`. */
  @Prop({ type: String, required: true })
  _id!: string;

  @Prop({ type: Boolean })
  enabled?: boolean;

  @Prop({ type: Number })
  dailyMoneySar?: number;

  @Prop({ type: Number })
  dailySearches?: number;

  @Prop({ type: Number })
  maxWaiting?: number;

  @Prop({ type: Number })
  stockTarget?: number;

  @Prop({ type: [String], default: undefined })
  mechanicKeys?: string[];

  @Prop({ type: [String], default: undefined })
  excludedWorldKeys?: string[];
}

export const EngineAutopilotSettingsSchema = SchemaFactory.createForClass(
  EngineAutopilotSettingsDocument,
);
