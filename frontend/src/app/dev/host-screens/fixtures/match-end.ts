import type {
  MatchTitle,
  MatchTitleHolder,
  MatchTitles,
  UnifiedBoardPosition,
} from "@/features/live-game-session/match/types/match";
import { resultTimeline } from "@/features/live-game-session/match/match-end";
import { MATCH_TITLE_DEFINITIONS } from "@/features/live-game-session/match/match-end-titles";

/**
 * The end of the Match on the bench (batch 7): `?screen=complete&variant=…`.
 *
 * TV: `reveal` (Worlds landing), `roll` (the drums), `win`, `win-b`, `tie`,
 * `no-titles` (an old Match), `titles`, `titles-team`, `titles-all` (every
 * title, for review). In the middle of a beat: `crown`, `title-now`,
 * `mvp-roll`, `mvp-now`. Other lists: `mvp-only`, `no-mvp`, `few`, `one`
 * (one title, long Latin names), `one-now`, `many`.
 * Phones (`&surface=phone&as=<id>`): `win`, `lose`,
 * `lose1` (by one point), `tie`, `title`, `mvp`.
 */
export interface MatchEndBench {
  /** Who took each of the twelve positions, in board order. */
  winners: Array<"team-a" | "team-b" | "tie">;
  totals: { a: number; b: number };
  /** How long ago the Match ended, so the reveal stands on one beat. */
  endedAgoMs: number;
  titles: MatchTitles | null;
}

/** When three Worlds' titles come by themselves (`resultTimeline`). */
const TITLES_AT = resultTimeline(3).titlesAt;

const WIN: MatchEndBench["winners"] = [
  "team-a", "team-b", "team-a", "team-a",
  "team-b", "team-b", "team-a", "team-b",
  "team-a", "tie", "team-b", "team-a",
];
const TIE: MatchEndBench["winners"] = [
  "team-a", "team-b", "team-a", "team-a",
  "team-b", "team-b", "team-a", "team-b",
  "team-a", "tie", "team-b", "tie",
];
const LOSE: MatchEndBench["winners"] = [
  "team-a", "team-b", "team-a", "team-a",
  "team-a", "team-b", "team-a", "team-b",
  "team-a", "tie", "team-a", "team-a",
];

function player(
  participantId: string,
  name: string,
  avatarKey: string,
  teamId: string,
): MatchTitleHolder {
  return { kind: "player", participantId, name, avatarKey, teamId };
}

function title(
  key: string,
  modeKey: string,
  titleAr: string,
  holder: MatchTitleHolder,
  statAr: string,
  value: number,
): MatchTitle {
  return { key, modeKey, titleAr, holder, statAr, value };
}

function benchTitles(teamB: string, captainB: boolean): MatchTitles {
  const b = (
    participantId: string,
    name: string,
    avatarKey: string,
  ): MatchTitleHolder =>
    captainB
      ? { kind: "team", teamId: "team-b", name: teamB }
      : player(participantId, name, avatarKey, "team-b");
  return {
    awarded: [
      title("ryo-camera", "read-your-opponent", "كاميرا مراقبة", player("p-a4", "فهد", "planet", "team-a"), "قراءة صح للخصم 5 مرات", 5),
      title("bomb-fridge", "bomb", "الثلاجة", b("p-b1", "خالد", "rocket"), "9 أجوبة والقنبلة باليد", 9),
      title("closest-mm", "closest", "بالمليمتر", b("p-b2", "نورة", "moon"), "الأقرب 4 مرات", 4),
      title("marhala-elevator", "marhala", "الأصنصير", b("p-b3", "ريم", "robot"), "11 خطوة لفوق للفريق", 11),
      title("xo-brain", "moving-xo", "مخ ومخيخ", player("p-a1", "محمد", "astronaut", "team-a"), "العلامة اللي حسمت اللعبة", 1),
      title("firstnote-radio", "first-note", "راديو السيارة", player("p-a3", "عبدالرحمن", "alien", "team-a"), "أغنية من 3 ثواني", 3),
    ],
    mvp: {
      holder: player("p-a2", "سارة", "star", "team-a"),
      correct: 14,
      statAr: "14 جواب صح في المباراة",
    },
  };
}

