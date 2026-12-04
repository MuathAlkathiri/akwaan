"use client";

import Link from "next/link";

import {
  AdminButton,
  AdminCard,
  AdminPageHeader,
  AdminStatusChip,
  AdminTechnicalDetails,
} from "@/components/admin";
import { whenLabel } from "@/features/activity/model";
import { useAdminOverview } from "@/features/dashboard/overview";

import { useEngineReadiness, useSystemHealth } from "./api";
import { HEALTH_CHIP, healthChecks, OVERALL_LINE, overallState } from "./model";

/**
 * Whether the parts players depend on are working: the server and database,
 * the content engine, payments, and play. Each in words, with a link to the
 * page that fixes it. Reads only; refreshes every minute.
 */
export function SystemHealthScreen() {
  const health = useSystemHealth();
  const overview = useAdminOverview();
  const engine = useEngineReadiness();
  const checks = healthChecks(
    {
      health: { data: health.data, failed: health.isError },
      overview: { data: overview.data, failed: overview.isError },
      engine: { data: engine.data, failed: engine.isError },
    },
    new Date(),
  );
  const overall = overallState(checks);
  const refresh = () => {
    void health.refetch();
    void overview.refetch();
    void engine.refetch();
  };

  return (
    <>
      <AdminPageHeader
        title="حالة النظام"
        subtitle="هل الأشياء اللي يعتمد عليها اللاعبين شغّالة. تتحدّث كل دقيقة."
        actions={
          <AdminButton size="sm" onClick={refresh}>
            افحص الحين
          </AdminButton>
        }
      />
      <AdminCard
        className="flex flex-wrap items-center gap-3"
        data-testid="health-overall"
      >
        <AdminStatusChip tone={HEALTH_CHIP[overall].tone}>
          {HEALTH_CHIP[overall].label}
        </AdminStatusChip>
        <span className="text-h3 font-bold">{OVERALL_LINE[overall]}</span>
        {health.data && (
          <span className="text-caption text-brand-slate ms-auto">
            آخر فحص: {whenLabel(health.data.checkedAt)}
          </span>
        )}
      </AdminCard>
      <div className="grid gap-4 md:grid-cols-2" data-testid="health-checks">
        {checks.map((check) => (
          <AdminCard
            key={check.key}
            className="flex flex-col gap-2"
            data-testid={`health-${check.key}`}
          >
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-h3 font-bold">{check.title}</h2>
              <AdminStatusChip tone={HEALTH_CHIP[check.state].tone}>
                {HEALTH_CHIP[check.state].label}
              </AdminStatusChip>
            </div>
            <ul className="flex flex-col gap-1">
              {check.lines.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
            {check.href && (
              <Link
                href={check.href}
                className="mt-auto self-start text-small font-semibold underline decoration-brand-dash underline-offset-4 hover:decoration-brand-navy"
              >
                افتح الصفحة
              </Link>
            )}
          </AdminCard>
        ))}
      </div>
      {health.data && (
        <AdminTechnicalDetails
          items={[
            {
              label: "النسخة الشغّالة",
              value: health.data.server.commit ?? "—",
            },
            { label: "بدأ التشغيل", value: health.data.server.startedAt },
            ...(engine.data?.blockedCode
              ? [{ label: "سبب توقف المحرك", value: engine.data.blockedCode }]
              : []),
          ]}
        />
      )}
    </>
  );
}
