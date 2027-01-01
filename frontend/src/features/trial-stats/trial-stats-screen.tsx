"use client";

import { useState, type ReactNode } from "react";
import { toast } from "sonner";

import {
  AdminButton,
  AdminCard,
  AdminErrorBanner,
  AdminMono,
  AdminPageHeader,
  AdminSegmented,
  AdminSelect,
} from "@/components/admin";
import { BombPanel } from "@/features/bomb/admin-panel";
import { StatCard } from "@/components/dashboard/admin-dashboard";
import { AdminTable } from "@/components/shared";
import { percentLabel } from "@/features/dashboard/overview";
import { copyToClipboard } from "@/lib/share";

import { ReplyPosts } from "./reply-posts";
import { useTrialStats, type TrialStats, type TrialTotals } from "./api";
import {
  countLabel,
  dayMonthLabel,
  funnelSteps,
  isEmpty,
  outcomeShares,
  packLabel,
  packOptions,
  PERIOD_OPTIONS,
  periodRange,
  shareOf,
  SOURCE_LABEL,
  TRIAL_LINKS,
  type TrialPeriod,
} from "./model";

/**
 * The solo trial at `/try`, in numbers: who opened it, how far they got, who
 * won, and where they came from. Daily totals only; no visitor is identified,
 * so nothing here can be a count of people. Refreshes every minute.
 */
export function TrialStatsScreen() {
  const [period, setPeriod] = useState<TrialPeriod>("7");
  const [pack, setPack] = useState("all");
  const stats = useTrialStats({
    ...periodRange(period, new Date()),
    ...(pack !== "all" ? { packId: pack } : {}),
  });
  const [knownPacks, setKnownPacks] = useState<string[]>([]);
  // The choices stay put while another period or pack is loading.
  if (stats.data && stats.data.packs.join() !== knownPacks.join())
    setKnownPacks(stats.data.packs);

  return (
    <>
      <AdminPageHeader
        title="أرقام التجربة"
        subtitle="كيف ماشية التجربة المجانية ضد مقمق. تتحدّث كل دقيقة."
        className="mb-0"
      />
      <AdminCard className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <AdminSegmented<TrialPeriod>
            label="الفترة"
            value={period}
            onChange={setPeriod}
            className="flex-wrap [&>button]:flex-none"
            options={PERIOD_OPTIONS}
          />
          <label className="flex items-center gap-2 text-small font-semibold">
            الحزمة
            <AdminSelect
              className="w-auto"
              value={pack}
              onChange={(event) => setPack(event.target.value)}
            >
              <option value="all">كل الحزم</option>
              {packOptions(knownPacks).map((id) => (
                <option key={id} value={id}>
                  {packLabel(id)}
                </option>
              ))}
            </AdminSelect>
          </label>
        </div>
        <p className="text-small text-brand-slate" data-testid="trial-note">
          هذي عدد مرات لعب، مو عدد أشخاص: اللي يعيد اللعب ينحسب مرة ثانية. ومين
          فاز ينحسب من يوم نزول هالصفحة وبس، فممكن يطلع أقل من اللي كمّلوا.
        </p>
      </AdminCard>

      {stats.isError && !stats.data ? (
        <AdminErrorBanner
          message="ما قدرنا نجيب أرقام التجربة."
          onRetry={() => void stats.refetch()}
        />
      ) : !stats.data ? (
        <p className="py-8 text-center text-brand-slate">جاري التحميل…</p>
      ) : isEmpty(stats.data.totals) ? (
        <AdminCard className="py-10 text-center font-semibold">
          ما فيه لعب بهالفترة لين الحين.
        </AdminCard>
      ) : (
        <Numbers stats={stats.data} />
      )}

      <Section title="قنبلة أكوان" testId="bomb-panel">
        <BombPanel />
      </Section>
      <Section title="منشور الردود على X" testId="trial-reply-posts">
        <ReplyPosts packs={packOptions(knownPacks)} />
      </Section>
      <Links />
    </>
  );
}

const percentOr = (share: number | null, of: string) =>
  share === null ? undefined : `${percentLabel(share)} ${of}`;

