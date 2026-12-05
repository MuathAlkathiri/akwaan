import { SalesScreen } from "@/features/activity/sales-screen";

export const metadata = { title: "المبيعات" };

export default function AdminSalesPage() {
  return (
    <div className="flex flex-col gap-6">
      <SalesScreen />
    </div>
  );
}
