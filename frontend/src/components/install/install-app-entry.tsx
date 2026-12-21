"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { Share } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { MATCH_SETUP_ROUTE } from "@/features/match-setup/routes";
import { promptInstall, useInstallMode } from "./install-store";

const TITLE = "أضف أكوان لشاشتك";

/** Game surfaces, the solo trial and the admin never offer it. */
export function isInstallExcludedPath(pathname: string): boolean {
  return (
    /^\/(join|try|admin|live-sessions)(\/|$)/.test(pathname) ||
    (pathname.startsWith("/matches/") && pathname !== MATCH_SETUP_ROUTE)
  );
}

/** One quiet footer row. It renders nothing where there is no way to install. */
export function InstallAppEntry({ className }: { className?: string }) {
  const pathname = usePathname();
  const mode = useInstallMode();
  const [open, setOpen] = useState(false);
  if (!mode || isInstallExcludedPath(pathname)) return null;

  return (
    <li>
      <button
        type="button"
        data-testid="install-app"
        className={className}
        onClick={() =>
          mode === "prompt" ? void promptInstall() : setOpen(true)
        }
      >
        {TITLE}
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent showCloseButton={false} data-testid="install-steps">
          <DialogHeader>
            <DialogTitle className="text-lead leading-heading">
              {TITLE}
            </DialogTitle>
            <DialogDescription>
              ثلاث خطوات من المتصفح، وتصير أيقونة أكوان على جوالك.
            </DialogDescription>
          </DialogHeader>
          <ol className="m-0 list-decimal space-y-2 ps-5 text-body">
            <li>
              اضغط زر المشاركة{" "}
              <Share aria-hidden className="inline size-5 align-text-bottom" />{" "}
              (ممكن تلقاه داخل ⋯)
            </li>
            <li>اختر «إضافة إلى الشاشة الرئيسية»</li>
            <li>اضغط «إضافة»</li>
          </ol>
          <Button className="h-11 w-full" onClick={() => setOpen(false)}>
            تمام
          </Button>
        </DialogContent>
      </Dialog>
    </li>
  );
}
