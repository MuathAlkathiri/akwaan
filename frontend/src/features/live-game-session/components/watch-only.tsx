"use client";

import { useEffect, useRef } from "react";
import { Eye } from "lucide-react";
import { cn } from "@/lib/utils";
import { PERSON_PHRASES } from "../match/person-phrases";

/**
 * A teammate's view of the turn their captain (or the rotation's holder) is
 * taking: the very same screen the holder has, but locked. Nothing in it can be
 * pressed or typed into — `inert` takes it out of focus and pointer input, and
 * the `fieldset` disables every native control — and a line on top says whose
 * decision it is. Whatever the holder sends shows here as soon as the server
 * publishes it, because both phones render the same state.
 *
 * Product decision 2026-12-04, after a real playtest: a teammate's phone used to
 * swap the controls for a coaching card, and players could not follow what
 * their captain was choosing.
 */
export function WatchOnly({
  when = true,
  holderName,
  testId,
  className,
  children,
}: {
  /** False renders the children as they are: this phone holds the turn. */
  when?: boolean;
  /** The phone that holds the decision. Unknown reads as «القائد». */
  holderName?: string;
  testId?: string;
  className?: string;
  children: React.ReactNode;
}) {
  // React 18 does not know `inert`, so it is set on the element directly.
  const locked = useRef<HTMLDivElement>(null);
  useEffect(() => {
    locked.current?.setAttribute("inert", "");
  }, [when]);
  if (!when) return <>{children}</>;
  // Belt to `inert`'s braces: anything that still reaches the locked area —
  // an older browser without `inert`, a custom pointer handler a fieldset does
  // not disable — is stopped before the holder's controls see it.
  const swallow = (event: React.SyntheticEvent) => {
    event.preventDefault();
    event.stopPropagation();
  };
  return (
    <div
      className={cn("flex min-h-0 flex-1 flex-col gap-2", className)}
      data-testid={testId}
      data-watch-only="true"
    >
      <p
        role="status"
        className="inline-flex items-center justify-center gap-2 self-center rounded-full border-2 border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-gold))] px-3.5 py-1 text-small font-extrabold text-[hsl(var(--brand-navy))]"
      >
        <Eye className="size-4 shrink-0" aria-hidden />
        <span>
          {PERSON_PHRASES.decision} <bdi>{holderName || "القائد"}</bdi>، وأنتم
          تتابعون
        </span>
      </p>
      <div
        ref={locked}
        onClickCapture={swallow}
        onSubmitCapture={swallow}
        onChangeCapture={swallow}
        onInputCapture={swallow}
        onKeyDownCapture={swallow}
        onPointerDownCapture={swallow}
        onTouchStartCapture={swallow}
        aria-disabled="true"
        className="pointer-events-none flex min-h-0 flex-1 select-none flex-col"
      >
        <fieldset
          disabled
          className="m-0 flex min-h-0 min-w-0 flex-1 flex-col border-0 p-0"
        >
          {children}
        </fieldset>
      </div>
    </div>
  );
}
