"use client";

import { LayoutDashboard, Users } from "lucide-react";
import { useUsers } from "@/features/users";
import { DashboardCard } from "./dashboard-card";
import { StatsCard } from "./stats-card";
import { adminNavigation } from "@/config/admin-navigation";

const managementCards = adminNavigation.filter((item) => item.showOnDashboard);

export function AdminDashboard() {
  return <AdminDashboardContent />;
}

function AdminDashboardContent() {
  const { data: users } = useUsers();

  return (
    <div className="space-y-8">
      <section className="rounded-3xl border border-white/10 bg-white/[0.055] p-6 shadow-2xl shadow-black/20 backdrop-blur-xl md:p-8">
        <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-caption font-black text-primary">
              <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
              Admin only
            </div>
            <p className="text-small font-black text-primary">غرفة التحكم</p>
            <h1 className="mt-2 text-h2 font-black leading-heading md:text-display">
              Admin Dashboard
            </h1>
            <p className="mt-3 max-w-2xl text-muted-foreground">
              لوحة عملية لإدارة العوالم ومراجعة المحتوى والمستخدمين.
            </p>
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        <StatsCard
          label="Users"
          value={users?.length ?? 0}
          icon={Users}
          helper="مدعوم عبر الاشتراكات"
        />
      </section>

      <section>
        <div className="mb-4 flex items-center justify-between gap-4">
          <div>
            <p className="text-small font-black text-primary">
              Admin-only shortcuts
            </p>
            <h2 className="text-h3 font-black">Management</h2>
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {managementCards.map((card) => (
            <DashboardCard
              key={card.href}
              title={card.dashboardTitle ?? card.label}
              description={card.dashboardDescription ?? ""}
              href={card.href}
              icon={card.icon}
              tone="admin"
              badge="Admin"
            />
          ))}
        </div>
      </section>
    </div>
  );
}
