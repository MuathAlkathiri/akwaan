"use client";
import type { ReactNode } from "react";
import { Search } from "lucide-react";

import { adminInputClass } from "@/components/admin";
import { cn } from "@/lib/utils";

interface SearchToolbarProps {
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  action?: ReactNode;
  className?: string;
}

export function SearchToolbar({
  placeholder,
  value,
  onChange,
  action,
  className,
}: SearchToolbarProps) {
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <div className="relative min-w-0 flex-1">
        <Search
          aria-hidden
          className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-brand-slate"
        />
        <input
          type="search"
          aria-label={placeholder}
          placeholder={placeholder}
          className={cn(adminInputClass, "ps-10")}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      </div>
      {action}
    </div>
  );
}
