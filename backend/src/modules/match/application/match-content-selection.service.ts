import { Inject, Injectable, Optional } from '@nestjs/common';
import {
  MATCH_REPOSITORY,
  MatchRepository,
} from '../persistence/match.repository';
import { ContentItemRepository } from '../../world-content/persistence/content-item.repository';
import { MatchBoardPositionKey } from '../domain/match-board-position-key';
import {
  ContentExposureScope,
  ContentExposureService,
  MatchContentExhaustedError,
} from './content-exposure.service';
import { MatchDomainError } from '../domain/match.errors';
import { ScopeRepository } from '../../world-content/persistence/scope.repository';
import type { ContentItem } from '../../world-content/schemas/content-item.schema';
import { ideaKeyOf } from '../../world-content/domain/same-idea';
import { isTextCardPayload } from '../../world-content/domain/bomb-content.policy';
import { ContentMediaType } from '../../world-content/domain/world-content.constants';
import { drawTagsOf, songTagsOf } from '../../world-content/domain/draw-tags';
import { drawPeopleOf } from '../../world-content/domain/draw-people';
import { pictureKindOf } from '../../world-content/domain/subject-presentation';
import { DrawPeopleReader } from '../persistence/draw-people.reader';
import {
  MatchChallengeLaunchRequirements,
  MatchSelectableContentItem,
} from './challenge-launcher.registry';

/** Other seeds a draw that repeats somebody is tried with. */
const PEOPLE_RETRIES = 12;

/** Who the items of one draw show or play, and who was met already. */
interface DrawPeople {
  /** Everyone in each item of the pool, by its id; an item without is left out. */
  of: ReadonlyMap<string, readonly string[]>;
  /** How often this Match met each of them. */
  met: ReadonlyMap<string, number>;
  /** In how many of this pool's items the account met each of them before. */
  seen: ReadonlyMap<string, number>;
}

/** What decides one position's candidate pool. */
type PoolInput = {
  worldId: string;
  selectedScopeIds: string[];
  challengeTypeId: string;
  requirements: Pick<MatchChallengeLaunchRequirements, 'isPlayableItem'>;
  usedContentItemIds: string[];
  exposureScope?: ContentExposureScope;
  now?: Date;
  /**
   * What `listEligible` gave for these Scopes or more, in place of reading it
   * again. For a check before a Match exists; a launch never passes it.
   */
  candidates?: readonly MatchSelectableContentItem[];
};

/**
 * Choosing the content one board position will play.
 *
 * The player never picks ContentItems and never sees their ids: the host chooses a
 * *position*, and the server draws the content for it. Everything the draw is
 * allowed to consider comes from that one occurrence — its World, its four Scopes,
 * and the mechanic configured in that position — so two occurrences of the same
 * World can never borrow each other's content.
 *
 * The draw is deterministic in the position, not in the clock: the same Match and
 * the same position always produce the same set, so a retried launch cannot end up
 * playing different content than the attempt it is retrying.
 */
@Injectable()
export class MatchContentSelector {
  /** Whether a Match is a replay. Fixed at creation, so safe to remember. */
  private readonly replayMatches = new Map<string, boolean>();

  constructor(
    private readonly items: ContentItemRepository,
    private readonly exposures: ContentExposureService,
    private readonly scopes: ScopeRepository,
    @Optional()
    @Inject(MATCH_REPOSITORY)
    private readonly matches?: MatchRepository,
    @Optional()
    private readonly people?: DrawPeopleReader,
  ) {}

  /**
   * The server-side guard of the replay rule (owner, 2026-12-21): a replay
   * Match plays only what its source played, so nothing may ever be drawn
   * for it. Every caller already avoids this; refusing here makes a missed
   * caller a loud failure rather than a new question on screen.
   */
  private async assertNotReplay(matchId: string): Promise<void> {
    if (!this.matches) return;
    let replay = this.replayMatches.get(matchId);
    if (replay === undefined) {
      const match = await this.matches.findById(matchId);
      if (!match) return;
      replay = match.isReplay;
      if (this.replayMatches.size >= 2000) this.replayMatches.clear();
      this.replayMatches.set(matchId, replay);
    }
    if (replay) {
      throw new MatchDomainError(
        'MATCH_REPLAY_DRAW_REFUSED',
        'A replay plays only the questions of its original match; nothing is drawn for it',
      );
    }
  }

