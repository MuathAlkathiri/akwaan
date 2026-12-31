import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { randomBytes, randomUUID } from 'crypto';
import type { FilterQuery, Model } from 'mongoose';
import { miniMatchControllerId } from '../../match/domain/mini-match';
import { riyadhDay } from '../../trial-counter/trial-counter.domain';
import type { BombCity } from '../domain/bomb-city';
import {
  BombQuestion,
  dealBombQuestion,
  pickBombQuestion,
} from '../domain/bomb-question';
import {
  BOMB_CHOOSE_MS,
  BOMB_LINK_MS,
  BOMB_SEEN_MAX,
  BOMB_SHOWN_MS,
  BombResult,
  secondsLeft,
  turnMs,
} from '../domain/bomb-rules';
import {
  Bomb,
  BombPhone,
  BombTurn,
  HeldQuestion,
} from '../persistence/bomb.schemas';
import { BombClock } from './bomb-clock';
import { BombQuestions } from './bomb-questions';
import { BombSwitch } from './bomb-switch';
import { BombBoard, BombTally } from './bomb-tally';

/** Why a friend's link gave a bomb of nobody's instead. */
export type BombNotice = 'used' | 'expired' | 'unknown' | 'own';

export type BombFrom =
  | { kind: 'maqmaq' }
  | { kind: 'stranger'; city?: BombCity }
  | { kind: 'friend'; name?: string };

export interface ShownBomb {
  /** Nothing when مقمق throws it: it exists once it is caught. */
  id?: string;
  count: number;
  from: BombFrom;
}

/** What became of this phone's last throw. */
export interface BombNews {
  turnId: string;
  outcome: 'survived' | 'blew';
  name?: string;
  canClaim: boolean;
  /** The bomb now: how many it passed, and whether it is over. */
  count: number;
  over: boolean;
}

export type OpenedBomb =
  | { enabled: false }
  | ({ enabled: true; board: BombBoard; news?: BombNews } & (
      | { stage: 'locked' }
      | { stage: 'choose'; turnId: string; count: number }
      | { stage: 'bomb'; bomb: ShownBomb; notice?: BombNotice }
    ));

export interface AskedQuestion {
  turnId: string;
  count: number;
  seconds: number;
  prompt: string;
  options: string[];
  picture?: string;
}

export type CaughtBomb =
  | { enabled: false }
  | { enabled: true; stage: 'locked' }
  | { enabled: true; stage: 'choose'; turnId: string; count: number }
  | ({ enabled: true; stage: 'question'; notice?: BombNotice } & AskedQuestion);

export interface FollowedThrow {
  state: 'waiting' | 'moving' | 'done';
  count: number;
  hops: { city?: BombCity }[];
  end?: { name?: string; direct: boolean; canClaim: boolean };
}

