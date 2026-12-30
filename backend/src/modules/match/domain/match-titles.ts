import type {
  ChallengePlayerStats,
  ChallengeTitleStat,
} from './challenge-player-stats';

/**
 * The end-of-Match titles (batch 7, owner-approved 2026-12-18).
 *
 * Pure: everything is read from the Match's stored challenge results and the
 * session roster, so a refresh, a second screen and a late phone all get the
 * same answer and nothing is ever persisted for it.
 *
 * What each result contributes is written by its launcher into `details`
 * (see `challenge-player-stats.ts`): `playerStats` for the MVP, `titleStat`
 * for the mechanic's own title, and `teamCaptains`, copied from the session
 * when the challenge completed, for the "a team with a captain takes the title
 * as a team" rule. A result stored before any of these existed contributes
 * nothing, and a Match none of whose results carries player data has no
 * titles at all — `null`, never an error.
 */

export type TitleHolder =
  | {
      kind: 'player';
      participantId: string;
      name: string;
      avatarKey: string | null;
      teamId: string;
    }
  | { kind: 'team'; teamId: string; name: string };

export interface MatchTitle {
  key: string;
  modeKey: string;
  titleAr: string;
  holder: TitleHolder;
  statAr: string;
  value: number;
}

export interface MatchTitles {
  /** Shown one by one in this order; the MVP is not in this list. */
  awarded: MatchTitle[];
  mvp: { holder: TitleHolder; correct: number; statAr: string } | null;
}

export interface MatchTitlesResultInput {
  challengeKey: string;
  details: Record<string, unknown> | undefined;
  completedAt?: Date | string;
}

export interface TitlePlayerMove {
  participantId: string;
  fromTeamId: string;
  resultsBefore: number;
}

export interface MatchTitlesRoster {
  participants: ReadonlyArray<{
    id: string;
    displayName: string;
    avatarKey?: string | null;
    teamId?: string;
  }>;
  teams: ReadonlyArray<{
    id: string;
    name: string;
    /** The captain when the Match ended; decides whether the MVP is a team. */
    captainParticipantId?: string;
  }>;
}

type Holder = 'player' | 'team';

interface TitleRule {
  key: string;
  titleAr: string;
  /** Which end of the number wins: most answers, or fewest clues. */
  better: 'higher' | 'lower';
  /** How two values for one holder combine (two players of a team, two plays). */
  combine: 'sum' | 'max' | 'min';
  stat: (value: number, holder: Holder) => string;
}

const DUALS: Readonly<Record<string, string>> = {
  مرة: 'مرتين',
  جواب: 'جوابين',
  بطاقة: 'بطاقتين',
  خطوة: 'خطوتين',
  دليل: 'دليلين',
  ثانية: 'ثانيتين',
  تخمين: 'تخمينين',
  نقطة: 'نقطتين',
  'بطاقة خربانة': 'بطاقتين خربانة',
  'قطعة دخيلة': 'قطعتين دخيلتين',
};

/**
 * «3 أجوبة» but «14 جواب»: Arabic counts 3–10 take the plural, and two
 * takes the dual on its own («مرتين», not «2 مرة»).
 */
function counted(n: number, singular: string, plural: string): string {
  if (n === 2 && DUALS[singular]) return DUALS[singular];
  return `${n} ${n >= 3 && n <= 10 ? plural : singular}`;
}

/**
 * One title per mechanic. Every line is a noun phrase that reads the same
 * for a man, a woman or a team (owner, 2026-12-19): no gender is stored.
 */