  async select(input: {
    matchId: string;
    occurrenceIndex: number;
    worldId: string;
    /** This occurrence's four Scopes, and nothing else. */
    selectedScopeIds: string[];
    slotKey: Parameters<typeof MatchBoardPositionKey.of>[1];
    challengeTypeId: string;
    requirements: MatchChallengeLaunchRequirements;
    /** Items this occurrence has already played. */
    usedContentItemIds: string[];
    /**
     * Whose content history to respect, when the caller could resolve an owner.
     *
     * An additional eligibility constraint, applied after every existing one —
     * World, Scope, compatibility, readiness and the mechanic's own payload rules
     * all still decide first, and exposure only removes what survived them. The
     * ledger is asked here rather than by the caller because the candidate set is
     * already in hand, so the check costs one indexed read over a bounded list.
     */
    exposureScope?: ContentExposureScope;
    now?: Date;
    /**
     * For a mechanic that draws one item per turn (المرحلة, Moving XO): which
     * turn this is, and how many turns stay on one Scope. Without it, every such
     * draw reuses the same seeded Scope order and keeps taking the first Scope.
     */
    scopeTurn?: ScopeTurn;
    /**
     * What each challenge already launched in this occurrence asked, one list
     * per challenge ({@link Match.playedContentByChallenge}). The Scopes that
     * appeared in the fewest of them go first. Order only: a caller that just
     * asks whether a position can be filled leaves it out.
     */
    playedChallenges?: readonly (readonly string[])[];
    /**
     * Everything this Match asked so far, in every World of it: a player or a
     * singer met there comes again only when nobody new is left (owner,
     * 2027-01-01). Order only, so a caller that just asks whether a position
     * can be filled leaves it out.
     */
    matchContentItemIds?: readonly string[];
    candidates?: PoolInput['candidates'];
  }): Promise<string[]> {
    if (!input.candidates) await this.assertNotReplay(input.matchId);
    const required = input.requirements.contentItemCount;
    const { eligible, seen } = await this.pool(input);
    // Kept separate from `eligible` so a shortage can say *why*: a catalog that
    // never had enough is a different problem from an account that has seen it
    // all, and only the second is a per-account product state.
    const playable = eligible.filter((item) => !seen.has(item.id));
    const spentByAccount = eligible.length - playable.length;

    /**
     * Never silently repeat. A pool that only falls short once exposure is
     * applied is reported as account exhaustion, with the numbers a product
     * surface would need, rather than being quietly topped up with seen content.
     */
    const refuse = (
      need: number,
      have: number,
      /** What there would be if this account had seen nothing. */
      unspent = have + spentByAccount,
    ): never => {
      if (spentByAccount > 0 && unspent >= need) {
        throw new MatchContentExhaustedError(
          `This account has already seen every remaining item for this mechanic in World occurrence ${input.occurrenceIndex}: ${have} unseen of ${need} needed, ${spentByAccount} already seen`,
          {
            challengeTypeKey: input.exposureScope!.challengeTypeKey,
            required: need,
            unseenAvailable: have,
            alreadySeen: spentByAccount,
          },
        );
      }
      throw new MatchDomainError(
        'MATCH_INSUFFICIENT_PLAYABLE_CONTENT',
        `World occurrence ${input.occurrenceIndex} has ${have} playable ContentItems left for this challenge, which needs ${need}`,
      );
    };

    const positionKey = MatchBoardPositionKey.of(
      input.occurrenceIndex,
      input.slotKey,
    ).value;
    const appearances = await this.scopeAppearances(input.playedChallenges);
    const people = await this.drawPeople(
      eligible,
      seen,
      input.matchContentItemIds,
    );
    const strata = input.requirements.selectionStrata;
    if (strata) {
      const met = new Map(people?.met);
      // Shared by the strata: a Scope that gave the easy question waits while
      // another can give the hard one.
      const taken = new Map<string, number>();
      const families = new Map<string, number>();
      // Each stratum is drawn independently, and a stratum that cannot be
      // filled fails the launch with the same shortage error as any other —
      // before a runtime exists, so nothing is left half-owned.
      const chosen: string[] = [];
      for (const stratum of strata.strata) {
        const bucket = playable.filter(
          (item) => strata.stratumOf(item) === stratum,
        );
        if (bucket.length < strata.perStratum) {
          const seenInStratum = eligible.filter(
            (item) => seen.has(item.id) && strata.stratumOf(item) === stratum,
          ).length;
          // Same rule as `refuse`: exhaustion only when the account's own
          // history is what makes it short, never when nobody could fill it.
          if (
            seenInStratum > 0 &&
            bucket.length + seenInStratum >= strata.perStratum
          ) {
            throw new MatchContentExhaustedError(
              `This account has already seen the remaining stage ${stratum} content for this mechanic: ${bucket.length} unseen of ${strata.perStratum} needed, ${seenInStratum} already seen`,
              {
                challengeTypeKey: input.exposureScope!.challengeTypeKey,
                required: strata.perStratum,
                unseenAvailable: bucket.length,
                alreadySeen: seenInStratum,
              },
            );
          }
          throw new MatchDomainError(
            'MATCH_INSUFFICIENT_PLAYABLE_CONTENT',
            `World occurrence ${input.occurrenceIndex} has ${bucket.length} playable ContentItems for stage ${stratum}, which needs ${strata.perStratum}`,
          );
        }
        chosen.push(
          ...this.draw(
            bucket,
            strata.perStratum,
            `${positionKey}#${stratum}`,
            input.matchId,
            {
              selectedScopeIds: input.selectedScopeIds,
              appearances,
              taken,
              families,
              ...(people ? { people: { ...people, met } } : {}),
            },
          ),
        );
      }
      return chosen;
    }

    const minimumUsable = Math.max(
      required,
      input.requirements.minimumUsableContentItems ?? required,
    );
    const cap = input.requirements.maxMatchingItems;
    const effectiveCapacity = (items: MatchSelectableContentItem[]): number => {
      if (!cap) return items.length;
      const maxMatching = Math.max(0, cap.max);
      let matching = 0;
      let nonMatching = 0;
      for (const item of items) {
        if (cap.predicate(item)) matching += 1;
        else nonMatching += 1;
      }
      return nonMatching + Math.min(matching, maxMatching);
    };
    const playableCapacity = effectiveCapacity(playable);
    if (playableCapacity < minimumUsable) {
      if (cap) {
        const eligibleCapacity = effectiveCapacity(eligible);
        if (
          eligibleCapacity > playableCapacity &&
          eligibleCapacity >= minimumUsable
        ) {
          throw new MatchContentExhaustedError(
            `This account has already seen every remaining item for this mechanic in World occurrence ${input.occurrenceIndex}: ${playableCapacity} unseen of ${minimumUsable} needed, ${spentByAccount} already seen`,
            {
              challengeTypeKey: input.exposureScope!.challengeTypeKey,
              required: minimumUsable,
              unseenAvailable: playableCapacity,
              alreadySeen: spentByAccount,
            },
          );
        }
        throw new MatchDomainError(
          'MATCH_INSUFFICIENT_PLAYABLE_CONTENT',
          `World occurrence ${input.occurrenceIndex} has ${playableCapacity} playable ContentItems left for this challenge, which needs ${minimumUsable}`,
        );
      }
      refuse(minimumUsable, playable.length);
    }

    // A mechanic with a range asks for what it prefers and plays what there is.
    // The floor above is what decided whether it may start at all.
    const target = Math.max(
      required,
      Math.min(
        input.requirements.preferredContentItemCount ?? required,
        playableCapacity,
      ),
    );
    const askedFamilies = input.scopeTurn
      ? await this.askedFamilies(playable, input.usedContentItemIds)
      : new Map<string, number>();
    const drawBy = (
      items: MatchSelectableContentItem[],
      scopeAppearances: ReadonlyMap<string, number> | undefined,
      varyFamilies: boolean,
      spreadPeople: boolean,
      seedKey = positionKey,
    ): string[] =>
      this.draw(items, target, seedKey, input.matchId, {
        selectedScopeIds: input.selectedScopeIds,
        scopeTurn: input.scopeTurn,
        maxMatchingItems: cap,
        subjectGuard: input.requirements.subjectGuard,
        appearances: scopeAppearances,
        ...(varyFamilies ? { families: new Map(askedFamilies) } : {}),
        ...(people && spreadPeople
          ? { people: { ...people, met: new Map(people.met) } }
          : {}),
      });
    // Under a subject guard the order can decide how many items fit together.
    // Scope balance and family variety are preferences: where they leave the
    // draw short, it is tried without one, then without both — the orders the
    // board's readiness check used among them — and the longest is played.
    // Families are given up before the Scopes, and people after both.
    const draw = (items: MatchSelectableContentItem[]): string[] => {
      let longest: string[] = [];
      for (const spreadPeople of people ? [true, false] : [false]) {
        for (const scopeOrder of appearances.size
          ? [appearances, undefined]
          : [undefined]) {
          for (const varyFamilies of [true, false]) {
            const by = (seedKey?: string) =>
              drawBy(items, scopeOrder, varyFamilies, spreadPeople, seedKey);
            const drawn = by();
            if (drawn.length >= target)
              return people && spreadPeople && !input.scopeTurn
                ? fewestRepeats(drawn, people, (attempt) =>
                    by(`${positionKey}~${attempt}`),
                  )
                : drawn;
            if (drawn.length > longest.length) longest = drawn;
          }
        }
      }
      return longest;
    };
    // A song's opening beside its singer gives the answer away, whichever
    // challenge asked first. A preference: with too little else left, the
    // question is asked rather than the challenge refused. A mechanic with a
    // range plays a shorter run instead, down to its floor.
    const played = await this.playedSongs(playable, input.usedContentItemIds);
    const apart = played.size
      ? draw(
          playable.filter((item) => !item.songTags?.some((t) => played.has(t))),
        )
      : [];
    const drawn =
      played.size && apart.length >= required ? apart : draw(playable);
    // The subject guard can leave a draw short with items enough: three places
    // left, all of them in one country.
    if (drawn.length < required) {
      refuse(required, drawn.length, draw(eligible).length);
    }
    if (!cap?.oneIn) return drawn;
    const matching = new Set(
      playable.filter((item) => cap.predicate(item)).map((item) => item.id),
    );
    return mixMatchingItems(drawn, matching, cap.oneIn, required);
  }

