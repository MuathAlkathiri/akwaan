"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Layers, Swords } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PendingButtonContent } from "@/components/ui/pending-button-content";
import { cn } from "@/lib/utils";
import { ScopeCardMedia } from "@/features/worlds/components/scope-card-media";
import {
  ScopeOrbit,
  useMediaQuery,
} from "@/features/worlds/components/scope-orbit";
import { JourneySection } from "@/features/worlds/components/journey-shell";
import { JourneyError } from "@/features/worlds/components/journey-error";
import {
  usePlayableScopes,
  usePlayableWorld,
} from "@/features/worlds/hooks/use-player-catalog";
import {
  isSelectableScope,
  playableSlots,
} from "@/features/worlds/utils/scopes";
import type { PlayableScope } from "@/features/worlds/types";
import {
  SCOPES_PER_OCCURRENCE,
  occurrenceLabel,
} from "../state/match-setup-draft";
import { StepFooter } from "./occurrence-world-step";

/**
 * The four Scopes of one occurrence.
 *
 * Exactly four, always: three cannot continue and a fifth is refused until one is
 * released. The Scopes belong to this occurrence alone — a repeated World answers
 * this step again, and the two pools stay independent.
 */
export function OccurrenceScopesStep({
  occurrenceIndex,
  worldId,
  selectedScopeIds,
  issue,
  onToggle,
  onBack,
  onChangeWorld,
  onClear,
  onConfirm,
  isFinalOccurrence = false,
  submitting = false,
  rolledBack = false,
}: {
  occurrenceIndex: number;
  worldId: string;
  selectedScopeIds: string[];
  issue?: string;
  onToggle: (scopeId: string) => void;
  onBack: () => void;
  onChangeWorld: () => void;
  onClear: () => void;
  onConfirm: () => void;
  /** True when confirming this one creates the Match and opens the room. */
  isFinalOccurrence?: boolean;
  submitting?: boolean;
  rolledBack?: boolean;
}) {
  const world = usePlayableWorld(worldId);
  const query = usePlayableScopes(worldId);
  // A Scope with no usable board position cannot supply a challenge, so it is
  // never offered — the count is supporting information, not the gate.
  const scopes = (query.isSuccess ? query.data : [])
    .filter(isSelectableScope)
    .slice()
    .sort((left, right) => left.sortOrder - right.sortOrder);
  const complete = selectedScopeIds.length === SCOPES_PER_OCCURRENCE;

  // The orbit is the default; the list is for whoever already knows what they
  // want. Below tablet width the full circle does not fit (the phone arc is not
  // designed yet), so the list is all a phone sees.
  const [view, setView] = useState<"orbit" | "list">("orbit");
  const wide = useMediaQuery("(min-width: 768px)", true);
  const shown = wide ? view : "list";
  // The opening spin plays the first time the orbit appears on this step only.
  const orbitSeen = useRef(false);
  useEffect(() => {
    if (shown === "orbit") orbitSeen.current = true;
  }, [shown]);

  return (
    <JourneySection
      id="occurrence-scopes"
      title={`اختر 4 نطاقات لهذا العالم`}
      description={`${occurrenceLabel(occurrenceIndex)} — ${world.data?.name ?? "العالم"}. كل تحديات هذه المحطة تُسحب من هذه النطاقات وحدها.`}
      action={
        <div className="flex flex-wrap items-center gap-2">
          {wide && <ViewSwitch view={view} onChange={setView} />}
          <span
            data-testid="scope-count"
            className={cn(
              "rounded-full border px-3 py-1.5 text-small font-black akwaan-numeral",
              complete
                ? "border-brand-navy bg-success-subtle text-foreground"
                : "border-primary/15 bg-primary/[0.07] text-primary",
            )}
          >
            {selectedScopeIds.length}/{SCOPES_PER_OCCURRENCE}
          </span>
          <Button
            type="button"
            variant="outline"
            onClick={onChangeWorld}
            className="rounded-[var(--radius)] font-black"
          >
            تغيير العالم
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={onClear}
            className="rounded-[var(--radius)] font-black text-muted-foreground"
          >
            إفراغ هذه المحطة
          </Button>
        </div>
      }
    >
      <div className="space-y-5">
        {query.isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }, (_, index) => (
              <div
                key={index}
                className="h-56 animate-pulse rounded-3xl border border-border bg-card"
              />
            ))}
          </div>
        ) : query.isError ? (
          <JourneyError
            title="ما قدرنا نحمّل النطاقات"
            description="تأكد من اتصالك وجرّب مرة ثانية."
            onRetry={() => void query.refetch()}
            retrying={query.isFetching}
          />
        ) : scopes.length && shown === "orbit" ? (
          <ScopeOrbit
            world={world.data}
            scopes={scopes}
            selectedScopeIds={selectedScopeIds}
            complete={complete}
            onToggle={onToggle}
            animateOpen={!orbitSeen.current}
          />
        ) : scopes.length ? (
          <ul className="grid list-none gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {scopes.map((scope) => (
              <li key={scope.id}>
                <ScopeChoiceCard
                  scope={scope}
                  selected={selectedScopeIds.includes(scope.id)}
                  // The fifth pick is refused, not queued.
                  disabled={complete && !selectedScopeIds.includes(scope.id)}
                  onToggle={onToggle}
                />
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-3xl border border-border bg-card p-10 text-center text-small leading-ui text-muted-foreground">
            لا توجد نطاقات جاهزة في هذا العالم بعد. اختر عالماً آخر لهذه المحطة.
          </p>
        )}

        {issue && (
          <p role="alert" className="text-small font-bold text-foreground">
            {issue}
          </p>
        )}

        <StepFooter onBack={onBack}>
          <p className="text-small leading-ui text-muted-foreground">
            {!complete
              ? `اختر ${SCOPES_PER_OCCURRENCE - selectedScopeIds.length} نطاقات إضافية.`
              : isFinalOccurrence
                ? rolledBack
                  ? "ما ضبطت معنا. جرّب مرة ثانية."
                  : "كل شي جاهز — نفتح الغرفة ونستنى اللاعبين."
                : "هذي المحطة جاهزة."}
          </p>
          <Button
            type="button"
            size="lg"
            disabled={!complete || submitting}
            onClick={onConfirm}
            className="akwaan-primary-action min-w-40 rounded-[var(--radius)] font-black"
          >
            {isFinalOccurrence ? (
              <PendingButtonContent pending={submitting} pendingLabel="نجهز الغرفة...">
                جهّز الغرفة
              </PendingButtonContent>
            ) : (
              "متابعة"
            )}
          </Button>
        </StepFooter>
      </div>
    </JourneySection>
  );
}

