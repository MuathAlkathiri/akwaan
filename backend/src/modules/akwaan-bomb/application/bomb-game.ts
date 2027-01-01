import { Inject, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { randomBytes, randomUUID } from 'crypto';
import type { FilterQuery, Model } from 'mongoose';
import { miniMatchControllerId } from '../../match/domain/mini-match';
import { riyadhDay } from '../../trial-counter/trial-counter.domain';
import {
  BombPlace,
  BombRegion,
  RegionPlace,
  regionOf,
} from '../domain/bomb-region';
import { BOMB_DECK } from '../domain/bomb-deck';
import {
  BombQuestion,
  dealBombQuestion,
  pickBombQuestion,
  topicOf,
} from '../domain/bomb-question';
import {
  BOMB_ANSWER_MS,
  BOMB_CHOOSE_MS,
  BOMB_LINK_MS,
  BOMB_SECONDS,
  BOMB_SEEN_MAX,
  BOMB_SHOWN_MS,
  BOMB_SKIPS,
  BOMB_START_MS,
  BOMB_TABLE_TURNS,
  BombResult,
  secondsLeft,
} from '../domain/bomb-rules';
import {
  Bomb,
  BombPhone,
  BombTurn,
  HeldQuestion,
  Thrower,
  throwerOf,
} from '../persistence/bomb.schemas';
import { BombClock } from './bomb-clock';
import { BombSwitch } from './bomb-switch';
import { BombTally } from './bomb-tally';

export type LinkState = 'none' | 'ok' | 'used' | 'expired' | 'unknown' | 'own';

export interface BombOffer {
  offerId: string;
  count: number;
  from: Thrower;
  /** Anything but `ok` came with a bomb of nobody's instead. */
  linkState: LinkState;
}

export interface AskedQuestion {
  prompt: string;
  options: { id: string; text: string }[];
  imageUrl: string | null;
  /** Something is taken off its picture, which comes back with the answer. */
  partial?: true;
}

export interface CaughtTurn {
  turnId: string;
  count: number;
  skipsLeft: number;
  question: AskedQuestion;
}

/** A skip's reply: the next question, and the skipped one's whole picture. */
export interface SkippedTurn extends CaughtTurn {
  skippedRevealUrl: string | null;
}

export interface OpenTurn {
  turnId: string;
  stage: 'caught' | 'answering' | 'throwing';
  count: number;
  skipsLeft: number;
  question: AskedQuestion | null;
  secondsLeft: number | null;
}

export interface BombVerdict {
  outcome: 'survived' | 'blew-up';
  correctOptionId: string;
  /** The whole picture, when the question's had something taken off it. */
  revealUrl: string | null;
  count: number;
  /** Nobody is locked any more. Kept for pages opened before that. */
  lockedUntil: null;
  regionPlace: RegionPlace | null;
}

export interface ThrowState {
  throwId: string;
  to: 'stranger' | 'friend';
  /** Of the one right after. */
  state: 'waiting' | 'caught' | 'survived' | 'blew-up' | 'expired';
  target: { name: string | null; region: BombRegion | null } | null;
  hops: { region: BombRegion | null }[];
  bomb: { count: number; blewUp: boolean };
  canName: boolean;
}

export interface BombMe {
  lockedUntil: null;
  region: BombPlace | null;
  regionFixed: boolean;
  openTurn: OpenTurn | null;
  news: ThrowState[];
}

/** The most hops one look at a throw answers with: the page draws the last. */
const HOPS_MAX = 60;
const NEWS_MS = 3 * 24 * 60 * 60_000;
const NEWS_MAX = 5;
/** A catch that never finished lets its phone go after this. */
const CATCHING_MS = 10_000;
/** An offer from مقمق, whose bomb is written once it is caught. */
const NEW = 'new-';

/**
 * Bombs going from phone to phone. Every change of hands is one conditional
 * write on the bomb itself, so of two phones reaching for it one gets it.
 */
@Injectable()
export class BombGame {
  constructor(
    @InjectModel(Bomb.name) private readonly bombs: Model<Bomb>,
    @InjectModel(BombTurn.name) private readonly turns: Model<BombTurn>,
    @InjectModel(BombPhone.name) private readonly phones: Model<BombPhone>,
    @Inject(BOMB_DECK) private readonly deck: readonly BombQuestion[],
    private readonly tally: BombTally,
    private readonly power: BombSwitch,
    private readonly clock: BombClock,
  ) {}

  async board() {
    const [settings, board] = await Promise.all([
      this.power.read(),
      this.tally.board(),
    ]);
    return { ...settings, ...board };
  }

  async me(phoneId: string): Promise<BombMe> {
    await this.mustBeOn();
    const phone = phoneKey(phoneId);
    const now = this.clock.now();
    const known = await this.phones.findById(phone, { seen: 0 }).lean();
    // First: it may end a turn whose time is up.
    const inHand = await this.inHand(known, now);
    const region = known?.region ?? null;
    return {
      lockedUntil: null,
      region,
      regionFixed: !!region && known?.regionDay === riyadhDay(now),
      openTurn: inHand ? openTurn(inHand, now) : null,
      news: await this.news(phone, now),
    };
  }

  async offer(phoneId: string, link?: string): Promise<BombOffer> {
    await this.mustBeOn();
    const phone = phoneKey(phoneId);
    const now = this.clock.now();
    const known = await this.phones.findById(phone, { seen: 0 }).lean();
    const inHand = await this.inHand(known, now);
    // Another page of this phone holds one: the same bomb.
    if (inHand) return offered(inHand, 'none');

    let linkState: LinkState = 'none';
    if (link) {
      const bomb = await this.byLink(link, phone, now);
      if (typeof bomb !== 'string') return offered(bomb, 'ok');
      linkState = bomb;
    }
    // Asked now: looking at what it held may have ended that turn.
    const owed =
      known && (await this.phones.exists({ _id: phone, owed: true }));
    const waiting = owed ? null : await this.show(phone, now);
    return waiting
      ? offered(waiting, linkState)
      : {
          offerId: NEW + randomUUID(),
          count: 0,
          from: throwerOf({}),
          linkState,
        };
  }

  async catch(
    phoneId: string,
    offerId: string,
    place: BombPlace | null,
  ): Promise<CaughtTurn> {
    await this.mustBeOn();
    const phone = phoneKey(phoneId);
    const now = this.clock.now();
    let known = await this.reserve(phone, now);
    const inHand = await this.inHand(known.phone, now);
    // What it held has just run out: free now, for one of its requests.
    if (!inHand && !known.mine) known = await this.reserve(phone, now);
    // The reply was lost and it asks again: the same turn.
    if (inHand?.state === 'held') return caught(inHand);
    // Pressed twice at once, or it has one to throw first.
    if (inHand || !known.mine) throw new BombRefusal('BOMB_BUSY');

    try {
      const day = riyadhDay(now);
      const fixed = known.phone?.regionDay === day && known.phone.region;
      const kept = fixed || place;
      const region = regionOf(kept);
      const question = pickBombQuestion(this.deck, new Set(known.phone?.seen));
      const deadline = new Date(now.getTime() + BOMB_START_MS);
      const taken = {
        state: 'held' as const,
        phone,
        turnId: randomUUID(),
        question: heldQuestion(question),
        topics: [topicOf(question)],
        deadline,
      };
      const bomb = offerId.startsWith(NEW)
        ? (
            await this.bombs.create({
              _id: randomUUID(),
              count: 0,
              hops: 1,
              since: now,
              ...taken,
            })
          ).toObject()
        : await this.take(offerId, phone, now, taken);
      if (!bomb) throw new BombRefusal('BOMB_OFFER_GONE');
      await Promise.all([
        this.turns.create({
          _id: taken.turnId,
          bombId: bomb._id,
          hop: bomb.hops,
          phone,
          at: now,
          ...(region ? { region } : {}),
        }),
        this.phones.updateOne(
          { _id: phone },
          {
            $set: {
              bombId: bomb._id,
              busyUntil: deadline,
              ...(kept ? { region: kept, regionDay: day } : {}),
            },
            $unset: { owed: 1 },
            $push: { seen: { $each: [question.id], $slice: -BOMB_SEEN_MAX } },
          },
        ),
      ]);
      this.tally.count('catch');
      return caught(bomb);
    } catch (error) {
      await this.phones
        .updateOne(
          { _id: phone, bombId: known.phone?.bombId ?? null },
          { $unset: { bombId: 1, busyUntil: 1 } },
        )
        .catch(() => undefined);
      throw error;
    }
  }

  /** The picture would not load: one other of its topic, before the clock. */
  async swap(
    phoneId: string,
    turnId: string,
    skipsLeft?: number,
  ): Promise<CaughtTurn> {
    const phone = phoneKey(phoneId);
    const now = this.clock.now();
    const mine = {
      turnId,
      phone,
      state: 'held' as const,
      deadline: { $gte: now },
      started: { $ne: true },
      swapped: { $ne: true },
      ...shown(skipsLeft),
      'question.picture': { $exists: true },
    };
    const swapped = await this.deal(phone, now, mine, { swapped: true });
    if (!swapped) throw new BombRefusal('BOMB_TURN_OVER');
    return caught(swapped);
  }

  /**
   * «تخطي»: another question, and its clock waits for it as after a catch. The
   * page says how many it had left, so that a press sent twice spends one.
   */
  async skip(
    phoneId: string,
    turnId: string,
    skipsLeft: number,
  ): Promise<SkippedTurn> {
    const phone = phoneKey(phoneId);
    const now = this.clock.now();
    const mine = {
      turnId,
      phone,
      state: 'held' as const,
      deadline: { $gte: now },
    };
    const skipped = await this.deal(phone, now, {
      ...mine,
      started: true,
      ...shown(skipsLeft),
    });
    if (skipped) {
      this.tally.count('skip');
      return afterSkip(skipped);
    }
    // This very press was served already: the question it gave.
    const held = await this.bombs
      .findOne({ ...mine, skipped: { $gt: BOMB_SKIPS - skipsLeft } })
      .lean();
    if (!held) throw new BombRefusal('BOMB_TURN_OVER');
    return afterSkip(held);
  }

  /** Once: asked again, the seconds that already run go on. */
  async start(
    phoneId: string,
    turnId: string,
    skipsLeft?: number,
  ): Promise<{ seconds: number }> {
    const phone = phoneKey(phoneId);
    const now = this.clock.now();
    const mine = {
      turnId,
      phone,
      state: 'held' as const,
      deadline: { $gte: now },
      ...shown(skipsLeft),
    };
    const deadline = new Date(now.getTime() + BOMB_ANSWER_MS);
    const { matchedCount } = await this.bombs.updateOne(
      { ...mine, started: { $ne: true } },
      { $set: { started: true, deadline } },
    );
    if (!matchedCount && !(await this.bombs.exists(mine)))
      throw new BombRefusal('BOMB_TURN_OVER');
    return { seconds: BOMB_SECONDS };
  }

  async answer(
    phoneId: string,
    turnId: string,
    optionId: string | null,
    skipsLeft?: number,
  ): Promise<BombVerdict> {
    const phone = phoneKey(phoneId);
    const now = this.clock.now();
    const bomb = await this.bombs
      .findOne({ turnId, phone, state: 'held', ...shown(skipsLeft) })
      .lean();
    if (bomb) {
      await this.settle(
        bomb,
        optionId === null || now > bomb.deadline!
          ? 'late'
          : optionId === String(bomb.question!.correct)
            ? 'right'
            : 'wrong',
        now,
      );
    }
    // Read back, so that a request sent twice hears the same thing.
    const turn = await this.turns.findOne({ _id: turnId, phone }).lean();
    if (!turn?.result) throw new BombRefusal('BOMB_TURN_OVER');
    return {
      outcome: turn.result === 'right' ? 'survived' : 'blew-up',
      correctOptionId: String(turn.correct),
      revealUrl: turn.reveal ?? null,
      count: turn.count ?? 0,
      lockedUntil: null,
      regionPlace: turn.moved ?? null,
    };
  }

  async throwTo(
    phoneId: string,
    turnId: string,
    target: { to: 'stranger' } | { to: 'friend'; name: string },
  ): Promise<{ throwId: string; link: string | null }> {
    const phone = phoneKey(phoneId);
    const now = this.clock.now();
    const mine = { _id: turnId, phone, result: 'right' };
    const turn = await this.turns.findOne(mine).lean();
    if (!turn) throw new BombRefusal('BOMB_TURN_OVER');
    const { to } = target;
    if (!turn.thrown) {
      const link =
        to === 'friend' ? randomBytes(9).toString('base64url') : undefined;
      const name = to === 'friend' ? target.name : undefined;
      if (await this.release(turn, now, to, link, name)) {
        this.tally.count(`throw-${to}`);
        return { throwId: turnId, link: link ?? null };
      }
    }
    // Pressed twice, or it had already gone to strangers by itself.
    const done = turn.thrown ? turn : await this.turns.findOne(mine).lean();
    if (done?.thrown !== to) throw new BombRefusal('BOMB_TURN_OVER');
    return { throwId: turnId, link: done.token ?? null };
  }

  async follow(phoneId: string, throwId: string): Promise<ThrowState> {
    const turn = await this.turns
      .findOne({
        _id: throwId,
        phone: phoneKey(phoneId),
        thrown: { $exists: true },
      })
      .lean();
    if (!turn) throw new BombRefusal('BOMB_TURN_OVER');
    const [state] = await this.throwStates([turn], this.clock.now());
    return state;
  }

  async seen(phoneId: string, throwIds: string[]): Promise<void> {
    await this.turns.updateMany(
      { _id: { $in: throwIds }, phone: phoneKey(phoneId) },
      { $set: { seen: true } },
    );
  }

  /**
   * «اعترف» for the one it blew up on, «أنا رميتها» for the one who threw it
   * there. Once each: `name` has already been screened.
   */
  async name(
    phoneId: string,
    turnId: string,
    role: 'lost' | 'threw',
    name: string,
  ): Promise<{ name: string; shown: boolean }> {
    const own = {
      _id: turnId,
      phone: phoneKey(phoneId),
      ...(role === 'lost'
        ? { result: { $in: ['wrong', 'late'] } }
        : { outcome: 'blew' }),
    };
    const { matchedCount } = await this.turns.updateOne(
      // The same name again is a reply that was lost.
      { ...own, $or: [{ name: { $exists: false } }, { name }] },
      { $set: { name } },
    );
    if (!matchedCount) throw new BombRefusal('BOMB_TURN_OVER');
    return { name, shown: await this.tally.rename(turnId, name) };
  }

  /** The last names given, newest first. */
  async names() {
    const rows = await this.turns
      .find({ name: { $gt: '' } }, { name: 1, at: 1, result: 1 })
      .sort({ at: -1 })
      .limit(50)
      .lean();
    return rows.map(({ _id, name, at, result }) => ({
      turnId: _id,
      name: name!,
      at,
      role: result === 'right' ? ('threw' as const) : ('lost' as const),
    }));
  }

  /** Left empty, not absent: the same phone cannot write another. */
  async clearName(turnId: string): Promise<void> {
    await Promise.all([
      this.turns.updateOne(
        { _id: turnId, name: { $exists: true } },
        { $set: { name: '' } },
      ),
      this.bombs.updateMany(
        { 'from.turnId': turnId },
        { $unset: { 'from.name': 1 } },
      ),
    ]);
    await this.tally.rename(turnId);
  }

  /** Ends the turns nobody answered and the throws nobody chose. */
  async settleOverdue(): Promise<void> {
    const now = this.clock.now();
    const overdue = await this.bombs
      .find({
        state: { $in: ['held', 'choosing'] },
        deadline: { $lt: now },
      })
      .limit(500)
      .lean();
    for (const bomb of overdue) {
      if (bomb.state === 'held') await this.settle(bomb, 'late', now);
      else {
        const turn = await this.turns.findById(bomb.turnId).lean();
        if (turn) await this.release(turn, now, 'stranger');
      }
    }
  }

  /**
   * Another question for a turn, if it still is as `mine` says: of the same
   * topic for a picture that would not load, and of a new one for a skip.
   */
  private async deal(
    phone: string,
    now: Date,
    mine: FilterQuery<Bomb>,
    { swapped = false } = {},
  ): Promise<Bomb | null> {
    const [bomb, known] = await Promise.all([
      this.bombs.findOne(mine, { question: 1, topics: 1 }).lean(),
      this.phones.findById(phone, { seen: 1 }).lean(),
    ]);
    if (!bomb) return null;
    // A question from before there were topics has none to stay with.
    const { topics: shown = [] } = bomb;
    const question = pickBombQuestion(this.deck, new Set(known?.seen), {
      ...(swapped ? { topic: shown.at(-1) } : { shown }),
      not: bomb.question?.id,
    });
    const deadline = new Date(now.getTime() + BOMB_START_MS);
    const held = { question: heldQuestion(question), deadline };
    const topic = topicOf(question);
    const whole = bomb.question?.reveal;
    const dealt = await this.bombs
      .findOneAndUpdate(
        mine,
        swapped
          ? {
              $set: {
                ...held,
                swapped,
                topics: [...shown.slice(0, -1), topic],
              },
            }
          : {
              $set: {
                ...held,
                topics: [...shown, topic],
                ...(whole ? { skippedReveal: whole } : {}),
              },
              $inc: { skipped: 1 },
              $unset: {
                started: 1,
                swapped: 1,
                ...(whole ? {} : { skippedReveal: 1 }),
              },
            },
        { new: true },
      )
      .lean();
    if (!dealt) return null;
    await this.phones.updateOne(
      { _id: phone },
      {
        $set: { busyUntil: deadline },
        $push: { seen: { $each: [question.id], $slice: -BOMB_SEEN_MAX } },
      },
    );
    return dealt;
  }

  private async mustBeOn(): Promise<void> {
    if (!(await this.power.on())) throw new BombRefusal('BOMB_OFF');
  }

  /**
   * The bomb this phone holds or has not thrown yet, after ending it if its
   * time is up.
   */
  private async inHand(
    phone: BombPhone | null,
    now: Date,
  ): Promise<Bomb | undefined> {
    if (!phone?.bombId) return undefined;
    const bomb = await this.bombs
      .findOne({
        _id: phone.bombId,
        phone: phone._id,
        state: { $in: ['held', 'choosing'] },
      })
      .lean();
    if (!bomb) return undefined;
    if (bomb.deadline! >= now) return bomb;
    if (bomb.state === 'choosing') {
      const turn = await this.turns.findById(bomb.turnId).lean();
      if (turn) await this.release(turn, now, 'stranger');
    } else {
      await this.settle(bomb, 'late', now);
    }
    return undefined;
  }

  /** Holds the phone for one catch, unless it is in one already. */
  private async reserve(
    phone: string,
    now: Date,
  ): Promise<{ mine: boolean; phone: BombPhone | null }> {
    try {
      const row = await this.phones
        .findOneAndUpdate(
          {
            _id: phone,
            $or: [{ busyUntil: null }, { busyUntil: { $lt: now } }],
          },
          {
            $set: { busyUntil: new Date(now.getTime() + CATCHING_MS), at: now },
          },
          { upsert: true, new: true },
        )
        .lean();
      return { mine: true, phone: row };
    } catch (error) {
      if ((error as { code?: number }).code !== 11000) throw error;
      return { mine: false, phone: await this.phones.findById(phone).lean() };
    }
  }

  /** The oldest waiting bomb, kept for this phone for a minute. */
  private async show(phone: string, now: Date): Promise<Bomb | null> {
    const freeAt = new Date(now.getTime() + BOMB_SHOWN_MS);
    const mine = await this.bombs
      .findOneAndUpdate(
        { ...strangerFilter(phone), shownTo: phone, freeAt: { $gt: now } },
        { $set: { freeAt } },
        { new: true },
      )
      .lean();
    return (
      mine ??
      this.bombs
        .findOneAndUpdate(
          { ...strangerFilter(phone), freeAt: { $lte: now } },
          { $set: { shownTo: phone, freeAt } },
          { new: true, sort: { since: 1 } },
        )
        .lean()
    );
  }

  /** The bomb it was offered, unless its minute passed and another has it. */
  private take(
    bombId: string,
    phone: string,
    now: Date,
    taken: Partial<Bomb>,
  ): Promise<Bomb | null> {
    return this.bombs
      .findOneAndUpdate(
        {
          _id: bombId,
          state: 'waiting',
          'from.phone': { $ne: phone },
          $or: [
            // Its id is told to those who opened the link, and nobody else.
            {
              to: 'friend',
              since: { $gte: new Date(now.getTime() - BOMB_LINK_MS) },
            },
            {
              to: 'stranger',
              passed: { $ne: phone },
              $or: [{ shownTo: phone }, { freeAt: { $lte: now } }],
            },
          ],
        },
        {
          $set: taken,
          $inc: { hops: 1 },
          $unset: {
            token: 1,
            shownTo: 1,
            freeAt: 1,
            started: 1,
            swapped: 1,
            skipped: 1,
            skippedReveal: 1,
          },
        },
        { new: true },
      )
      .lean();
  }

  private async byLink(
    token: string,
    phone: string,
    now: Date,
  ): Promise<Bomb | LinkState> {
    const bomb = await this.bombs.findOne({ token }).lean();
    if (!bomb) {
      return (await this.turns.exists({ token })) ? 'used' : 'unknown';
    }
    if (bomb.from?.phone === phone) return 'own';
    return bomb.since.getTime() < now.getTime() - BOMB_LINK_MS
      ? 'expired'
      : bomb;
  }

  /** Ends a turn, unless another request ended it first. */
  private async settle(
    bomb: Bomb,
    result: BombResult,
    now: Date,
  ): Promise<void> {
    const phone = bomb.phone!;
    const survived = result === 'right';
    const choose = new Date(now.getTime() + BOMB_CHOOSE_MS);
    const kept = await this.bombs
      .findOneAndUpdate(
        {
          _id: bomb._id,
          turnId: bomb.turnId,
          state: 'held',
          // Skipped since it was read: this result is about another question.
          skipped: bomb.skipped ?? null,
        },
        survived
          ? {
              $set: { state: 'choosing', deadline: choose },
              $unset: { question: 1 },
              $addToSet: { passed: phone },
              $inc: { count: bomb.passed.includes(phone) ? 0 : 1 },
            }
          : {
              $set: { state: 'done' },
              $unset: { question: 1, deadline: 1 },
            },
        { new: true },
      )
      .lean();
    if (!kept) return;
    // A turn nobody answered ended when its time did, not when we looked.
    const at = now > bomb.deadline! ? bomb.deadline! : now;
    const day = riyadhDay(at);
    const { count } = kept;
    const own = await this.turns
      .findById(bomb.turnId, { region: 1, at: 1 })
      .lean();
    const { firstToday, counted } = await this.endOn(phone, day, {
      ...(own?.region ? { region: own.region } : {}),
      caughtAt: own?.at,
      choose: survived ? choose : undefined,
    });
    const [moved] = await Promise.all([
      this.tally.ended(day, {
        survived,
        count,
        firstToday,
        ...(counted && own?.region ? { region: own.region } : {}),
      }),
      survived ? undefined : this.tally.last(at, bomb),
      bomb.from &&
        this.turns.updateOne(
          { _id: bomb.from.turnId },
          { $set: { outcome: survived ? 'survived' : 'blew' } },
        ),
    ]);
    // Last: whoever reads the turn's result finds the rest done.
    await this.turns.updateOne(
      { _id: bomb.turnId },
      {
        $set: {
          result,
          count,
          correct: bomb.question!.correct,
          ...(bomb.question!.reveal ? { reveal: bomb.question!.reveal } : {}),
          ...(moved ? { moved } : {}),
        },
      },
    );
    this.tally.count(result);
  }

  /**
   * One turn's end on its phone, in one write. Until `choose` a survivor has it
   * in hand; without that it went off, and the phone is free for a new one,
   * unless it is already catching again. What the day may count of this turn
   * comes from the phone as it was before it.
   */
  private async endOn(
    phone: string,
    day: string,
    turn: { region?: BombRegion; caughtAt?: Date; choose?: Date },
  ): Promise<{ firstToday: boolean; counted: boolean }> {
    const { region, caughtAt, choose } = turn;
    const still = { $eq: ['$at', caughtAt] };
    const before = await this.phones
      .findOneAndUpdate(
        { _id: phone },
        [
          {
            $set: {
              ...(region
                ? {
                    tableDay: day,
                    tableTurns: {
                      $cond: [
                        { $eq: ['$tableDay', day] },
                        { $add: ['$tableTurns', 1] },
                        1,
                      ],
                    },
                  }
                : {}),
              ...(choose
                ? { busyUntil: choose }
                : {
                    blewDay: day,
                    owed: true,
                    bombId: { $cond: [still, '$$REMOVE', '$bombId'] },
                    busyUntil: { $cond: [still, '$$REMOVE', '$busyUntil'] },
                  }),
            },
          },
        ],
        { new: false, projection: { seen: 0 } },
      )
      .lean();
    const turns = before?.tableDay === day ? (before.tableTurns ?? 0) : 0;
    return {
      firstToday: before?.blewDay !== day && before?.lockedDay !== day,
      counted: !!region && turns < BOMB_TABLE_TURNS,
    };
  }

  /** From a survivor's hands to whoever is next. */
  private async release(
    turn: BombTurn,
    now: Date,
    to: 'stranger' | 'friend',
    token?: string,
    name?: string,
  ): Promise<boolean> {
    const thrown = await this.bombs
      .findOneAndUpdate(
        { _id: turn.bombId, turnId: turn._id, state: 'choosing' },
        {
          $set: {
            state: 'waiting',
            to,
            since: now,
            freeAt: now,
            from: {
              turnId: turn._id,
              phone: turn.phone,
              ...(turn.region ? { region: turn.region } : {}),
              ...(name ? { name } : {}),
            },
            ...(token ? { token } : {}),
          },
          $unset: { phone: 1, turnId: 1, deadline: 1, shownTo: 1 },
        },
      )
      .lean();
    if (!thrown) return false;
    await Promise.all([
      this.turns.updateOne(
        { _id: turn._id },
        {
          $set: {
            thrown: to,
            thrownAt: now,
            ...(token ? { token } : {}),
            ...(name ? { name } : {}),
          },
        },
      ),
      this.phones.updateOne(
        { _id: turn.phone, bombId: turn.bombId },
        { $unset: { bombId: 1, busyUntil: 1 } },
      ),
    ]);
    return true;
  }

  /** This phone's last throws that came to something and were not told. */
  private async news(phone: string, now: Date): Promise<ThrowState[]> {
    const turns = await this.turns
      .find({
        phone,
        at: { $gt: new Date(now.getTime() - NEWS_MS) },
        seen: { $ne: true },
        $or: [
          { outcome: { $exists: true } },
          {
            thrown: 'friend',
            thrownAt: { $lt: new Date(now.getTime() - BOMB_LINK_MS) },
          },
        ],
      })
      .sort({ at: -1 })
      .limit(NEWS_MAX)
      .lean();
    // A link caught in its last minute is not over yet.
    return (await this.throwStates(turns, now)).filter(
      ({ state }) => state !== 'caught',
    );
  }

  private async throwStates(
    turns: BombTurn[],
    now: Date,
  ): Promise<ThrowState[]> {
    if (!turns.length) return [];
    const [bombs, after] = await Promise.all([
      this.bombs
        .find(
          { _id: { $in: turns.map(({ bombId }) => bombId) } },
          { count: 1, state: 1 },
        )
        .lean(),
      this.turns
        .find(
          {
            $or: turns.map(({ bombId, hop }) => ({
              bombId,
              hop: { $gt: hop, $lte: hop + HOPS_MAX },
            })),
          },
          { bombId: 1, hop: 1, region: 1, result: 1, name: 1, count: 1 },
        )
        .sort({ hop: 1 })
        .lean(),
    ]);
    return turns.map((turn) => {
      const bomb = bombs.find(({ _id }) => _id === turn.bombId);
      const hops = after.filter(
        ({ bombId, hop }) => bombId === turn.bombId && hop > turn.hop,
      );
      const [next] = hops;
      const expired =
        turn.thrown === 'friend' &&
        turn.thrownAt!.getTime() < now.getTime() - BOMB_LINK_MS;
      return {
        throwId: turn._id,
        to: turn.thrown!,
        state: !next
          ? expired
            ? ('expired' as const)
            : ('waiting' as const)
          : !next.result
            ? ('caught' as const)
            : next.result === 'right'
              ? ('survived' as const)
              : ('blew-up' as const),
        target: next
          ? {
              // Their own only when it blew up on them: a survivor's name was
              // for the friend they threw it on.
              name: (next.result !== 'right' && next.name) || null,
              region: next.region ?? null,
            }
          : null,
        hops: hops.map(({ region }) => ({ region: region ?? null })),
        bomb: {
          count: bomb?.count ?? turn.count ?? 0,
          blewUp: bomb?.state === 'done',
        },
        canName: turn.outcome === 'blew' && turn.name === undefined,
      };
    });
  }
}

export type BombRefusalCode =
  | 'BOMB_OFF'
  | 'BOMB_OFFER_GONE'
  | 'BOMB_TURN_OVER'
  | 'BOMB_NAME_REFUSED'
  | 'BOMB_BUSY';

/** Something asked for that this phone cannot have now. */
export class BombRefusal extends Error {
  constructor(readonly code: BombRefusalCode) {
    super(code);
  }
}

/** The start of a hash: a bomb keeps one for every phone it passed. */
function phoneKey(phoneId: string): string {
  return miniMatchControllerId(phoneId).replace('phone:', '').slice(0, 24);
}

/** Waiting for anybody but the one who threw it and those it passed. */
function strangerFilter(phone: string): FilterQuery<Bomb> {
  return {
    state: 'waiting',
    to: 'stranger',
    'from.phone': { $ne: phone },
    passed: { $ne: phone },
  };
}

function heldQuestion(question: BombQuestion): HeldQuestion {
  return {
    id: question.id,
    prompt: question.prompt,
    ...dealBombQuestion(question),
    picture: question.picture,
    ...(question.reveal ? { reveal: question.reveal } : {}),
  };
}

/** Field by field: the right choice and the whole picture are in there too. */
function asked({
  prompt,
  options,
  picture,
  reveal,
}: HeldQuestion): AskedQuestion {
  return {
    prompt,
    options: options.map((text, index) => ({ id: String(index), text })),
    imageUrl: picture ?? null,
    ...(reveal ? { partial: true as const } : {}),
  };
}

const skipsLeftOf = ({ skipped = 0 }: Bomb) =>
  Math.max(0, BOMB_SKIPS - skipped);

/**
 * The question the page speaks of, by how many skips it had left: a request
 * about one that was skipped since finds nothing. Older pages do not say.
 */
const shown = (skipsLeft?: number): FilterQuery<Bomb> =>
  skipsLeft === undefined ? {} : { skipped: BOMB_SKIPS - skipsLeft || null };

const caught = (bomb: Bomb): CaughtTurn => ({
  turnId: bomb.turnId!,
  count: bomb.count,
  skipsLeft: skipsLeftOf(bomb),
  question: asked(bomb.question!),
});

const afterSkip = (bomb: Bomb): SkippedTurn => ({
  ...caught(bomb),
  skippedRevealUrl: bomb.skippedReveal ?? null,
});

function openTurn(bomb: Bomb, now: Date): OpenTurn {
  const { turnId, count, question, started, deadline } = bomb;
  return {
    turnId: turnId!,
    stage: !question ? 'throwing' : started ? 'answering' : 'caught',
    count,
    skipsLeft: skipsLeftOf(bomb),
    question: question ? asked(question) : null,
    secondsLeft: question && started ? secondsLeft(deadline!, now) : null,
  };
}

const offered = (bomb: Bomb, linkState: LinkState): BombOffer => ({
  offerId: bomb._id,
  count: bomb.count,
  from: throwerOf(bomb),
  linkState,
});
