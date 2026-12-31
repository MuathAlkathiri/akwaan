"use client";

import { useMemo, useState } from "react";

import {
  AdminButton,
  AdminCard,
  AdminErrorBanner,
  AdminMono,
  AdminSegmented,
  AdminStatusChip,
} from "@/components/admin";
import { AdminTable } from "@/components/shared";
import { durationLabel } from "@/features/dashboard/overview";
import { useWorlds } from "@/features/world-management/hooks/use-world-content";

import { useAdminMatches, type AdminMatch, type MatchFilter } from "./api";
import { stopLine } from "./match-stop";
import {
  MATCH_FILTER_OPTIONS,
  matchStatus,
  scoreLine,
  stageLabel,
  whenLabel,
} from "./model";
import { AccountCell, AdminsToggle } from "./sales-screen";

/**
 * Every Match, newest first: who owns it, which Worlds, the score, and where
 * it is standing. «علّقت» is a running Match whose stage has not moved for two
 * hours, the same rule as the dashboard. A Match that stopped says where in one
 * line by its owner's email.
 */
export function MatchesList({
  initialFilter = "all",
  accountId,
}: {
  initialFilter?: MatchFilter;
  /** One account's Matches only: its profile. Drops the owner column. */
  accountId?: string;
}) {
  const [filter, setFilter] = useState<MatchFilter>(initialFilter);
  const [includeAdmins, setIncludeAdmins] = useState(false);
  const matches = useAdminMatches(filter, includeAdmins, accountId);
  const { data: worlds } = useWorlds();
  const rows = useMemo(
    () => matches.data?.pages.flatMap((page) => page.items) ?? [],
    [matches.data],
  );
  const worldNames = (ids: string[]) =>
    ids.length === 0
      ? "—"
      : ids.map((id) => worlds?.find((world) => world.id === id)?.name ?? "عالم محذوف").join("، ");

  const stageColumn = {
    key: "stage",
    header: "وين واقفة",
    className: accountId ? "min-w-[12rem]" : "whitespace-nowrap",
    cell: (row: AdminMatch) => <StageCell match={row} withStop={Boolean(accountId)} />,
  };

  if (matches.isError) {
    return <AdminErrorBanner message="ما قدرنا نجيب المباريات." onRetry={() => void matches.refetch()} />;
  }

  return (
    <AdminCard className="flex flex-col gap-3" data-testid="matches-list">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <AdminSegmented<MatchFilter>
          label="الحالة"
          value={filter}
          onChange={setFilter}
          className="flex-wrap [&>button]:flex-none"
          options={MATCH_FILTER_OPTIONS}
        />
        {!accountId && <AdminsToggle checked={includeAdmins} onChange={setIncludeAdmins} />}
      </div>
      {matches.isPending ? (
        <p className="py-8 text-center text-brand-slate">جاري التحميل…</p>
      ) : (
        <>
          <AdminTable
            rows={rows}
            getRowKey={(row) => row.matchId}
            caption="المباريات"
            empty={filter === "all" ? "ما فيه مباريات لين الحين." : "ما فيه مباريات بهالحالة."}
            columns={[
              ...(accountId
                ? []
                : [
                    {
                      key: "owner",
                      header: "صاحب المباراة",
                      className: "min-w-[14rem]",
                      cell: (row: AdminMatch) => (
                        <>
                          <AccountCell account={row.account} />
                          <StopLine match={row} />
                        </>
                      ),
                    },
                  ]),
              {
                key: "status",
                header: "الحالة",
                className: "whitespace-nowrap",
                cell: (row) => {
                  const status = matchStatus(row);
                  return <AdminStatusChip tone={status.tone}>{status.label}</AdminStatusChip>;
                },
              },
              // Without the owner beside it, the stop line must fit a phone unscrolled.
              ...(accountId ? [stageColumn] : []),
              {
                key: "score",
                header: "النتيجة",
                className: "min-w-[9rem]",
                cell: (row) => (
                  <div>
                    <span dir="auto">{scoreLine(row)}</span>
                    {row.challengesPlayed > 0 && (
                      <p className="text-caption text-brand-slate">{row.challengesPlayed} تحدي انلعب</p>
                    )}
                  </div>
                ),
              },
              ...(accountId ? [] : [stageColumn]),
              {
                key: "worlds",
                header: "العوالم",
                className: "min-w-[9rem]",
                cell: (row) => worldNames(row.worldIds),
              },
              {
                key: "when",
                header: "البداية",
                className: "whitespace-nowrap text-caption",
                cell: (row) => whenLabel(row.startedAt ?? row.createdAt),
              },
              {
                key: "technical",
                header: <span className="sr-only">تفاصيل تقنية</span>,
                cell: (row) => (
                  <details className="text-caption text-brand-slate">
                    <summary className="cursor-pointer select-none whitespace-nowrap">تفاصيل تقنية</summary>
                    <AdminMono className="mt-1 block">{row.matchId}</AdminMono>
                    <AdminMono className="mt-1 block">{row.liveSessionId}</AdminMono>
                    {row.stopped?.refusal && (
                      <p className="mt-1">
                        آخر خطأ: <AdminMono>{row.stopped.refusal.code}</AdminMono> ·{" "}
                        {whenLabel(row.stopped.refusal.at)}
                      </p>
                    )}
                  </details>
                ),
              },
            ]}
          />
          {matches.hasNextPage && (
            <AdminButton
              size="sm"
              className="self-center"
              disabled={matches.isFetchingNextPage}
              onClick={() => void matches.fetchNextPage()}
            >
              {matches.isFetchingNextPage ? "جاري التحميل…" : "اعرض أقدم"}
            </AdminButton>
          )}
        </>
      )}
    </AdminCard>
  );
}

function StopLine({ match }: { match: AdminMatch }) {
  if (!match.stopped) return null;
  return (
    <p className="text-caption font-semibold text-brand-navy" data-testid="match-stop">
      {stopLine(match.stopped)}
    </p>
  );
}

/**
 * Where a Match is standing. One that stopped says so by its owner's email, so
 * here it says only for how long, unless the owner column is hidden (`withStop`).
 */
function StageCell({ match, withStop }: { match: AdminMatch; withStop: boolean }) {
  const active = match.status === "active";
  if (!active && !(withStop && match.stopped)) return <span className="text-brand-slate">—</span>;
  return (
    <div>
      {match.stopped ? withStop && <StopLine match={match} /> : <span>{stageLabel(match.stage)}</span>}
      {match.idleMinutes !== null && (
        <p className="text-caption text-brand-slate">من {durationLabel(match.idleMinutes)}</p>
      )}
    </div>
  );
}
