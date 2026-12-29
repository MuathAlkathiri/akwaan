"use client";

import { type Dispatch, type SetStateAction, useEffect, useMemo, useState } from "react";
import { useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useOptionalAuth } from "@/features/auth/providers/auth-provider";
import { type EngineJobStatus, cancelJob, getJobStatus, listCandidates, listJobs } from "./api";
import { BatchQuickReview } from "./batch-quick-review";
import { batchProblemSentence, costSuffix, creditNoticeSentence, shortfallSentence } from "./engine-blockers";
import { type EngineNames, useEngineNames } from "./engine-names";
import { isTerminalJobStatus, totalCandidatesCount } from "./job-status-helpers";
import type { RejectMarks } from "./reject-reasons";
import type { ReviewCandidate } from "./types";

/**
 * The owner's batches, under the form that started them (owner, 2026-12-16).
 *
 * A finished batch shows all its candidates here, whatever review state each
 * one is in, so nobody has to open «المراجعة» and guess which status filter the
 * batch landed under. It reads the existing job list and candidate list; there
 * is no store of its own.
 */

const POLL_MS = 2_500;
/** Candidates the checks have not released yet are looked at less often. */
const CHECKING_POLL_MS = 8_000;
const RECENT_MS = 24 * 60 * 60_000;
/** The engine's own stall threshold (engine-inventory.service.ts). */
const STALLED_MS = 15 * 60_000;
/** After this a candidate that never left the checks is not going to. */
const CHECKING_MS = 10 * 60_000;

const timeOf = (value: string | null | undefined): number =>
  value ? new Date(value).getTime() || 0 : 0;

const sinceLastWrite = (job: EngineJobStatus): number | null => {
  const last = Math.max(timeOf(job.updatedAt), timeOf(job.createdAt));
  return last ? Date.now() - last : null;
};

type BatchPhase = "running" | "stalled" | "finished";

export function batchPhase(job: EngineJobStatus): BatchPhase {
  if (isTerminalJobStatus(job.status)) return "finished";
  // Waiting its turn is not standing still, however long the turn takes.
  if (job.queuePosition) return "running";
  const age = sinceLastWrite(job);
  return age !== null && age > STALLED_MS ? "stalled" : "running";
}

const isRunning = (job: EngineJobStatus | undefined): boolean =>
  Boolean(job && batchPhase(job) === "running");

/** The checks take a candidate out of these two states, or the job ended first. */
const inAutomatedChecks = (candidate: ReviewCandidate): boolean =>
  candidate.status === "generated" || candidate.status === "screened_pass";

const rejectedByEngine = (candidate: ReviewCandidate): boolean =>
  candidate.status === "screened_reject" || candidate.status === "generation_failed";

/** One plain line for a batch at work; never a stage code. */
function progressLine(job: EngineJobStatus): string {
  if (job.queuePosition) return `بالدور (${job.queuePosition})`;
  if (job.status === "queued") return "تنتظر التشغيل…";
  const made = totalCandidatesCount(job.candidates);
  const target = job.targetCount ?? job.generationSpec?.targetCount ?? 0;
  const generating = job.pipelineStage === "pending" || job.pipelineStage === "context_resolved";
  return `${generating ? "نولّد…" : "نفحص الأسئلة…"} ${made} من ${target}`;
}

/**
 * «صور من المكتبة: 9 من 12»: how many of the batch's pictures needed no
 * search. Pictures the engine draws or edits never would have, so they are
 * not counted; null when the batch has none that would.
 */
export function librarySavingLine(rows: readonly ReviewCandidate[]): string | null {
  const providers = rows
    .flatMap((row) => row.mediaPlan ?? [])
    .filter(
      (slot) =>
        slot.asset?.url &&
        !slot.asset.mimetype?.startsWith("audio/") &&
        (slot.provenance?.acquisition === "retrieve" || slot.provenance?.provider === "media-library"),
    )
    .map((slot) => slot.provenance?.provider);
  if (!providers.length) return null;
  const owned = providers.filter((provider) => provider === "media-library").length;
  return `صور من المكتبة: ${owned} من ${providers.length} (بدون بحث)`;
}

export interface BatchResultsProps {
  /** Batches started from this page in this tab: always shown. */
  startedJobIds: readonly string[];
  marksState: [RejectMarks, Dispatch<SetStateAction<RejectMarks>>];
  onOpenDetail: (candidateId: string, jobId: string) => void;
  onOpenJobs: (jobId: string) => void;
}