/** The most hops one look at a throw answers with: the page draws the last. */
const HOPS_MAX = 60;
const NEWS_MS = 3 * 24 * 60 * 60_000;
/** A catch that never finished lets its phone go after this. */
const CATCHING_MS = 10_000;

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
    private readonly questions: BombQuestions,
    private readonly tally: BombTally,
    private readonly power: BombSwitch,
    private readonly clock: BombClock,
  ) {}

  async open(phoneId: string, token?: string): Promise<OpenedBomb> {
    if (!(await this.ready())) return { enabled: false };
    this.tally.count('open');
    if (token) this.tally.count('friend-open');
    const phone = phoneKey(phoneId);
    const now = this.clock.now();
    const [board, news, known] = await Promise.all([
      this.tally.board(),
      this.news(phone, now),
      this.phones.findById(phone, { seen: 0 }).lean(),
    ]);
    const common = {
      enabled: true as const,
      board,
      ...(news ? { news } : {}),
    };
    const inHand = await this.inHand(known, now);
    if (inHand === 'locked') return { ...common, stage: 'locked' };
    if (inHand?.state === 'choosing')
      return {
        ...common,
        stage: 'choose',
        turnId: inHand.turnId!,
        count: inHand.count,
      };
    // Still answering, in a page that was reloaded: the same bomb.
    if (inHand) return { ...common, stage: 'bomb', bomb: shown(inHand) };

    let notice: BombNotice | undefined;
    if (token) {
      const link = await this.byLink(token, phone, now);
      if (typeof link !== 'string')
        return { ...common, stage: 'bomb', bomb: shown(link) };
      notice = link;
    }
    const waiting = await this.show(phone, now);
    return {
      ...common,
      stage: 'bomb',
      bomb: waiting
        ? shown(waiting)
        : { count: 0, from: { kind: 'maqmaq' as const } },
      ...(notice ? { notice } : {}),
    };
  }

  async catch(input: {
    phoneId: string;
    bombId?: string;
    token?: string;
    city?: BombCity;
  }): Promise<CaughtBomb> {
    if (!(await this.ready())) return { enabled: false };
    const phone = phoneKey(input.phoneId);
    const now = this.clock.now();
    const known = await this.reserve(phone, now);
    const inHand = await this.inHand(known.phone, now);
    if (inHand === 'locked') return { enabled: true, stage: 'locked' };
    if (inHand?.state === 'choosing')
      return {
        enabled: true,
        stage: 'choose',
        turnId: inHand.turnId!,
        count: inHand.count,
      };
    if (inHand)
      return {
        enabled: true,
        stage: 'question',
        ...asked(inHand, secondsLeft(inHand.deadline!, now)),
      };
    // Pressed twice at once: the other press is still on its way.
    if (!known.mine) throw new BombRefusal('busy');

    try {
      const question = pickBombQuestion(
        await this.questions.all(),
        new Set(known.phone?.seen),
      )!;
      const held = heldQuestion(question);
      const deadline = new Date(now.getTime() + turnMs(!!held.picture));
      const taken = {
        state: 'held' as const,
        phone,
        turnId: randomUUID(),
        question: held,
        deadline,
      };
      let notice: BombNotice | undefined;
      let bomb: Bomb | null = null;
      if (input.token) {
        bomb = await this.take(linkFilter(input.token, phone, now), taken);
        if (!bomb) {
          const link = await this.byLink(input.token, phone, now);
          notice = typeof link === 'string' ? link : 'used';
        }
      } else if (input.bombId) {
        bomb =
          (await this.take(
            {
              ...strangerFilter(phone),
              _id: input.bombId,
              $or: [{ shownTo: phone }, { freeAt: { $lte: now } }],
            },
            taken,
          )) ??
          // Its minute passed and somebody else has it: the next one.
          (await this.take(
            { ...strangerFilter(phone), freeAt: { $lte: now } },
            taken,
          ));
      }
      bomb ??= (
        await this.bombs.create({
          _id: randomUUID(),
          count: 0,
          hops: 1,
          since: now,
          ...taken,
        })
      ).toObject();
      await Promise.all([
        this.turns.create({
          _id: taken.turnId,
          bombId: bomb._id,
          hop: bomb.hops,
          phone,
          at: now,
          ...(input.city ? { city: input.city } : {}),
        }),
        this.phones.updateOne(
          { _id: phone },
          {
            $set: { bombId: bomb._id, busyUntil: deadline },
            $push: { seen: { $each: [question.id], $slice: -BOMB_SEEN_MAX } },
          },
        ),
      ]);
      this.tally.count('catch');
      return {
        enabled: true,
        stage: 'question',
        ...asked(bomb, secondsLeft(deadline, now)),
        ...(notice ? { notice } : {}),
      };
    } catch (error) {
      await this.phones
        .updateOne({ _id: phone, bombId: null }, { $unset: { busyUntil: 1 } })
        .catch(() => undefined);
      throw error;
    }
  }

  /** The picture would not load: one question without, and its own seconds. */
  async swap(phoneId: string, turnId: string): Promise<AskedQuestion> {
    const phone = phoneKey(phoneId);
    const now = this.clock.now();
    const mine = {
      turnId,
      phone,
      state: 'held' as const,
      deadline: { $gte: now },
      swapped: { $ne: true },
      'question.picture': { $exists: true },
    };
    const [bomb, known, pool] = await Promise.all([
      this.bombs.findOne(mine).lean(),
      this.phones.findById(phone).lean(),
      this.questions.all(),
    ]);
    const question = pickBombQuestion(pool, new Set(known?.seen), {
      withoutPicture: true,
    });
    if (!bomb || !question) throw new BombRefusal('missing');
    const deadline = new Date(now.getTime() + turnMs(false));
    const swapped = await this.bombs
      .findOneAndUpdate(
        mine,
        {
          $set: { question: heldQuestion(question), deadline, swapped: true },
        },
        { new: true },
      )
      .lean();
    if (!swapped) throw new BombRefusal('missing');
    await this.phones.updateOne(
      { _id: phone },
      {
        $set: { busyUntil: deadline },
        $push: { seen: { $each: [question.id], $slice: -BOMB_SEEN_MAX } },
      },
    );
    return asked(swapped, secondsLeft(deadline, now));
  }

  async answer(
    phoneId: string,
    turnId: string,
    choice: number | null,
  ): Promise<{ result: BombResult; count: number }> {
    const phone = phoneKey(phoneId);
    const now = this.clock.now();
    const bomb = await this.bombs
      .findOne({ turnId, phone, state: 'held' })
      .lean();
    if (bomb) {
      const result =
        choice === null || now > bomb.deadline!
          ? 'late'
          : choice === bomb.question!.correct
            ? 'right'
            : 'wrong';
      const settled = await this.settle(bomb, result, now);
      if (settled) return settled;
    }
    // Answered already: a request sent twice hears the same thing.
    const turn = await this.turns.findOne({ _id: turnId, phone }).lean();
    if (!turn?.result) throw new BombRefusal('missing');
    return { result: turn.result, count: turn.count ?? 0 };
  }

  async throwTo(
    phoneId: string,
    turnId: string,
    to: 'stranger' | 'friend',
    name?: string,
  ): Promise<{ to: 'stranger' } | { to: 'friend'; token: string }> {
    const phone = phoneKey(phoneId);
    const now = this.clock.now();
    const turn = await this.turns.findOne({ _id: turnId, phone }).lean();
    if (turn?.result !== 'right') throw new BombRefusal('missing');
    if (!turn.thrown) {
      const token =
        to === 'friend' ? randomBytes(9).toString('base64url') : undefined;
      const thrown = await this.release(turn, now, to, token, name);
      if (thrown) {
        this.tally.count(to === 'friend' ? 'throw-friend' : 'throw-stranger');
        return token ? { to: 'friend', token } : { to: 'stranger' };
      }
    }
    // Pressed twice, or it had already gone to strangers by itself.
    const done = turn.thrown
      ? turn
      : await this.turns.findOne({ _id: turnId }).lean();
    return done?.token
      ? { to: 'friend', token: done.token }
      : { to: 'stranger' };
  }

  async follow(turnId: string): Promise<FollowedThrow> {
    const turn = await this.turns.findById(turnId).lean();
    if (!turn?.thrown) throw new BombRefusal('missing');
    const [bomb, hops] = await Promise.all([
      this.bombs.findById(turn.bombId, { count: 1, state: 1 }).lean(),
      this.turns
        .find({ bombId: turn.bombId, hop: { $gt: turn.hop } })
        .sort({ hop: 1 })
        .limit(HOPS_MAX)
        .lean(),
    ]);
    const last = hops.at(-1);
    const over = !!last?.result && last.result !== 'right';
    return {
      state: over ? 'done' : hops.length ? 'moving' : 'waiting',
      count: bomb?.count ?? last?.count ?? turn.count ?? 0,
      // Where a friend is stays with the friend.
      hops: hops.map(({ city }) =>
        city && turn.thrown === 'stranger' ? { city } : {},
      ),
      ...(over
        ? {
            end: {
              ...(last.name ? { name: last.name } : {}),
              direct: hops.length === 1,
              canClaim: hops.length === 1 && turn.name === undefined,
            },
          }
        : {}),
    };
  }

  /**
   * «اعترف» for the one it blew up on, «أنا رميتها» for the one who threw it
   * there. Once each: `name` has already been screened.
   */
  async name(
    phoneId: string,
    turnId: string,
    name: string,
  ): Promise<{ name: string; shown: boolean }> {
    const own = {
      _id: turnId,
      phone: phoneKey(phoneId),
      $or: [{ result: { $in: ['wrong', 'late'] } }, { outcome: 'blew' }],
    };
    const named = await this.turns
      .findOneAndUpdate(
        { ...own, name: { $exists: false } },
        { $set: { name } },
      )
      .lean();
    if (!named) {
      throw new BombRefusal(
        (await this.turns.exists(own)) ? 'named' : 'missing',
      );
    }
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

  private async ready(): Promise<boolean> {
    return (await this.power.on()) && (await this.questions.all()).length > 0;
  }

  /**
   * The bomb this phone holds or has not thrown yet, after ending it if its
   * time is up; or that the phone is locked for the day.
   */
  private async inHand(
    phone: BombPhone | null,
    now: Date,
  ): Promise<Bomb | 'locked' | undefined> {
    if (!phone) return undefined;
    const locked = (day?: string) => day === riyadhDay(now);
    if (locked(phone.lockedDay)) return 'locked';
    if (!phone.bombId) return undefined;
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
      return undefined;
    }
    await this.settle(bomb, 'late', now);
    return locked(riyadhDay(bomb.deadline!)) ? 'locked' : undefined;
  }

  /** Holds the phone for one catch, unless it is locked or in one already. */
  private async reserve(
    phone: string,
    now: Date,
  ): Promise<{ mine: boolean; phone: BombPhone | null }> {
    try {
      const row = await this.phones
        .findOneAndUpdate(
          {
            _id: phone,
            lockedDay: { $ne: riyadhDay(now) },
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

  private take(
    filter: FilterQuery<Bomb>,
    taken: Pick<Bomb, 'phone' | 'turnId' | 'question' | 'deadline' | 'state'>,
  ): Promise<Bomb | null> {
    return this.bombs
      .findOneAndUpdate(
        filter,
        {
          $set: taken,
          $inc: { hops: 1 },
          $unset: { token: 1, shownTo: 1, freeAt: 1, swapped: 1 },
        },
        { new: true, sort: { since: 1 } },
      )
      .lean();
  }

  private async byLink(
    token: string,
    phone: string,
    now: Date,
  ): Promise<Bomb | BombNotice> {
    const bomb = await this.bombs.findOne({ token }).lean();
    if (!bomb) {
      return (await this.turns.exists({ token })) ? 'used' : 'unknown';
    }
    if (bomb.from?.phone === phone) return 'own';
    return bomb.since.getTime() < now.getTime() - BOMB_LINK_MS
      ? 'expired'
      : bomb;
  }

  /** Ends a turn. Nothing when another request ended it first. */
  private async settle(
    bomb: Bomb,
    result: BombResult,
    now: Date,
  ): Promise<{ result: BombResult; count: number } | undefined> {
    const phone = bomb.phone!;
    const held = {
      _id: bomb._id,
      turnId: bomb.turnId,
      state: 'held' as const,
    };
    // A turn nobody answered ended when its time did, not when we looked.
    const at = now > bomb.deadline! ? bomb.deadline! : now;
    const day = riyadhDay(at);
    if (result === 'right') {
      const choose = new Date(now.getTime() + BOMB_CHOOSE_MS);
      const kept = await this.bombs
        .findOneAndUpdate(
          held,
          {
            $set: { state: 'choosing', deadline: choose },
            $unset: { question: 1 },
            $addToSet: { passed: phone },
            $inc: { count: bomb.passed.includes(phone) ? 0 : 1 },
          },
          { new: true },
        )
        .lean();
      if (!kept) return undefined;
      await Promise.all([
        this.endTurn(bomb, result, kept.count),
        this.phones.updateOne({ _id: phone }, { $set: { busyUntil: choose } }),
        this.tally.survived(day, kept.count),
      ]);
      this.tally.count('right');
      return { result, count: kept.count };
    }
    const ended = await this.bombs
      .findOneAndUpdate(held, {
        $set: { state: 'done' },
        $unset: { question: 1, deadline: 1 },
      })
      .lean();
    if (!ended) return undefined;
    await Promise.all([
      this.endTurn(bomb, result, bomb.count),
      this.phones.updateOne(
        { _id: phone },
        { $set: { lockedDay: day }, $unset: { bombId: 1, busyUntil: 1 } },
      ),
      this.tally.exploded(day, at, bomb),
    ]);
    this.tally.count(result);
    return { result, count: bomb.count };
  }

  private async endTurn(bomb: Bomb, result: BombResult, count: number) {
    await Promise.all([
      this.turns.updateOne({ _id: bomb.turnId }, { $set: { result, count } }),
      bomb.from &&
        this.turns.updateOne(
          { _id: bomb.from.turnId },
          {
            $set: {
              outcome: result === 'right' ? 'survived' : 'blew',
              nextTurnId: bomb.turnId,
            },
          },
        ),
    ]);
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
              ...(turn.city ? { city: turn.city } : {}),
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

  private async news(phone: string, now: Date): Promise<BombNews | undefined> {
    const turn = await this.turns
      .findOne({
        phone,
        at: { $gt: new Date(now.getTime() - NEWS_MS) },
        outcome: { $exists: true },
      })
      .sort({ at: -1 })
      .lean();
    if (!turn?.outcome) return undefined;
    const [bomb, next] = await Promise.all([
      this.bombs.findById(turn.bombId, { count: 1, state: 1 }).lean(),
      this.turns.findById(turn.nextTurnId, { name: 1 }).lean(),
    ]);
    return {
      turnId: turn._id,
      outcome: turn.outcome,
      ...(turn.outcome === 'blew' && next?.name ? { name: next.name } : {}),
      canClaim: turn.outcome === 'blew' && turn.name === undefined,
      count: bomb?.count ?? turn.count ?? 0,
      over: !bomb || bomb.state === 'done',
    };
  }
}

/** Something asked for that is not this phone's to have. */
export class BombRefusal extends Error {
  constructor(readonly reason: 'missing' | 'busy' | 'named') {
    super(reason);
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

function linkFilter(
  token: string,
  phone: string,
  now: Date,
): FilterQuery<Bomb> {
  return {
    token,
    state: 'waiting',
    since: { $gte: new Date(now.getTime() - BOMB_LINK_MS) },
    'from.phone': { $ne: phone },
  };
}

function heldQuestion(question: BombQuestion): HeldQuestion {
  return {
    id: question.id,
    prompt: question.prompt,
    ...dealBombQuestion(question),
    ...(question.picture ? { picture: question.picture } : {}),
  };
}

/** Field by field: the right choice is in the same object. */
function asked(bomb: Bomb, seconds: number): AskedQuestion {
  const { prompt, options, picture } = bomb.question!;
  return {
    turnId: bomb.turnId!,
    count: bomb.count,
    seconds,
    prompt,
    options,
    ...(picture ? { picture } : {}),
  };
}

function shown({ _id, count, from, to }: Bomb): ShownBomb {
  return {
    ...(from ? { id: _id } : {}),
    count,
    from: !from
      ? { kind: 'maqmaq' }
      : to === 'friend'
        ? { kind: 'friend', ...(from.name ? { name: from.name } : {}) }
        : { kind: 'stranger', ...(from.city ? { city: from.city } : {}) },
  };
}
