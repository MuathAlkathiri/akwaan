import type { Top5TutorialScenario } from "./tutorial-scenario";

type Team = "team-a" | "team-b";
type Kind = "real" | "trap" | "wrong";

/** What the lesson shows of «ازرعوا الفخ» on one written list. */
export interface Top5DemoRound {
  first: Team;
  second: Team;
  traps: Record<Team, string[]>;
  /** Every name opened, in order. */
  opened: Array<{ entryId: string; teamId: Team; kind: Kind }>;
  scores: Record<Team, number>;
}

/**
 * The lesson's round, made from the ten names alone. The side that starts takes
 * the first name, its rival falls in its trap, and the five are then opened in
 * turn. The server names the same winner (`deriveTop5TutorialOutcome`).
 */
export function top5DemoRound(
  scenario: Pick<Top5TutorialScenario, "entries" | "startingTeam">,
): Top5DemoRound {
  const first = scenario.startingTeam;
  const second: Team = first === "team-a" ? "team-b" : "team-a";
  const real = scenario.entries
    .filter((entry) => entry.rank !== null)
    .sort((x, y) => x.rank! - y.rank!)
    .map((entry) => entry.id);
  const wrong = scenario.entries
    .filter((entry) => entry.rank === null)
    .map((entry) => entry.id);
  const traps = {
    [first]: wrong.slice(0, 3),
    [second]: wrong.slice(1, 4),
  } as Record<Team, string[]>;
  const order = [real[0], wrong[0], wrong[4], ...real.slice(1)].filter(
    (id): id is string => id !== undefined,
  );
  const scores: Record<Team, number> = { "team-a": 0, "team-b": 0 };
  const opened = order.map((entryId, index) => {
    const teamId = index % 2 === 0 ? first : second;
    const rival = index % 2 === 0 ? second : first;
    const kind: Kind = real.includes(entryId)
      ? "real"
      : traps[rival].includes(entryId)
        ? "trap"
        : "wrong";
    if (kind === "real") scores[teamId] += 1;
    if (kind === "trap") scores[rival] += 2;
    return { entryId, teamId, kind };
  });
  return { first, second, traps, opened, scores };
}

const ENTRIES: Top5TutorialScenario["entries"] = [
  { id: "wayne-rooney", label: "واين روني", rank: 3 },
  { id: "frank-lampard", label: "فرانك لامبارد", rank: null },
  { id: "alan-shearer", label: "آلان شيرر", rank: 1 },
  { id: "thierry-henry", label: "تييري هنري", rank: null },
  { id: "andy-cole", label: "آندي كول", rank: 4 },
  { id: "robbie-fowler", label: "روبي فاولر", rank: null },
  { id: "harry-kane", label: "هاري كين", rank: 2 },
  { id: "jermain-defoe", label: "جيرمين ديفو", rank: null },
  { id: "sergio-aguero", label: "سيرخيو أغويرو", rank: 5 },
  { id: "ryan-giggs", label: "راين غيغز", rank: null },
];

/** A deterministic, non-competitive preview fixture for visual QA. */
export const SAMPLE_TOP5_TUTORIAL_SCENARIO: Top5TutorialScenario = {
  kind: "top-5",
  version: 1,
  prompt: "أفضل 5 هدّافين في الدوري الإنجليزي",
  title: "أفضل 5 هدّافين في الدوري الإنجليزي",
  rankingBasis: "إجمالي أهداف اللاعب في الدوري الإنجليزي الممتاز",
  sourceLabel: "مثال تعليمي ثابت",
  startingTeam: "team-a",
  entries: ENTRIES,
  caption: "مثال توضيحي فقط — البطاقات والبيانات هنا غير تنافسية.",
  outcome: {
    entries: ENTRIES,
    winnerTeam: "team-a",
    matchPointDelta: 1,
    reason: "top-5.win",
  },
};