export function BatchResults({
  startedJobIds,
  marksState,
  onOpenDetail,
  onOpenJobs,
}: BatchResultsProps) {
  const names = useEngineNames();
  const email = useOptionalAuth()?.user?.email?.toLowerCase();

  const recent = useQuery({
    queryKey: ["content-engine-jobs", { surface: "generate" }],
    queryFn: () => listJobs({ limit: 50 }),
    refetchInterval: (query) =>
      query.state.data?.items.some(isRunning) ? POLL_MS : false,
  });
  const listed = useMemo(() => recent.data?.items ?? [], [recent.data]);

  // A batch from this tab that the list does not carry is read by its id.
  const unlisted = recent.isPending
    ? []
    : startedJobIds.filter((id) => !listed.some((job) => job.jobId === id));
  const single = useQueries({
    queries: unlisted.map((jobId) => ({
      queryKey: ["content-engine-jobs", { jobId }],
      queryFn: () => getJobStatus(jobId),
      refetchInterval: (query: { state: { data?: EngineJobStatus } }) =>
        isRunning(query.state.data) ? POLL_MS : (false as const),
    })),
  });

  const started = new Set(startedJobIds);
  const jobs = [
    ...listed.filter((job) => {
      if (started.has(job.jobId)) return true;
      const mine = !email || !job.createdByEmail || job.createdByEmail.toLowerCase() === email;
      return mine && Date.now() - timeOf(job.createdAt) < RECENT_MS;
    }),
    ...single.map((query) => query.data).filter((job): job is EngineJobStatus => Boolean(job)),
  ].sort((a, b) => timeOf(b.createdAt) - timeOf(a.createdAt));

  return (
    <div className="space-y-4" data-testid="batch-results">
      {recent.isError && (
        <p role="alert" className="flex flex-wrap items-center gap-3 text-small text-brand-navy">
          ما قدرنا نجيب دفعاتك.
          <Button type="button" size="sm" variant="outline" onClick={() => void recent.refetch()}>
            إعادة المحاولة
          </Button>
        </p>
      )}
      {jobs.map((job) => (
        <BatchBlock
          key={job.jobId}
          job={job}
          pinned={started.has(job.jobId)}
          names={names}
          marksState={marksState}
          onOpenDetail={onOpenDetail}
          onOpenJobs={onOpenJobs}
        />
      ))}
    </div>
  );
}

