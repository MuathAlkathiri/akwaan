"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";

import {
  AdminCard,
  AdminErrorBanner,
  AdminPageHeader,
  AdminStatusChip,
} from "@/components/admin";
import { listCandidates } from "@/features/content-engine-review/api";
import {
  attentionItems,
  READINESS,
  reviewCountLabel,
  summarizeWorlds,
  WORLD_STATUS,
  worldsForList,
} from "@/features/dashboard/dashboard-summary";
import { useUsers } from "@/features/users/hooks/use-users";
import { useWorlds } from "@/features/world-management/hooks/use-world-content";
import type { World } from "@/features/world-management/types";
import { cn } from "@/lib/utils";

/** Read-only: the dashboard lists, it never changes anything. */
const useAwaitingReview = () =>
  useQuery({
    queryKey: ["admin-dashboard", "awaiting-review"],
    queryFn: () => listCandidates({ status: "awaiting_review" }),
    select: (candidates) => candidates.length,
  });

export function AdminDashboard() {
  const users = useUsers();
  const worlds = useWorlds();
  const review = useAwaitingReview();

  const summary = worlds.data ? summarizeWorlds(worlds.data) : undefined;
  const attention = worlds.data ? attentionItems(worlds.data, review.data) : [];
  const failed = [users, worlds, review].filter((query) => query.isError);

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        title="لوحة التحكم"
        subtitle="نظرة سريعة على العوالم والمحتوى والمستخدمين."
      />

      {failed.length > 0 && (
        <AdminErrorBanner
          message="ما قدرنا نجيب بعض الأرقام."
          onRetry={() => failed.forEach((query) => void query.refetch())}
        />
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="المستخدمين"
          value={users.data?.length}
          pending={users.isPending}
          helper="كل الحسابات المسجّلة"
        />
        <StatCard
          label="العوالم النشطة"
          value={summary && `${summary.active} من ${summary.total}`}
          pending={worlds.isPending}
          helper={
            summary &&
            (summary.needSetup > 0 ? `${summary.needSetup} تحتاج تجهيز` : "كلها جاهزة")
          }
        />
        <StatCard
          label="عناصر المحتوى"
          value={summary?.contentItems}
          pending={worlds.isPending}
          helper="في كل العوالم"
        />
        <StatCard
          label="بانتظار المراجعة"
          value={review.data === undefined ? undefined : reviewCountLabel(review.data)}
          pending={review.isPending}
          helper="عناصر من محرّك المحتوى"
          highlight
        />
      </div>

      <div className="grid items-start gap-5 xl:grid-cols-[1.3fr_1fr] [&>*]:min-w-0">
        <AdminCard>
          <h2 className="mb-1 font-display text-xl font-extrabold">يحتاج انتباهك</h2>
          {worlds.isPending ? (
            <p className="py-6 text-brand-slate">جاري التحميل…</p>
          ) : worlds.isError ? (
            <p className="py-6 text-brand-slate">ما نقدر نقول للحين: العوالم ما وصلت.</p>
          ) : attention.length === 0 ? (
            <p className="py-6 text-brand-slate">كل شي تمام. ما فيه شي ينتظرك.</p>
          ) : (
            <ul>
              {attention.map((item) => (
                <li
                  key={item.key}
                  className="flex flex-wrap items-center gap-x-3.5 gap-y-1 border-b border-brand-mist py-3.5 last:border-b-0"
                >
                  <AdminStatusChip tone={item.chip.tone}>{item.chip.label}</AdminStatusChip>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="font-bold">{item.title}</span>
                    <span className="text-[13px] text-brand-slate">{item.detail}</span>
                  </div>
                  <Link
                    href={item.href}
                    className="inline-flex min-h-11 items-center text-sm font-bold underline-offset-4 hover:text-brand-bronze hover:underline"
                  >
                    {item.action}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </AdminCard>

        <AdminCard>
          <div className="mb-1 flex items-center justify-between">
            <h2 className="font-display text-xl font-extrabold">العوالم</h2>
            <Link
              href="/admin/worlds"
              className="inline-flex min-h-11 items-center text-sm font-bold hover:text-brand-bronze"
            >
              كل العوالم
            </Link>
          </div>
          {worlds.isPending ? (
            <p className="py-6 text-brand-slate">جاري التحميل…</p>
          ) : worlds.isError ? (
            <p className="py-6 text-brand-slate">العوالم ما وصلت.</p>
          ) : (
            <ul>
              {worldsForList(worlds.data ?? []).map((world) => (
                <WorldRow key={world.id} world={world} />
              ))}
            </ul>
          )}
        </AdminCard>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  pending,
  helper,
  highlight,
}: {
  label: string;
  value?: string | number;
  pending: boolean;
  helper?: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-1 rounded-2xl border-2 border-brand-navy px-5 py-4",
        highlight ? "bg-brand-gold-tint" : "bg-white",
      )}
    >
      <span className="text-sm font-semibold text-brand-slate">{label}</span>
      <span
        className={cn(
          "text-[38px] font-bold leading-tight",
          // The numeral class sets LTR, which would print «3 من 4» backwards.
          typeof value === "number" && "akwaan-numeral",
        )}
      >
        {pending ? "…" : (value ?? "—")}
      </span>
      {helper && <span className="text-[13px] text-brand-slate">{helper}</span>}
    </div>
  );
}

/** «عالم الأغاني» → «غ»: the word that names it, without «عالم» or «ال». */
const worldInitial = (name: string) =>
  name.replace(/^عالم\s+/, "").replace(/^ال/, "").charAt(0);

function WorldRow({ world }: { world: World }) {
  const status = WORLD_STATUS[world.status];
  const readiness = READINESS[world.readiness.readiness];
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-brand-mist py-2.5 last:border-b-0">
      <span className="inline-flex size-9 flex-none items-center justify-center overflow-hidden rounded-full border-2 border-brand-navy bg-brand-wash font-display font-extrabold">
        {world.icon?.url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={world.icon.url} alt="" className="size-full object-cover" />
        ) : (
          worldInitial(world.name)
        )}
      </span>
      <span className="min-w-0 flex-1 truncate font-bold">{world.name}</span>
      <AdminStatusChip tone={status.tone}>{status.label}</AdminStatusChip>
      <AdminStatusChip tone={readiness.tone}>{readiness.label}</AdminStatusChip>
      <span className="w-20 text-end text-[13px] text-brand-slate">
        {world.contentItemCount} عنصر
      </span>
    </li>
  );
}
