"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";

import {
  AdminButton,
  AdminCard,
  AdminErrorBanner,
  AdminMono,
  AdminPageHeader,
  AdminSegmented,
  AdminStatusChip,
} from "@/components/admin";
import { AdminTable } from "@/components/shared";
import { useChallengeTypes, useWorlds } from "@/features/world-management/hooks/use-world-content";

import {
  downloadTalliesCsv,
  useDefectSignals,
  useReportedQuestion,
  useScopeName,
  useSignalTallies,
} from "./api";
import {
  filterTallies,
  groupDefects,
  sinceLabel,
  talliesSummary,
  type TallyFilter,
} from "./model";

const PAGE = 50;
const ar = (value: number) => String(value);

/**
 * What players said about questions from their phones: «⚠️ فيه غلط» first,
 * because a wrong answer key or a dead image is a defect to fix today; the
 * «👍» tallies after it, which only mean something in aggregate.
 */
export function PlayerFeedbackScreen() {
  const defects = useDefectSignals();
  const tallies = useSignalTallies();
  const worlds = useWorlds();
  const challengeTypes = useChallengeTypes();

  const worldName = useMemo(() => {
    const names = new Map((worlds.data ?? []).map((world) => [world.id, world.name]));
    return (id: string) => names.get(id);
  }, [worlds.data]);
  const challengeName = useMemo(() => {
    const names = new Map((challengeTypes.data ?? []).map((type) => [type.slug, type.name]));
    return (key: string) => names.get(key) ?? "تحدي غير معروف";
  }, [challengeTypes.data]);

  const summary = tallies.data ? talliesSummary(tallies.data) : null;

  return (
    <>
      <AdminPageHeader
        title="ملاحظات اللاعبين"
        subtitle={
          summary
            ? `${ar(summary.questions)} سؤال عليه تقييم · ${ar(summary.reported)} سؤال مبلّغ عنه`
            : "اللي يقوله اللاعبين عن الأسئلة من جوالاتهم."
        }
        actions={
          <AdminButton
            onClick={() =>
              void downloadTalliesCsv().catch(() => toast.error("ما قدرنا ننزّل الملف. جرّب مرة ثانية."))
            }
          >
            تنزيل كجدول
          </AdminButton>
        }
      />

      <DefectsSection
        query={defects}
        worldName={worldName}
        challengeName={challengeName}
      />
      <TalliesSection query={tallies} worldName={worldName} challengeName={challengeName} />
    </>
  );
}

type NameOf = (key: string) => string | undefined;

function DefectsSection({
  query,
  worldName,
  challengeName,
}: {
  query: ReturnType<typeof useDefectSignals>;
  worldName: NameOf;
  challengeName: (key: string) => string;
}) {
  const [shown, setShown] = useState(PAGE);
  const groups = useMemo(() => groupDefects(query.data ?? []), [query.data]);
  const now = new Date();

  return (
    <AdminCard className="mb-5 flex flex-col gap-3" data-testid="player-defects">
      <div>
        <h2 className="font-display text-h3 font-extrabold">بلاغات «فيه غلط»</h2>
        <p className="text-small text-brand-slate">
          أحدث البلاغات، سؤال بسطر. افتح السؤال من صفحة العوالم وصلّحه أو أوقفه.
        </p>
      </div>
      {query.isError ? (
        <AdminErrorBanner message="ما قدرنا نجيب البلاغات." onRetry={() => void query.refetch()} />
      ) : query.isPending ? (
        <p className="py-6 text-center text-brand-slate">جاري التحميل…</p>
      ) : (
        <>
          <AdminTable
            rows={groups.slice(0, shown)}
            getRowKey={(group) => group.contentItemId}
            caption="بلاغات الأخطاء"
            empty="ما فيه بلاغات. ما أحد من اللاعبين قال إن فيه سؤال غلط."
            columns={[
              {
                key: "question",
                header: "السؤال",
                className: "min-w-[18rem]",
                cell: (group) => <QuestionCell id={group.contentItemId} worldName={worldName} />,
              },
              {
                key: "challenge",
                header: "التحدي",
                className: "whitespace-nowrap",
                cell: (group) => challengeName(group.challengeTypeKey),
              },
              {
                key: "reports",
                header: "البلاغات",
                className: "whitespace-nowrap",
                cell: (group) => (
                  <AdminStatusChip tone={group.matches > 1 ? "failed" : "pending"}>
                    {group.matches > 1
                      ? `${ar(group.reports)} بلاغ من ${ar(group.matches)} مباريات`
                      : `${ar(group.reports)} بلاغ`}
                  </AdminStatusChip>
                ),
              },
              {
                key: "when",
                header: "آخر بلاغ",
                className: "whitespace-nowrap",
                cell: (group) => sinceLabel(group.lastReportedAt, now),
              },
            ]}
          />
          {groups.length > shown && (
            <AdminButton size="sm" className="self-center" onClick={() => setShown((n) => n + PAGE)}>
              اعرض {ar(Math.min(PAGE, groups.length - shown))} زيادة
            </AdminButton>
          )}
        </>
      )}
    </AdminCard>
  );
}