function Numbers({ stats }: { stats: TrialStats }) {
  const { totals } = stats;
  const outcomes = outcomeShares(totals);
  return (
    <>
      <section
        aria-label="الأرقام الرئيسية"
        // On a phone the third card of each three takes its own row.
        className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 max-lg:[&>*:nth-child(3n)]:col-span-2"
        data-testid="trial-main"
      >
        <StatCard
          label="فتحوا الرابط"
          value={countLabel(totals.open)}
          pending={false}
        />
        <StatCard
          label="بدأوا اللعب"
          value={countLabel(totals.start)}
          pending={false}
        />
        <StatCard
          label="كمّلوا للنهاية"
          value={countLabel(totals.complete)}
          pending={false}
          helper={percentOr(
            shareOf(totals.complete, totals.start),
            "من اللي بدأوا",
          )}
        />
        <StatCard
          label="اللاعب فاز"
          value={countLabel(totals["player-won"])}
          pending={false}
          helper={
            percentOr(outcomes.player, "من النتايج") ?? "ما انحسبت نتايج للحين"
          }
          highlight={outcomes.counted > 0}
        />
        <StatCard
          label="مقمق فاز"
          value={countLabel(totals["opponent-won"])}
          pending={false}
          helper={percentOr(outcomes.opponent, "من النتايج")}
        />
        <StatCard
          label="تعادل"
          value={countLabel(totals.draw)}
          pending={false}
          helper={percentOr(outcomes.draw, "من النتايج")}
        />
      </section>

      <Section title="وين يوقفون" testId="trial-funnel">
        <ol className="flex flex-col gap-3.5">
          {funnelSteps(totals).map((step) => (
            <li key={step.key} className="flex flex-col gap-1.5">
              <div className="flex flex-col justify-between gap-x-3 sm:flex-row sm:items-baseline">
                <span className="font-semibold">{step.label}</span>
                <span>
                  <span className="font-bold">{countLabel(step.count)}</span>
                  {step.share !== null && (
                    <span className="text-small text-brand-slate">
                      {" · "}
                      {percentLabel(step.share)} {step.of}
                    </span>
                  )}
                </span>
              </div>
              <div
                aria-hidden
                className="h-3 overflow-hidden rounded-full border-2 border-brand-navy bg-white"
              >
                <div
                  className="h-full bg-brand-navy"
                  style={{ width: `${step.width}%` }}
                />
              </div>
            </li>
          ))}
        </ol>
      </Section>

      <Section title="من وين جوا" testId="trial-sources">
        <AdminTable
          caption="الأرقام حسب المصدر"
          rows={stats.bySource}
          getRowKey={(row) => row.source}
          columns={[
            {
              key: "source",
              header: "المصدر",
              cell: (row) => (
                <>
                  <span className="whitespace-nowrap font-semibold">
                    {SOURCE_LABEL[row.source]}
                  </span>
                  {row.source === "friends" && (
                    <span className="block text-caption text-brand-slate">
                      رابط نشره لاعب مع نتيجته
                    </span>
                  )}
                </>
              ),
            },
            ...STEP_COLUMNS,
            countColumn("player-won", "فازوا"),
          ]}
        />
      </Section>

      <Section title="يوم بيوم" testId="trial-days">
        <p>
          نشروا نتيجتهم{" "}
          <span className="font-bold">{countLabel(totals.share)}</span> مرة،
          وضغطوا «مع أصحابك»{" "}
          <span className="font-bold">
            {countLabel(totals["with-friends"])}
          </span>{" "}
          مرة، وضغطوا «ردّ بنتيجتك على X»{" "}
          <span className="font-bold">{countLabel(totals["reply-x"])}</span>{" "}
          مرة.
        </p>
        <AdminTable
          caption="الأرقام حسب اليوم"
          rows={stats.byDay}
          getRowKey={(row) => row.day}
          columns={[
            {
              key: "day",
              header: "اليوم",
              className: "whitespace-nowrap max-sm:px-1",
              cell: (row) => dayMonthLabel(row.day),
            },
            ...STEP_COLUMNS,
            countColumn("share", "نشروا"),
            countColumn("with-friends", "«مع أصحابك»"),
          ]}
        />
      </Section>
    </>
  );
}

const countColumn = (event: keyof TrialTotals, header: string) => ({
  key: event,
  header,
  className: "whitespace-normal max-sm:px-1",
  cell: (row: { totals: TrialTotals }) => countLabel(row.totals[event]),
});

const STEP_COLUMNS = [
  countColumn("open", "فتحوا"),
  countColumn("start", "بدأوا"),
  countColumn("complete", "كمّلوا"),
];

function Links() {
  const copy = async (url: string, label: string) => {
    if (await copyToClipboard(url)) toast.success(`انتسخ رابط ${label}`);
    else toast.error("ما قدرنا ننسخ الرابط. انسخه يدويًا.");
  };
  return (
    <Section title="روابط النشر" testId="trial-links">
      <p className="text-small text-brand-slate">
        انشر في كل مكان برابطه، عشان نعرف من وين جوا.
      </p>
      <ul className="flex flex-col">
        {TRIAL_LINKS.map(({ source, url }) => (
          <li
            key={source}
            className="flex items-center justify-between gap-3 border-t border-brand-mist py-2.5 first:border-t-0"
          >
            <div className="min-w-0">
              <p className="font-semibold">{SOURCE_LABEL[source]}</p>
              <AdminMono className="break-all text-caption font-normal tracking-tighter text-brand-slate">
                {url.replace("https://", "")}
              </AdminMono>
            </div>
            <AdminButton
              size="sm"
              aria-label={`انسخ رابط ${SOURCE_LABEL[source]}`}
              onClick={() => void copy(url, SOURCE_LABEL[source])}
            >
              انسخ
            </AdminButton>
          </li>
        ))}
      </ul>
    </Section>
  );
}

function Section({
  title,
  testId,
  children,
}: {
  title: string;
  testId: string;
  children: ReactNode;
}) {
  return (
    <AdminCard className="flex flex-col gap-3" data-testid={testId}>
      <h2 className="text-h3 font-bold">{title}</h2>
      {children}
    </AdminCard>
  );
}