  /**
   * How many items each of the occurrence's Scopes still has unseen for this
   * mechanic: the same pool the draw uses — World, Scope, compatibility,
   * readiness, the mechanic's own payload rules, and this account's history —
   * counted per Scope instead of drawn. Every selected Scope is answered, an
   * empty one with 0.
   */
  async unseenByScope(input: PoolInput): Promise<Map<string, number>> {
    const { eligible, seen } = await this.pool(input);
    const counts = new Map(input.selectedScopeIds.map((id) => [id, 0]));
    for (const item of eligible) {
      if (seen.has(item.id)) continue;
      counts.set(item.scopeId, (counts.get(item.scopeId) ?? 0) + 1);
    }
    return counts;
  }

  /**
   * Every item that could fill this position whoever plays: the draw's own
   * pool without anybody's history, as plain objects that may be kept.
   */
  async listEligible(
    input: Omit<PoolInput, 'exposureScope' | 'candidates'>,
  ): Promise<MatchSelectableContentItem[]> {
    return this.eligible(input, (document) => document.toObject());
  }

  /** These items without the ones this account may not be shown again. */
  async withoutSeen(
    items: readonly MatchSelectableContentItem[],
    exposureScope: ContentExposureScope,
    now: Date,
  ): Promise<MatchSelectableContentItem[]> {
    const unseen = new Set(
      await this.exposures.selectable(
        exposureScope,
        items.map((item) => item.id),
        now,
      ),
    );
    return items.filter((item) => unseen.has(item.id));
  }

