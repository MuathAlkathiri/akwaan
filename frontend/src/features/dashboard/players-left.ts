import { useQuery } from "@tanstack/react-query";

import type { OverviewAttention } from "@/features/dashboard/overview";
import apiClient from "@/lib/api/client";

/** The server's `GET /admin/players-left`, as it answers. Admin accounts are left out. */
export interface WorldPlayersLeft {
  worldId: string;
  players: number;
  runningLow: number;
  outOfQuestions: number;
  lowestRemaining: number | null;
  totalReady: number;
}

export interface PlayersLeft {
  threshold: number;
  worlds: WorldPlayersLeft[];
}

export const usePlayersLeft = () =>
  useQuery({
    queryKey: ["admin", "players-left"],
    queryFn: async () => (await apiClient.get<{ data: PlayersLeft }>("/admin/players-left")).data.data,
    staleTime: 60_000,
  });

/** Players who need new questions in this World soon: low, or out already. */
export const playersShort = (row: WorldPlayersLeft) => row.runningLow + row.outOfQuestions;

/**
 * «3 لاعبين قربوا يخلّصونه · 1 خلّصه», or null when nobody is close. Western
 * digits, like every number in the admin.
 */
export function playersLeftLabel(row: WorldPlayersLeft | undefined): string | null {
  if (!row || playersShort(row) === 0) return null;
  const parts: string[] = [];
  if (row.runningLow > 0) parts.push(`${row.runningLow} لاعب قرب يخلّصه`);
  if (row.outOfQuestions > 0) parts.push(`${row.outOfQuestions} خلّصه`);
  return parts.join(" · ");
}

/**
 * One «يحتاج انتباهك» item when any World has players close to the end of it:
 * new questions are needed there before they start seeing repeats.
 */
export function playersLeftAttention(
  data: PlayersLeft,
  worldName: (worldId: string) => string | undefined,
): OverviewAttention[] {
  const short = data.worlds.filter((row) => playersShort(row) > 0);
  if (short.length === 0) return [];
  const players = short.reduce((sum, row) => sum + playersShort(row), 0);
  const names = short
    .sort((a, b) => playersShort(b) - playersShort(a))
    .map((row) => worldName(row.worldId) ?? "عالم محذوف");
  return [
    {
      key: "players-left",
      chip: { label: "! أسئلة قربت تخلص", tone: "pending" },
      title: `${players} لاعب باقي لهم أقل من ${data.threshold} سؤال جديد`,
      detail: names.slice(0, 3).join("، ") + (names.length > 3 ? ` و${names.length - 3} غيرها` : ""),
      href: "/admin/content-engine",
      action: "ولّد أسئلة",
    },
  ];
}
