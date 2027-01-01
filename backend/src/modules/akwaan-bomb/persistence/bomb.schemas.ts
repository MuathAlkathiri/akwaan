import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import type {
  BombPlace,
  BombRegion,
  RegionPlace,
  RegionTurns,
} from '../domain/bomb-region';
import type { BombTopic } from '../domain/bomb-question';
import type { BombResult } from '../domain/bomb-rules';

const DAY_SECONDS = 86_400;

/** The question somebody is answering, as it was dealt to them. */
export interface HeldQuestion {
  id: string;
  prompt: string;
  options: string[];
  correct: number;
  picture?: string;
  /** The whole picture: told once this question is settled. */
  reveal?: string;
}

/** Who threw it. Nobody: مقمق did. */
export interface BombThrower {
  turnId: string;
  phone: string;
  name?: string;
  region?: BombRegion;
}

/** Who threw it, as everybody may read it. */
export interface Thrower {
  kind: 'maqmaq' | 'stranger' | 'friend';
  name: string | null;
  region: BombRegion | null;
}

/**
 * One bomb going round, and who has it now. `phone` is always a hash, never
 * the phone's own id, and no address is kept anywhere.
 */
@Schema({ collection: 'bomb_bombs', versionKey: false })
export class Bomb {
  @Prop({ type: String, required: true })
  _id!: string;

  /** `choosing`: its holder survived and has not said where it goes. */
  @Prop({ type: String, required: true })
  state!: 'waiting' | 'held' | 'choosing' | 'done';

  @Prop({ type: String })
  to?: 'stranger' | 'friend';

  /** How many different phones it passed. */
  @Prop({ type: Number, required: true })
  count!: number;

  @Prop({ type: [String], default: [] })
  passed!: string[];

  @Prop({ type: Number, required: true })
  hops!: number;

  @Prop({ type: Object })
  from?: BombThrower;

  @Prop({ type: String })
  token?: string;

  /** Waiting since. */
  @Prop({ type: Date, required: true })
  since!: Date;

  /** Shown to one phone, which nobody else can take it from until `freeAt`. */
  @Prop({ type: String })
  shownTo?: string;

  @Prop({ type: Date })
  freeAt?: Date;

  @Prop({ type: String })
  turnId?: string;

  @Prop({ type: String })
  phone?: string;

  @Prop({ type: Object })
  question?: HeldQuestion;

  /** The topics of this turn so far, the one in hand last. */
  @Prop({ type: [String], default: undefined })
  topics?: BombTopic[];

  @Prop({ type: Boolean })
  swapped?: boolean;

  /** How many questions its holder skipped. */
  @Prop({ type: Number })
  skipped?: number;

  /** The whole picture of the one skipped last, for a press sent twice. */
  @Prop({ type: String })
  skippedReveal?: string;

  /** Its seconds are running. Until then the page is still loading it. */
  @Prop({ type: Boolean })
  started?: boolean;

  /** `held`: later than this is late. `choosing`: then it goes to strangers. */
  @Prop({ type: Date })
  deadline?: Date;
}

export const BombSchema = SchemaFactory.createForClass(Bomb);
BombSchema.index({ state: 1, to: 1, since: 1 });
BombSchema.index({ state: 1, deadline: 1 });
BombSchema.index(
  { token: 1 },
  { unique: true, partialFilterExpression: { token: { $exists: true } } },
);
BombSchema.index({ since: 1 }, { expireAfterSeconds: 8 * DAY_SECONDS });

/** One catch: what became of it, and of the throw after it. */
@Schema({ collection: 'bomb_turns', versionKey: false })
export class BombTurn {
  @Prop({ type: String, required: true })
  _id!: string;

  @Prop({ type: String, required: true })
  bombId!: string;

  @Prop({ type: Number, required: true })
  hop!: number;

  @Prop({ type: String, required: true })
  phone!: string;

  @Prop({ type: String })
  region?: BombRegion;

  @Prop({ type: Date, required: true })
  at!: Date;

  @Prop({ type: String })
  result?: BombResult;

  @Prop({ type: Number })
  count?: number;

  /** The right option's place, told once it is over. */
  @Prop({ type: Number })
  correct?: number;

  /** The whole picture of its question, told with `correct`. */
  @Prop({ type: String })
  reveal?: string;

