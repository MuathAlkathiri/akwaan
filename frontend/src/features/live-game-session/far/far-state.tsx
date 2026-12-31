"use client";

import type { ReactNode } from "react";
import { LookStage } from "@/components/look/look-stage";
import { KeyWordTitle } from "../match/components/key-word-title";

/** One sentence on the charcoal page, and what to press about it. */
export function FarState({
  title,
  line,
  children,
}: {
  title: string;
  line?: string;
  children?: ReactNode;
}) {
  return (
    <LookStage
      data-testid="far-state"
      className="flex min-h-dvh flex-col items-center justify-center gap-5 p-6 text-center font-play"
    >
      <div
        role="status"
        dir="rtl"
        className="flex max-w-xl flex-col items-center gap-4"
      >
        <KeyWordTitle text={title} className="text-[34px] sm:text-[44px]" />
        {line && (
          <p className="m-0 text-[20px] leading-[32px] text-[color:var(--look-on-soft)]">
            {line}
          </p>
        )}
        {children}
      </div>
    </LookStage>
  );
}
