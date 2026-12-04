import { SystemHealthScreen } from "@/features/system-health/system-health-screen";

export const metadata = { title: "حالة النظام" };

export default function AdminSystemHealthPage() {
  return (
    <div className="flex flex-col gap-6">
      <SystemHealthScreen />
    </div>
  );
}