  /** The songs this occurrence already asked about, when the pool has any. */
  private async playedSongs(
    pool: readonly MatchSelectableContentItem[],
    usedContentItemIds: readonly string[],
  ): Promise<Set<string>> {
    if (!usedContentItemIds.length || !pool.some((item) => item.songTags))
      return new Set();
    const used = await this.items.findByIds(usedContentItemIds);
    return new Set(used.flatMap((item) => songTagsOf(item)));
  }

  /**
   * Who the pool shows or plays, when it has anybody and the caller said what
   * the Match asked. Nobody: the draw is the one it always was.
   */
  private async drawPeople(
    pool: readonly MatchSelectableContentItem[],
    seen: ReadonlySet<string>,
    matchContentItemIds: readonly string[] | undefined,
  ): Promise<DrawPeople | undefined> {
    if (!this.people || !matchContentItemIds) return undefined;
    if (!pool.some((item) => item.people?.length)) return undefined;
    const ids = [...new Set(matchContentItemIds)];
    const [name, asked] = await Promise.all([
      this.people.namer(),
      ids.length ? this.items.findByIds(ids) : [],
    ]);
    const of = new Map<string, readonly string[]>();
    const before = new Map<string, number>();
    for (const item of pool) {
      if (!item.people?.length) continue;
      const people = name(item.people);
      if (!people.length) continue;
      of.set(item.id, people);
      if (seen.has(item.id)) countEach(before, people);
    }
    const met = new Map<string, number>();
    for (const item of asked) countEach(met, name(drawPeopleOf(item)));
    return of.size ? { of, met, seen: before } : undefined;
  }

  /**
   * How often each family was asked in the turns already played, for a
   * mechanic that draws one question a turn: its draws share no memory, only
   * the list of what was shown.
   */
  private async askedFamilies(
    pool: readonly MatchSelectableContentItem[],
    usedContentItemIds: readonly string[],
  ): Promise<Map<string, number>> {
    const asked = new Map<string, number>();
    if (!usedContentItemIds.length || !pool.some((item) => item.familyKey))
      return asked;
    for (const item of await this.items.findByIds([...usedContentItemIds]))
      countFamily(asked, item.metadata?.familyKey);
    return asked;
  }

  /**
   * In how many of this occurrence's challenges each Scope appeared.
   *
   * Challenges, not questions: القنبلة shows up to thirty pictures and المرحلة
   * asks one a turn, so a count of questions would let one of them decide the
   * order of the whole World. Appearing is what a player notices.
   */
  private async scopeAppearances(
    playedChallenges: readonly (readonly string[])[] = [],
  ): Promise<Map<string, number>> {
    const appearances = new Map<string, number>();
    const ids = [...new Set(playedChallenges.flat())];
    if (!ids.length) return appearances;
    const scopeOf = new Map(
      (await this.items.findByIds(ids)).map((item) => [
        String(item._id),
        String(item.scopeId),
      ]),
    );
    for (const challenge of playedChallenges) {
      for (const scopeId of new Set(challenge.map((id) => scopeOf.get(id)))) {
        if (!scopeId) continue;
        appearances.set(scopeId, (appearances.get(scopeId) ?? 0) + 1);
      }
    }
    return appearances;
  }

  private async eligible(
    input: PoolInput,
    read: (document: ContentItem) => SelectableDocument = (document) =>
      document,
  ): Promise<MatchSelectableContentItem[]> {
    const used = new Set(input.usedContentItemIds);
    if (input.candidates) {
      const selected = new Set(input.selectedScopeIds);
      return input.candidates.filter(
        (item) => selected.has(item.scopeId) && !used.has(item.id),
      );
    }
    const [documents, scopes] = await Promise.all([
      this.items.listPlayableForOccurrence({
        worldId: input.worldId,
        scopeIds: input.selectedScopeIds,
        challengeTypeId: input.challengeTypeId,
      }),
      this.scopes.findByIds(input.selectedScopeIds),
    ]);
    const scopeSlugs = new Map(
      scopes.map((scope) => [String(scope._id), scope.slug]),
    );

    return documents
      .map((document) =>
        toMatchSelectable(
          read(document),
          scopeSlugs.get(String(document.scopeId)),
        ),
      )
      .filter((item) => !used.has(item.id))
      .filter(
        (item) =>
          // The mechanic's own payload contract, declared by its launcher, so the
          // draw can never hand the runtime an item it will refuse.
          !input.requirements.isPlayableItem ||
          input.requirements.isPlayableItem(item),
      );
  }