export const MATCH_TITLE_RULES: Readonly<Record<string, TitleRule>> = {
  'read-your-opponent': {
    key: 'ryo-camera',
    titleAr: 'كاميرا مراقبة',
    better: 'higher',
    combine: 'sum',
    stat: (n) => `قراءة صح للخصم ${counted(n, 'مرة', 'مرات')}`,
  },
  bomb: {
    key: 'bomb-fridge',
    titleAr: 'الثلاجة',
    better: 'higher',
    combine: 'sum',
    stat: (n) => `${counted(n, 'جواب', 'أجوبة')} والقنبلة باليد`,
  },
  closest: {
    key: 'closest-mm',
    titleAr: 'بالمليمتر',
    better: 'higher',
    combine: 'sum',
    stat: (n) => `الأقرب ${counted(n, 'مرة', 'مرات')}`,
  },
  'top-5': {
    key: 'top5-illusion',
    titleAr: 'بياع الوهم',
    better: 'higher',
    combine: 'sum',
    stat: (n) => `${counted(n, 'بطاقة خربانة', 'بطاقات خربانة')} مدسوسة`,
  },
  combo: {
    key: 'combo-nobrakes',
    titleAr: 'بدون فرامل',
    better: 'higher',
    combine: 'max',
    stat: (n) => `أطول سلسلة: ${counted(n, 'جواب', 'أجوبة')} صح`,
  },
  marhala: {
    key: 'marhala-elevator',
    titleAr: 'الأصنصير',
    better: 'higher',
    combine: 'sum',
    stat: (n) => `${counted(n, 'خطوة', 'خطوات')} لفوق للفريق`,
  },
  'moving-xo': {
    key: 'xo-brain',
    titleAr: 'مخ ومخيخ',
    better: 'higher',
    combine: 'sum',
    stat: () => 'العلامة اللي حسمت اللعبة',
  },
  laqatha: {
    key: 'laqatha-lighthand',
    titleAr: 'يد خفيفة',
    better: 'lower',
    combine: 'min',
    stat: (n) => `لقطة صح من ${counted(n, 'دليل', 'أدلة')}`,
  },
  'first-note': {
    key: 'firstnote-radio',
    titleAr: 'راديو السيارة',
    better: 'lower',
    combine: 'min',
    stat: (n) => `أغنية من ${counted(n, 'ثانية', 'ثواني')}`,
  },
  'qassa-athar': {
    key: 'qassa-detective',
    titleAr: 'محقق الحارة',
    better: 'lower',
    combine: 'min',
    stat: (n) => `الجواب من ${counted(n, 'تخمين', 'تخمينات')}`,
  },
  'la-tahriqha': {
    key: 'latahriqha-chef',
    titleAr: 'شيف العزايم',
    better: 'higher',
    combine: 'sum',
    stat: (n) => `${counted(n, 'نقطة', 'نقاط')} من الأطباق`,
  },
  'travel-call': {
    key: 'travel-guide',
    titleAr: 'المرشد السياحي',
    better: 'higher',
    combine: 'sum',
    stat: (n) => `${counted(n, 'نقطة', 'نقاط')} من الرحلات`,
  },
  eraser: {
    key: 'eraser-artist',
    titleAr: 'فنان الجلسة',
    better: 'higher',
    combine: 'sum',
    stat: (n) => `${counted(n, 'نقطة', 'نقاط')} من الرسم والمسح`,
  },
  'odd-piece': {
    key: 'oddpiece-sixsix',
    titleAr: 'ستة على ستة',
    better: 'higher',
    combine: 'sum',
    stat: (n) => `${counted(n, 'قطعة دخيلة', 'قطع دخيلة')} انكشفت`,
  },
};

export function mvpStatAr(correct: number): string {
  return `${counted(correct, 'جواب', 'أجوبة')} صح في المباراة`;
}

const PLAYER = 'player:';
const TEAM = 'team:';

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function playerStatsOf(
  details: Record<string, unknown> | undefined,
): ChallengePlayerStats | undefined {
  const raw = details?.playerStats;
  if (!isRecord(raw)) return undefined;
  const out: ChallengePlayerStats = {};
  for (const [participantId, stat] of Object.entries(raw)) {
    if (!isRecord(stat) || typeof stat.correct !== 'number') continue;
    out[participantId] = {
      correct: stat.correct,
      ...(typeof stat.lastCorrectAt === 'string'
        ? { lastCorrectAt: stat.lastCorrectAt }
        : {}),
    };
  }
  return out;
}

function titleStatOf(
  details: Record<string, unknown> | undefined,
): ChallengeTitleStat {
  const raw = details?.titleStat;
  if (!isRecord(raw)) return {};
  const out: ChallengeTitleStat = {};
  for (const [participantId, value] of Object.entries(raw)) {
    if (typeof value === 'number' && Number.isFinite(value)) {
      out[participantId] = value;
    }
  }
  return out;
}

function teamCaptainsOf(
  details: Record<string, unknown> | undefined,
): Record<string, string> {
  const raw = details?.teamCaptains;
  if (!isRecord(raw)) return {};
  return Object.fromEntries(
    Object.entries(raw).filter(
      (entry): entry is [string, string] =>
        typeof entry[1] === 'string' && entry[1].length > 0,
    ),
  );
}

function isoOf(value: Date | string | undefined): string | undefined {
  if (value instanceof Date) return value.toISOString();
  return typeof value === 'string' ? value : undefined;
}

function combine(
  rule: TitleRule['combine'],
  left: number | undefined,
  right: number,
): number {
  if (left === undefined) return right;
  if (rule === 'sum') return left + right;
  return rule === 'max' ? Math.max(left, right) : Math.min(left, right);
}

interface Candidate {
  holderKey: string;
  value: number;
  order: number;
}

/**
 * Everything the titles need, or `null` when the Match has no player data.
 *
 * `matchWinnerTeamId` breaks an MVP tie; pass `null` for a tied Match.
 */
