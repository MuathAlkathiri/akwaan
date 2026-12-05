import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

interface WorkspaceSectionProps {
  title: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}

/**
 * A titled block inside an admin card: same props as the old `SectionCard`,
 * without a second frame inside the navy one.
 */
export function WorkspaceSection({
  title,
  description,
  actions,
  children,
  className,
}: WorkspaceSectionProps) {
  return (
    <section className={cn("flex flex-col gap-4", className)}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-display text-h3 font-extrabold">{title}</h3>
          {description && <p className="text-small text-brand-slate">{description}</p>}
        </div>
        {actions}
      </div>
      {children}
    </section>
  );
}
