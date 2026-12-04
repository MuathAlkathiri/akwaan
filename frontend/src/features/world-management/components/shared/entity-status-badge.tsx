import { AdminStatusChip, type AdminStatusTone } from "@/components/admin";
import { STATUS_LABEL } from "../../utils/world-content.labels";
import type { WorldContentStatus } from "../../types";

/** نشط navy; مسودة and مؤرشف lavender — the admin's one chip set. */
const TONE: Record<WorldContentStatus, AdminStatusTone> = {
  active: "active",
  draft: "neutral",
  archived: "neutral",
};

export function EntityStatusBadge({ status }: { status: WorldContentStatus }) {
  return <AdminStatusChip tone={TONE[status]}>{STATUS_LABEL[status]}</AdminStatusChip>;
}