export function computeMatchTitles(input: {
  results: readonly MatchTitlesResultInput[];
  roster: MatchTitlesRoster;
  matchWinnerTeamId: string | null;
  /** Players who changed teams mid-Match, oldest first. */
  playerMoves?: readonly TitlePlayerMove[];
}): MatchTitles | null {
  const { results, roster, playerMoves } = input;
  if (!results.some((result) => playerStatsOf(result.details))) return null;

  const participants = new Map(
    roster.participants
      .filter((participant) => participant.teamId)
      .map((participant, index) => [participant.id, { participant, index }]),
  );
  const teams = new Map(
    roster.teams.map((team, index) => [team.id, { team, index }]),
  );

  const holderOf = (key: string): TitleHolder | undefined => {
    if (key.startsWith(TEAM)) {
      const team = teams.get(key.slice(TEAM.length))?.team;
      return team
        ? { kind: 'team', teamId: team.id, name: team.name }
        : undefined;
    }
    const found = participants.get(key.slice(PLAYER.length))?.participant;
    if (!found?.teamId) return undefined;
    return {
      kind: 'player',
      participantId: found.id,
      name: found.displayName,
      avatarKey: found.avatarKey ?? null,
      teamId: found.teamId,
    };
  };
  const orderOf = (key: string): number =>
    key.startsWith(TEAM)
      ? 10_000 + (teams.get(key.slice(TEAM.length))?.index ?? 0)
      : (participants.get(key.slice(PLAYER.length))?.index ?? 0);

  const mvp = pickMvp(input, participants);
  // One who changed teams is named themselves: part of the count was another
  // team's, and no team may carry it.
  const mvpMoved = playerMoves?.some(
    (move) => move.participantId === mvp?.participantId,
  );
  const mvpHolderKey = mvp
    ? !mvpMoved && teams.get(mvp.teamId)?.team.captainParticipantId
      ? `${TEAM}${mvp.teamId}`
      : `${PLAYER}${mvp.participantId}`
    : undefined;

  // One title per mechanic, in the order the Match first played it.
  const modes: string[] = [];
  const valuesByMode = new Map<string, Map<string, number>>();
  for (const [index, result] of results.entries()) {
    const rule = MATCH_TITLE_RULES[result.challengeKey];
    if (!rule) continue;
    const stat = titleStatOf(result.details);
    const captains = teamCaptainsOf(result.details);
    if (!valuesByMode.has(result.challengeKey)) {
      valuesByMode.set(result.challengeKey, new Map());
      modes.push(result.challengeKey);
    }
    const values = valuesByMode.get(result.challengeKey)!;
    for (const [participantId, value] of Object.entries(stat)) {
      const nowOn = participants.get(participantId)?.participant.teamId;
      if (!nowOn) continue;
      // A captained team's number belongs to the team they played it for.
      const teamId =
        playerMoves?.find(
          (move) =>
            move.participantId === participantId && index < move.resultsBefore,
        )?.fromTeamId ?? nowOn;
      const key = captains[teamId]
        ? `${TEAM}${teamId}`
        : `${PLAYER}${participantId}`;
      values.set(key, combine(rule.combine, values.get(key), value));
    }
  }

  const lists = modes.map((mode) => {
    const rule = MATCH_TITLE_RULES[mode];
    const candidates: Candidate[] = [...valuesByMode.get(mode)!.entries()]
      .filter(
        ([key, value]) =>
          key !== mvpHolderKey &&
          (rule.better === 'higher' ? value > 0 : value >= 0) &&
          holderOf(key) !== undefined,
      )
      .map(([holderKey, value]) => ({
        holderKey,
        value,
        order: orderOf(holderKey),
      }));
    candidates.sort((left, right) =>
      left.value !== right.value
        ? rule.better === 'higher'
          ? right.value - left.value
          : left.value - right.value
        : left.order - right.order,
    );
    return { mode, rule, candidates };
  });

  const winners = assignOneTitlePerPlayer(lists);
  const awarded: MatchTitle[] = [];
  lists.forEach(({ mode, rule }, index) => {
    const winner = winners[index];
    if (!winner) return;
    const holder = holderOf(winner.holderKey)!;
    awarded.push({
      key: rule.key,
      modeKey: mode,
      titleAr: rule.titleAr,
      holder,
      statAr: rule.stat(winner.value, holder.kind),
      value: winner.value,
    });
  });

  return {
    awarded,
    mvp:
      mvp && mvpHolderKey
        ? {
            holder: holderOf(mvpHolderKey)!,
            correct: mvp.correct,
            statAr: mvpStatAr(mvp.correct),
          }
        : null,
  };
}

