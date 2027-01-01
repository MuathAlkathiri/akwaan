import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Schema as MongooseSchema } from 'mongoose';

/**
 * One paid Serper answer, kept so the same search is not bought twice.
 *
 * The key is the endpoint, the normalized query, the result count, and the
 * country and language when the search named them. Only
 * answers that held results are stored, and the database deletes each one at
 * its `expiresAt`: dropping the whole collection costs money, never data.
 */
@Schema({ collection: 'engine_search_cache' })
export class EngineSearchCacheDocument {
  @Prop({ type: String, required: true, unique: true }) key!: string;
  @Prop({ type: String, required: true }) endpoint!: string;
  /** The normalized query, readable, for a person looking into a result. */
  @Prop({ type: String, required: true }) query!: string;
  @Prop({ type: Number, required: true }) count!: number;
  @Prop({ type: String }) gl?: string;
  @Prop({ type: String }) hl?: string;
  @Prop({ type: MongooseSchema.Types.Mixed, required: true })
  results!: Record<string, unknown>;
  @Prop({ type: Date, required: true }) fetchedAt!: Date;
  @Prop({ type: Date, required: true }) expiresAt!: Date;
}

export const EngineSearchCacheSchema = SchemaFactory.createForClass(
  EngineSearchCacheDocument,
);

EngineSearchCacheSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