function BatchBlock({
  job,
  pinned,
  names,
  marksState,
  onOpenDetail,
  onOpenJobs,
}: {
  job: EngineJobStatus;
  pinned: boolean;
  names: EngineNames;
} & Omit<BatchResultsProps, "startedJobIds">) {
  const client = useQueryClient();
  const phase = batchPhase(job);
  const age = sinceLastWrite(job);
  const checksMayFinish = phase === "finished" && age !== null && age < CHECKING_MS;
  const hasCandidates = totalCandidatesCount(job.candidates) > 0;

  const query = useQuery({
    // Under the review list's key, so a decision taken on either screen
    // refreshes both.
    queryKey: ["content-engine-review", "batch", job.jobId],
    queryFn: () => listCandidates({ jobId: job.jobId }),
    enabled: phase === "finished" && hasCandidates,
    refetchInterval: (state) =>
      checksMayFinish &&
      state.state.data?.some((row) => row.reviewStatus === "pending" && inAutomatedChecks(row))
        ? CHECKING_POLL_MS
        : false,
  });

  const cancel = useMutation({
    mutationFn: () => cancelJob(job.jobId),
    onSettled: () => {
      void client.invalidateQueries({ queryKey: ["content-engine-jobs"] });
      void client.invalidateQueries({ queryKey: ["content-engine-inventory"] });
    },
  });

  const rows = query.data ?? [];
  const published = rows.filter((row) => row.publishedContentItemId);
  const rejected = rows.filter((row) => !row.publishedContentItemId && row.reviewStatus === "rejected");
  // Approved, but the publish step failed after it: nobody's card, still open.
  const unpublished = rows.filter((row) => !row.publishedContentItemId && row.reviewStatus === "approved");
  const dropped = rows.filter((row) => row.reviewStatus === "pending" && !row.publishedContentItemId && rejectedByEngine(row));
  const cards = rows.filter((row) => row.reviewStatus === "pending" && !row.publishedContentItemId && !rejectedByEngine(row));
  const undecided = cards.length + unpublished.length;

  const loaded = phase === "finished" && (!hasCandidates || query.isSuccess);
  const done = loaded && hasCandidates && undecided === 0;

  // A batch decided on this page folds itself and stays; one that was already
  // decided when the page opened has nothing to say.
  const [wasOpen, setWasOpen] = useState(false);
  const [choice, setChoice] = useState<boolean | null>(null);
  useEffect(() => {
    if (undecided > 0) setWasOpen(true);
  }, [undecided]);
  useEffect(() => {
    if (done) setChoice(null);
  }, [done]);

  if (!pinned && phase === "finished" && !query.isError && undecided === 0 && !wasOpen) return null;

  const target = job.targetCount ?? job.generationSpec?.targetCount;
  const title = [
    names.world(job.worldKey),
    names.scope(job.scopeKey, job.worldKey),
    names.mechanic(job.mechanicKey),
    target ? `${target} أسئلة` : null,
  ]
    .filter(Boolean)
    .join(" · ");
  const decidedLine = [
    `${published.length} منشور`,
    `${rejected.length} مرفوض`,
    dropped.length ? `${dropped.length} استبعدها المحرك` : null,
  ]
    .filter(Boolean)
    .join(" · ");
  const problem = phase === "finished" ? batchProblemSentence(job) : null;
  const shortfall =
    phase === "finished"
      ? shortfallSentence(job.shortfall, names.scope(job.scopeKey, job.worldKey), job.creditNotices)
      : null;
  // A batch that stopped for a balance already says so in `problem`.
  const credit =
    phase === "finished" && !problem?.includes("رصيد")
      ? creditNoticeSentence(job.creditNotices, Boolean(job.shortfall))
      : null;
  const saving = job.mechanicKey === "odd-piece" ? null : librarySavingLine(rows);
  const state =
    phase === "running"
      ? progressLine(job)
      : phase === "stalled"
        ? "واقفة"
        : done
          ? `تم: ${decidedLine}`
          : undecided > 0
            ? `${undecided} بانتظارك`
            : problem
              ? "ما كملت"
              : loaded
                ? "بدون أسئلة"
                : "نجيب الأسئلة…";
  const open = choice ?? !done;

  return (
    <details
      open={open}
      data-testid={`batch-block-${job.jobId}`}
      data-phase={phase}
      className="group rounded-2xl border-2 border-brand-navy bg-white p-4"
    >
      <summary
        className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-2 [&::-webkit-details-marker]:hidden"
        onClick={(event) => {
          event.preventDefault();
          setChoice(!open);
        }}
      >
        <span className="text-body font-bold text-brand-navy">{title || "دفعة"}</span>
        <span className="flex items-center gap-2 text-small text-brand-slate" aria-live="polite">
          <span data-testid="batch-block-state">{state}</span>
          <ChevronDown className="size-4 transition group-open:rotate-180" aria-hidden />
        </span>
      </summary>

      <div className="mt-3 space-y-3">
        {problem && (
          <p role="alert" data-testid="batch-block-problem" className="text-small font-semibold text-brand-navy">
            {problem}
          </p>
        )}
        {shortfall && (
          <p data-testid="batch-block-shortfall" className="text-small font-semibold text-brand-navy">
            {shortfall}
          </p>
        )}
        {credit && (
          <p role="alert" data-testid="batch-block-credit" className="text-small font-semibold text-brand-navy">
            {credit}
          </p>
        )}
        {phase === "finished" &&
          job.notes?.map((note) => (
            <p key={note} data-testid="batch-block-note" className="text-small text-brand-slate">
              {note}
            </p>
          ))}
        {phase === "finished" && job.spentSar > 0 && (
          <p data-testid="batch-block-cost" className="text-small text-brand-slate">
            تكلفة الذكاء الاصطناعي{costSuffix(job.spentSar)} (رسوم البحث مو محسوبة)
          </p>
        )}
        {phase === "running" && job.queuePosition && (
          <p className="flex flex-wrap items-center gap-3 text-small text-brand-navy">
            تبدأ لحالها لما يجي دورها، وتقدر تقفل الصفحة.
            <Button type="button" size="sm" variant="outline" disabled={cancel.isPending} onClick={() => cancel.mutate()}>
              ألغها
            </Button>
          </p>
        )}
        {phase === "stalled" && (
          <p className="flex flex-wrap items-center gap-3 text-small text-brand-navy">
            الدفعة ما تتحرك من ربع ساعة. شغّلها أو ألغها من سجل الدفعات.
            <Button type="button" size="sm" variant="outline" onClick={() => onOpenJobs(job.jobId)}>
              افتح سجل الدفعات
            </Button>
          </p>
        )}
        {loaded && !hasCandidates && !problem && !shortfall && (
          <p className="text-small text-brand-navy">الدفعة خلصت بدون أسئلة. ابدأ دفعة جديدة.</p>
        )}
        {query.isError && (
          <p role="alert" className="flex flex-wrap items-center gap-3 text-small text-brand-navy">
            ما قدرنا نجيب أسئلة هذي الدفعة.
            <Button type="button" size="sm" variant="outline" onClick={() => void query.refetch()}>
              إعادة المحاولة
            </Button>
          </p>
        )}
        {!done && published.length + rejected.length + dropped.length > 0 && (
          <p className="text-small text-brand-slate" data-testid="batch-block-decided">
            تم: {decidedLine}
          </p>
        )}
        {saving && (
          <p className="text-small text-brand-slate" data-testid="batch-block-library">
            {saving}
          </p>
        )}
        {unpublished.map((row) => (
          <p key={row.candidateId} className="flex flex-wrap items-center gap-3 text-small text-brand-navy">
            معتمد وما انشر: {row.draft?.prompt?.ar ?? "—"}
            <Button type="button" size="sm" variant="outline" onClick={() => onOpenDetail(row.candidateId, job.jobId)}>
              افتحه
            </Button>
          </p>
        ))}
        {cards.length > 0 && (
          <BatchQuickReview
            candidates={cards}
            marksState={marksState}
            isChecking={(row) => checksMayFinish && inAutomatedChecks(row)}
            onChanged={() => {
              // A published question is stock: the production list recounts.
              void client.invalidateQueries({ queryKey: ["content-engine-inventory"] });
              return client.invalidateQueries({ queryKey: ["content-engine-review"] });
            }}
            onOpenDetail={(candidateId) => onOpenDetail(candidateId, job.jobId)}
          />
        )}
      </div>
    </details>
  );
}