export function matchEndBench(
  variant: string | null,
  teamB: string,
): MatchEndBench {
  const titled = (captainB: boolean) => benchTitles(teamB, captainB);
  const all = titled(false);
  /** The titles step, `sinceTitles` ms in. */
  const onTitles = (sinceTitles: number, titles: MatchTitles): MatchEndBench => ({
    winners: WIN,
    totals: { a: 6, b: 5 },
    endedAgoMs: TITLES_AT + sinceTitles,
    titles,
  });
  switch (variant) {
    case "reveal":
      return { winners: WIN, totals: { a: 6, b: 5 }, endedAgoMs: 2_300, titles: titled(false) };
    case "crown":
      return { winners: WIN, totals: { a: 6, b: 5 }, endedAgoMs: 5_000, titles: all };
    case "title-now":
      return onTitles(2_250, all);
    case "mvp-roll":
      return onTitles(5_700, all);
    case "mvp-now":
      return onTitles(6_950, all);
    case "mvp-only":
      return onTitles(40_000, { awarded: [], mvp: all.mvp });
    case "no-mvp":
      return onTitles(40_000, { awarded: all.awarded, mvp: null });
    case "few":
      return onTitles(40_000, { awarded: all.awarded.slice(0, 2), mvp: all.mvp });
    case "one":
    case "one-now":
      return onTitles(variant === "one" ? 40_000 : 900, {
        awarded: [
          {
            ...all.awarded[0]!,
            holder: player("p-a1", "Abdulrahman Alshammari Junior", "astronaut", "team-a"),
          },
        ],
        mvp: {
          ...all.mvp!,
          holder: player("p-a2", "Abdulrahman Alshammari", "star", "team-a"),
        },
      });
    case "many":
      return onTitles(40_000, {
        awarded: MATCH_TITLE_DEFINITIONS.map((definition, index) => ({
          ...all.awarded[index % all.awarded.length]!,
          key: definition.key,
          titleAr: definition.titleAr,
        })),
        mvp: all.mvp,
      });
    case "roll":
      return { winners: WIN, totals: { a: 6, b: 5 }, endedAgoMs: 4_200, titles: titled(false) };
    case "win-b":
      return {
        winners: WIN.map((team) =>
          team === "tie" ? team : team === "team-a" ? "team-b" : "team-a",
        ),
        totals: { a: 5, b: 6 },
        endedAgoMs: 8_000,
        titles: all,
      };
    case "tie":
      return { winners: TIE, totals: { a: 5, b: 5 }, endedAgoMs: 8_000, titles: titled(false) };
    case "no-titles":
      return { winners: WIN, totals: { a: 6, b: 5 }, endedAgoMs: 60_000, titles: null };
    case "lose":
      return { winners: LOSE, totals: { a: 8, b: 3 }, endedAgoMs: 8_000, titles: titled(false) };
    case "titles":
    case "title":
    case "mvp":
      return { winners: WIN, totals: { a: 6, b: 5 }, endedAgoMs: 60_000, titles: titled(false) };
    case "titles-team":
      return { winners: WIN, totals: { a: 6, b: 5 }, endedAgoMs: 60_000, titles: titled(true) };
    case "lose1":
    case "win":
    default:
      return { winners: WIN, totals: { a: 6, b: 5 }, endedAgoMs: 8_000, titles: titled(false) };
  }
}

/** The twelve positions, finished as the variant says. */
export function finishedBoard(
  board: UnifiedBoardPosition[],
  winners: MatchEndBench["winners"],
  completedAt: string,
): UnifiedBoardPosition[] {
  const names = [
    ["moving-xo", "إكس أو"],
    ["bomb", "القنبلة"],
    ["read-your-opponent", "اقرأ خصمك"],
    ["closest", "مين أقرب"],
  ] as const;
  return board.map((position, index) => {
    const winner = winners[index] ?? "tie";
    const [challengeKey, challengeName] = names[index % names.length]!;
    const a = winner === "team-b" ? 0 : 1;
    const b = winner === "team-a" ? 0 : 1;
    return {
      ...position,
      challengeKey,
      challengeName,
      status: "completed",
      completedAt,
      scoreSummary: [
        { teamId: "team-a", signedTotal: a, displayTotal: a },
        { teamId: "team-b", signedTotal: b, displayTotal: b },
      ],
    };
  });
}