  /** The candidate pool of one position, and which of it this account has seen. */
  private async pool(input: PoolInput): Promise<{
    eligible: MatchSelectableContentItem[];
    seen: Set<string>;
  }> {
    const eligible = await this.eligible(input);
    const unseen = new Set(
      input.exposureScope
        ? await this.exposures.selectable(
            input.exposureScope,
            eligible.map((item) => item.id),
            input.now ?? new Date(),
          )
        : eligible.map((item) => item.id),
    );
    const seen = input.exposureScope
      ? new Set(eligible.map((item) => item.id).filter((id) => !unseen.has(id)))
      : new Set<string>();
    return { eligible, seen };
  }

  /**
   * Spreads the draw across the occurrence's Scopes (owner, 2026-12-26): every
   * item comes from the Scope that has given this challenge the fewest, so none
   * gives a second while another still has a usable first. Between equals, the
   * Scope that appeared in the fewest challenges of this World goes first, and
   * after that the seeded shuffle decides. Deliberately not a weighting engine.
   *
   * Inside the Scope whose turn it is, the next question is of the family this
   * challenge asked the fewest times (owner, 2026-12-29); between equals the
   * shuffle decides. It never changes which Scope or tier gives the question.
   *
   * Before all of that, inside a tier, comes a player or singer this Match has
   * not met (owner, 2027-01-01): a Scope with nobody new waits for the others.
   * Where a turn belongs to one Scope, that Scope stays first.
   *
   * Under a subject guard it may return fewer than `required`; the caller says why.
   */
  private draw(
    playable: MatchSelectableContentItem[],
    required: number,
    positionKey: string,
    matchId: string,
    rotation?: {
      selectedScopeIds: string[];
      scopeTurn?: ScopeTurn;
      maxMatchingItems?: MatchChallengeLaunchRequirements['maxMatchingItems'];
      subjectGuard?: MatchChallengeLaunchRequirements['subjectGuard'];
      /** Challenges of this World each Scope already appeared in. */
      appearances?: ReadonlyMap<string, number>;
      /** Items each Scope has given this challenge; shared between strata. */
      taken?: Map<string, number>;
      /**
       * Questions each family has given this challenge; shared between strata.
       * Left out, the draw does not look at families.
       */
      families?: Map<string, number>;
      /** Left out, the draw does not look at people. `met` grows with it. */
      people?: DrawPeople & { met: Map<string, number> };
    },
  ): string[] {
    const random = seededRandom(`${matchId}:${positionKey}`);
    const byScope = new Map<string, MatchSelectableContentItem[]>();
    for (const item of playable) {
      const bucket = byScope.get(item.scopeId) ?? [];
      bucket.push(item);
      byScope.set(item.scopeId, bucket);
    }
    const shuffled = shuffle([...byScope.keys()], random);
    const scopes = rotation?.scopeTurn
      ? turnScopeOrder(
          rotation.selectedScopeIds,
          rotation.scopeTurn,
          `${matchId}:${positionKey}`,
        ).filter((scopeId) => byScope.has(scopeId))
      : // The sort is stable, so equals keep their shuffled order.
        [...shuffled].sort(
          (left, right) =>
            (rotation?.appearances?.get(left) ?? 0) -
            (rotation?.appearances?.get(right) ?? 0),
        );
    // The items are shuffled in the seed's own order, so the balance changes
    // which Scopes are asked and never which of a Scope's questions is next.
    for (const scopeId of rotation?.scopeTurn ? scopes : shuffled) {
      byScope.set(scopeId, shuffle(byScope.get(scopeId) ?? [], random));
    }

    const selected: string[] = [];
    const cap = rotation?.maxMatchingItems;
    const maxMatching = cap ? Math.max(0, cap.max) : Infinity;
    let matchedCount = 0;
    // Subject keys of everything drawn, and of the guarded items drawn: a
    // guarded candidate may share no key with anything drawn, and nothing may
    // share a key with a guarded item already drawn. Kept across both tiers,
    // so an animal drawn fresh also blocks its «احتياطي» twin.
    const guard = rotation?.subjectGuard;
    const drawnKeys = new Set<string>();
    const guardedKeys = new Set<string>();
    const clashes = (candidate: MatchSelectableContentItem): boolean => {
      if (!guard) return false;
      const keys = guard.keysOf(candidate);
      const against = guard.guards(candidate) ? drawnKeys : guardedKeys;
      return keys.some((key) => against.has(key));
    };
    const taken = rotation?.taken ?? new Map<string, number>();
    const families = rotation?.families;
    const people = rotation?.people;
    const sumOf = (
      item: MatchSelectableContentItem,
      counts: ReadonlyMap<string, number> | undefined,
    ): number =>
      (people?.of.get(item.id) ?? []).reduce(
        (sum, person) => sum + (counts?.get(person) ?? 0),
        0,
      );
    const take = (item: MatchSelectableContentItem): void => {
      if (cap?.predicate(item)) matchedCount += 1;
      if (guard) {
        const keys = guard.keysOf(item);
        for (const key of keys) drawnKeys.add(key);
        if (guard.guards(item)) for (const key of keys) guardedKeys.add(key);
      }
      taken.set(item.scopeId, (taken.get(item.scopeId) ?? 0) + 1);
      if (families) countFamily(families, item.familyKey);
      if (people) countEach(people.met, people.of.get(item.id) ?? []);
      selected.push(item.id);
    };
    /**
     * The first of a bucket's `usable` items that repeats the fewest people,
     * then is of the least asked family, then shows whom the account met least.
     */
    const bestOf = (
      bucket: MatchSelectableContentItem[],
      usable: (item: MatchSelectableContentItem) => boolean,
    ): BucketPick | undefined => {
      let best: BucketPick | undefined;
      for (let index = 0; index < bucket.length; index += 1) {
        const item = bucket[index];
        const repeats = sumOf(item, people?.met);
        // An item without a family is a family of its own, so never asked yet.
        const asked = families?.get(ideaKeyOf(item.familyKey ?? '')) ?? 0;
        const seen = sumOf(item, people?.seen);
        const better =
          !best ||
          (repeats - best.repeats || asked - best.asked || seen - best.seen) <
            0;
        if (!better || !usable(item)) continue;
        best = { bucket, index, repeats, asked, seen };
        if (!repeats && !asked && !seen) break;
      }
      return best;
    };
    /** The best of these buckets; the earlier one where as few are repeated. */
    const pickFrom = (
      buckets: MatchSelectableContentItem[][],
      usable: (item: MatchSelectableContentItem) => boolean,
    ): MatchSelectableContentItem | undefined => {
      let best: BucketPick | undefined;
      for (const bucket of buckets) {
        const pick = bestOf(bucket, usable);
        if (pick && (!best || pick.repeats < best.repeats)) best = pick;
        if (best?.repeats === 0) break;
      }
      return best?.bucket.splice(best.index, 1)[0];
    };
    const isUsable = (candidate: MatchSelectableContentItem): boolean =>
      !(cap?.predicate(candidate) && matchedCount >= maxMatching) &&
      !clashes(candidate);
    /** `tiers` in order: a Scope gives from a later one only without an earlier. */
    const fillFrom = (
      ...tiers: Map<string, MatchSelectableContentItem[]>[]
    ): void => {
      while (selected.length < required) {
        const fewestFirst = [...scopes].sort(
          (left, right) => (taken.get(left) ?? 0) - (taken.get(right) ?? 0),
        );
        // A turn asks its own Scope, tier by tier, before the next one.
        const groups = rotation?.scopeTurn
          ? fewestFirst.flatMap((scopeId) =>
              tiers.map((buckets) => [buckets.get(scopeId) ?? []]),
            )
          : tiers.map((buckets) =>
              fewestFirst.map((scopeId) => buckets.get(scopeId) ?? []),
            );
        let item: MatchSelectableContentItem | undefined;
        for (const buckets of groups) {
          item = pickFrom(buckets, isUsable);
          if (item) break;
        }
        // Nothing usable is left here.
        if (!item) break;
        take(item);
      }
    };

    /**
     * «احتياطي» last (owner, 2026-12-11). Reserve items are drawn only once the
     * non-reserve ones cannot fill the challenge, and inside each tier the draw
     * stays random and spread across Scopes as before.
     *
     * A one-question-per-turn mechanic keeps its Scope first instead: the turn's
     * own Scope gives a reserve item before another Scope gives a fresh one,
     * because both teams meeting the same Scope is the rule that mechanic is
     * built on. The reserve item still comes after that Scope's fresh ones.
     */
    const tier = (fallback: boolean) =>
      new Map(
        [...byScope].map(([scopeId, bucket]) => [
          scopeId,
          bucket.filter((item) => Boolean(item.isFallback) === fallback),
        ]),
      );
    const fresh = tier(false);
    const reserve = tier(true);
    if (rotation?.scopeTurn) {
      fillFrom(fresh, reserve);
    } else {
      const targetPreferred =
        cap?.preferAtLeast && cap.preferAtLeast > 0
          ? Math.min(cap.preferAtLeast, maxMatching, required)
          : 0;
      const takePreferredFrom = (
        buckets: Map<string, MatchSelectableContentItem[]>,
      ): void => {
        if (!cap || targetPreferred <= 0) return;
        // With too few other Scopes to cover the challenge, the preferred item
        // comes from a Scope that can give nothing else.
        const givesOthers = (scopeId: string): boolean =>
          (buckets.get(scopeId) ?? []).some((item) => !cap.predicate(item));
        const others = scopes.filter(givesOthers);
        const order =
          others.length < required
            ? [...scopes.filter((id) => !givesOthers(id)), ...others]
            : scopes;
        const waiting = new Set(order);
        while (
          waiting.size &&
          matchedCount < targetPreferred &&
          selected.length < required
        ) {
          const item = pickFrom(
            [...waiting].map((scopeId) => buckets.get(scopeId) ?? []),
            (candidate) => cap.predicate(candidate) && !clashes(candidate),
          );
          if (!item) break;
          waiting.delete(item.scopeId);
          take(item);
        }
      };
      if (targetPreferred > 0) {
        takePreferredFrom(fresh);
        if (matchedCount < targetPreferred) takePreferredFrom(reserve);
      }
      fillFrom(fresh);
      fillFrom(reserve);
      if (targetPreferred > 0 && matchedCount > 0) {
        const ordered = shuffle(selected, random);
        selected.splice(0, selected.length, ...ordered);
      }
    }
    return selected;
  }
}

