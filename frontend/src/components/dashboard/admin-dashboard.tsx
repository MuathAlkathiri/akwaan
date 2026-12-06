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
import {
  durationLabel,
  engineUsage,
  overviewAttention,
  percentLabel,
  sarFromMicros,
  sarLabel,
  useAdminOverview,
  weekChange,
  type AdminOverview,
} from "@/features/dashboard/overview";
import { useWorlds } from "@/features/world-management/hooks/use-world-content";
import type { World } from "@/features/world-management/types";
import { cn } from "@/lib/utils";

import { TrendBars } from "./trend-bars";
import {
  playersLeftAttention,
  playersLeftLabel,
  usePlayersLeft,
  type WorldPlayersLeft,
} from "@/features/dashboard/players-left";

/** Read-only: the dashboard lists, it never changes anything. */
const useAwaitingReview = () =>
  useQuery({
    queryKey: ["admin-dashboard", "awaiting-review"],
    queryFn: () => listCandidates({ status: "awaiting_review" }),
    select: (candidates) => candidates.length,
  });

export function AdminDashboard() {
  const overview = useAdminOverview();
  const worlds = useWorlds();
  const review = useAwaitingReview();
  const playersLeft = usePlayersLeft();
  const worldName = (id: string) => worlds.data?.find((world) => world.id === id)?.name;

  const summary = worlds.data ? summarizeWorlds(worlds.data) : undefined;
  const attention = [
    ...(overview.data ? overviewAttention(overview.data) : []),
    ...(worlds.data ? attentionItems(worlds.data, review.data) : []),
    ...(playersLeft.data && worlds.data ? playersLeftAttention(playersLeft.data, worldName) : []),
  ];
  const failed = [overview, worlds, review].filter((query) => query.isError);
  const data = overview.data;

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        title="لوحة التحكم"
        subtitle="يومك بتوقيت الرياض. حسابات الأدمن ما تنحسب في الأرقام."
      />

      {failed.length > 0 && (
        <AdminErrorBanner
          message="ما قدرنا نجيب بعض الأرقام."
          onRetry={() => failed.forEach((query) => void query.refetch())}
        />
      )}

      <section aria-label="اليوم" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" data-testid="overview-today">
        <StatCard
          label="مبيعات اليوم"
          value={data && sarLabel(data.sales.today.halalas)}
          pending={overview.isPending}
          helper={data && salesHelper(data)}
          detail={data && `آخر 7 أيام ${sarLabel(data.sales.last7.halalas)} · ${weekChange(data.sales.last7.halalas, data.sales.previous7.halalas)}`}
        />
        <StatCard
          label="مباريات اليوم"
          value={data?.matches.startedToday}
          pending={overview.isPending}
          helper={data && `خلصت ${data.matches.completedToday} · شغّالة الحين ${data.matches.activeNow}`}
          detail={data && matchesDetail(data)}
        />
        <StatCard
          label="لاعبين جدد اليوم"
          value={data?.players.newToday}
          pending={overview.isPending}
          helper={data && `آخر 7 أيام ${data.players.new7} · الكل ${data.players.total}`}
          detail={data && `${data.players.playedLast7} حساب لعب آخر 7 أيام`}
        />
        <EngineCard overview={data} pending={overview.isPending} />
      </section>

      <div className="grid items-start gap-5 xl:grid-cols-[1.3fr_1fr] [&>*]:min-w-0">
        <AdminCard>
          <h2 className="mb-1 font-display text-h3 font-extrabold">يحتاج انتباهك</h2>
          {worlds.isPending && overview.isPending ? (
            <p className="py-6 text-brand-slate">جاري التحميل…</p>
          ) : attention.length === 0 ? (
            <p className="py-6 text-brand-slate">
              {failed.length > 0 ? "ما نقدر نقول للحين: بعض الأرقام ما وصلت." : "كل شي تمام. ما فيه شي ينتظرك."}
            </p>
          ) : (
            <ul data-testid="overview-attention">
              {attention.map((item) => (
                <li
                  key={item.key}
                  className="flex flex-wrap items-center gap-x-3.5 gap-y-1 border-b border-brand-mist py-3.5 last:border-b-0"
                >
                  <AdminStatusChip tone={item.chip.tone}>{item.chip.label}</AdminStatusChip>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="font-bold">{item.title}</span>
                    <span className="text-caption text-brand-slate">{item.detail}</span>
                  </div>
                  {item.href && item.action && (
                    <Link
                      href={item.href}
                      className="inline-flex min-h-11 items-center text-small font-bold underline-offset-4 hover:text-brand-bronze hover:underline"
                    >
                      {item.action}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          )}
        </AdminCard>

        <AdminCard className="flex flex-col gap-5">
          <h2 className="font-display text-h3 font-extrabold">آخر 14 يوم</h2>
          {overview.isPending ? (
            <p className="py-6 text-brand-slate">جاري التحميل…</p>
          ) : !data ? (
            <p className="py-6 text-brand-slate">الأرقام ما وصلت.</p>
          ) : (
            <>
              <TrendBars
                title="المبيعات"
                testId="trend-sales"
                days={data.trend.map((day) => ({ date: day.date, value: day.salesHalalas }))}
                format={sarLabel}
              />
              <TrendBars
                title="المباريات"
                testId="trend-matches"
                days={data.trend.map((day) => ({ date: day.date, value: day.matchesStarted }))}
                format={(value) => `${value} مباراة`}
              />
            </>
          )}
        </AdminCard>
      </div>

      <AdminCard>
        <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-h3 font-extrabold">العوالم</h2>
            {summary && (
              <p className="text-caption text-brand-slate">
                {summary.active} نشط من {summary.total} · {summary.contentItems} عنصر محتوى
                {review.data ? ` · ${reviewCountLabel(review.data)} بانتظار المراجعة` : ""}
              </p>
            )}
          </div>
          <Link
            href="/admin/worlds"
            className="inline-flex min-h-11 items-center text-small font-bold hover:text-brand-bronze"
          >
            كل العوالم
          </Link>
        </div>
        {worlds.isPending ? (
          <p className="py-6 text-brand-slate">جاري التحميل…</p>
        ) : worlds.isError ? (
          <p className="py-6 text-brand-slate">العوالم ما وصلت.</p>
        ) : (
          <ul className="grid gap-x-8 lg:grid-cols-2">
            {worldsForList(worlds.data ?? []).map((world) => (
              <WorldRow
                key={world.id}
                world={world}
                playersLeft={playersLeft.data?.worlds.find((row) => row.worldId === world.id)}
              />
            ))}
          </ul>
        )}
      </AdminCard>
    </div>
  );
}

function salesHelper(data: AdminOverview) {
  const { count, discounted } = data.sales.today;
  if (count === 0) return "ما فيه طلبات اليوم";
  return discounted > 0 ? `${count} طلب · ${discounted} بكود خصم` : `${count} طلب`;
}

function matchesDetail(data: AdminOverview) {
  const parts: string[] = [];
  if (data.matches.cancelledToday) parts.push(`انلغت ${data.matches.cancelledToday}`);
  if (data.matches.refundedToday) parts.push(`رجع رصيد ${data.matches.refundedToday}`);
  if (data.matches.stuck)
    parts.push(
      `علّقت ${data.matches.stuck}${
        data.matches.oldestStuckMinutes !== null ? ` (أقدمها ${durationLabel(data.matches.oldestStuckMinutes)})` : ""
      }`,
    );
  return parts.length ? parts.join(" · ") : undefined;
}

function EngineCard({ overview, pending }: { overview?: AdminOverview; pending: boolean }) {
  const engine = overview?.engine;
  if (!pending && !engine)
    return (
      <StatCard
        label="صرف المحرك هذا الشهر"
        value="—"
        pending={false}
        helper="الرقم ما وصل من المحرك بعد"
      />
    );
  const usage = engine ? engineUsage(engine) : 0;
  return (
    <StatCard
      label="صرف المحرك هذا الشهر"
      value={engine ? sarFromMicros(engine.spentMicros) : undefined}
      pending={pending}
      helper={engine ? `من ${sarFromMicros(engine.capMicros)} · ${percentLabel(Math.round(usage * 100))}` : undefined}
      detail={
        engine
          ? engine.awaitingReviewJobs
            ? `${engine.awaitingReviewJobs} دفعة تنتظر مراجعتك`
            : undefined
          : undefined
      }
      highlight={usage >= 0.8}
    />
  );
}

export function StatCard({
  label,
  value,
  pending,
  helper,
  detail,
  highlight,
}: {
  label: string;
  value?: string | number;
  pending: boolean;
  helper?: string;
  /** A quieter second line, for what is worth knowing but not the headline. */
  detail?: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-1 rounded-2xl border-2 border-brand-navy px-5 py-4",
        highlight ? "bg-brand-gold-tint" : "bg-white",
      )}
    >
      <span className="text-small font-semibold text-brand-slate">{label}</span>
      <span
        className={cn(
          "text-h2 font-bold leading-heading",
          // The numeral class sets LTR, which would print «3 من 4» backwards.
          typeof value === "number" && "akwaan-numeral",
        )}
      >
        {pending ? "…" : (value ?? "—")}
      </span>
      {helper && <span className="text-caption font-semibold text-brand-navy">{helper}</span>}
      {detail && <span className="text-caption text-brand-slate">{detail}</span>}
    </div>
  );
}

/** «عالم الأغاني» → «أ»: the word that names it, without «عالم» or «ال». */
const worldInitial = (name: string) =>
  name.replace(/^عالم\s+/, "").replace(/^ال/, "").charAt(0);

function WorldRow({ world, playersLeft }: { world: World; playersLeft?: WorldPlayersLeft }) {
  const short = playersLeftLabel(playersLeft);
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
      <span className="w-20 text-end text-caption text-brand-slate">
        {world.contentItemCount} عنصر
      </span>
      {short && (
        <span className="basis-full ps-12 text-caption font-semibold text-brand-bronze" data-testid="world-players-left">
          {short}
        </span>
      )}
    </li>
  );
}
