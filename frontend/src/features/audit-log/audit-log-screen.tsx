"use client";

import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";

import {
  AdminButton,
  AdminCard,
  AdminErrorBanner,
  AdminMono,
  AdminPageHeader,
  AdminSegmented,
  AdminSelect,
  AdminStatusChip,
} from "@/components/admin";
import { AdminTable } from "@/components/shared";
import { whenLabel } from "@/features/activity/model";
import { useWorlds } from "@/features/world-management/hooks/use-world-content";

import {
  useAuditLog,
  type AuditFilters,
  type AuditOutcome,
  type AuditRow,
} from "./api";
import {
  accountTarget,
  actionLabel,
  actorName,
  AREA_OPTIONS,
  deletionSummary,
  outcomeChip,
  targetLabel,
} from "./model";

/**
 * Every write an admin made, newest first: who, what, on what, and whether it
 * went through. Permanent deletions come from their own log, with what went
 * with them. Request contents are never kept.
 */
export function AuditLogScreen() {
  const [filters, setFilters] = useState<AuditFilters>({
    area: "all",
    outcome: "all",
    actorId: "all",
  });
  const log = useAuditLog(filters);
  const { data: worlds } = useWorlds();
  const rows = useMemo(
    () => log.data?.pages.flatMap((page) => page.rows) ?? [],
    [log.data],
  );
  const actors = log.data?.pages[0]?.actors ?? [];
  const worldName = (id: string) =>
    worlds?.find((world) => world.id === id)?.name;
  const set = (patch: Partial<AuditFilters>) =>
    setFilters((current) => ({ ...current, ...patch }));

  return (
    <>
      <AdminPageHeader
        title="سجل العمليات"
        subtitle="كل تعديل سوّاه أدمن: مين، وش سوّى، ومتى، ونجح ولا لا. محتوى الطلب نفسه ما ينحفظ، والسجل يمسح نفسه بعد سنة."
      />
      {log.isError ? (
        <AdminErrorBanner
          message="ما قدرنا نجيب سجل العمليات."
          onRetry={() => void log.refetch()}
        />
      ) : (
        <AdminCard className="flex flex-col gap-3" data-testid="audit-log">
          <div className="flex flex-wrap items-center gap-3">
            <FilterLabel text="القسم">
              <AdminSegmented<AuditFilters["area"]>
                label="القسم"
                value={filters.area}
                onChange={(area) => set({ area })}
                className="flex-wrap [&>button]:flex-none"
                options={AREA_OPTIONS.map((option) => ({
                  value: option.value,
                  label: (
                    <span className="whitespace-nowrap">{option.label}</span>
                  ),
                }))}
              />
            </FilterLabel>
            <FilterLabel text="النتيجة">
              <AdminSegmented<AuditOutcome | "all">
                label="النتيجة"
                value={filters.outcome}
                onChange={(outcome) => set({ outcome })}
                className="flex-wrap [&>button]:flex-none"
                options={[
                  { value: "all", label: "الكل" },
                  { value: "ok", label: "نجحت" },
                  { value: "failed", label: "فشلت" },
                ]}
              />
            </FilterLabel>
            {actors.length > 1 && (
              <label className="flex items-center gap-2 text-small font-semibold">
                الأدمن
                <AdminSelect
                  className="w-auto"
                  value={filters.actorId}
                  onChange={(event) => set({ actorId: event.target.value })}
                  data-testid="audit-actor"
                >
                  <option value="all">الكل</option>
                  {actors.map((actor) => (
                    <option key={actor.id} value={actor.id}>
                      {actorName(actor)}
                    </option>
                  ))}
                </AdminSelect>
              </label>
            )}
          </div>
          {log.isPending ? (
            <p className="py-8 text-center text-brand-slate">جاري التحميل…</p>
          ) : (
            <>
              <AdminTable
                rows={rows}
                getRowKey={(row) => `${row.source}/${row.id}`}
                caption="سجل العمليات"
                empty="ما فيه عمليات بهالشروط."
                columns={[
                  {
                    key: "what",
                    header: "العملية",
                    className: "min-w-[16rem]",
                    cell: (row) => <WhatCell row={row} worldName={worldName} />,
                  },
                  {
                    key: "outcome",
                    header: "النتيجة",
                    // On a phone the result and time sit under the sentence.
                    className: "hidden whitespace-nowrap md:table-cell",
                    cell: (row) => <OutcomeChip row={row} />,
                  },
                  {
                    key: "when",
                    header: "الوقت",
                    className:
                      "hidden whitespace-nowrap text-caption md:table-cell",
                    cell: (row) => whenLabel(row.at),
                  },
                  {
                    key: "technical",
                    header: <span className="sr-only">تفاصيل تقنية</span>,
                    cell: (row) => <TechnicalCell row={row} />,
                  },
                ]}
              />
              {log.hasNextPage && (
                <AdminButton
                  size="sm"
                  className="self-center"
                  disabled={log.isFetchingNextPage}
                  onClick={() => void log.fetchNextPage()}
                >
                  {log.isFetchingNextPage ? "جاري التحميل…" : "اعرض أقدم"}
                </AdminButton>
              )}
            </>
          )}
        </AdminCard>
      )}
    </>
  );
}

function WhatCell({
  row,
  worldName,
}: {
  row: AuditRow;
  worldName: (id: string) => string | undefined;
}) {
  const target = targetLabel(row, worldName);
  const account = accountTarget(row);
  const summary = row.deletion ? deletionSummary(row.deletion.counts) : null;
  return (
    <div>
      <p>
        <span className="font-bold">{actorName(row.actor)}</span>{" "}
        {actionLabel(row)}
      </p>
      {(target || account) && (
        <p className="text-small text-brand-slate">
          {target && <span dir="auto">{target}</span>}
          {target && account && " · "}
          {account && (
            <Link
              href={`/admin/accounts/${account}`}
              className="font-semibold text-brand-navy underline decoration-brand-dash underline-offset-4 hover:decoration-brand-navy"
            >
              افتح الحساب
            </Link>
          )}
        </p>
      )}
      {summary && <p className="text-caption text-brand-slate">{summary}</p>}
      <p className="mt-1 flex flex-wrap items-center gap-2 text-caption text-brand-slate md:hidden">
        <OutcomeChip row={row} />
        {whenLabel(row.at)}
      </p>
    </div>
  );
}

function OutcomeChip({ row }: { row: AuditRow }) {
  const chip = outcomeChip(row);
  return <AdminStatusChip tone={chip.tone}>{chip.label}</AdminStatusChip>;
}

function FilterLabel({
  text,
  children,
}: {
  text: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-small font-semibold">{text}</span>
      {children}
    </div>
  );
}

function TechnicalCell({ row }: { row: AuditRow }) {
  return (
    <details className="text-caption text-brand-slate">
      <summary className="cursor-pointer select-none whitespace-nowrap">
        تفاصيل تقنية
      </summary>
      <div dir="ltr" className="mt-1 flex flex-col gap-1 text-start">
        <AdminMono>{row.action}</AdminMono>
        {row.method && row.route && (
          <AdminMono>
            {row.method} {row.route}
          </AdminMono>
        )}
        {Object.entries(row.params).map(([name, value]) => (
          <AdminMono key={name}>
            {name}: {value}
          </AdminMono>
        ))}
        {row.deletion && (
          <AdminMono>
            {row.deletion.entity.kind}: {row.deletion.entity.id}
          </AdminMono>
        )}
        {row.status !== null && <AdminMono>HTTP {row.status}</AdminMono>}
        <AdminMono>{row.actor.email}</AdminMono>
      </div>
    </details>
  );
}
