import { LookStage } from "@/components/look/look-stage";
import look from "@/components/look/look.module.css";
import { cn } from "@/lib/utils";

/**
 * The frame around signing in: the site header above (the shell draws it),
 * and the login card in the middle of the lit page. One task on the page, so
 * nothing else is on it, the footer included.
 */
export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <LookStage
      data-testid="auth-shell"
      className={cn(
        look.underHeader,
        "box-border flex min-h-[calc(100dvh/var(--host-zoom,1)_-_76px)] w-full flex-1 flex-col items-center justify-center px-[18px] pb-[50px] pt-[132px]",
      )}
    >
      {children}
    </LookStage>
  );
}
