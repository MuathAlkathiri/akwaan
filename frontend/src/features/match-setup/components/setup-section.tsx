import type { ReactNode } from "react";
import { KeyWordTitle } from "@/features/live-game-session/match/components/key-word-title";

/** One step of the setup on the charcoal page: its title, a line, its content. */
export function SetupSection({
  title,
  description,
  action,
  children,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section aria-label={title}>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <KeyWordTitle
            as="h2"
            text={title}
            className="text-[26px] sm:text-[34px]"
          />
          {description && (
            <p className="m-0 mt-3 max-w-2xl text-body leading-ui text-[color:var(--look-on-soft)]">
              {description}
            </p>
          )}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

/** Nothing to choose from here. */
export function SetupEmpty({ children }: { children: ReactNode }) {
  return (
    <p className="m-0 rounded-[28px] bg-[var(--look-surface-2)] p-10 text-center text-body leading-ui text-[color:var(--look-on-soft)]">
      {children}
    </p>
  );
}

/** The cards' places while the catalog is on its way. */
export function SetupLoading() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }, (_, index) => (
        <div
          key={index}
          className="h-56 animate-pulse rounded-[28px] bg-[var(--look-surface-2)] motion-reduce:animate-none"
        />
      ))}
    </div>
  );
}
