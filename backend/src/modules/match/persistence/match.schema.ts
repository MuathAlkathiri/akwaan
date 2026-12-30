import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTypes } from 'mongoose';

/**
 * Persisted Match state.
 *
 * Stored separately from the gameplay runtime: a Match outlives any single
 * mechanic run. Score events are kept in their plain persisted shape and are only
 * ever rehydrated through the scoring module.
 */
@Schema({ collection: 'matches', timestamps: true, versionKey: false })
export class MatchDocument {
  @Prop({ required: true, unique: true, index: true })
  matchId!: string;

  @Prop({ required: true, index: true })
  liveSessionId!: string;

  /**
   * Which journey this Match obeys. Absent on every Match stored before the
   * unified redesign, and those must keep playing the sequential flow, so the
   * mapper defaults a missing value to `legacy_sequential` rather than assuming
   * the new contract.
   */
  @Prop({ index: true })
  setupMode?: string;

  /** How many Worlds: 3 or 1. Absent means 3. */
  @Prop()
  size?: number;

  /** `tv` or `phones`. Absent means `tv`. */
  @Prop()
  screens?: string;

  @Prop({ required: true, index: true })
  status!: string;

  @Prop({ required: true })
  stage!: string;

  @Prop({ required: true })
  stageEnteredAt!: Date;

  /**
   * Every stage entered and when, for the stage-times report only. No default:
   * a Match stored before this existed has none, and an empty list would claim
   * it had never entered a stage.
   */
  @Prop({ type: SchemaTypes.Mixed })
  stageHistory?: Array<{ stage: string; enteredAt: Date }>;

  /** Players moved between challenges; absent when the host moved nobody. */
  @Prop({ type: SchemaTypes.Mixed })
  playerMoves?: Array<{
    participantId: string;
    fromTeamId: string;
    resultsBefore: number;
  }>;

  @Prop({ required: true })
  revision!: number;

  @Prop({ type: [String], default: [] })
  processedCommandIds!: string[];

  @Prop({ type: SchemaTypes.Mixed, required: true })
  teams!: unknown;

  @Prop({ type: SchemaTypes.Mixed, default: [] })
  teamDoubles!: unknown;

  @Prop({ type: SchemaTypes.Mixed })
  coinToss?: unknown;

  @Prop({ type: SchemaTypes.Mixed, default: [] })
  selections!: unknown;

  @Prop({ type: SchemaTypes.Mixed, default: [] })
  occurrences!: unknown;

  /** Legacy sequential only; a unified Match stores -1. */
  @Prop({ required: true, default: 0 })
  currentOccurrenceIndex!: number;

  /** Unified only: the twelve board positions and the mechanic in each. */
  @Prop({ type: SchemaTypes.Mixed, default: [] })
  configuredBoardPositions!: unknown;

  /** Unified only: the team whose turn it is to choose a board position. */
  @Prop()
  selectingTeamId?: string;

  /** Unified only: per team, the last stand-in picker (rotation cursor). */
  @Prop({ type: SchemaTypes.Mixed })
  pickerRotation?: Record<string, string>;

  /**
   * Unified only: the board position chosen and waiting on its phones. Persisted so
   * a refresh — or a backend restart — restores the same preflight rather than
   * losing it and stranding the host.
   */
  @Prop({ type: SchemaTypes.Mixed })
  pendingChallenge?: unknown;

  @Prop({ type: SchemaTypes.Mixed })
  currentChallenge?: unknown;

  /** The challenge put aside on the board, kept whole until it is resumed. */
  @Prop({ type: SchemaTypes.Mixed })
  pausedChallenge?: unknown;

  /** Plain persisted score events; restored through ScoringService only. */
  @Prop({ type: SchemaTypes.Mixed, default: [] })
  scoreEvents!: unknown;

  /**
   * Every finished challenge, oldest first and append-only. The authoritative
   * source for the result screen and for Match history; nothing here is ever
   * rewritten once the challenge that produced it has resolved.
   */
  @Prop({ type: SchemaTypes.Mixed, default: [] })
  challengeResults!: unknown;

  /** The result the Match is standing on while its stage is challenge_result. */
  @Prop()
  pendingResultId?: string;

  /** A replay of a finished Match: its source and each position's questions. */
  @Prop({ type: SchemaTypes.Mixed })
  replay?: unknown;

  @Prop({ required: true })
  createdAt!: Date;

  @Prop()
  startedAt?: Date;

  @Prop()
  completedAt?: Date;
}

export type MatchHydratedDocument = HydratedDocument<MatchDocument>;
export const MatchSchema = SchemaFactory.createForClass(MatchDocument);
// One active Match per live session; completed and cancelled ones may accumulate.
MatchSchema.index(
  { liveSessionId: 1, status: 1 },
  {
    unique: true,
    partialFilterExpression: { status: { $in: ['draft', 'active'] } },
  },
);

// For the admin overview: Matches started per day, and active ones that stalled.
MatchSchema.index({ createdAt: 1 });
MatchSchema.index({ status: 1, stageEnteredAt: 1 });

// The mini game's sweep reads its own few Matches every two seconds.
MatchSchema.index(
  { screens: 1, stageEnteredAt: 1 },
  { partialFilterExpression: { screens: 'phones' } },
);
