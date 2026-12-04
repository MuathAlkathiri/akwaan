"use client";

import { AdminButton, AdminStatusChip } from "@/components/admin";
import {
  ANSWER_MODE_LABEL,
  FAMILY_LABEL,
  SLOT_KEY_LABEL,
  worldChallengeConfigurationName,
} from "../../utils/world-content.labels";
import type { WorldChallengeConfiguration } from "../../types";

interface ConfigurationCardProps {
  configuration: WorldChallengeConfiguration;
  onEdit: () => void;
  /** Detach the mechanic from this World; the mechanic and its content stay. */
  onDetach: () => void;
}

/** One filled board position: a mint ✓ disc, the slot, the name, its actions. */
export function ConfigurationCard({
  configuration,
  onEdit,
  onDetach,
}: ConfigurationCardProps) {
  const { challengeType } = configuration;
  const timer = challengeType.defaultPresentation.timerSeconds;

  return (
    <div
      className="flex flex-wrap items-center gap-3 border-b border-brand-mist py-3 last:border-b-0"
      data-testid={`configuration-${configuration.slotKey}`}
    >
      <span
        aria-hidden
        className={
          configuration.isEnabled
            ? "inline-flex size-7 flex-none items-center justify-center rounded-full bg-brand-mint text-small font-bold shadow-[inset_0_0_0_1.5px_hsl(var(--brand-navy))]"
            : "inline-flex size-7 flex-none items-center justify-center rounded-full bg-brand-wash text-small font-bold text-brand-plum"
        }
      >
        {configuration.isEnabled ? "✓" : "–"}
      </span>
      <span className="w-16 flex-none text-caption text-brand-slate">
        {SLOT_KEY_LABEL[configuration.slotKey]}
      </span>
      <div className="min-w-[13rem] flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-body font-bold">
            {worldChallengeConfigurationName(configuration)}
          </p>
          <AdminStatusChip tone="neutral">{FAMILY_LABEL[challengeType.family]}</AdminStatusChip>
          {!configuration.isEnabled && (
            <AdminStatusChip tone="neutral">غير مفعّل</AdminStatusChip>
          )}
        </div>
        <p className="text-caption text-brand-slate">
          المكانيكا: {challengeType.name} · {ANSWER_MODE_LABEL[challengeType.answerMode]} ·{" "}
          {timer ? `${timer} ثانية لكل فقرة` : "إيقاع تحدده المكانيكا"}
        </p>
        {configuration.description && (
          <p className="text-caption text-brand-slate">{configuration.description}</p>
        )}
      </div>
      <div className="flex items-center gap-2">
        <AdminButton size="sm" aria-label="تعديل الإعداد" onClick={onEdit}>
          تعديل
        </AdminButton>
        <AdminButton size="sm" aria-label="فصل عن العالم" title="فصل عن العالم" onClick={onDetach}>
          فصل
        </AdminButton>
      </div>
    </div>
  );
}
