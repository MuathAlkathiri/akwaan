import { AdminStatusChip, type AdminStatusTone } from "@/components/admin";
import { getReadinessLabel } from "../../utils/readiness.util";
import type { ContentReadiness } from "../../types";

/** Ready wears a mint fill, not-ready a coral one, both with navy text. */
const TONE: Record<ContentReadiness, AdminStatusTone> = {
  ready: "ready",
  limited: "pending",
  not_ready: "failed",
};

const MARK: Record<ContentReadiness, string> = {
  ready: "✓ ",
  limited: "",
  not_ready: "! ",
};

export function ReadinessBadge({
  readiness = "not_ready",
}: {
  readiness?: ContentReadiness;
}) {
  return (
    <AdminStatusChip tone={TONE[readiness]}>
      {MARK[readiness]}
      {getReadinessLabel(readiness)}
    </AdminStatusChip>
  );
}
