import { PAGE_RAYS } from "@/components/akwaan/page-banner";

/**
 * The frame around signing in: the site header above (the shell draws it),
 * and the login card standing in the middle of the rays. One task on the
 * page, so nothing else is on it.
 */
export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <section
      data-testid="auth-shell"
      style={{ backgroundImage: PAGE_RAYS("50% 50%") }}
      className="box-border flex min-h-[calc(100dvh/var(--host-zoom,1)_-_76px)] w-full flex-1 flex-col items-center justify-center bg-[#F5F2FD] px-[18px] pb-[50px] pt-[90px]"
    >
      {children}
    </section>
  );
}
