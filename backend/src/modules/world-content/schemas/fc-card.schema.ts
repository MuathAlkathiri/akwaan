import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema } from 'mongoose';
import type { FcCardRecord } from '../../content-engine/domain/fc-card.policy';

const StatsSchema = new MongooseSchema(
  {
    pac: { type: Number, required: true },
    sho: { type: Number, required: true },
    pas: { type: Number, required: true },
    dri: { type: Number, required: true },
    def: { type: Number, required: true },
    phy: { type: Number, required: true },
  },
  { _id: false },
);
const PlayStyleSchema = new MongooseSchema(
  {
    key: { type: String, required: true },
    plus: { type: Boolean, required: true },
  },
  { _id: false },
);
@Schema({ timestamps: true, collection: 'fc_cards' })
export class FcCard extends Document implements FcCardRecord {
  @Prop({ required: true }) cardId: string;
  @Prop({ required: true }) edition: 'fc26' | 'fc27';
  @Prop({ required: true }) rarity: 'gold-rare' | 'icon';
  @Prop({ required: true }) frameFile: string;
  @Prop({ required: true }) playerId: string;
  @Prop({ required: true }) nationId: string;
  @Prop({ required: true }) leagueId: string;
  @Prop({ required: true }) clubId: string;
  @Prop({ required: true }) name: string;
  @Prop({ required: true }) rating: number;
  @Prop({ required: true }) position: string;
  @Prop({ type: [String], required: true }) altPositions: string[];
  @Prop({ type: StatsSchema, required: true }) stats: FcCardRecord['stats'];
  @Prop({ type: [PlayStyleSchema], required: true })
  playStyles: FcCardRecord['playStyles'];
  @Prop({ required: true }) skillMoves: number;
  @Prop({ required: true }) weakFoot: number;
  @Prop({ required: true }) foot: 'L' | 'R';
  @Prop({ required: true }) source: string;
  @Prop({ required: true }) readAt: string;
  @Prop({ type: MongooseSchema.Types.Mixed, default: undefined })
  layers?: Record<string, unknown>;
}
export const FcCardSchema = SchemaFactory.createForClass(FcCard);
FcCardSchema.index({ cardId: 1 }, { unique: true });
FcCardSchema.index({ edition: 1, rarity: 1 });
