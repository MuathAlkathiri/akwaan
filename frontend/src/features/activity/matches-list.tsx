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
import {
  accountContact,
  accountLabel,
  MATCH_FILTER_OPTIONS,
  matchStatus,
  scoreLine,
  stageLabel,
  whenLabel,
} from "./model";
import { AdminsToggle } from "./sales-screen";

/**
 * Every Match, newest first: who owns it, which Worlds, the score, and where
 * it is standing. «علّقت» is a running Match whose stage has not moved for two
 * hours, the same rule as the dashboard.
 */
export function MatchesList({ initialFilter = "all" }: { initialFilter?: MatchFilter }) {
  const [filter, setFilter] = useState<MatchFilter>(initialFilter);
  const [includeAdmins, setIncludeAdmins] = useState(false);
  const matches = useAdminMatches(filter, includeAdmins);
  const { data: worlds } = useWorlds();
  const rows = useMemo(
    () => matches.data?.pages.flatMap((page) => page.items) ?? [],
    [matches.data],
  );
  const worldNames = (ids: string[]) =>
    ids.length === 0
      ? "—"
      : ids.map((id) => worlds?.find((world) => world.id === id)?.name ?? "عالم محذوف").join("، ");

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
        <AdminsToggle checked={includeAdmins} onChange={setIncludeAdmins} />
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
              {
                key: "owner",
                header: "صاحب المباراة",
                className: "min-w-[11rem]",
                cell: (row) => <OwnerCell match={row} />,
              },
              {
                key: "status",
                header: "الحالة",
                className: "whitespace-nowrap",
                cell: (row) => {
                  const status = matchStatus(row);
                  return <AdminStatusChip tone={status.tone}>{status.label}</AdminStatusChip>;
                },
              },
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
              {
                key: "stage",
                header: "وين واقفة",
                className: "whitespace-nowrap",
                cell: (row) => <StageCell match={row} />,
              },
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

function OwnerCell({ match }: { match: AdminMatch }) {
  const contact = accountContact(match.account);
  return (
    <div>
      <span className="font-semibold">{accountLabel(match.account)}</span>
      {match.account?.isAdmin && (
        <AdminStatusChip tone="neutral" className="ms-2">
          أدمن
        </AdminStatusChip>
      )}
      {contact && (
        <p className="text-caption text-brand-slate" dir="auto">
          {contact}
        </p>
      )}
    </div>
  );
}

function StageCell({ match }: { match: AdminMatch }) {
  if (match.status !== "active") return <span className="text-brand-slate">—</span>;
  return (
    <div>
      <span>{stageLabel(match.stage)}</span>
      {match.idleMinutes !== null && (
        <p className="text-caption text-brand-slate">من {durationLabel(match.idleMinutes)}</p>
      )}
    </div>
  );
}
