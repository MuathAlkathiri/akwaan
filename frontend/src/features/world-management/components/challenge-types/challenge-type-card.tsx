"use client";

import { AdminButton } from "@/components/admin";
import { AdminTable } from "@/components/shared";
import {
  EntityStatusBadge,
  ReadinessBadge,
  ReadinessChecklist,
} from "../shared";
import {
  ANSWER_MODE_LABEL,
  FAMILY_LABEL,
} from "../../utils/world-content.labels";
import type { ChallengeType } from "../../types";

interface ChallengeTypeTableProps {
  challengeTypes: ChallengeType[];
  onEdit: (challengeType: ChallengeType) => void;
  onDelete: (challengeType: ChallengeType) => void;
}

/**
 * The global mechanics as one table instead of a stack of cards: what it is,
 * its kind, whether it is usable, where it is used, how much content it has.
 * A mechanic that is not ready still says why, under its name.
 */
export function ChallengeTypeTable({
  challengeTypes,
  onEdit,
  onDelete,
}: ChallengeTypeTableProps) {
  return (
    <AdminTable
      rows={challengeTypes}
      getRowKey={(challengeType) => challengeType.id}
      caption="المكانيكا العامة"
      empty={<p className="py-6 text-center text-brand-slate">ما فيه مكانيكا بهالاسم.</p>}
      columns={[
        {
          key: "name",
          header: "المكانيكا",
          className: "min-w-40",
          cell: (challengeType) => (
            <div className="flex flex-col gap-1">
              <span className="font-bold">{challengeType.name}</span>
              {challengeType.description && (
                <span className="text-caption text-brand-slate">{challengeType.description}</span>
              )}
              {challengeType.readiness?.readiness !== "ready" && (
                <ReadinessChecklist report={challengeType.readiness} />
              )}
            </div>
          ),
        },
        {
          key: "kind",
          header: "النوع",
          className: "min-w-28",
          cell: (challengeType) => (
            <div className="flex flex-col">
              <span>{FAMILY_LABEL[challengeType.family]}</span>
              <span className="text-caption text-brand-slate">
                {ANSWER_MODE_LABEL[challengeType.answerMode]}
              </span>
            </div>
          ),
        },
        {
          key: "status",
          header: "الحالة",
          cell: (challengeType) => (
            <div className="flex flex-wrap gap-1.5">
              <EntityStatusBadge status={challengeType.status} />
              <ReadinessBadge readiness={challengeType.readiness?.readiness} />
            </div>
          ),
        },
        {
          key: "worlds",
          header: "العوالم",
          className: "whitespace-nowrap xl:table-cell",
          cell: (challengeType) => (
            <span>
              <span className="akwaan-numeral">{challengeType.worldConfigurationCount}</span> عالم
            </span>
          ),
        },
        {
          key: "content",
          header: "المحتوى",
          className: "whitespace-nowrap",
          cell: (challengeType) => (
            <span>
              <span className="akwaan-numeral">{challengeType.contentItemCount}</span> عنصر
            </span>
          ),
        },
        {
          key: "actions",
          header: <span className="sr-only">إجراءات</span>,
          className: "w-px whitespace-nowrap text-end",
          cell: (challengeType) => (
            <div className="flex flex-col items-stretch gap-1.5 xl:flex-row xl:justify-end xl:gap-2">
              <AdminButton
                size="sm"
                aria-label={`تعديل ${challengeType.name}`}
                onClick={() => onEdit(challengeType)}
              >
                تعديل
              </AdminButton>
              <AdminButton
                size="sm"
                variant="destructive"
                aria-label={`حذف ${challengeType.name}`}
                onClick={() => onDelete(challengeType)}
              >
                حذف
              </AdminButton>
            </div>
          ),
        },
      ]}
    />
  );
}
