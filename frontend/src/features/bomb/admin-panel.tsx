import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { AdminButton, AdminErrorBanner } from "@/components/admin";
import { AdminTable } from "@/components/shared";
import { countLabel, dayMonthLabel } from "@/features/trial-stats/model";
import { XPostForm } from "@/features/trial-stats/x-post-form";
import apiClient from "@/lib/api/client";
import { cn } from "@/lib/utils";

type Count =
  | "open"
  | "catch"
  | "right"
  | "wrong"
  | "late"
  | "skip"
  | "throw-stranger"
  | "throw-friend"
  | "link-open"
  | "mini-press"
  | "share";

/** The server's `GET /admin/bomb`, as it answers. */
interface BombReport {
  enabled: boolean;
  postId?: string | null;
  days: {
    day: string;
    exploded: number;
    longest: number;
    counts: Partial<Record<Count, number>>;
  }[];
  names: { turnId: string; name: string; at: string; role: "threw" | "lost" }[];
}
type Day = BombReport["days"][number];

const KEY = ["admin", "bomb"];

const column = (header: string, read: (day: Day) => number) => ({
  key: header,
  header,
  className: "max-sm:px-1.5",
  cell: (day: Day) => countLabel(read(day)),
});
const counted =
  (...events: Count[]) =>
  (day: Day) =>
    events.reduce((sum, event) => sum + (day.counts[event] ?? 0), 0);

/** The bomb's switch, its days in numbers, and the names people gave. */
export function BombPanel() {
  const queries = useQueryClient();
  const report = useQuery({
    queryKey: KEY,
    queryFn: async () =>
      (await apiClient.get<{ data: BombReport }>("/admin/bomb")).data.data,
    refetchInterval: 60_000,
  });
  const change = {
    onSuccess: () => queries.invalidateQueries({ queryKey: KEY }),
    onError: () => toast.error("ما قدرنا نحفظ، جرّب مرة ثانية."),
  };
  const power = useMutation({
    mutationFn: (enabled: boolean) =>
      apiClient.put("/admin/bomb/switch", { enabled }),
    ...change,
  });
  const post = useMutation({
    mutationFn: (link: string) => apiClient.put("/admin/bomb/post", { link }),
    onSuccess: change.onSuccess,
  });
  const clear = useMutation({
    mutationFn: (turnId: string) =>
      apiClient.delete(`/admin/bomb/names/${turnId}`),
    ...change,
  });

  if (report.isError && !report.data)
    return (
      <AdminErrorBanner
        message="ما قدرنا نجيب أرقام القنبلة."
        onRetry={() => void report.refetch()}
      />
    );
  if (!report.data) return <p className="text-brand-slate">جاري التحميل…</p>;
  const { enabled, postId, days, names } = report.data;
  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <p>
          {enabled
            ? "الصفحة مفتوحة للناس على playakwaan.com/bomb"
            : "الصفحة مقفولة، واللي يدخلها ينقال له القنبلة ترتاح الحين."}
        </p>
        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          aria-label="صفحة القنبلة"
          disabled={power.isPending}
          onClick={() => power.mutate(!enabled)}
          className={cn(
            "flex h-11 w-20 shrink-0 items-center rounded-full border-2 border-brand-navy p-1 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-purple disabled:opacity-50",
            enabled ? "justify-end bg-brand-mint" : "bg-brand-wash",
          )}
        >
          <span
            aria-hidden
            className="size-8 rounded-full border-2 border-brand-navy bg-white"
          />
        </button>
      </div>

      <XPostForm
        label="منشور X اللي يردون عليه بنتيجتهم"
        name="القنبلة"
        postId={postId}
        onSave={post.mutateAsync}
      />

      {days.length ? (
        <AdminTable
          caption="القنبلة يوم بيوم"
          rows={days}
          getRowKey={(day) => day.day}
          columns={[
            {
              key: "day",
              header: "اليوم",
              className: "whitespace-nowrap max-sm:px-1.5",
              cell: (day) => dayMonthLabel(day.day),
            },
            column("فتحوا", counted("open", "link-open")),
            column("مسكوا", counted("catch")),
            column("نجوا", counted("right")),
            column("انفجرت عليهم", (day) => day.exploded),
            column("أطول قنبلة", (day) => day.longest),
            column("رموا", counted("throw-stranger", "throw-friend")),
            column("راحوا للعبة", counted("mini-press")),
            column("تخطوا", counted("skip")),
          ]}
        />
      ) : (
        <p className="text-brand-slate">ما فيه أرقام للحين.</p>
      )}

      <h3 className="font-bold">آخر الأسماء</h3>
      {names.length ? (
        <ul className="flex max-h-96 flex-col overflow-y-auto">
          {names.map(({ turnId, name, role }) => (
            <li
              key={turnId}
              className="flex items-center justify-between gap-3 border-t border-brand-mist py-2 first:border-t-0"
            >
              <p className="min-w-0">
                <bdi className="font-semibold">{name}</bdi>{" "}
                <span className="text-small text-brand-slate">
                  {role === "lost" ? "انفجرت عنده" : "رماها"}
                </span>
              </p>
              <AdminButton
                size="sm"
                aria-label={`شيل اسم ${name}`}
                disabled={clear.isPending}
                onClick={() => clear.mutate(turnId)}
              >
                شيله
              </AdminButton>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-brand-slate">ما فيه أسماء للحين.</p>
      )}
    </>
  );
}
