"use client";

import { Button } from "@/components/ui/button";
import { PendingButtonContent } from "@/components/ui/pending-button-content";
import { cn } from "@/lib/utils";
import {
  ScopeOrbit,
  ScopeTray,
} from "@/features/worlds/components/scope-orbit";
import { JourneySection } from "@/features/worlds/components/journey-shell";
import { JourneyError } from "@/features/worlds/components/journey-error";
import {
  usePlayableScopes,
  usePlayableWorld,
} from "@/features/worlds/hooks/use-player-catalog";
import { isSelectableScope } from "@/features/worlds/utils/scopes";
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

  return (
    <JourneySection
      id="occurrence-scopes"
      title={`اختر 4 نطاقات لهذا العالم`}
      description={`${occurrenceLabel(occurrenceIndex)} — ${world.data?.name ?? "العالم"}. كل تحديات هذه المحطة تُسحب من هذه النطاقات وحدها.`}
      action={
        <div className="flex flex-wrap items-center gap-2">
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
        ) : scopes.length ? (
          <>
            <ScopeOrbit
              world={world.data}
              scopes={scopes}
              selectedScopeIds={selectedScopeIds}
              complete={complete}
              onToggle={onToggle}
            />
            <ScopeTray
              scopes={scopes}
              selectedScopeIds={selectedScopeIds}
              onToggle={onToggle}
            />
          </>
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