/** One item of a bucket, and what speaks against it. */
interface BucketPick {
  bucket: MatchSelectableContentItem[];
  index: number;
  repeats: number;
  asked: number;
  seen: number;
}

function countEach(counts: Map<string, number>, keys: readonly string[]): void {
  for (const key of keys) counts.set(key, (counts.get(key) ?? 0) + 1);
}

/**
 * `first`, or the draw of another seed that meets fewer people twice. Taking
 * the best question each time can still corner itself when one question plays
 * four singers. The seeds are fixed, so a retried launch finds the same one.
 */
function fewestRepeats(
  first: string[],
  people: DrawPeople,
  drawAgain: (attempt: number) => string[],
): string[] {
  const repeatsOf = (ids: readonly string[]): number => {
    const met = new Map(people.met);
    let repeats = 0;
    for (const id of ids) {
      const own = people.of.get(id) ?? [];
      for (const person of own) repeats += met.get(person) ?? 0;
      countEach(met, own);
    }
    return repeats;
  };
  let best = first;
  let fewest = repeatsOf(first);
  for (let attempt = 1; fewest && attempt <= PEOPLE_RETRIES; attempt += 1) {
    const drawn = drawAgain(attempt);
    const repeats = repeatsOf(drawn);
    if (drawn.length < first.length || repeats >= fewest) continue;
    best = drawn;
    fewest = repeats;
  }
  return best;
}