  @Prop({ type: Object })
  moved?: RegionPlace;

  /** Given by its owner, once. Empty when Admin took it away. */
  @Prop({ type: String })
  name?: string;

  @Prop({ type: String })
  thrown?: 'stranger' | 'friend';

  @Prop({ type: Date })
  thrownAt?: Date;

  @Prop({ type: String })
  token?: string;

  /** What became of the one it was thrown to. */
  @Prop({ type: String })
  outcome?: 'survived' | 'blew';

  /** The thrower was told. */
  @Prop({ type: Boolean })
  seen?: boolean;
}

export const BombTurnSchema = SchemaFactory.createForClass(BombTurn);
BombTurnSchema.index({ bombId: 1, hop: 1 });
BombTurnSchema.index({ phone: 1, at: -1 });
BombTurnSchema.index(
  { token: 1 },
  { unique: true, partialFilterExpression: { token: { $exists: true } } },
);
BombTurnSchema.index(
  { name: 1, at: -1 },
  { partialFilterExpression: { name: { $gt: '' } } },
);
BombTurnSchema.index({ at: 1 }, { expireAfterSeconds: 30 * DAY_SECONDS });

/** One phone: the bomb in its hands and the questions it saw. */
@Schema({ collection: 'bomb_phones', versionKey: false })
export class BombPhone {
  @Prop({ type: String, required: true })
  _id!: string;

  /** The last Riyadh day one went off here. */
  @Prop({ type: String })
  blewDay?: string;

  /** The same, as written while that locked the phone. Only read, for its day. */
  @Prop({ type: String })
  lockedDay?: string;

  /** How many turns it has ended for its region on that Riyadh day. */
  @Prop({ type: Number })
  tableTurns?: number;

  @Prop({ type: String })
  tableDay?: string;

  /** One went off here, so the next is a new one and not one passed around. */
  @Prop({ type: Boolean })
  owed?: boolean;

  @Prop({ type: String })
  region?: BombPlace;

  /** The Riyadh day it played for that region, and may not for another. */
  @Prop({ type: String })
  regionDay?: string;

  @Prop({ type: String })
  bombId?: string;

  /** Another catch waits until then. */
  @Prop({ type: Date })
  busyUntil?: Date;

  @Prop({ type: [String], default: [] })
  seen!: string[];

  @Prop({ type: Date, required: true })
  at!: Date;
}

export const BombPhoneSchema = SchemaFactory.createForClass(BombPhone);
BombPhoneSchema.index({ at: 1 }, { expireAfterSeconds: 60 * DAY_SECONDS });

/** One Riyadh day in totals: nobody can be told from them. */
@Schema({ collection: 'bomb_days', versionKey: false })
export class BombDay {
  /** `YYYY-MM-DD`. */
  @Prop({ type: String, required: true })
  _id!: string;

  @Prop({ type: Number })
  exploded?: number;

  @Prop({ type: Number })
  longest?: number;

  @Prop({ type: Object })
  regions?: RegionTurns;

  @Prop({ type: Object })
  counts?: Record<string, number>;
}

export const BombDaySchema = SchemaFactory.createForClass(BombDay);

/** Two single rows: `switch`, and `last`, the last one it blew up on. */
@Schema({ collection: 'bomb_state', versionKey: false })
export class BombState {
  @Prop({ type: String, required: true })
  _id!: 'switch' | 'last';

  @Prop({ type: Boolean })
  enabled?: boolean;

  /** With the switch: the post on X that results are replies to. */
  @Prop({ type: String })
  postId?: string | null;

  @Prop({ type: String })
  turnId?: string;

  @Prop({ type: Date })
  at?: Date;

  @Prop({ type: String })
  name?: string;

  @Prop({ type: String })
  byTurnId?: string;

  @Prop({ type: Object })
  thrower?: Thrower;
}

export const BombStateSchema = SchemaFactory.createForClass(BombState);

/** Field by field: the hash of the phone that threw it is beside them. */
export function throwerOf({ from, to }: Pick<Bomb, 'from' | 'to'>): Thrower {
  return {
    kind: !from ? 'maqmaq' : to === 'friend' ? 'friend' : 'stranger',
    name: from?.name ?? null,
    region: from?.region ?? null,
  };
}