/**
 * `computeMatchTitles` for a read path: a Match that has no roster, or whose
 * stored results cannot be read, has no titles — `null`, never an error.
 * Shared by the live snapshot and the owner's match list.
 */
export function readMatchTitles(input: {
  results: readonly MatchTitlesResultInput[];
  roster: MatchTitlesRoster | undefined;
  matchWinnerTeamId: string | null;
  playerMoves?: readonly TitlePlayerMove[];
}): MatchTitles | null {
  if (!input.roster) return null;
  try {
    return computeMatchTitles({
      results: input.results,
      roster: input.roster,
      matchWinnerTeamId: input.matchWinnerTeamId,
      playerMoves: input.playerMoves,
    });
  } catch {
    return null;
  }
}

/**
 * Most correct answers across the Match. A tie goes to the player whose team
 * won the Match; still tied (same team, or a tied Match), to whoever reached
 * that count first — the instant of their last correct answer, or the end of
 * that challenge when the answer carried no instant.
 */
function pickMvp(
  input: {
    results: readonly MatchTitlesResultInput[];
    matchWinnerTeamId: string | null;
  },
  participants: ReadonlyMap<
    string,
    { participant: { id: string; teamId?: string }; index: number }
  >,
): { participantId: string; teamId: string; correct: number } | undefined {
  const totals = new Map<string, { correct: number; reachedAt: string }>();
  for (const result of input.results) {
    const stats = playerStatsOf(result.details);
    if (!stats) continue;
    const fallback = isoOf(result.completedAt) ?? '';
    for (const [participantId, stat] of Object.entries(stats)) {
      if (stat.correct <= 0 || !participants.has(participantId)) continue;
      const reached = stat.lastCorrectAt ?? fallback;
      const kept = totals.get(participantId);
      totals.set(participantId, {
        correct: (kept?.correct ?? 0) + stat.correct,
        reachedAt: kept && kept.reachedAt > reached ? kept.reachedAt : reached,
      });
    }
  }
  if (!totals.size) return undefined;
  const best = Math.max(...[...totals.values()].map((entry) => entry.correct));
  let tied = [...totals.entries()].filter(
    ([, entry]) => entry.correct === best,
  );
  const teamOf = (id: string) => participants.get(id)!.participant.teamId!;
  if (tied.length > 1 && input.matchWinnerTeamId) {
    const onWinner = tied.filter(
      ([id]) => teamOf(id) === input.matchWinnerTeamId,
    );
    if (onWinner.length) tied = onWinner;
  }
  tied.sort(([leftId, left], [rightId, right]) =>
    left.reachedAt !== right.reachedAt
      ? left.reachedAt < right.reachedAt
        ? -1
        : 1
      : participants.get(leftId)!.index - participants.get(rightId)!.index,
  );
  const [participantId, entry] = tied[0];
  return {
    participantId,
    teamId: teamOf(participantId),
    correct: entry.correct,
  };
}

/**
 * Every player holds at most one title. A player first in two lists keeps the
 * one where their lead over the next candidate is biggest (sole candidate:
 * an unbeatable lead; equal leads: the earlier title); every other list moves
 * on to its next candidate, and a list that runs out is dropped. Teams are
 * exempt: a team with a captain can take several (EndTitlesTeam).
 */
function assignOneTitlePerPlayer(
  lists: ReadonlyArray<{ candidates: Candidate[] }>,
): Array<Candidate | undefined> {
  const blocked = lists.map(() => new Set<string>());
  const remaining = (index: number) =>
    lists[index].candidates.filter(
      (candidate) => !blocked[index].has(candidate.holderKey),
    );
  // Each pass blocks at least one (player, list) pair, so this terminates.
  for (;;) {
    const current = lists.map((_, index) => remaining(index)[0]);
    const held = new Map<string, number[]>();
    current.forEach((candidate, index) => {
      if (!candidate || !candidate.holderKey.startsWith(PLAYER)) return;
      held.set(candidate.holderKey, [
        ...(held.get(candidate.holderKey) ?? []),
        index,
      ]);
    });
    const conflict = [...held.entries()].find(
      ([, indexes]) => indexes.length > 1,
    );
    if (!conflict) return current;
    const [holderKey, indexes] = conflict;
    const leadOf = (index: number) => {
      const [first, next] = remaining(index);
      return next
        ? Math.abs(first.value - next.value)
        : Number.POSITIVE_INFINITY;
    };
    let keep = indexes[0];
    for (const index of indexes.slice(1)) {
      if (leadOf(index) > leadOf(keep)) keep = index;
    }
    for (const index of indexes) {
      if (index !== keep) blocked[index].add(holderKey);
    }
  }
}
