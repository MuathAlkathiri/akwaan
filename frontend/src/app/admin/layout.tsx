"use client";

import { ReactNode } from "react";
import { RequireAdmin } from "@/components/auth/require-admin";
import { AdminShell } from "@/components/admin";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    // `data-admin-surface` keeps the admin's own faces (globals.css).
    <div data-admin-surface className="contents">
      <RequireAdmin>
        <AdminShell>{children}</AdminShell>
      </RequireAdmin>
    </div>
  );
}