/**
 * One more question of this family's idea: «كم وصل المتسلق» after «كم باقي في
 * البطارية» is the same question to a player (`same-idea.ts`). An item without
 * a family is never counted.
 */
function countFamily(counts: Map<string, number>, familyKey?: string): void {
  if (!familyKey) return;
  const idea = ideaKeyOf(familyKey);
  counts.set(idea, (counts.get(idea) ?? 0) + 1);
}

/**
 * The draw with its matching items standing one in `oneIn`, from the start on:
 * a challenge that ends early has met them too. More than that share are left
 * out, unless the challenge would fall under `minimum` without them; then they
 * stand as far apart as they can. Each kind keeps its own drawn order.
 */
export function mixMatchingItems(
  drawn: readonly string[],
  matching: ReadonlySet<string>,
  oneIn: number,
  minimum: number,
): string[] {
  const others = drawn.filter((id) => !matching.has(id));
  const kept = drawn
    .filter((id) => matching.has(id))
    .slice(
      0,
      Math.max(
        Math.floor(others.length / (oneIn - 1)),
        minimum - others.length,
        0,
      ),
    );
  if (!kept.length || !others.length) return [...others, ...kept];
  const total = others.length + kept.length;
  const step = Math.min(oneIn, total / kept.length);
  const places = new Set(
    kept.map((_id, index) => Math.ceil((index + 1) * step) - 1),
  );
  let nextKept = 0;
  let nextOther = 0;
  return Array.from({ length: total }, (_unused, place) =>
    places.has(place) ? kept[nextKept++] : others[nextOther++],
  );
}

/** «القطها»: whether a clue is heard rather than read or seen. */
function hasSoundClue(payload: Record<string, unknown>): boolean {
  return (
    Array.isArray(payload.clues) &&
    (payload.clues as Array<{ media?: { type?: unknown } } | null>).some(
      (clue) =>
        clue?.media?.type === ContentMediaType.AUDIO ||
        clue?.media?.type === ContentMediaType.VIDEO,
    )
  );
}

/** What is read of a stored ContentItem. */
type SelectableDocument = {
  _id: unknown;
  worldId: unknown;
  scopeId: unknown;
  prompt?: unknown;
  answerPayload?: { mode?: string };
  media?: unknown;
  mechanicPayload?: Record<string, unknown>;
  metadata?: { entityId?: string; familyKey?: string };
  isFallback?: boolean;
};

