import type { AdminStatusTone } from "@/components/admin";
import { engineBlockerSentence } from "@/features/content-engine-review/engine-blockers";
import {
  durationLabel,
  type AdminOverview,
} from "@/features/dashboard/overview";

import type { SystemHealth } from "./api";

export type HealthState = "ok" | "warn" | "fail" | "unknown";

export const HEALTH_CHIP: Record<
  HealthState,
  { label: string; tone: AdminStatusTone }
> = {
  ok: { label: "شغّال", tone: "ready" },
  warn: { label: "انتبه", tone: "pending" },
  fail: { label: "! فيه مشكلة", tone: "failed" },
  unknown: { label: "ما وصل رد", tone: "neutral" },
};

export interface HealthCheck {
  key: "server" | "engine" | "payments" | "play";
  title: string;
  state: HealthState;
  lines: string[];
  href: string | null;
}

export interface EngineReadiness {
  submissionReady: boolean;
  blockedCode: string | null;
  blockedReason: string | null;
}

/** «قبل 3 ساعات», «الحين», or that it never happened. */
export function sinceLabel(
  iso: string | null,
  now: Date,
  never: string,
): string {
  if (!iso) return never;
  const at = new Date(iso).getTime();
  if (Number.isNaN(at)) return never;
  const minutes = Math.floor((now.getTime() - at) / 60_000);
  return minutes < 1 ? "الحين" : `قبل ${durationLabel(minutes)}`;
}

/** A reading that did not arrive: unknown, never a reassuring zero. */
type Reading<T> = { data: T | undefined; failed: boolean };

/**
 * The four checks, each with its verdict and a sentence or two that say why.
 * Built from the health reading, the overview the dashboard already uses, and
 * the engine studio's own readiness.
 */
export function healthChecks(
  input: {
    health: Reading<SystemHealth>;
    overview: Reading<AdminOverview>;
    engine: Reading<EngineReadiness>;
  },
  now: Date,
): HealthCheck[] {
  const health = input.health.data;
  const overview = input.overview.data;
  const engine = input.engine.data;

  const server: HealthCheck = {
    key: "server",
    title: "الخادم وقاعدة البيانات",
    href: null,
    ...(health
      ? health.database.ok
        ? {
            state: "ok" as const,
            lines: [
              `الخادم شغّال من ${durationLabel(minutesSince(health.server.startedAt, now))}`,
              `قاعدة البيانات ترد${health.database.pingMs === null ? "" : ` خلال ${health.database.pingMs} مللي ثانية`}`,
            ],
          }
        : {
            state: "fail" as const,
            lines: ["الخادم شغّال بس قاعدة البيانات ما ترد"],
          }
      : input.health.failed
        ? { state: "fail" as const, lines: ["الخادم ما رد على الفحص"] }
        : { state: "unknown" as const, lines: ["جاري الفحص…"] }),
  };

  const failedJobs = overview?.engine?.failedJobs7 ?? 0;
  const engineCheck: HealthCheck = {
    key: "engine",
    title: "المحرك",
    href: "/admin/content-engine",
    ...(engine
      ? engine.submissionReady
        ? {
            state: failedJobs > 0 ? ("warn" as const) : ("ok" as const),
            lines: [
              "يقدر يولّد أسئلة",
              failedJobs > 0
                ? `${failedJobs} دفعة فشلت آخر 7 أيام`
                : "ولا دفعة فشلت آخر 7 أيام",
            ],
          }
        : {
            state: "fail" as const,
            lines: [
              engineBlockerSentence(engine.blockedCode, engine.blockedReason),
            ],
          }
      : input.engine.failed
        ? { state: "unknown" as const, lines: ["المحرك ما رد على الفحص"] }
        : { state: "unknown" as const, lines: ["جاري الفحص…"] }),
  };

  const payments: HealthCheck = (() => {
    const base = {
      key: "payments" as const,
      title: "الدفع",
      href: "/admin/sales",
    };
    if (!health) {
      return {
        ...base,
        state: "unknown" as const,
        lines: [input.health.failed ? "ما وصل رد" : "جاري الفحص…"],
      };
    }
    const missing = [
      !health.payments.secretKeyConfigured && "مفتاح مزوّد الدفع",
      !health.payments.webhookSecretConfigured && "مفتاح تأكيد الدفعات",
    ].filter(Boolean);
    const lines = [
      missing.length
        ? `ناقص: ${missing.join(" و")}. ضيفه في إعدادات الخادم`
        : "مفاتيح مزوّد الدفع موجودة",
      `آخر دفعة نجحت: ${sinceLabel(health.payments.lastPaidAt, now, "ما فيه دفعات لين الحين")}`,
    ];
    if (overview && overview.sales.unfinished7 > 0)
      lines.push(`${overview.sales.unfinished7} طلب ما اكتمل دفعه آخر 7 أيام`);
    return {
      ...base,
      state: missing.length ? ("fail" as const) : ("ok" as const),
      lines,
    };
  })();

  const play: HealthCheck = (() => {
    const base = {
      key: "play" as const,
      title: "اللعب",
      href: "/admin/matches",
    };
    if (!overview && !health)
      return { ...base, state: "unknown" as const, lines: ["ما وصل رد"] };
    const lines: string[] = [];
    let state: HealthState = "ok";
    if (overview) {
      if (overview.matches.stuck > 0) {
        state = "fail";
        lines.push(`${overview.matches.stuck} مباراة علّقت`);
        base.href = "/admin/matches?filter=stuck";
      }
      lines.push(`${overview.matches.activeNow} مباراة شغّالة الحين`);
    }
    if (health)
      lines.push(
        `آخر مباراة بدأت: ${sinceLabel(health.play.lastMatchStartedAt, now, "ما فيه مباريات لين الحين")}`,
      );
    return { ...base, state, lines };
  })();

  return [server, engineCheck, payments, play];
}

function minutesSince(iso: string, now: Date): number {
  const at = new Date(iso).getTime();
  return Number.isNaN(at)
    ? 0
    : Math.max(0, Math.floor((now.getTime() - at) / 60_000));
}

/** The worst state among the checks, for the page's one-line verdict. */
export function overallState(checks: HealthCheck[]): HealthState {
  const order: HealthState[] = ["fail", "warn", "unknown", "ok"];
  return (
    order.find((state) => checks.some((check) => check.state === state)) ?? "ok"
  );
}

export const OVERALL_LINE: Record<HealthState, string> = {
  ok: "كل شي شغّال",
  warn: "شغّال، بس فيه شي يحتاج نظرة",
  fail: "فيه شي واقف",
  unknown: "ما وصل رد من كل الفحوص بعد",
};
