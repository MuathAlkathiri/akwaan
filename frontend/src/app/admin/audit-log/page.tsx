import { AuditLogScreen } from "@/features/audit-log/audit-log-screen";

export const metadata = { title: "سجل العمليات" };

export default function AdminAuditLogPage() {
  return (
    <div className="flex flex-col gap-6">
      <AuditLogScreen />
    </div>
  );
}