function ViewSwitch({
  view,
  onChange,
}: {
  view: "orbit" | "list";
  onChange: (view: "orbit" | "list") => void;
}) {
  const options = [
    { value: "orbit", label: "مدار" },
    { value: "list", label: "قائمة" },
  ] as const;
  return (
    <div
      role="group"
      aria-label="طريقة العرض"
      className="flex overflow-hidden rounded-full border-[3px] border-[hsl(var(--brand-navy))] bg-white font-display text-small font-black"
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={view === option.value}
          onClick={() => onChange(option.value)}
          className={cn(
            "px-4 py-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[hsl(var(--brand-purple))]",
            view === option.value
              ? "bg-[hsl(var(--brand-navy))] text-white"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

function ScopeChoiceCard({
  scope,
  selected,
  disabled,
  onToggle,
}: {
  scope: PlayableScope;
  selected: boolean;
  disabled: boolean;
  onToggle: (scopeId: string) => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-label={scope.name}
      disabled={disabled}
      onClick={() => onToggle(scope.id)}
      className={cn(
        "group relative flex h-full min-h-[15rem] w-full flex-col overflow-hidden rounded-3xl border bg-card text-right shadow-[0_10px_30px_rgba(24,16,54,.06)] transition-[transform,box-shadow,border-color] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-45 motion-reduce:transform-none motion-reduce:transition-none",
        selected
          ? "border-[hsl(var(--brand-gold))] shadow-[0_12px_30px_-16px_hsl(var(--brand-gold)/.65)] ring-1 ring-[hsl(var(--brand-gold)/.24)]"
          : "border-border hover:-translate-y-0.5 hover:border-[hsl(var(--brand-gold)/.4)] hover:shadow-[0_14px_32px_-18px_hsl(var(--brand-navy)/.35)]",
      )}
    >
      <ScopeCardMedia scope={scope}>
        {selected && (
          <span className="akwaan-soft-pop absolute left-3 top-3 grid h-8 w-8 place-items-center rounded-full bg-[hsl(var(--brand-gold))] text-[hsl(var(--brand-navy))]">
            <Check className="h-5 w-5" aria-hidden />
          </span>
        )}
      </ScopeCardMedia>
      <span className="relative -mt-3 flex flex-1 flex-col gap-2 px-5 pb-4">
        <span className="block text-h3 font-black tracking-tight text-foreground">
          {scope.name}
        </span>
        {scope.description && (
          <span className="line-clamp-2 text-small leading-ui text-muted-foreground">
            {scope.description}
          </span>
        )}
        <span className="mt-auto flex flex-wrap gap-3 pt-1 text-small font-bold text-muted-foreground">
          <span className="inline-flex items-center gap-1.5 text-foreground">
            <Layers className="h-4 w-4" aria-hidden />
            <span className="akwaan-numeral">
              {scope.readyContentItemCount}
            </span>
            عنصر جاهز
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Swords className="h-4 w-4" aria-hidden />
            <span className="akwaan-numeral">{playableSlots(scope).length}</span>
            تحدٍ متاح
          </span>
        </span>
      </span>
    </button>
  );
}
