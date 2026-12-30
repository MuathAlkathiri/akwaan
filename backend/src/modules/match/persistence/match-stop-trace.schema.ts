import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

/**
 * What the Match itself cannot say about where it stopped: its pauses and the
 * last refusal a player hit. For the admin matches list only.
 *
 * Its own collection because a Match save replaces the whole document under a
 * revision guard: a field written beside it would be lost by the next command,
 * and writing through the aggregate would raise its revision. Holds no names,
 * no answers and no participant ids. One row per Match, bounded in size.
 */
@Schema({ collection: 'match_stop_traces', versionKey: false })
export class MatchStopTraceDocument {
  @Prop({ required: true, unique: true })
  matchId!: string;

  /** The latest pauses, oldest first; at most `MAX_TRACED_PAUSES`. */
  @Prop({
    type: [{ _id: false, challenge: String, afterMs: Number, at: Date }],
    default: undefined,
  })
  pauses?: Array<{ challenge: string; afterMs: number | null; at: Date }>;

  @Prop({ type: { _id: false, code: String, at: Date } })
  lastRefusal?: { code: string; at: Date };
}

export const MAX_TRACED_PAUSES = 20;

export const MatchStopTraceSchema = SchemaFactory.createForClass(
  MatchStopTraceDocument,
);
