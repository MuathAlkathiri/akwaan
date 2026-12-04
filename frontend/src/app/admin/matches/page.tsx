import { MatchesPage } from "@/features/activity/matches-page";
import { matchFilterFrom } from "@/features/activity/model";

export const metadata = { title: "المباريات والحملة" };

export default async function AdminMatchesPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string; tab?: string }>;
}) {
  const { filter, tab } = await searchParams;
  return (
    <MatchesPage
      initialFilter={matchFilterFrom(filter)}
      initialTab={tab === "balance" ? "balance" : "list"}
    />
  );
}
