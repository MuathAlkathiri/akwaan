"use client";

import { ReactNode } from "react";
import { RequireAdmin } from "@/components/auth/require-admin";
import { AdminShell } from "@/components/admin";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <RequireAdmin>
      <AdminShell>{children}</AdminShell>
    </RequireAdmin>
  );
}
