"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";
import { LookButton } from "@/components/look/look-button";

/**
 * A failed request, said out loud.
 *
 * The player journey used to render an authorization or network failure as "no
 * content yet", which hid a real defect behind a reasonable-looking screen.
 * Anything that fails now says so and offers the one useful action.
 */
export function JourneyError({
  title,
  description,
  onRetry,
  retrying = false,
  retryLabel = "جرّب مرة ثانية",
}: {
  title: string;
  description?: string;
  onRetry?: () => void;
  retrying?: boolean;
  retryLabel?: string;
}) {
  return (
    <div
      role="alert"
      data-testid="journey-error"
      className="rounded-3xl bg-[var(--look-cream)] p-8 text-center text-[color:var(--look-ink)] sm:p-10"
    >
      <AlertTriangle
        className="mx-auto h-8 w-8"
        aria-hidden="true"
      />
      <p className="mt-4 text-lead font-black">{title}</p>
      {description && (
        <p className="mx-auto mt-2 max-w-md text-small leading-ui text-[#4a4668]">
          {description}
        </p>
      )}
      {onRetry && (
        <LookButton
          onClick={onRetry}
          disabled={retrying}
          aria-busy={retrying}
          className="mt-6"
        >
          <RotateCcw className="ml-2 h-4 w-4" aria-hidden="true" />
          {retrying ? "نحاول…" : retryLabel}
        </LookButton>
      )}
    </div>
  );
}
