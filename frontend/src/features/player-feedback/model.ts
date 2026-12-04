/**
 * What players said about questions, as the server keeps it: a «👍» or a
 * «⚠️ فيه خطأ» per phone per question. Nothing here is a score; a question
 * with three reports is a question to open, not a verdict.
 */

export interface SignalTally {
  contentItemId: string;
  challengeTypeKey: string;
  liked: number;
  defect: number;
}

export interface DefectSignal {
  contentItemId: string;
  challengeTypeKey: string;
  matchId: string;
  createdAt?: string;
}

/** One question in the defect list: how many phones reported it, and when last. */
export interface DefectGroup {
  contentItemId: string;
  challengeTypeKey: string;
  reports: number;
  matches: number;
  lastReportedAt: string | null;
}

/**
 * The newest defects, one row per question. Ordered by the newest report so
 * the day's sweep starts with what just broke, not with an old pile.
 */
export function groupDefects(signals: DefectSignal[]): DefectGroup[] {
  const groups = new Map<string, DefectGroup & { matchIds: Set<string> }>();
  for (const signal of signals) {
    const group = groups.get(signal.contentItemId) ?? {
      contentItemId: signal.contentItemId,
      challengeTypeKey: signal.challengeTypeKey,
      reports: 0,
      matches: 0,
      lastReportedAt: null,
      matchIds: new Set<string>(),
    };
    group.reports += 1;
    group.matchIds.add(signal.matchId);
    group.matches = group.matchIds.size;
    if (signal.createdAt && (!group.lastReportedAt || signal.createdAt > group.lastReportedAt))
      group.lastReportedAt = signal.createdAt;
    groups.set(signal.contentItemId, group);
  }
  return [...groups.values()]
    .map(({ matchIds: _ignored, ...group }) => group)
    .sort((a, b) => (b.lastReportedAt ?? "").localeCompare(a.lastReportedAt ?? "") || b.reports - a.reports);
}

export type TallyFilter = "all" | "defect" | "liked";

/** The tallies the table shows: reported first (the server's order), then liked. */
export function filterTallies(tallies: SignalTally[], filter: TallyFilter): SignalTally[] {
  if (filter === "defect") return tallies.filter((row) => row.defect > 0);
  if (filter === "liked") return [...tallies].filter((row) => row.liked > 0).sort((a, b) => b.liked - a.liked);
  return tallies;
}

export function talliesSummary(tallies: SignalTally[]) {
  return tallies.reduce(
    (sum, row) => ({
      questions: sum.questions + 1,
      liked: sum.liked + row.liked,
      defect: sum.defect + row.defect,
      reported: sum.reported + (row.defect > 0 ? 1 : 0),
    }),
    { questions: 0, liked: 0, defect: 0, reported: 0 },
  );
}

const relative = new Intl.RelativeTimeFormat("ar-u-nu-latn", { numeric: "auto" });

/** «قبل 3 ساعات», «أمس». Absolute dates are noise for a daily sweep. */
export function sinceLabel(iso: string | null, now: Date = new Date()): string {
  if (!iso) return "—";
  const then = new Date(iso);
  if (Number.isNaN(then.getTime())) return "—";
  const minutes = Math.round((then.getTime() - now.getTime()) / 60000);
  if (Math.abs(minutes) < 60) return relative.format(Math.min(minutes, 0), "minute");
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 24) return relative.format(hours, "hour");
  return relative.format(Math.round(hours / 24), "day");
}
