"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft } from "lucide-react";
import { LookButton } from "@/components/look/look-button";
import { SCOPES_PER_OCCURRENCE } from "@/features/match-setup/state/match-setup-draft";
import { cn } from "@/lib/utils";
import { usePlayableScopes } from "../hooks/use-player-catalog";
import type { PlayableWorld } from "../types";
import { motionAllowed } from "../utils/motion";
import { isSelectableScope } from "../utils/scopes";
import { signatureOf } from "./home/home-challenges";
import { JourneyError } from "./journey-error";
import { ScopeOrbit, ScopeTray } from "./scope-orbit";

/** How long the orbit takes to fall back into its World before it leaves. */
const ORBIT_CLOSE_MS = 320;

/**
 * A World's orbit over the page, for changing its four Scopes. It opens on the
 * four it has, and nothing changes until they are confirmed.
 *
 * It closes the way it opened, the capsules falling back into the World, from
 * the back button, Escape, or a press anywhere that is not a Scope or one of
 * the controls.
 */
export function WorldScopeOverlay({
  world,
  initialScopeIds,
  hiddenScopeIds,
  backLabel,
  onConfirm,
  onClosed,
}: {
  world: PlayableWorld;
  initialScopeIds: readonly string[];
  /** Used up by this account, so never offered. */
  hiddenScopeIds: ReadonlySet<string>;
  backLabel: string;
  /** Saves the four, or answers why it could not. */
  onConfirm: (scopeIds: string[]) => Promise<string | undefined>;
  onClosed: () => void;
}) {
  const dialogRef = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [selectedScopeIds, setSelectedScopeIds] = useState([
    ...initialScopeIds,
  ]);
  const [refusal, setRefusal] = useState<string>();
  const [saving, setSaving] = useState(false);
  const [closing, setClosing] = useState(false);
  const closeTimer = useRef<number | undefined>(undefined);
  const query = usePlayableScopes(world.id);
  const scopes = useMemo(
    () =>
      (query.data ?? [])
        .filter(isSelectableScope)
        .filter((scope) => !hiddenScopeIds.has(scope.id))
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [query.data, hiddenScopeIds],
  );
  const complete = selectedScopeIds.length === SCOPES_PER_OCCURRENCE;
  const signature = signatureOf(query.data);

  const toggle = (scopeId: string) => {
    if (saving || closing) return;
    setRefusal(undefined);
    setSelectedScopeIds((ids) =>
      ids.includes(scopeId)
        ? ids.filter((id) => id !== scopeId)
        : ids.length < SCOPES_PER_OCCURRENCE
          ? [...ids, scopeId]
          : ids,
    );
  };

  const close = () => {
    if (closing) return;
    if (!motionAllowed()) {
      onClosed();
      return;
    }
    setClosing(true);
    closeTimer.current = window.setTimeout(onClosed, ORBIT_CLOSE_MS);
  };
  const onBack = () => {
    if (!saving) close();
  };

  const confirm = async () => {
    if (!complete || saving || closing) return;
    setSaving(true);
    setRefusal(undefined);
    const refused = await onConfirm(selectedScopeIds);
    setSaving(false);
    if (refused) setRefusal(refused);
    else close();
  };

  useEffect(() => () => window.clearTimeout(closeTimer.current), []);

  useEffect(() => {
    // The page behind is out of reach while this is open, and takes its focus
    // back when it leaves.
    const opener = document.activeElement;
    const behind = Array.from(document.body.children).filter(
      (element) =>
        element !== dialogRef.current && !element.hasAttribute("inert"),
    );
    const { overflow } = document.body.style;
    headingRef.current?.focus();
    behind.forEach((element) => element.setAttribute("inert", ""));
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
      behind.forEach((element) => element.removeAttribute("inert"));
      if (opener instanceof HTMLElement) opener.focus();
    };
  }, []);

  // On the body, so nothing on the page (the site header included) can sit
  // above it or clip it.
  return createPortal(
    <section
      ref={dialogRef}
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-labelledby="scope-focus-title"
      data-testid="scope-focus-mode"
      className="fixed inset-0 z-[100] flex flex-col"
      onKeyDown={(event) => {
        if (event.key === "Escape") onBack();
      }}
      onClick={(event) => {
        // Anywhere that is not a Scope or a control takes you back.
        const target = event.target as Element;
        if (target.closest("button, a, input, [data-orbit-keep]")) return;
        onBack();
      }}
    >
      <div
        aria-hidden="true"
        className={cn(
          "absolute inset-0 bg-[#1e1e22]/[0.97]",
          closing ? "akwaan-orbit-fade-out" : "akwaan-orbit-fade-in",
        )}
      />

      <header
        className={cn(
          "relative mx-auto flex w-full max-w-[1440px] flex-wrap items-start justify-between gap-4 px-5 pt-5 sm:px-8",
          closing ? "akwaan-orbit-fade-out" : "akwaan-orbit-fade-in",
        )}
      >
        <div className="flex min-w-0 flex-col gap-1.5">
          <h1
            ref={headingRef}
            id="scope-focus-title"
            tabIndex={-1}
            className="text-display font-normal text-white outline-none [font-family:var(--look-title-font)]"
          >
            اختر نطاقات{" "}
            <span className="text-[color:var(--look-gold)]">{world.name}</span>
          </h1>
          <p className="text-body text-white/80">
            حدد النطاقات اللي تبغون تدخل في المباراة.
          </p>
          {signature && (
            <span data-orbit-keep className="self-start">
              <span className="rounded-full bg-[var(--look-gold)] px-3.5 pb-1.5 pt-0.5 text-body font-extrabold text-[color:var(--look-ink)]">
                {signature.name}
              </span>
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-11 items-center gap-2 rounded-[14px] bg-[var(--look-cream)] px-4 text-body font-bold text-[color:var(--look-ink)] transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--look-gold)]"
        >
          <ArrowLeft className="size-[18px] rotate-180" aria-hidden />
          {backLabel}
        </button>
      </header>

      <div className="relative min-h-0 flex-1 px-3 py-2">
        {query.isLoading ? (
          <p className="grid h-full place-items-center text-body font-bold text-white">
            نجهز النطاقات...
          </p>
        ) : query.isError ? (
          <div data-orbit-keep className="mx-auto mt-10 max-w-md">
            <JourneyError
              title="تعذر تحميل النطاقات"
              description="تأكد من اتصالك وجرّب مرة ثانية."
              onRetry={() => void query.refetch()}
              retrying={query.isFetching}
            />
          </div>
        ) : scopes.length ? (
          <ScopeOrbit
            world={world}
            scopes={scopes}
            selectedScopeIds={selectedScopeIds}
            complete={complete}
            onToggle={toggle}
            closing={closing}
            fit="box"
            tone="dark"
          />
        ) : (
          <p
            data-orbit-keep
            className="mx-auto mt-10 max-w-md rounded-[22px] bg-[var(--look-cream)] p-10 text-center text-body text-[#4a4668]"
          >
            ما فيه نطاقات جاهزة في هالعالم للحين.
          </p>
        )}
      </div>

      <div
        className={cn(
          "relative mx-auto w-full max-w-5xl px-4 pb-5",
          closing ? "akwaan-orbit-fade-out" : "akwaan-orbit-fade-in",
        )}
      >
        {refusal && (
          <p
            role="alert"
            data-orbit-keep
            className="mx-auto mb-3 w-fit rounded-2xl bg-[var(--look-gold)] px-4 py-2.5 text-center text-body font-bold text-[color:var(--look-ink)]"
          >
            {refusal}
          </p>
        )}
        <ScopeTray
          scopes={scopes}
          selectedScopeIds={selectedScopeIds}
          onToggle={toggle}
          status={
            <span
              data-testid="scope-count"
              className="text-body font-bold text-[hsl(var(--brand-navy))]"
            >
              <span className="akwaan-numeral text-h3 font-extrabold">
                {selectedScopeIds.length}
              </span>{" "}
              من {SCOPES_PER_OCCURRENCE} مختارة
            </span>
          }
          action={
            <LookButton
              disabled={!complete || saving}
              onClick={() => void confirm()}
            >
              {saving ? "نحفظها…" : "تأكيد النطاقات"}
            </LookButton>
          }
        />
      </div>
    </section>,
    document.body,
  );
}
