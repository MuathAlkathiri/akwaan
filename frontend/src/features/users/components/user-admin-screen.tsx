import { SubscriptionAdmin } from "@/components/subscriptions/subscription-admin";

export function UserAdminScreen() {
  return (
    <div className="space-y-6">
      <h1 className="text-h2 font-bold">إدارة الاشتراكات</h1>
      <SubscriptionAdmin />
    </div>
  );
}