function TalliesSection({
  query,
  worldName,
  challengeName,
}: {
  query: ReturnType<typeof useSignalTallies>;
  worldName: NameOf;
  challengeName: (key: string) => string;
}) {
  const [filter, setFilter] = useState<TallyFilter>("all");
  const [shown, setShown] = useState(PAGE);
  const rows = useMemo(() => filterTallies(query.data ?? [], filter), [query.data, filter]);

  return (
    <AdminCard className="flex flex-col gap-3" data-testid="player-tallies">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-h3 font-extrabold">كل التقييمات</h2>
          <p className="text-small text-brand-slate">
            كل سؤال قال عنه لاعب شي. الرقم لحاله ما يحكم — سؤال صعب ممكن ينبلّغ عنه وهو صح.
          </p>
        </div>
        <AdminSegmented<TallyFilter>
          label="اعرض"
          value={filter}
          onChange={(next) => {
            setFilter(next);
            setShown(PAGE);
          }}
          options={[
            { value: "all", label: <span className="whitespace-nowrap">الكل</span> },
            { value: "defect", label: <span className="whitespace-nowrap">فيه بلاغ</span> },
            { value: "liked", label: <span className="whitespace-nowrap">عجبهم</span> },
          ]}
        />
      </div>
      {query.isError ? (
        <AdminErrorBanner message="ما قدرنا نجيب التقييمات." onRetry={() => void query.refetch()} />
      ) : query.isPending ? (
        <p className="py-6 text-center text-brand-slate">جاري التحميل…</p>
      ) : (
        <>
          <AdminTable
            rows={rows.slice(0, shown)}
            getRowKey={(row) => `${row.contentItemId}/${row.challengeTypeKey}`}
            caption="تقييمات اللاعبين"
            empty={
              query.data?.length
                ? "ما فيه سؤال يطابق الاختيار."
                : "ما فيه تقييمات لين الحين. تظهر هنا أول ما يضغط اللاعبين «عجبني» أو «فيه غلط»."
            }
            columns={[
              {
                key: "question",
                header: "السؤال",
                className: "min-w-[18rem]",
                cell: (row) => <QuestionCell id={row.contentItemId} worldName={worldName} />,
              },
              {
                key: "challenge",
                header: "التحدي",
                className: "whitespace-nowrap",
                cell: (row) => challengeName(row.challengeTypeKey),
              },
              {
                key: "liked",
                header: "عجبهم",
                className: "whitespace-nowrap text-center",
                cell: (row) => (row.liked ? ar(row.liked) : "—"),
              },
              {
                key: "defect",
                header: "فيه غلط",
                className: "whitespace-nowrap text-center",
                cell: (row) =>
                  row.defect ? <AdminStatusChip tone="failed">{ar(row.defect)}</AdminStatusChip> : "—",
              },
            ]}
          />
          {rows.length > shown && (
            <AdminButton size="sm" className="self-center" onClick={() => setShown((n) => n + PAGE)}>
              اعرض {ar(Math.min(PAGE, rows.length - shown))} زيادة
            </AdminButton>
          )}
        </>
      )}
    </AdminCard>
  );
}

/** The question's own words and where it lives; the id only under «تفاصيل تقنية». */
function QuestionCell({ id, worldName }: { id: string; worldName: NameOf }) {
  const item = useReportedQuestion(id);
  const scope = useScopeName(item.data?.scopeId);
  // A row-sized fold: the shared «تفاصيل تقنية» box is a card of its own and
  // would double every row's height.
  const technical = (
    <details className="mt-1 text-caption text-brand-slate">
      <summary className="cursor-pointer select-none">تفاصيل تقنية</summary>
      <AdminMono className="mt-1 block">{id}</AdminMono>
    </details>
  );

  if (item.isPending) return <span className="text-brand-slate">…</span>;
  if (item.isError || !item.data)
    return (
      <div data-testid="reported-question-missing">
        <span className="font-semibold text-brand-slate">سؤال محذوف أو ما قدرنا نقرأه</span>
        {technical}
      </div>
    );
  const where = [worldName(item.data.worldId), scope.data].filter(Boolean).join(" · ");
  return (
    <div data-testid="reported-question">
      <p className="line-clamp-2 font-semibold leading-prose">{item.data.prompt?.ar || "سؤال بدون نص (صورة أو مقطع)"}</p>
      {where && <p className="text-caption text-brand-slate">{where}</p>}
      {technical}
    </div>
  );
}
