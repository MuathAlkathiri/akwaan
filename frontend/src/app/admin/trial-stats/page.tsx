import { TrialStatsScreen } from "@/features/trial-stats/trial-stats-screen";

export const metadata = { title: "أرقام التجربة" };

export default function AdminTrialStatsPage() {
  return (
    <div className="flex flex-col gap-6">
      <TrialStatsScreen />
    </div>
  );
}