/** A stored ContentItem as a launcher's `isPlayableItem` reads it. */
export function toMatchSelectable(
  document: SelectableDocument,
  scopeSlug?: string,
): MatchSelectableContentItem {
  const payload = document.mechanicPayload ?? {};
  const closestSlider =
    payload.closestSlider && typeof payload.closestSlider === 'object'
      ? (payload.closestSlider as { mode?: unknown })
      : undefined;
  const pictureKind = pictureKindOf(payload, document.metadata?.familyKey);
  const people = drawPeopleOf(document);
  return {
    id: String(document._id),
    worldId: String(document.worldId),
    scopeId: String(document.scopeId),
    answerMode: String(document.answerPayload?.mode ?? ''),
    ...(scopeSlug ? { scopeSlug } : {}),
    ...(document.prompt !== undefined ? { prompt: document.prompt } : {}),
    ...(document.answerPayload !== undefined
      ? { answerPayload: document.answerPayload }
      : {}),
    ...(document.media !== undefined ? { media: document.media } : {}),
    ...(typeof payload.comboStage === 'number'
      ? { comboStage: payload.comboStage }
      : {}),
    ...(typeof payload.marhalaDifficulty === 'string'
      ? { marhalaDifficulty: payload.marhalaDifficulty }
      : {}),
    // A record still carrying the retired four-piece payload gets no
    // version here, so the launcher's `isPlayableItem` never selects it.
    ...(payload.variant === 'odd-piece' && payload.version === 2
      ? {
          oddPieceVersion: 2 as const,
          ...(payload.difficulty === 'easy' ||
          payload.difficulty === 'medium' ||
          payload.difficulty === 'hard'
            ? { oddPieceDifficulty: payload.difficulty }
            : {}),
        }
      : {}),
    ...(hasSoundClue(payload) ? { soundClue: true } : {}),
    ...(typeof payload.variant === 'string'
      ? { mechanicVariant: payload.variant }
      : {}),
    ...(payload.variant === 'la-tahriqha'
      ? {
          laTahriqhaInputMode:
            payload.inputMode === 'typed'
              ? ('typed' as const)
              : ('cards' as const),
        }
      : {}),
    ...(typeof payload.authorSafetyConfirmation === 'boolean'
      ? { authorSafetyConfirmation: payload.authorSafetyConfirmation }
      : {}),
    ...(typeof closestSlider?.mode === 'string'
      ? { closestSliderMode: closestSlider.mode }
      : {}),
    ...(pictureKind ? { subjectPresentation: pictureKind } : {}),
    ...(drawTagsOf(payload).length ? { drawTags: drawTagsOf(payload) } : {}),
    ...(songTagsOf(document).length ? { songTags: songTagsOf(document) } : {}),
    ...(people.length ? { people } : {}),
    ...(isTextCardPayload(payload) ? { textCard: true } : {}),
    ...(payload.variant === 'travel-call' &&
    typeof payload.countryIso3 === 'string'
      ? { travelCallCountry: payload.countryIso3 }
      : {}),
    ...(payload.variant === 'eraser' && typeof payload.word === 'string'
      ? { eraserWord: payload.word }
      : {}),
    ...(document.metadata?.familyKey
      ? { familyKey: document.metadata.familyKey }
      : {}),
    ...(document.isFallback === true ? { isFallback: true } : {}),
  };
}

/**
 * A small deterministic generator, seeded by Match and board position.
 *
 * Deliberately not `Math.random`: the point is that the same position always draws
 * the same content, so a duplicate or retried launch request is indistinguishable
 * from the first one.
 */
/**
 * Turns that share one Scope in a one-question-per-turn mechanic: one per team,
 * so both teams meet the same Scope before it changes (owner, 2026-12-04).
 */
export const TURNS_PER_SCOPE = 2;

export interface ScopeTurn {
  /** 1-based turn of the challenge this draw serves. */
  turnNumber: number;
  /** Consecutive turns that share one Scope: 2, one per team. */
  turnsPerScope: number;
}

/**
 * The Scopes in the order this turn should try them.
 *
 * One fixed lap per Match position — shuffled once from the occurrence's own
 * Scopes, not from whichever still have items, so a Scope running dry never
 * reshuffles the others — rotated so each block of `turnsPerScope` turns leads
 * with the next Scope. The rest follow in lap order, which is where a turn
 * whose Scope has nothing left falls to.
 */
export function turnScopeOrder(
  selectedScopeIds: readonly string[],
  scopeTurn: ScopeTurn,
  seed: string,
): string[] {
  const lap = shuffle(
    [...new Set(selectedScopeIds)].sort(),
    seededRandom(`${seed}:scope-lap`),
  );
  if (!lap.length) return lap;
  const block = Math.floor(
    Math.max(0, scopeTurn.turnNumber - 1) /
      Math.max(1, scopeTurn.turnsPerScope),
  );
  const start = block % lap.length;
  return [...lap.slice(start), ...lap.slice(0, start)];
}

export function seededRandom(seed: string): () => number {
  let hash = 2166136261;
  for (let index = 0; index < seed.length; index += 1) {
    hash ^= seed.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  let state = hash >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

export function shuffle<T>(values: T[], random: () => number): T[] {
  const result = [...values];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const target = Math.floor(random() * (index + 1));
    [result[index], result[target]] = [result[target], result[index]];
  }
  return result;
}
