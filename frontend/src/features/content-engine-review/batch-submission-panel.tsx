"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  CheckCircle2,
  Layers,
  RefreshCw,
} from "lucide-react";
import {
  cancelJob,
  type EngineAuthoringOptions,
  type EngineJobRequest,
  type EngineJobStatus,
  type EnginePreflight,
  type EngineScopeMechanicOption,
  type EngineScopeOption,
  type EngineWorldOption,
  getAuthoringOptions,
  getJobStatus,
  listJobs,
  normalizeBatchGuidanceInput,
  preflightJob,
  type RyoRequestedDifficulty,
  runJob,
  submitJob,
} from "./api";
import {
  listCoverageGaps,
  listScopeFamilies,
  type EngineCoverageGap,
  type EngineScopeFamily,
} from "./api";
import {
  type BatchFormRequest,
  type BatchIntentRecord,
  batchFormKey,
  freshBatchIntent,
  readBatchIntent,
  writeBatchIntent,
} from "./batch-intent-storage";
import {
  cancellationFeedback,
  DIFFICULTY_LABELS,
  extractApiError,
  formatSarFromMicros,
  isJobRunnable,
  isTerminalJobStatus,
  JOB_STATUS_LABELS,
  PIPELINE_STAGE_LABELS,
  totalCandidatesCount,
} from "./job-status-helpers";

const POLL_INTERVAL_MS = 2_000;

export interface BatchSubmissionSelection {
  jobId: string;
  worldKey: string;
  scopeKey: string;
  mechanicKey?: string;
}

export interface BatchSubmissionPanelProps {
  /** Called when the operator chooses to load a batch's candidates into the review queue. */
  onBatchReady?: (selection: BatchSubmissionSelection) => void;
  /** Called when a job is submitted/resolved. */
  onJobSubmitted?: (jobId: string) => void;
  /** Optional callback when a job is created/submitted or updated. */
  onJobUpdated?: (job: EngineJobStatus) => void;
  /** Optional callback to switch to the full Jobs history surface. */
  onOpenJobsSurface?: (jobId?: string) => void;
  /** Optional initial or recovered jobId to inspect/monitor on mount. */
  initialJobId?: string | null;
  /** Optional callback when the active jobId changes (for URL/session persistence). */
  onActiveJobIdChange?: (jobId: string | null) => void;
}

const pickDefaultScope = (
  world: EngineWorldOption | undefined,
): EngineScopeOption | undefined => {
  if (!world || world.scopes.length === 0) return undefined;
  return world.scopes.find((s) => s.eligible) ?? world.scopes[0];
};

const pickDefaultMechanic = (
  scope: EngineScopeOption | undefined,
): EngineScopeMechanicOption | undefined => {
  if (!scope || scope.mechanics.length === 0) return undefined;
  return scope.mechanics.find((m) => m.eligible);
};

/**
 * Operator panel for configuring a generation request from server-derived options,
 * running a read-only preflight, submitting an exact generation specification,
 * and executing/monitoring that exact job.
 */
const LAST_CHOICE_KEY = "akwaan.engine.last-choice";

export function BatchSubmissionPanel({
  onBatchReady,
  onJobSubmitted,
  onJobUpdated,
  onOpenJobsSurface,
  initialJobId = null,
  onActiveJobIdChange,
}: BatchSubmissionPanelProps) {
  const queryClient = useQueryClient();

  const optionsQuery = useQuery<EngineAuthoringOptions>({
    queryKey: ["content-engine-options"],
    queryFn: getAuthoringOptions,
  });
  const options = optionsQuery.data;

  const [worldKey, setWorldKey] = useState("");
  const [scopeKey, setScopeKey] = useState("");
  const [mechanicKey, setMechanicKey] = useState("");
  const [targetCountInput, setTargetCountInput] = useState("5");
  /** Families the batch is held to. Empty means the allocator chooses. */
  const [familyKeys, setFamilyKeys] = useState<string[]>([]);
  const [difficulty, setDifficulty] = useState<RyoRequestedDifficulty | "">(
    "mixed",
  );
  const [batchGuidance, setBatchGuidance] = useState("");
  // One New Batch action. Shared by Preflight and Submit (it is part of the
  // request key) and kept across retries and same-tab reloads, so a
  // resubmission of the same batch is idempotent. Replaced only once the
  // server has recorded a job for it, or by an explicit New Batch.
  const [batchIntent, setBatchIntent] = useState<BatchIntentRecord>(
    () => readBatchIntent() ?? freshBatchIntent(),
  );
  const batchIntentId = batchIntent.intentId;
  // A reload after an unconfirmed Submit restores that request into the form.
  const restorePendingRef = useRef(batchIntent.pendingRequest);
  // True while New Batch asks the server about an unconfirmed intent.
  const [reconcilingIntent, setReconcilingIntent] = useState(false);
  // Written before state, so a reload that follows immediately still sees it.
  const commitBatchIntent = useCallback((next: BatchIntentRecord) => {
    writeBatchIntent(next);
    setBatchIntent(next);
  }, []);
  useEffect(() => {
    writeBatchIntent(batchIntent);
  }, [batchIntent]);
  const applyFormRequest = useCallback((request: BatchFormRequest) => {
    setWorldKey(request.worldKey);
    setScopeKey(request.scopeKey);
    setMechanicKey(request.mechanicKey);
    setTargetCountInput(String(request.targetCount));
    setDifficulty((request.difficulty ?? "") as RyoRequestedDifficulty | "");
    setBatchGuidance(request.batchGuidance ?? "");
    setFamilyKeys(request.familyKeys ? [...request.familyKeys] : []);
  }, []);

  const [preflight, setPreflight] = useState<EnginePreflight | null>(null);
  const [preflightKey, setPreflightKey] = useState<string | null>(null);
  const [preflightPending, setPreflightPending] = useState(false);
  const [preflightAttempt, setPreflightAttempt] = useState(0);
  const preflightSequence = useRef(0);
  const [planDriftMessage, setPlanDriftMessage] = useState<string | null>(null);
  const [activeJobId, setActiveJobId] = useState<string | null>(initialJobId);
  const [job, setJob] = useState<EngineJobStatus | null>(null);
  const [busy, setBusy] = useState<
    "preflight" | "submit" | "run" | "cancel" | null
  >(null);
  const [error, setError] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!worldKey || !scopeKey || !mechanicKey) return;
    try {
      window.localStorage.setItem(
        LAST_CHOICE_KEY,
        JSON.stringify({ worldKey, scopeKey, mechanicKey, targetCount: targetCountInput }),
      );
    } catch {
      // Storage is a convenience; a browser that refuses it changes nothing.
    }
  }, [worldKey, scopeKey, mechanicKey, targetCountInput]);

  // Synchronous lock to prevent duplicate submit/run clicks in the same event tick
  const inFlightLockRef = useRef(false);
  const initializedFromOptionsRef = useRef(false);

  // Initialize selections from server-derived options once loaded
  useEffect(() => {
    if (!options || initializedFromOptionsRef.current) return;
    initializedFromOptionsRef.current = true;

    const pending = restorePendingRef.current;
    const pendingStillOffered = pending
      ? options.worlds
          .find((w) => w.worldKey === pending.worldKey)
          ?.scopes.find((s) => s.scopeKey === pending.scopeKey)
          ?.mechanics.some((m) => m.mechanicKey === pending.mechanicKey)
      : false;
    if (pending && pendingStillOffered) {
      applyFormRequest(pending);
      return;
    }

    // The last combination asked for, so a second batch is one click.
    let remembered: { worldKey?: string; scopeKey?: string; mechanicKey?: string; targetCount?: string } | null = null;
    try {
      remembered = JSON.parse(window.localStorage.getItem(LAST_CHOICE_KEY) ?? "null");
    } catch {
      remembered = null;
    }
    const rememberedMechanic = remembered
      ? options.worlds
          .find((w) => w.worldKey === remembered?.worldKey)
          ?.scopes.find((s) => s.scopeKey === remembered?.scopeKey)
          ?.mechanics.find((m) => m.mechanicKey === remembered?.mechanicKey)
      : undefined;
    if (remembered?.worldKey && remembered.scopeKey && rememberedMechanic) {
      setWorldKey(remembered.worldKey);
      setScopeKey(remembered.scopeKey);
      setMechanicKey(rememberedMechanic.mechanicKey);
      if (remembered.targetCount) setTargetCountInput(remembered.targetCount);
      setDifficulty(
        rememberedMechanic.supportsDifficultySelection
          ? (rememberedMechanic.defaultDifficulty ?? "mixed")
          : "mixed",
      );
      return;
    }

    const firstEligibleWorld =
      options.worlds.find((w) => w.eligible) ?? options.worlds[0];
    const initialWorldKey = firstEligibleWorld?.worldKey ?? "";
    const defaultScope = pickDefaultScope(firstEligibleWorld);
    const initialScopeKey = defaultScope?.scopeKey ?? "";
    const defaultMechanic = pickDefaultMechanic(defaultScope);
    const initialMechanicKey = defaultMechanic?.mechanicKey ?? "";

    setWorldKey(initialWorldKey);
    setScopeKey(initialScopeKey);
    setMechanicKey(initialMechanicKey);
    setDifficulty(
      defaultMechanic?.supportsDifficultySelection
        ? (defaultMechanic.defaultDifficulty ?? "mixed")
        : "",
    );
  }, [options, applyFormRequest]);

  // Keep activeJobId and parent state in sync
  useEffect(() => {
    if (initialJobId && initialJobId !== activeJobId) {
      setActiveJobId(initialJobId);
    }
  }, [initialJobId]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleActiveJobChange = useCallback(
    (newJobId: string | null) => {
      setActiveJobId(newJobId);
      onActiveJobIdChange?.(newJobId);
    },
    [onActiveJobIdChange],
  );

  // Fetch and poll the active job until terminal
  useEffect(() => {
    if (!activeJobId) {
      setJob(null);
      return;
    }

    let isCancelled = false;

    const fetchCurrent = async () => {
      try {
        const fetched = await getJobStatus(activeJobId);
        if (!isCancelled) {
          setJob(fetched);
          onJobUpdated?.(fetched);
        }
      } catch (err) {
        if (!isCancelled) {
          const extracted = extractApiError(err, "فشل جلب حالة الدفعة");
          setError(extracted.message);
          setErrorCode(extracted.code ?? null);
        }
      }
    };

    void fetchCurrent();

    const interval = setInterval(() => {
      if (job && isTerminalJobStatus(job.status)) {
        clearInterval(interval);
        return;
      }
      void fetchCurrent();
    }, POLL_INTERVAL_MS);

    return () => {
      isCancelled = true;
      clearInterval(interval);
    };
  }, [activeJobId, job?.status]); // eslint-disable-line react-hooks/exhaustive-deps

  // Derived options lookups
  const selectedWorld = useMemo(
    () => options?.worlds.find((w) => w.worldKey === worldKey),
    [options, worldKey],
  );

  const availableScopes = useMemo(
    () => selectedWorld?.scopes ?? [],
    [selectedWorld],
  );

  const selectedScope = useMemo(
    () => availableScopes.find((s) => s.scopeKey === scopeKey),
    [availableScopes, scopeKey],
  );

  const availableMechanics = useMemo(
    () => selectedScope?.mechanics ?? [],
    [selectedScope],
  );

  const selectedMechanic = useMemo(
    () => availableMechanics.find((m) => m.mechanicKey === mechanicKey),
    [availableMechanics, mechanicKey],
  );

  const mechanicCatalogByKey = useMemo(() => {
    const map = new Map<string, EngineAuthoringOptions["mechanics"][0]>();
    for (const m of options?.mechanics ?? []) {
      map.set(m.mechanicKey, m);
    }
    return map;
  }, [options?.mechanics]);

  const selectedMechanicCatalog = useMemo(
    () => (mechanicKey ? mechanicCatalogByKey.get(mechanicKey) : undefined),
    [mechanicCatalogByKey, mechanicKey],
  );

  // Validation bounds
  const minTargetCount = options?.limits?.minTargetCount ?? 1;
  const maxTargetCount = options?.limits?.maxTargetCount ?? 10;
  const maxGuidanceLength = options?.limits?.maxBatchGuidanceLength ?? 1000;

  const parsedTargetCount = useMemo(() => {
    const n = Number(targetCountInput);
    if (!Number.isFinite(n) || !Number.isInteger(n)) return Number.NaN;
    return n;
  }, [targetCountInput]);

  const targetCountValidationError = useMemo(() => {
    if (targetCountInput.trim() === "") {
      return "يرجى تحديد عدد المرشحات المطلوبة.";
    }
    if (Number.isNaN(parsedTargetCount)) {
      return "يجب أن يكون العدد رقمًا صحيحًا.";
    }
    if (parsedTargetCount < minTargetCount) {
      return `الحد الأدنى لعدد المرشحات هو ${minTargetCount}.`;
    }
    if (parsedTargetCount > maxTargetCount) {
      return `سعة الدفعة المدعومة من الخادم هي ${maxTargetCount} مرشحات كحد أقصى (تم إدخال ${parsedTargetCount}).`;
    }
    return null;
  }, [targetCountInput, parsedTargetCount, minTargetCount, maxTargetCount]);

  const guidanceValidationError = useMemo(() => {
    if (batchGuidance.length > maxGuidanceLength) {
      return `التوجيه الإضافي يتجاوز الحد الأقصى (${batchGuidance.length} / ${maxGuidanceLength} حرف).`;
    }
    return null;
  }, [batchGuidance, maxGuidanceLength]);

  const selectionBlockedDiagnostic = useMemo(() => {
    if (selectedWorld && !selectedWorld.eligible && selectedWorld.blockedReason) {
      return {
        code: selectedWorld.blockedCode ?? "WORLD_BLOCKED",
        reason: selectedWorld.blockedReason,
      };
    }
    if (selectedScope && !selectedScope.eligible && selectedScope.blockedReason) {
      return {
        code: selectedScope.blockedCode ?? "SCOPE_BLOCKED",
        reason: selectedScope.blockedReason,
      };
    }
    if (mechanicKey && (!selectedMechanic || !selectedMechanic.eligible)) {
      return {
        code: selectedMechanic?.blockedCode ?? "MECHANIC_BLOCKED",
        reason: selectedMechanic?.blockedReason ?? "الآلية المحددة لم تعد متاحة لهذا النطاق. اختر آلية أخرى.",
      };
    }
    return null;
  }, [selectedWorld, selectedScope, selectedMechanic, mechanicKey]);

  const invalidatePreflight = useCallback(() => {
    preflightSequence.current += 1;
    setPreflightKey(null);
    setPreflight(null);
    setError(null);
    setErrorCode(null);
    setInfoMessage(null);
  }, []);

  // Cascading change handlers
  const handleWorldChange = (nextWorldKey: string) => {
    setWorldKey(nextWorldKey);
    const nextWorld = options?.worlds.find((w) => w.worldKey === nextWorldKey);
    const nextScope = pickDefaultScope(nextWorld);
    const nextScopeKey = nextScope?.scopeKey ?? "";
    setScopeKey(nextScopeKey);
    const nextMechanic = pickDefaultMechanic(nextScope);
    const nextMechanicKey = nextMechanic?.mechanicKey ?? "";
    setMechanicKey(nextMechanicKey);
    setDifficulty(
      nextMechanic?.supportsDifficultySelection
        ? (nextMechanic.defaultDifficulty ?? "mixed")
        : "",
    );
    setPlanDriftMessage(null);
    invalidatePreflight();
  };

  const handleScopeChange = (nextScopeKey: string) => {
    setScopeKey(nextScopeKey);
    const nextScope = availableScopes.find((s) => s.scopeKey === nextScopeKey);
    const nextMechanic = pickDefaultMechanic(nextScope);
    const nextMechanicKey = nextMechanic?.mechanicKey ?? "";
    setMechanicKey(nextMechanicKey);
    setDifficulty(
      nextMechanic?.supportsDifficultySelection
        ? (nextMechanic.defaultDifficulty ?? "mixed")
        : "",
    );
    setPlanDriftMessage(null);
    invalidatePreflight();
  };

  const handleMechanicChange = (nextMechanicKey: string) => {
    setMechanicKey(nextMechanicKey);
    const nextMechanic = availableMechanics.find(
      (m) => m.mechanicKey === nextMechanicKey,
    );
    setDifficulty(
      nextMechanic?.supportsDifficultySelection
        ? (nextMechanic.defaultDifficulty ?? "mixed")
        : "",
    );
    setPlanDriftMessage(null);
    invalidatePreflight();
  };

  const handleTargetCountChange = (raw: string) => {
    setTargetCountInput(raw);
    setPlanDriftMessage(null);
    invalidatePreflight();
  };

  const handleDifficultyChange = (nextDifficulty: RyoRequestedDifficulty) => {
    setDifficulty(nextDifficulty);
    setPlanDriftMessage(null);
    invalidatePreflight();
  };

  const handleGuidanceChange = (nextGuidance: string) => {
    setBatchGuidance(nextGuidance);
    setPlanDriftMessage(null);
    invalidatePreflight();
  };

  const buildFormRequest = (): BatchFormRequest => {
    const normalizedGuidance = normalizeBatchGuidanceInput(batchGuidance);
    const payload: BatchFormRequest = {
      worldKey,
      scopeKey,
      mechanicKey,
      targetCount: parsedTargetCount,
    };
    if (selectedMechanic?.supportsDifficultySelection && difficulty) {
      payload.difficulty = difficulty;
    }
    if (normalizedGuidance !== undefined) {
      payload.batchGuidance = normalizedGuidance;
    }
    if (familyKeys.length) {
      // Sorted: the server hashes the specification, and the same two families
      // in the other order are the same batch. Sending them sorted keeps the
      // request key here in step with the plan seed there.
      payload.familyKeys = [...familyKeys].sort();
    }
    return payload;
  };

  // What this mechanic could draw from in this Scope, so the owner can hold
  // the batch to some of it. `free` marks a family the engine draws itself.
  const scopeFamilies = useQuery({
    queryKey: ["content-engine-scope-families", worldKey, scopeKey, mechanicKey],
    queryFn: () => listScopeFamilies({ worldKey, scopeKey, mechanicKey }),
    enabled: Boolean(worldKey && scopeKey && mechanicKey),
    staleTime: 5 * 60 * 1000,
  });
  const offeredFamilies: EngineScopeFamily[] = scopeFamilies.data?.families ?? [];
  // A family chosen for another Scope means nothing here, so the choice is
  // dropped the moment the target changes rather than travelling with it.
  useEffect(() => {
    setFamilyKeys([]);
  }, [worldKey, scopeKey, mechanicKey]);
  const toggleFamily = (familyKey: string) => {
    setFamilyKeys((current) =>
      current.includes(familyKey)
        ? current.filter((key) => key !== familyKey)
        : [...current, familyKey],
    );
    setPlanDriftMessage(null);
    invalidatePreflight();
  };
  const chosenAreAllFree =
    familyKeys.length > 0 &&
    familyKeys.every(
      (key) =>
        offeredFamilies.find(
          (family: EngineScopeFamily) => family.familyKey === key,
        )?.free,
    );

  // Where this World is thinnest, by Scope and family. Read-only; picking a
  // row opens the form on it rather than generating anything.
  const [gapsOpen, setGapsOpen] = useState(false);
  const coverageGaps = useQuery({
    queryKey: ["content-engine-coverage-gaps", worldKey],
    queryFn: () => listCoverageGaps({ worldKey, limit: 30 }),
    enabled: Boolean(worldKey) && gapsOpen,
    staleTime: 60 * 1000,
  });
  const openOnGap = (gap: EngineCoverageGap) => {
    setScopeKey(gap.scopeKey);
    setMechanicKey(gap.mechanicKey);
    // After the target, because changing it clears the choice.
    setTimeout(() => setFamilyKeys([gap.familyKey]), 0);
    setPlanDriftMessage(null);
    invalidatePreflight();
  };

  const formRequest = buildFormRequest();
  const requestKey = JSON.stringify({ ...formRequest, batchIntentId } satisfies EngineJobRequest);
  // An intent whose Submit outcome is unconfirmed belongs to that request only.
  // A different form must not reuse it, and must not silently mint a new one.
  const intentBoundElsewhere = batchIntent.pendingRequest !== null && batchFormKey(batchIntent.pendingRequest) !== batchFormKey(formRequest);
  const selectionValid = Boolean(selectedWorld?.eligible && selectedScope?.eligible && selectedMechanic?.eligible);
  const canRunPreflight = Boolean(worldKey && scopeKey && mechanicKey && selectionValid) && !targetCountValidationError && !guidanceValidationError && !intentBoundElsewhere;
  const maximumCost = preflight?.totalEstimatedSar;
  const validCost = typeof maximumCost === "number" && Number.isFinite(maximumCost) && maximumCost >= 0;
  const canSubmitJob = canRunPreflight && busy === null && !reconcilingIntent && !preflightPending && preflightKey === requestKey && validCost && Boolean(preflight?.resolvable && preflight.submissionReady !== false && preflight.pricingConfigured && preflight.withinBatchCap !== false && preflight.withinMonthlyBudget !== false && preflight.planDigest);

  useEffect(() => {
    const sequence = ++preflightSequence.current;
    setPreflight(null); setPreflightKey(null);
    if (!canRunPreflight) { setPreflightPending(false); return; }
    setPreflightPending(true);
    const timer = window.setTimeout(async () => {
      try {
        const result = await preflightJob(JSON.parse(requestKey) as EngineJobRequest);
        if (sequence !== preflightSequence.current) return;
        setPreflight(result); setPreflightKey(requestKey); setError(null); setErrorCode(null);
      } catch (err) {
        if (sequence !== preflightSequence.current) return;
        const extracted = extractApiError(err, "فشل الفحص المسبق");
        setError(extracted.message); setErrorCode(extracted.code ?? null);
      } finally { if (sequence === preflightSequence.current) setPreflightPending(false); }
    }, 350);
    return () => { window.clearTimeout(timer); if (preflightSequence.current === sequence) preflightSequence.current += 1; };
  }, [requestKey, canRunPreflight, preflightAttempt]);

  const handleSubmitJob = async () => {
    if (!canSubmitJob || !preflight?.planDigest || inFlightLockRef.current) return;
    inFlightLockRef.current = true;
    const digest = preflight.planDigest;
    const request = JSON.parse(requestKey) as EngineJobRequest;
    const { batchIntentId: sentIntentId = batchIntentId, ...sentForm } = request;
    // Bound to this exact request before it leaves: if the outcome is never
    // seen (timeout, reload, crash), a retry in this tab is the same batch.
    commitBatchIntent({ intentId: sentIntentId, pendingRequest: sentForm });
    setBusy("submit"); setError(null); setErrorCode(null); setPlanDriftMessage(null); setInfoMessage(null);
    let targetId: string | null = null;
    try {
      const submitted = await submitJob({ ...request, planDigest: digest });
      targetId = submitted.jobId;
      // The server recorded a job for this intent (new or deduplicated): the
      // intent is spent, and the next Generate is a new, independent batch.
      commitBatchIntent(freshBatchIntent());
      handleActiveJobChange(targetId); onJobSubmitted?.(targetId);
      void queryClient.invalidateQueries({ queryKey: ["content-engine-jobs"] });
      if (!submitted.created) {
        const existing = await getJobStatus(targetId);
        setJob(existing); onJobUpdated?.(existing);
        if (!isJobRunnable(existing)) {
          setInfoMessage("تم العثور على دفعة مطابقة موجودة؛ راجع حالتها في سجل الدفعات.");
          return;
        }
      }
      setBusy("run");
      const runOutcome = await runJob(targetId);
      try {
        const refreshed = await getJobStatus(targetId);
        setJob(refreshed); onJobUpdated?.(refreshed);
        setInfoMessage(runOutcome.alreadyRunning ? "الدفعة قيد التشغيل بالفعل؛ تابع حالتها في سجل الدفعات." : "تم إرسال الدفعة للتنفيذ؛ تابع حالتها في سجل الدفعات.");
      } catch { setInfoMessage("أُرسل التشغيل، لكن تعذر التحقق من الحالة. راجع سجل الدفعات قبل أي إجراء آخر."); }
      void queryClient.invalidateQueries({ queryKey: ["content-engine-candidates"] });
    } catch (err) {
      const extracted = extractApiError(err, "تعذر تنفيذ الطلب");
      const unknownOutcome = extracted.isTimeoutOrNetwork || !extracted.status || extracted.status >= 500;
      // A definite refusal created no job: keep the (unspent) intent but free
      // it from the request. An unknown outcome keeps it bound — never minted.
      if (!targetId && !unknownOutcome) commitBatchIntent({ intentId: sentIntentId, pendingRequest: null });
      if (!targetId && (extracted.status === 409 || extracted.code === "PREFLIGHT_PLAN_DRIFT")) {
        setPreflight(null); setPreflightKey(null);
        setPlanDriftMessage("تغيّرت الخطة؛ جارٍ التحقق مجدداً من التكلفة قبل التوليد.");
        setPreflightAttempt((value) => value + 1);
      } else if (targetId && (extracted.isTimeoutOrNetwork || !extracted.status || extracted.status >= 500)) {
        try { const current = await getJobStatus(targetId); setJob(current); onJobUpdated?.(current); } catch { /* outcome remains unknown */ }
        setError("تعذر التأكد من نتيجة التشغيل. راجع حالة الدفعة قبل المحاولة؛ لم يُعد التشغيل تلقائياً.");
      } else if (!targetId && (extracted.isTimeoutOrNetwork || !extracted.status || extracted.status >= 500)) {
        setError("تعذر التأكد من تسجيل الدفعة. راجع سجل الدفعات قبل المحاولة مجدداً.");
      } else { setError(extracted.message); setErrorCode(extracted.code ?? null); }
    } finally { inFlightLockRef.current = false; setBusy(null); }
  };

  /**
   * Explicit New Batch. With an unconfirmed Submit outstanding, the server is
   * asked first whether that intent already produced a job: if it did, that
   * job is shown instead of starting another paid batch; if the answer cannot
   * be obtained, the intent stays bound and nothing new can start.
   */
  const handleNewBatch = async () => {
    if (busy !== null || inFlightLockRef.current) return;
    const unresolvedIntentId = batchIntent.pendingRequest ? batchIntent.intentId : null;
    if (!unresolvedIntentId) {
      commitBatchIntent(freshBatchIntent());
      setPlanDriftMessage(null);
      invalidatePreflight();
      return;
    }
    inFlightLockRef.current = true;
    setReconcilingIntent(true);
    setError(null); setErrorCode(null); setInfoMessage(null);
    try {
      const page = await listJobs({ batchIntentId: unresolvedIntentId, limit: 1 });
      // Only an exact intent match counts. Anything else (e.g. a server that
      // ignored the filter) is not an answer, so the intent stays bound.
      if (page.items.some((item) => item.generationSpec?.batchIntentId !== unresolvedIntentId)) {
        throw new Error("BATCH_INTENT_LOOKUP_UNRELIABLE");
      }
      const recorded = page.items[0];
      commitBatchIntent(freshBatchIntent());
      setPlanDriftMessage(null);
      invalidatePreflight();
      if (recorded) {
        handleActiveJobChange(recorded.jobId); onJobSubmitted?.(recorded.jobId);
        setJob(recorded); onJobUpdated?.(recorded);
        void queryClient.invalidateQueries({ queryKey: ["content-engine-jobs"] });
        setInfoMessage("الإرسال السابق سُجّل على الخادم؛ هذه دفعته. لم تُنشأ دفعة جديدة ولم تُشغَّل تلقائياً.");
      }
    } catch {
      setError("تعذر التحقق من نتيجة الإرسال السابق. بقيت هوية الدفعة محفوظة، ولن تبدأ دفعة جديدة قبل التحقق؛ حاول مجدداً.");
    } finally {
      inFlightLockRef.current = false;
      setReconcilingIntent(false);
    }
  };

  const handleRestorePendingBatch = () => {
    if (!batchIntent.pendingRequest || busy !== null) return;
    applyFormRequest(batchIntent.pendingRequest);
    setPlanDriftMessage(null);
    invalidatePreflight();
  };

  const handleCancelJob = async () => {
    const idToCancel = job?.jobId ?? activeJobId;
    if (!idToCancel || inFlightLockRef.current || busy !== null) return;
    inFlightLockRef.current = true;
    setBusy("cancel");
    setError(null);
    setErrorCode(null);
    try {
      const recorded = await cancelJob(idToCancel);
      const refreshed = await getJobStatus(idToCancel);
      setJob(refreshed);
      onJobUpdated?.(refreshed);
      void queryClient.invalidateQueries({ queryKey: ["content-engine-jobs"] });
      setInfoMessage(cancellationFeedback(recorded, idToCancel, refreshed.status));
    } catch (err) {
      const extracted = extractApiError(err, "تعذر إلغاء الدفعة");
      setError(extracted.message);
      setErrorCode(extracted.code ?? null);
    } finally {
      inFlightLockRef.current = false;
      setBusy(null);
    }
  };

  const disabledMechanicsInScope = useMemo(
    () => availableMechanics.filter((m) => !m.eligible),
    [availableMechanics],
  );

  const jobStatusMeta = job
    ? (JOB_STATUS_LABELS[job.status] ?? {
        label: job.status,
        description: "",
        badgeClass: "border-slate-200 bg-slate-100 text-slate-700",
      })
    : null;

  const candidateTotal = totalCandidatesCount(job?.candidates);

  return (
    <section
      className="mb-8 rounded-2xl border border-border/80 bg-white p-6 sm:p-8 shadow-sm space-y-6 text-foreground"
      data-testid="batch-submission-panel"
    >
      {/* Header and Engine Readiness Badges */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border/60 pb-5">
        <div>
          <h2 className="text-h3 font-bold tracking-tight text-slate-900">
            استوديو توليد المحتوى
          </h2>
          <p className="mt-1 text-caption sm:text-small text-slate-500">
            اشتقاق العوالم والنطاقات والميكانيكيات القانونية مباشرةً من الخادم مع الفحص المسبق للتكلفة والميزانية.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-caption">
          {options?.engine && (
            <>
              <span
                className={`rounded-full border px-3 py-1 font-semibold transition ${
                  options.engine.engineEnabled
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : "border-slate-200 bg-slate-100 text-slate-700"
                }`}
                data-testid="engine-enabled-badge"
              >
                المحرك: {options.engine.engineEnabled ? "مفعّل" : "معطّل"}
              </span>
              <span
                className={`rounded-full border px-3 py-1 font-semibold transition ${
                  options.engine.liveProviderEnabled
                    ? "border-sky-200 bg-sky-50 text-sky-800"
                    : "border-slate-200 bg-slate-100 text-slate-600"
                }`}
                data-testid="live-provider-badge"
              >
                المزود الحي:{" "}
                {options.engine.liveProviderEnabled ? "مفعّل" : "غير مفعّل"}
              </span>
              {options.engine.provider && (
                <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 font-mono text-slate-700">
                  {options.engine.provider} /{" "}
                  {options.engine.generationModel ?? "—"}
                </span>
              )}
            </>
          )}
          {onOpenJobsSurface && (
            <button
              type="button"
              onClick={() => onOpenJobsSurface(activeJobId ?? undefined)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-caption font-semibold text-slate-700 shadow-sm hover:border-amber-400 hover:bg-amber-50/40 hover:text-amber-900 transition"
            >
              <Layers className="size-3.5 text-slate-500" />
              عرض سجل الدفعات الكامل
            </button>
          )}
        </div>
      </div>

      {/* Loading Skeleton */}
      {optionsQuery.isLoading && (
        <div
          className="rounded-xl border border-border/70 bg-slate-50/50 p-6 space-y-3"
          data-testid="options-loading"
        >
          <div className="flex items-center gap-2 text-caption font-medium text-slate-600">
            <div className="size-4 animate-spin rounded-full border-2 border-amber-500 border-t-transparent" />
            <span>جاري تحميل خيارات التأليف القانونية من الخادم...</span>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4 pt-1">
            <div className="h-10 animate-pulse rounded-lg bg-slate-200/70" />
            <div className="h-10 animate-pulse rounded-lg bg-slate-200/70" />
            <div className="h-10 animate-pulse rounded-lg bg-slate-200/70" />
            <div className="h-10 animate-pulse rounded-lg bg-slate-200/70" />
          </div>
        </div>
      )}

      {/* Actionable Error State with Retry Button */}
      {optionsQuery.isError && (
        <div
          className="rounded-xl border border-rose-200 bg-rose-50/70 p-5 text-rose-900 shadow-sm"
          data-testid="options-error"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="size-5 shrink-0 text-rose-600 mt-0.5" />
              <div>
                <h3 className="text-small font-semibold text-rose-900">
                  تعذر تحميل خيارات التأليف من الخادم
                </h3>
                <p className="mt-1 text-caption text-rose-700 leading-prose">
                  {extractApiError(optionsQuery.error, "خطأ في الاتصال بالخادم").message}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void optionsQuery.refetch()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-caption font-semibold text-rose-800 shadow-sm hover:bg-rose-100/50 transition"
            >
              <RefreshCw className="size-3.5" />
              إعادة المحاولة
            </button>
          </div>
        </div>
      )}

      {/* Engine Readiness Warning */}
      {options?.engine && !options.engine.submissionReady && (
        <div
          className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-caption text-amber-900 shadow-sm"
          data-testid="engine-readiness-warning"
        >
          <span className="font-semibold">تنبيه جاهزية المحرك: </span>
          <span className="font-mono font-medium">
            {options.engine.blockedCode ?? "ENGINE_NOT_READY"}
          </span>{" "}
          — {options.engine.blockedReason ?? "إعدادات المزود أو التسعير غير مكتملة."}
        </div>
      )}

      {/* Stepper: 3-Step Guided Workflow */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-caption" data-testid="studio-stepper">
        <div
          className={`flex items-center gap-3 rounded-xl border p-3 transition ${
            mechanicKey && !selectionBlockedDiagnostic
              ? "border-emerald-200 bg-emerald-50/50 text-emerald-950"
              : "border-amber-400 bg-amber-50/40 text-amber-950"
          }`}
        >
          <div
            className={`flex size-7 shrink-0 items-center justify-center rounded-lg font-bold text-caption ${
              mechanicKey && !selectionBlockedDiagnostic
                ? "bg-emerald-600 text-white"
                : "bg-amber-500 text-white"
            }`}
          >
            1
          </div>
          <div>
            <p className="font-bold">الخطوة 1: إعداد التركيبة والتوجيه</p>
            <p className="text-caption text-slate-500">العالم، النطاق، الميكانيكية، والعدد</p>
          </div>
        </div>

        <div
          className={`flex items-center gap-3 rounded-xl border p-3 transition ${
            preflight && preflight.resolvable && preflight.submissionReady !== false
              ? "border-emerald-200 bg-emerald-50/50 text-emerald-950"
              : preflight
                ? "border-amber-300 bg-amber-50/40 text-amber-950"
                : "border-slate-200 bg-slate-50/70 text-slate-600"
          }`}
        >
          <div
            className={`flex size-7 shrink-0 items-center justify-center rounded-lg font-bold text-caption ${
              preflight && preflight.resolvable && preflight.submissionReady !== false
                ? "bg-emerald-600 text-white"
                : preflight
                  ? "bg-amber-500 text-white"
                  : "bg-slate-300 text-slate-700"
            }`}
          >
            2
          </div>
          <div>
            <p className="font-bold">الخطوة 2: الفحص المسبق والميزانية</p>
            <p className="text-caption text-slate-500">التكلفة التقديرية، الرصيد، والجاهزية</p>
          </div>
        </div>

        <div
          className={`flex items-center gap-3 rounded-xl border p-3 transition ${
            job && isTerminalJobStatus(job.status)
              ? "border-emerald-200 bg-emerald-50/50 text-emerald-950"
              : job
                ? "border-sky-300 bg-sky-50/40 text-sky-950"
                : "border-slate-200 bg-slate-50/70 text-slate-600"
          }`}
        >
          <div
            className={`flex size-7 shrink-0 items-center justify-center rounded-lg font-bold text-caption ${
              job && isTerminalJobStatus(job.status)
                ? "bg-emerald-600 text-white"
                : job
                  ? "bg-sky-600 text-white"
                  : "bg-slate-300 text-slate-700"
            }`}
          >
            3
          </div>
          <div>
            <p className="font-bold">الخطوة 3: اعتماد الخطة والتوليد</p>
            <p className="text-caption text-slate-500">تسجيل الدفعة، التشغيل، ومراجعة المرشحين</p>
          </div>
        </div>
      </div>

      {/* Selected Target Summary Pill */}
      {selectedWorld && selectedScope && selectedMechanic && (
        <div
          className="flex flex-wrap items-center gap-2 rounded-xl border border-amber-200/80 bg-amber-50/30 px-4 py-2.5 text-caption text-slate-800"
          data-testid="selected-target-summary"
        >
          <span className="font-bold text-amber-900">الملخص المختار:</span>
          <span className="rounded-lg border border-slate-200 bg-white px-2 py-0.5 text-slate-700">
            العالم: <strong className="text-slate-900">{selectedWorld.name ?? selectedWorld.worldKey}</strong>
          </span>
          <span className="rounded-lg border border-slate-200 bg-white px-2 py-0.5 text-slate-700">
            النطاق: <strong className="text-slate-900">{selectedScope.name ?? selectedScope.scopeKey}</strong>
          </span>
          <span className="rounded-lg border border-slate-200 bg-white px-2 py-0.5 text-slate-700">
            الميكانيكية: <strong className="text-slate-900">{selectedMechanicCatalog?.name ?? selectedMechanic.mechanicKey}</strong>
          </span>
          <span className="rounded-lg border border-slate-200 bg-white px-2 py-0.5 text-slate-700">
            العدد: <strong className="text-slate-900">{targetCountInput} مرشحات</strong>
          </span>
          {selectedMechanic.supportsDifficultySelection && (
            <span className="rounded-lg border border-slate-200 bg-white px-2 py-0.5 text-slate-700">
              الصعوبة: <strong className="text-slate-900">{DIFFICULTY_LABELS[difficulty] ?? difficulty}</strong>
            </span>
          )}
        </div>
      )}

      {/* Generation Configuration Form */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <span className="flex size-6 items-center justify-center rounded-full bg-amber-500/10 text-caption font-bold text-amber-700">
            1
          </span>
          <h3 className="text-small font-bold text-slate-900">
            إعداد التركيبة والتوجيه (Configuration)
          </h3>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {/* 1. World Selector */}
          <label className="block min-w-0 text-caption">
            <span className="font-semibold text-slate-700">العالم (World)</span>
            <select
              data-testid="select-world"
              value={worldKey}
              onChange={(e) => handleWorldChange(e.target.value)}
              disabled={!options || options.worlds.length === 0}
              className="mt-1.5 h-10 w-full max-w-full min-w-0 truncate rounded-xl border border-input bg-white px-3.5 py-2 text-small text-slate-900 shadow-sm transition focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20 disabled:bg-slate-50 disabled:text-slate-400"
            >
              {!options?.worlds?.length && (
                <option value="">لا توجد عوالم متاحة</option>
              )}
              {options?.worlds.map((world) => (
                <option key={world.worldKey} value={world.worldKey}>
                  {world.name
                    ? `${world.name} (${world.worldKey})`
                    : world.worldKey}
                  {!world.eligible
                    ? ` — غير مؤهل (${world.blockedCode ?? "BLOCKED"})`
                    : ""}
                </option>
              ))}
            </select>
          </label>

          {/* 2. Scope Selector (filtered by selected World) */}
          <label className="block min-w-0 text-caption">
            <span className="font-semibold text-slate-700">النطاق (Scope)</span>
            <select
              data-testid="select-scope"
              value={scopeKey}
              onChange={(e) => handleScopeChange(e.target.value)}
              disabled={availableScopes.length === 0}
              className="mt-1.5 h-10 w-full max-w-full min-w-0 truncate rounded-xl border border-input bg-white px-3.5 py-2 text-small text-slate-900 shadow-sm transition focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20 disabled:bg-slate-50 disabled:text-slate-400"
            >
              {availableScopes.length === 0 && (
                <option value="">لا توجد نطاقات لهذا العالم</option>
              )}
              {availableScopes.map((scope) => (
                <option key={scope.scopeKey} value={scope.scopeKey}>
                  {scope.name
                    ? `${scope.name} (${scope.scopeKey})`
                    : scope.scopeKey}
                  {!scope.eligible
                    ? ` — غير مؤهل (${scope.blockedCode ?? "BLOCKED"})`
                    : ""}
                </option>
              ))}
            </select>
          </label>

          {/* 3. Mechanic Selector (filtered by eligibility & capability in selected Scope) */}
          <label className="block min-w-0 text-caption">
            <span className="font-semibold text-slate-700">الميكانيكية (Mechanic)</span>
            <select
              data-testid="select-mechanic"
              value={mechanicKey}
              onChange={(e) => handleMechanicChange(e.target.value)}
              disabled={availableMechanics.length === 0}
              className="mt-1.5 h-10 w-full max-w-full min-w-0 truncate rounded-xl border border-input bg-white px-3.5 py-2 text-small text-slate-900 shadow-sm transition focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20 disabled:bg-slate-50 disabled:text-slate-400"
            >
              {availableMechanics.length === 0 && (
                <option value="">لا توجد ميكانيكيات متاحة</option>
              )}
              {availableMechanics.filter((mechanic) => mechanic.eligible || mechanic.mechanicKey === mechanicKey).map((mechanic) => {
                const catalogItem = mechanicCatalogByKey.get(mechanic.mechanicKey);
                const displayName = catalogItem?.name
                  ? `${catalogItem.name} (${mechanic.mechanicKey})`
                  : mechanic.mechanicKey;
                const boardNote = mechanic.onBoard
                  ? `على اللوحة: ${mechanic.boardSlotKeys.join(",")}`
                  : mechanic.offBoardAuthoringAllowed
                    ? "خارج اللوحة مسموح"
                    : "";
                const blockedNote = !mechanic.eligible
                  ? `غير متاح: ${mechanic.blockedCode ?? "BLOCKED"}`
                  : "";
                const suffix = [boardNote, blockedNote]
                  .filter(Boolean)
                  .join(" | ");
                return (
                  <option
                    key={mechanic.mechanicKey}
                    value={mechanic.mechanicKey}
                    disabled={!mechanic.eligible}
                  >
                    {suffix ? `${displayName} — ${suffix}` : displayName}
                  </option>
                );
              })}
            </select>
          </label>

          {/* 4. Candidate Count Input */}
          <div className="min-w-0 text-caption">
            <label htmlFor="target-count-input" className="font-semibold text-slate-700">
              عدد المرشحين المطلوب ({minTargetCount}–{maxTargetCount})
            </label>
            <input
              id="target-count-input"
              data-testid="input-target-count"
              type="number"
              min={minTargetCount}
              max={maxTargetCount}
              step={1}
              value={targetCountInput}
              onChange={(e) => handleTargetCountChange(e.target.value)}
              className={`mt-1.5 h-10 w-full rounded-xl border bg-white px-3.5 py-2 text-small text-slate-900 shadow-sm transition focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20 ${
                targetCountValidationError
                  ? "border-rose-400 ring-1 ring-rose-300"
                  : "border-input"
              }`}
            />
            <p
              className="mt-1 text-caption text-slate-500"
              data-testid="target-count-capacity"
            >
              سعة التوليد المسموحة: {minTargetCount} إلى {maxTargetCount} مرشحات لكل دفعة.
            </p>
            {targetCountValidationError && (
              <p
                className="mt-1 text-caption font-medium text-rose-600"
                data-testid="target-count-error"
              >
                {targetCountValidationError}
              </p>
            )}
          </div>
        </div>

        {/* Selected Mechanic Metadata, Off-Board Status & Difficulty Selection */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {/* Difficulty selector or deferred explanation */}
          <div className="rounded-xl border border-border/80 bg-slate-50/60 p-4 text-caption">
            {selectedMechanic?.supportsDifficultySelection ? (
              <div>
                <label
                  htmlFor="difficulty-select"
                  className="block font-semibold text-slate-800"
                >
                  مستوى الصعوبة المطلوب (Read Your Opponent)
                </label>
                <select
                  id="difficulty-select"
                  data-testid="select-difficulty"
                  value={difficulty || "mixed"}
                  onChange={(e) =>
                    handleDifficultyChange(
                      e.target.value as RyoRequestedDifficulty,
                    )
                  }
                  className="mt-1.5 h-10 w-full rounded-xl border border-input bg-white px-3.5 py-2 text-small text-slate-900 shadow-sm transition focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                >
                  {(selectedMechanic.supportedDifficulties.length > 0
                    ? selectedMechanic.supportedDifficulties
                    : (["mixed", "easy", "medium", "relatively_difficult"] as const)
                  ).map((diffKey) => (
                    <option key={diffKey} value={diffKey}>
                      {DIFFICULTY_LABELS[diffKey] ?? diffKey}
                    </option>
                  ))}
                </select>
                {difficulty === "mixed" &&
                  selectedMechanicCatalog?.experimentalDifficultyDistribution && (
                    <p
                      className="mt-1.5 text-caption text-slate-500"
                      data-testid="ryo-mixed-distribution"
                    >
                      التوزيع التجريبي للوضع المختلط: سهل{" "}
                      {
                        selectedMechanicCatalog.experimentalDifficultyDistribution
                          .easy
                      }
                      % · متوسط{" "}
                      {
                        selectedMechanicCatalog.experimentalDifficultyDistribution
                          .medium
                      }
                      % · صعب نسبياً{" "}
                      {selectedMechanicCatalog.experimentalDifficultyDistribution
                        .relativelyDifficult ??
                        selectedMechanicCatalog.experimentalDifficultyDistribution
                          .relatively_difficult}
                      %
                    </p>
                  )}
              </div>
            ) : (
              <div data-testid="difficulty-deferred-note" className="space-y-1">
                <span className="font-semibold text-slate-800">
                  مستوى الصعوبة:{" "}
                </span>
                <p className="text-slate-600">
                  تحديد الصعوبة غير متاح لهذه الميكانيكية في هذه المرحلة
                  {selectedMechanic?.difficultyDeferredReason
                    ? ` (${selectedMechanic.difficultyDeferredReason})`
                    : ""}
                  .
                </p>
              </div>
            )}

            {/* Board presence / Off-board authoring status */}
            {selectedMechanic && (
              <div
                className="mt-3 flex flex-wrap items-center gap-2 border-t border-border/60 pt-3 text-caption"
                data-testid="mechanic-board-status"
              >
                <span className="text-slate-600">
                  الفئة:{" "}
                  <strong className="text-slate-900">
                    {selectedMechanic.category === "signature"
                      ? "ميكانيكية مميزة (Signature)"
                      : "قياسية (Standard)"}
                  </strong>
                </span>
                {selectedMechanic.answerMode && (
                  <span className="rounded-md border border-slate-200 bg-white px-2 py-0.5 font-mono text-slate-700">
                    نمط الإجابة: {selectedMechanic.answerMode}
                  </span>
                )}
                {selectedMechanic.onBoard ? (
                  <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-emerald-800 font-medium">
                    مربوطة على لوحة العالم ({selectedMechanic.boardSlotKeys.join(", ")})
                  </span>
                ) : selectedMechanic.offBoardAuthoringAllowed ? (
                  <span
                    className="rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-amber-800 font-medium"
                    data-testid="off-board-allowed-badge"
                  >
                    تأليف خارج اللوحة مسموح (Off-board Authoring Allowed)
                  </span>
                ) : null}
              </div>
            )}
          </div>

          {/* Optional Batch Guidance Textarea */}
          <div className="rounded-xl border border-border/80 bg-slate-50/60 p-4 text-caption">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="batch-guidance-textarea"
                className="font-semibold text-slate-800"
              >
                توجيه إضافي للدفعة (اختياري)
              </label>
              <span
                className={`font-mono text-caption ${
                  guidanceValidationError ? "text-rose-600 font-bold" : "text-slate-400"
                }`}
                data-testid="batch-guidance-counter"
              >
                {batchGuidance.length} / {maxGuidanceLength}
              </span>
            </div>
            <textarea
              id="batch-guidance-textarea"
              data-testid="textarea-batch-guidance"
              rows={2}
              value={batchGuidance}
              onChange={(e) => handleGuidanceChange(e.target.value)}
              placeholder="مثال: ركز على زوايا غير تقليدية أو حقب زمنية محددة ضمن هذا النطاق..."
              className={`mt-1.5 w-full rounded-xl border bg-white p-3 text-caption text-slate-900 shadow-sm focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20 placeholder:text-slate-400 ${
                guidanceValidationError
                  ? "border-rose-400 ring-1 ring-rose-300"
                  : "border-input"
              }`}
            />
            <div className="mt-4 border-t border-slate-200 pt-3" data-testid="coverage-gaps">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-800">
                  وش ناقص هذا العالم؟
                </span>
                <button
                  type="button"
                  className="text-caption underline text-slate-600 disabled:opacity-40"
                  disabled={!worldKey}
                  onClick={() => setGapsOpen((open) => !open)}
                  data-testid="button-toggle-gaps"
                >
                  {gapsOpen ? "إخفاء" : "اعرض النواقص"}
                </button>
              </div>
              {gapsOpen && (
                <div className="mt-2">
                  {coverageGaps.isPending ? (
                    <p className="text-caption text-slate-500">جارٍ العدّ…</p>
                  ) : coverageGaps.isError ? (
                    <p role="alert" className="text-caption text-rose-600">
                      {extractApiError(coverageGaps.error, "ما قدرنا نعدّ النواقص.").message}
                    </p>
                  ) : (
                    <>
                      <p className="text-caption leading-prose text-slate-500">
                        أقلّ الأزواج (نطاق + عائلة) رصيدًا، بعدد الأسئلة المعتمدة
                        بشريًا. اضغط صفًا ليفتح النموذج عليه.
                      </p>
                      <ul className="mt-2 divide-y rounded-lg border bg-white">
                        {(coverageGaps.data?.gaps ?? []).map((gap) => (
                          <li key={`${gap.scopeKey}/${gap.familyKey}`}>
                            <button
                              type="button"
                              onClick={() => openOnGap(gap)}
                              className="flex w-full items-center gap-2 px-2 py-1.5 text-start text-caption hover:bg-slate-50"
                            >
                              <span
                                className={`min-w-7 rounded px-1 text-center font-bold akwaan-numeral ${
                                  gap.approved === 0
                                    ? "bg-rose-100 text-rose-700"
                                    : "bg-slate-100 text-slate-700"
                                }`}
                              >
                                {gap.approved}
                              </span>
                              <span className="font-medium text-slate-800">
                                {gap.familyName}
                              </span>
                              {gap.free && (
                                <span className="rounded bg-emerald-100 px-1 text-caption font-bold text-emerald-700">
                                  مجانية
                                </span>
                              )}
                              <span className="ms-auto font-mono text-caption text-slate-400">
                                {gap.scopeKey}
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>
                      {(coverageGaps.data?.unreadable ?? []).length > 0 && (
                        // Never shown as empty: an uncountable Scope would sit
                        // at the top of the list forever, sending the owner to
                        // generate for something already full.
                        <p className="mt-2 text-caption text-amber-700">
                          نطاقات ما قدرنا نعدّها:{" "}
                          {(coverageGaps.data?.unreadable ?? [])
                            .map((entry) => entry.scopeKey)
                            .join("، ")}
                        </p>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>

            <div className="mt-4 border-t border-slate-200 pt-3" data-testid="family-picker">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-800">
                  عوائل الأسئلة (اختياري)
                </span>
                {familyKeys.length > 0 && (
                  <button
                    type="button"
                    className="text-caption underline text-slate-500"
                    onClick={() => {
                      setFamilyKeys([]);
                      setPlanDriftMessage(null);
                      invalidatePreflight();
                    }}
                  >
                    امسح الاختيار
                  </button>
                )}
              </div>
              <p className="mt-1 text-caption leading-prose text-slate-500">
                بلا اختيار، المحرك يوزّع الخانات بنفسه. واختيار عائلة أو أكثر
                يحصر الدفعة فيها — وعائلة بعلامة «مجانية» يرسمها المحرك بنفسه،
                فدفعة من المجاني وحده ما تنادي موديلًا ولا تُكلّف شيئًا.
              </p>
              {scopeFamilies.isPending && worldKey && scopeKey && mechanicKey ? (
                <p className="mt-2 text-caption text-slate-500">جارٍ تحميل العوائل…</p>
              ) : offeredFamilies.length === 0 ? (
                <p className="mt-2 text-caption text-slate-500">
                  اختر العالم والنطاق والتحدي أولًا.
                </p>
              ) : (
                <>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {offeredFamilies.map((family) => {
                      const chosen = familyKeys.includes(family.familyKey);
                      return (
                        <button
                          key={family.familyKey}
                          type="button"
                          onClick={() => toggleFamily(family.familyKey)}
                          title={`${family.familyKey} · ${family.fit}`}
                          className={`rounded-lg border px-2 py-1 text-caption font-medium transition ${
                            chosen
                              ? "border-amber-500 bg-amber-50 text-amber-900"
                              : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                          }`}
                        >
                          {family.name || family.familyKey}
                          {family.free && (
                            <span className="ms-1 rounded bg-emerald-100 px-1 text-caption font-bold text-emerald-700">
                              مجانية
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                  {familyKeys.length > 0 && (
                    <p
                      className="mt-2 text-caption font-medium text-slate-600"
                      data-testid="family-picker-summary"
                    >
                      الدفعة محصورة في{" "}
                      <span className="akwaan-numeral">{familyKeys.length}</span>{" "}
                      عائلة
                      {chosenAreAllFree && " — كلها مجانية، فالتكلفة المتوقعة صفر"}
                    </p>
                  )}
                </>
              )}
            </div>
            <p
              className="mt-1 text-caption text-slate-500 leading-prose"
              data-testid="batch-guidance-subordinate-note"
            >
              تنبيه: التوجيه الإضافي اختياري (بحد أقصى {maxGuidanceLength} حرف)
              ويخضع دائماً لقواعد المهارات القانونية (Canonical Skills) وقواعد
              الميكانيكية والنطاق؛ لا يمكنه تجاوزها أو تعديل صيغة الإجابة.
            </p>
            {guidanceValidationError && (
              <p
                className="mt-1 text-caption font-medium text-rose-600"
                data-testid="batch-guidance-error"
              >
                {guidanceValidationError}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Server Eligibility Diagnostics */}
      {selectionBlockedDiagnostic && (
        <div
          className="rounded-xl border border-rose-200 bg-rose-50/70 p-4 text-caption text-rose-900 shadow-sm"
          data-testid="selection-blocked-diagnostic"
        >
          <p className="font-semibold">
            هذا الاختيار غير مؤهل للتوليد حسب قواعد الخادم:{" "}
            <span className="font-mono">{selectionBlockedDiagnostic.code}</span>
          </p>
          <p className="mt-1 font-mono text-caption text-rose-700">
            {selectionBlockedDiagnostic.reason}
          </p>
        </div>
      )}

      {disabledMechanicsInScope.length > 0 && (
        <details
          className="rounded-xl border border-border/80 bg-slate-50/40 px-4 py-3 text-caption text-slate-600 transition"
          data-testid="disabled-mechanics-diagnostics"
        >
          <summary className="cursor-pointer font-medium text-slate-800 hover:text-slate-950">
            تشخيصات الميكانيكيات غير المؤهلة في هذا النطاق ({disabledMechanicsInScope.length})
          </summary>
          <ul className="mt-2.5 space-y-1.5 text-caption pr-2">
            {disabledMechanicsInScope.map((m) => (
              <li key={m.mechanicKey} className="font-mono text-slate-600">
                <strong className="text-slate-900">{m.mechanicKey}</strong>:{" "}
                <span className="text-amber-800 font-semibold">
                  {m.blockedCode ?? "BLOCKED"}
                </span>{" "}
                — {m.blockedReason ?? "غير متاح"}
              </li>
            ))}
          </ul>
        </details>
      )}

      {/* Unconfirmed Submit: the batch intent is held for that request */}
      {batchIntent.pendingRequest && busy === null && (
        <div
          className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-caption text-amber-900 shadow-sm"
          data-testid="pending-batch-intent-notice"
          data-mismatch={intentBoundElsewhere ? "true" : "false"}
        >
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600" />
            <span className="font-medium">
              {intentBoundElsewhere
                ? "لم تُؤكَّد نتيجة إرسال دفعة سابقة، والنموذج الحالي لا يطابقها. استعد طلبها لإعادة المحاولة دون تكرار، أو ابدأ دفعة جديدة بعد مراجعة سجل الدفعات."
                : "لم تُؤكَّد نتيجة إرسال هذه الدفعة. إعادة المحاولة تستخدم هوية الدفعة نفسها، فلن تُنشأ دفعة مكررة إن كانت قد سُجّلت."}
            </span>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {intentBoundElsewhere && (
              <button
                type="button"
                data-testid="button-restore-pending-batch"
                onClick={handleRestorePendingBatch}
                className="rounded-lg border border-amber-400 bg-white px-3 py-1.5 font-semibold text-amber-900 hover:bg-amber-100 transition"
              >
                استعادة الطلب السابق
              </button>
            )}
            <button
              type="button"
              data-testid="button-new-batch"
              onClick={() => void handleNewBatch()}
              disabled={reconcilingIntent}
              className="rounded-lg border border-amber-400 bg-white px-3 py-1.5 font-semibold text-amber-900 hover:bg-amber-100 transition disabled:cursor-not-allowed disabled:opacity-50"
            >
              {reconcilingIntent ? "جارٍ التحقق من الإرسال السابق…" : "دفعة جديدة"}
            </button>
          </div>
        </div>
      )}

      {/* Plan Drift Alert */}
      {planDriftMessage && (
        <div
          className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-caption text-amber-900 shadow-sm"
          data-testid="plan-drift-alert"
        >
          <div className="flex items-center gap-2">
            <AlertTriangle className="size-4 shrink-0 text-amber-600" />
            <span className="font-medium">{planDriftMessage}</span>
          </div>
        </div>
      )}

      {/* General Error Alert (deduplicated against preflight blocking reason) */}
      {error && (!preflight?.blockedReason || error !== preflight.blockedReason) && (
        <div
          className="rounded-xl border border-rose-200 bg-rose-50/70 p-4 text-caption text-rose-900 shadow-sm"
          data-testid="batch-error-alert"
        >
          {errorCode && (
            <span className="ml-2 rounded-md bg-rose-200/80 px-2 py-0.5 font-mono text-caption text-rose-900 font-semibold">
              {errorCode}
            </span>
          )}
          <span>{error}</span>
        </div>
      )}

      {/* Info Message */}
      {infoMessage && (
        <div
          className="rounded-xl border border-sky-200 bg-sky-50/70 p-4 text-caption text-sky-900 shadow-sm"
          data-testid="batch-info-alert"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="size-4 shrink-0 text-sky-600" />
            <span>{infoMessage}</span>
          </div>
        </div>
      )}

      {/* Preflight & Cost UX Panel */}
      {preflight && (
        <div
          className="rounded-2xl border border-border/80 bg-slate-50/60 p-5 sm:p-6 shadow-sm text-caption text-slate-800 space-y-4"
          data-testid="preflight-results"
        >
          {/* Header & Primary 4-Question Cards */}
          <div className="flex items-center justify-between border-b border-border/60 pb-3">
            <div className="flex items-center gap-2">
              <span className="flex size-5 items-center justify-center rounded-full bg-amber-500/10 text-caption font-bold text-amber-700">
                2
              </span>
              <h3 className="font-bold text-slate-900 text-small">
                نتائج الفحص المسبق والتحقق من الميزانية (Preflight & Budget Validation)
              </h3>
            </div>
            <span
              className={`rounded-full border px-3 py-1 font-semibold ${
                preflight.resolvable && preflight.submissionReady !== false
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                  : "border-rose-200 bg-rose-50 text-rose-800"
              }`}
              data-testid="preflight-status-badge"
            >
              {preflight.resolvable && preflight.submissionReady !== false
                ? "الفحص المسبق صالح وجاهز للتسجيل"
                : preflight.resolvable
                  ? "السياق قابل للحل لكن التسجيل محجوب"
                  : "الفحص المسبق مرفوض"}
            </span>
          </div>

          {/* Primary View: 4 Key Decision Cards */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {/* Card 1: هل الدفعة جاهزة؟ */}
            <div className="rounded-xl border border-border/80 bg-white p-4 shadow-sm">
              <span className="text-caption font-semibold text-slate-500 block mb-1">
                هل الدفعة جاهزة؟
              </span>
              <div className="flex items-center gap-2">
                {preflight.resolvable && preflight.submissionReady !== false ? (
                  <span className="inline-flex items-center gap-1.5 font-bold text-emerald-700 text-small">
                    <CheckCircle2 className="size-4" />
                    جاهزة للتسجيل والتشغيل
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 font-bold text-amber-700 text-small">
                    <AlertTriangle className="size-4" />
                    التشغيل محجوب حالياً
                  </span>
                )}
              </div>
              <p className="mt-1 text-caption text-slate-500">
                {preflight.resolvable && preflight.submissionReady !== false
                  ? "شروط القواعد والميزانية مستوفاة"
                  : "يلزم استيفاء شروط التسعير أو التفعيل"}
              </p>
            </div>

            {/* Card 2: كم التكلفة المتوقعة؟ */}
            <div className="rounded-xl border border-border/80 bg-white p-4 shadow-sm">
              <span className="text-caption font-semibold text-slate-500 block mb-1">
                كم التكلفة المتوقعة؟
              </span>
              <div className="text-body font-bold text-amber-700 font-mono">
                {validCost ? `${maximumCost.toFixed(4)} ر.س` : "غير متاح"}
              </div>
              <p className="mt-1 text-caption text-slate-500">
                سقف تقديري أقصى (غير ملزم كحد أدنى)
              </p>
            </div>

            {/* Card 3: كم الميزانية المتبقية؟ */}
            <div className="rounded-xl border border-border/80 bg-white p-4 shadow-sm">
              <span className="text-caption font-semibold text-slate-500 block mb-1">
                كم الميزانية المتبقية؟
              </span>
              <div className="text-body font-bold text-emerald-700 font-mono">
                {typeof preflight.budget?.availableMicros === "number"
                  ? `${(preflight.budget.availableMicros / 1_000_000).toFixed(4)} ر.س`
                  : "غير متاح"}
              </div>
              <p className="mt-1 text-caption text-slate-500">
                من أصل{" "}
                {typeof preflight.budget?.capMicros === "number"
                  ? `${(preflight.budget.capMicros / 1_000_000).toFixed(4)} ر.س`
                  : "—"}{" "}
                للفترة
              </p>
            </div>

            {/* Card 4: المزود والنموذج */}
            <div className="rounded-xl border border-border/80 bg-white p-4 shadow-sm">
              <span className="text-caption font-semibold text-slate-500 block mb-1">
                المزود ونموذج التوليد
              </span>
              <div className="text-small font-bold text-slate-900 truncate">
                {preflight.generationSpec?.provider ??
                  options?.engine.provider ??
                  "غير محدد"}
              </div>
              <p className="mt-1 text-caption font-mono text-slate-600 truncate">
                {preflight.generationSpec?.generationModel ??
                  options?.engine.generationModel ??
                  "لم يُحدد"}
              </p>
            </div>
          </div>

          {/* Actionable Blocker Message (Answers: ما الذي يمنع التشغيل؟) */}
          {(preflight.blockedReason ||
            preflight.diagnostic ||
            (preflight.ruleConflicts && preflight.ruleConflicts.length > 0)) && (
            <div
              className="rounded-xl border border-amber-300 bg-amber-50/90 p-4 text-caption text-amber-950"
              data-testid="preflight-blocking-diagnostic"
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="size-4 shrink-0 text-amber-600 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-bold text-amber-900">
                    ما الذي يمنع التشغيل؟ ({preflight.blockedCode ?? preflight.diagnostic?.code ?? "BLOCKED"}):
                  </p>
                  <p className="leading-prose font-medium">
                    {preflight.blockedReason ?? preflight.diagnostic?.message}
                  </p>
                  {preflight.ruleConflicts && preflight.ruleConflicts.length > 0 && (
                    <ul className="mt-1.5 list-disc space-y-1 pr-4 text-caption text-amber-800">
                      {preflight.ruleConflicts.map((conflict, idx) => (
                        <li key={idx}>
                          <strong>{conflict.field}</strong>: {conflict.message}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Collapsible Advanced Technical Details & Token Accounting */}
          <details
            className="rounded-xl border border-border/80 bg-slate-50/50 p-4 text-caption text-slate-700 transition"
            data-testid="preflight-advanced-details"
          >
            <summary className="cursor-pointer font-semibold text-slate-800 hover:text-slate-950 flex items-center justify-between">
              <span>تفاصيل تقنية متقدمة ومحاسبة الرموز (Advanced Technical Details & Token Accounting)</span>
              <span className="text-caption font-normal text-slate-500">انقر للعرض / الإخفاء</span>
            </summary>

            <div className="mt-4 pt-3 border-t border-border/60 space-y-4">
              {/* Identifiers & Digests */}
              <div className="flex flex-wrap items-center gap-2">
                {preflight.generationSpec && (
                  <span className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-mono text-caption text-slate-700">
                    الإصدار: v{preflight.generationSpec.specVersion} · القالب:{" "}
                    {preflight.generationSpec.promptVersion} · النمط:{" "}
                    {preflight.generationSpec.answerMode}
                  </span>
                )}

                {preflight.planDigest && (
                  <span
                    className="font-mono text-caption text-slate-600 rounded-lg border border-slate-200 bg-white px-2.5 py-1"
                    data-testid="preflight-plan-digest"
                  >
                    بصمة الخطة (planDigest): {preflight.planDigest.slice(0, 16)}…
                  </span>
                )}
              </div>

              {/* Detailed Metrics Grid */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {/* Column 1: Model, Provider & Spec */}
                <div className="rounded-xl border border-border/80 bg-white p-4 shadow-sm">
                  <h4 className="font-bold text-slate-900 border-b border-border/60 pb-2">
                    المزود ومواصفة التوليد
                  </h4>
                  <dl className="mt-2.5 space-y-1.5 text-caption">
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500">المزود (Provider):</dt>
                      <dd className="font-mono font-medium text-slate-900">
                        {preflight.generationSpec?.provider ??
                          options?.engine.provider ??
                          "غير محدد"}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500">نموذج التوليد:</dt>
                      <dd className="font-mono font-medium text-slate-900">
                        {preflight.generationSpec?.generationModel ??
                          options?.engine.generationModel ??
                          "غير محدد"}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500">نموذج محكّم الجودة:</dt>
                      <dd className="font-mono font-medium text-slate-900">
                        {preflight.generationSpec?.qualityModel ??
                          options?.engine.qualityModel ??
                          "غير محدد"}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500">العدد والصعوبة:</dt>
                      <dd className="font-mono font-medium text-slate-900">
                        {preflight.generationSpec?.targetCount ?? parsedTargetCount}{" "}
                        مرشحات
                        {preflight.generationSpec?.difficulty
                          ? ` · ${preflight.generationSpec.difficulty}`
                          : " · بدون صعوبة مخصصة"}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500">حالة المحرك / المزود الحي:</dt>
                      <dd className="text-slate-900 font-medium">
                        {preflight.engineEnabled ? "المحرك مفعّل" : "المحرك معطّل"} ·{" "}
                        {preflight.liveProviderEnabled
                          ? "المزود الحي مفعّل"
                          : "المزود الحي معطّل"}
                      </dd>
                    </div>
                  </dl>
                </div>

                {/* Column 2: Cost Breakdown */}
                <div
                  className="rounded-xl border border-border/80 bg-white p-4 shadow-sm"
                  data-testid="preflight-cost-breakdown"
                >
                  <h4 className="font-bold text-slate-900 border-b border-border/60 pb-2">
                    تفصيل التكلفة التقديرية
                  </h4>
                  <dl className="mt-2.5 space-y-1.5 text-caption">
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500">تكلفة التوليد الأساسية:</dt>
                      <dd
                        className="font-mono font-medium text-slate-900"
                        data-testid="cost-generation-micros"
                      >
                        {formatSarFromMicros(preflight.generationEstimatedMicros)}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500">
                        مخصص محكّم الجودة الشرطي
                        {preflight.judgeEligible === false
                          ? " (غير مفعّل حالياً)"
                          : " (مفعّل)"}
                        :
                      </dt>
                      <dd
                        className="font-mono font-medium text-slate-900"
                        data-testid="cost-conditional-judge-micros"
                      >
                        {formatSarFromMicros(
                          preflight.conditionalJudgeEstimatedMicros,
                        )}
                      </dd>
                    </div>
                    {preflight.maxJudgeEstimatedMicros !== undefined && (
                      <div className="flex justify-between gap-2">
                        <dt className="text-slate-500">
                          السقف الأقصى لمحكّم الجودة:
                        </dt>
                        <dd className="font-mono text-slate-500">
                          {formatSarFromMicros(preflight.maxJudgeEstimatedMicros)}
                        </dd>
                      </div>
                    )}
                    <div className="flex justify-between gap-2 border-t border-border/60 pt-2 font-semibold">
                      <dt className="text-amber-900">السقف التقديري الإجمالي:</dt>
                      <dd
                        className="font-mono text-amber-700 font-bold"
                        data-testid="cost-total-ceiling"
                      >
                        {validCost
                          ? `${maximumCost.toFixed(4)} ر.س${typeof preflight.totalEstimatedMicros === "number" ? ` (${preflight.totalEstimatedMicros.toLocaleString("en-US")} ميكرو)` : ""}`
                          : "غير متاح"}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500">التسعير معرّف:</dt>
                      <dd className="text-slate-900 font-medium">
                        {preflight.pricingConfigured ? "نعم" : "لا (مفقود)"}
                      </dd>
                    </div>
                  </dl>
                </div>

                {/* Column 3: Budget Constraints */}
                <div
                  className="rounded-xl border border-border/80 bg-white p-4 shadow-sm"
                  data-testid="preflight-budget-constraints"
                >
                  <h4 className="font-bold text-slate-900 border-b border-border/60 pb-2">
                    قيود الميزانية الشهرية والدفعة
                  </h4>
                  <dl className="mt-2.5 space-y-1.5 text-caption">
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500">الفترة المحاسبية:</dt>
                      <dd className="font-mono font-medium text-slate-900">
                        {preflight.budget.periodKey}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500">الرصيد المتاح شهرياً:</dt>
                      <dd className="font-mono text-emerald-700 font-semibold">
                        {formatSarFromMicros(preflight.budget.availableMicros)}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500">السقف الشهري الكلي:</dt>
                      <dd className="font-mono font-medium text-slate-900">
                        {formatSarFromMicros(preflight.budget.capMicros)}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500">ضمن سقف الدفعة الواحدة:</dt>
                      <dd
                        className={
                          preflight.withinBatchCap === false
                            ? "font-semibold text-rose-700"
                            : "text-emerald-700 font-semibold"
                        }
                      >
                        {preflight.withinBatchCap === undefined
                          ? "غير محسوب"
                          : preflight.withinBatchCap
                            ? "نعم (ضمن الحد)"
                            : "لا (يتجاوز سقف الدفعة)"}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500">ضمن الميزانية الشهرية:</dt>
                      <dd
                        className={
                          preflight.withinMonthlyBudget === false
                            ? "font-semibold text-rose-700"
                            : "text-emerald-700 font-semibold"
                        }
                      >
                        {preflight.withinMonthlyBudget === undefined
                          ? "غير محسوب"
                          : preflight.withinMonthlyBudget
                            ? "نعم (ضمن المتاح)"
                            : "لا (يتجاوز الرصيد الشهري)"}
                      </dd>
                    </div>
                  </dl>
                </div>
              </div>

              {/* Creative Plan / Family Distribution Preview */}
              <div
                className="mt-4 rounded-xl border border-border/80 bg-white p-4 shadow-sm"
                data-testid="preflight-creative-plan-section"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-2.5">
                  <div className="flex items-center gap-2">
                    <Layers className="size-4 text-amber-600" />
                    <h4 className="font-bold text-slate-900 text-small">
                      توزيع الخطة الإبداعية والعائلات (Creative Plan Preview)
                    </h4>
                  </div>
                  <span
                    data-testid="preflight-plan-preview-badge"
                    className="rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-caption font-semibold text-amber-800"
                  >
                    معاينة تقديرية قبل الإطلاق (Estimated Preview)
                  </span>
                </div>

                {preflight.generationPlan?.slots && preflight.generationPlan.slots.length > 0 ? (
                  <div className="mt-3 space-y-3">
                    {/* Diversity split summary */}
                    <div className="flex flex-wrap items-center gap-3 text-caption bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                      <div>
                        <span className="text-muted-foreground">الأسئلة المخططة: </span>
                        <span className="font-bold font-mono text-slate-900">
                          {preflight.generationPlan.slots.length}
                        </span>
                      </div>
                      <div className="border-r border-slate-300 pr-3">
                        <span className="text-muted-foreground">استغلال (Exploitation): </span>
                        <span className="font-semibold text-blue-700">
                          {preflight.generationPlan.diversityMetrics?.exploitationCount ??
                            preflight.generationPlan.slots.filter((s) => s.mode === "exploitation").length}{" "}
                          خانة
                        </span>
                      </div>
                      <div className="border-r border-slate-300 pr-3">
                        <span className="text-muted-foreground">استكشاف (Exploration): </span>
                        <span className="font-semibold text-purple-700">
                          {preflight.generationPlan.diversityMetrics?.explorationCount ??
                            preflight.generationPlan.slots.filter((s) => s.mode === "exploration").length}{" "}
                          خانة
                        </span>
                      </div>
                      <div className="border-r border-slate-300 pr-3">
                        <span className="text-muted-foreground">العائلات المتمايزة: </span>
                        <span className="font-semibold text-emerald-700">
                          {preflight.generationPlan.diversityMetrics?.distinctFamiliesCount ??
                            new Set(preflight.generationPlan.slots.map((s) => s.familyKey)).size}
                        </span>
                      </div>
                    </div>

                    {/* Slots distribution list */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                      {preflight.generationPlan.slots.map((slot) => (
                        <div
                          key={slot.slotIndex}
                          data-testid={`preflight-slot-${slot.slotIndex}`}
                          className="rounded-lg border border-slate-200 bg-white p-2.5 text-caption shadow-2xs flex flex-col justify-between"
                        >
                          <div className="flex items-center justify-between gap-1 mb-1.5">
                            <span className="font-mono font-bold text-slate-700 bg-slate-100 px-1.5 py-0.2 rounded text-caption">
                              #{slot.slotIndex + 1}
                            </span>
                            <span
                              className={`rounded-full px-2 py-0.2 text-caption font-semibold border ${
                                slot.mode === "exploration"
                                  ? "border-purple-200 bg-purple-50 text-purple-700"
                                  : "border-blue-200 bg-blue-50 text-blue-700"
                              }`}
                            >
                              {slot.mode === "exploration" ? "استكشاف" : "استغلال"}
                            </span>
                          </div>
                          <div>
                            <div className="font-bold text-slate-900 text-caption">
                              {slot.familyNameAr || slot.familyKey}
                            </div>
                            <div className="font-mono text-caption text-muted-foreground dir-ltr">
                              {slot.familyKey}
                            </div>
                          </div>
                          {slot.cognitiveTask && (
                            <div className="mt-1.5 text-slate-600 text-caption line-clamp-2 border-t border-slate-100 pt-1">
                              {slot.cognitiveTask}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div
                    data-testid="preflight-v1-fallback-note"
                    className="mt-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-caption text-slate-600"
                  >
                    توليد تقليدي V1 (بدون تقسيم مسبق للعائلات الإبداعية) — لم يتم العثور على كتالوج عائلات معتمد لهذا النطاق أو أن التوليد يعمل بالنظام الأساسي.
                  </div>
                )}
              </div>
            </div>
          </details>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3 pt-2" aria-live="polite">
        {preflightPending && <span>جارٍ التحقق من التكلفة…</span>}
        {!preflightPending && preflight && !validCost && <span role="alert">تعذر تحديد الحد الأقصى للتكلفة من الخادم.</span>}
        {!preflightPending && !preflight && error && <button type="button" onClick={() => setPreflightAttempt((value) => value + 1)} className="rounded-xl border px-4 py-2 text-small">إعادة التحقق</button>}
        <button type="button" data-testid="button-submit-job" disabled={!canSubmitJob} onClick={() => void handleSubmitJob()} className="rounded-xl bg-amber-500 px-6 py-3 text-small font-semibold text-white disabled:opacity-40">
          {busy ? "جارٍ تنفيذ الطلب…" : `توليد ${parsedTargetCount || 0} أسئلة${validCost ? ` — حتى ${maximumCost.toFixed(4)} ر.س` : ""}`}
        </button>
        {job && !isTerminalJobStatus(job.status) && !job.cancellationRequested && (
          <button type="button" data-testid="button-cancel-job" onClick={handleCancelJob} disabled={busy !== null} className="rounded-xl border px-4 py-2 text-small">إلغاء الدفعة</button>
        )}
      </div>

      {/* Active Job Status & Handoff Card */}
      {job && (
        <div
          className="rounded-2xl border border-border/80 bg-slate-50/70 p-5 shadow-sm text-caption text-slate-800 space-y-3"
          data-testid="active-job-card"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-slate-900">الدفعة النشطة:</span>
              <span
                className="rounded-lg border border-amber-200 bg-white px-2.5 py-1 font-mono font-bold text-amber-800"
                data-testid="active-job-id"
              >
                {job.jobId}
              </span>
              {jobStatusMeta && (
                <span
                  className={`rounded-full border px-3 py-0.5 text-caption font-semibold ${jobStatusMeta.badgeClass}`}
                  data-testid="active-job-status-badge"
                >
                  {jobStatusMeta.label}
                </span>
              )}
              <span className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-slate-700">
                المرحلة:{" "}
                <strong className="font-mono font-semibold text-slate-900">
                  {PIPELINE_STAGE_LABELS[job.pipelineStage] ??
                    job.pipelineStage}
                </strong>
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                data-testid="button-handoff-candidates"
                disabled={candidateTotal === 0}
                onClick={() => {
                  if (candidateTotal === 0) return;
                  onJobSubmitted?.(job.jobId);
                  onBatchReady?.({
                    jobId: job.jobId,
                    worldKey:
                      job.worldKey ??
                      job.generationSpec?.worldKey ??
                      worldKey,
                    scopeKey:
                      job.scopeKey ??
                      job.generationSpec?.scopeKey ??
                      scopeKey,
                    mechanicKey:
                      job.mechanicKey ??
                      job.generationSpec?.mechanicKey ??
                      mechanicKey,
                  });
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 font-semibold text-white shadow-sm hover:bg-amber-600 transition disabled:cursor-not-allowed disabled:opacity-40"
              >
                <span>فتح المرشحين في مساحة المراجعة ({candidateTotal})</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 pt-1">
            <div className="rounded-xl border border-border/60 bg-white p-3">
              <span className="text-slate-500 block mb-1">الهدف القانوني: </span>
              <span className="font-mono text-slate-900 font-semibold">
                {job.worldKey ?? job.generationSpec?.worldKey ?? worldKey} /{" "}
                {job.scopeKey ?? job.generationSpec?.scopeKey ?? scopeKey} /{" "}
                {job.mechanicKey ??
                  job.generationSpec?.mechanicKey ??
                  mechanicKey}
              </span>
            </div>
            <div className="rounded-xl border border-border/60 bg-white p-3">
              <span className="text-slate-500 block mb-1">المحاولات والنداءات: </span>
              <span className="font-mono text-slate-900">
                محاولات: {job.attempts} · نداءات: {job.providerCalls}
              </span>
            </div>
            <div className="rounded-xl border border-border/60 bg-white p-3">
              <span className="text-slate-500 block mb-1">الإنفاق الفعلي: </span>
              <span className="font-mono text-emerald-700 font-bold">
                {job.spentSar.toFixed(4)} ر.س
              </span>
              {job.outstandingReservedMicros > 0 && (
                <span className="mr-1 font-mono text-amber-700 text-caption block mt-0.5">
                  (محجوز: {formatSarFromMicros(job.outstandingReservedMicros)})
                </span>
              )}
            </div>
            <div className="rounded-xl border border-border/60 bg-white p-3">
              <span className="text-slate-500 block mb-1">تفصيل المرشحين: </span>
              <span className="font-mono text-slate-900">
                {Object.keys(job.candidates ?? {}).length > 0
                  ? Object.entries(job.candidates)
                      .map(([st, cnt]) => `${st}: ${cnt}`)
                      .join(" · ")
                  : "لا يوجد مرشحون بعد"}
              </span>
            </div>
          </div>

          {job.pinnedPlan?.slots && job.pinnedPlan.slots.length > 0 && (
            <div
              className="mt-3 rounded-xl border border-emerald-200 bg-white p-4 shadow-sm"
              data-testid="job-pinned-plan-section"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-2">
                <div className="flex items-center gap-2">
                  <Layers className="size-4 text-emerald-600" />
                  <h4 className="font-bold text-slate-900 text-caption">
                    الخطة الإبداعية المثبتة للدفعة (Pinned Generation Plan)
                  </h4>
                </div>
                <span
                  data-testid="job-pinned-plan-badge"
                  className="rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-0.5 text-caption font-semibold text-emerald-800"
                >
                  خطة مثبتة ومحمية (Pinned Plan)
                </span>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {job.pinnedPlan.slots.map((slot) => (
                  <div
                    key={slot.slotIndex}
                    data-testid={`job-pinned-slot-${slot.slotIndex}`}
                    className="rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-1.5 text-caption flex items-center gap-2"
                  >
                    <span className="font-mono font-bold text-slate-700 bg-white px-1.5 py-0.2 rounded border border-slate-200 text-caption">
                      #{slot.slotIndex + 1}
                    </span>
                    <span className="font-semibold text-slate-800">
                      {slot.familyNameAr || slot.familyKey}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.2 text-caption font-semibold border ${
                        slot.mode === "exploration"
                          ? "border-purple-200 bg-purple-50 text-purple-700"
                          : "border-blue-200 bg-blue-50 text-blue-700"
                      }`}
                    >
                      {slot.mode === "exploration" ? "استكشاف" : "استغلال"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {job.provenanceComplete === false && (
            <p
              className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-rose-800 font-medium"
              data-testid="job-provenance-warning"
            >
              هذه الدفعة القديمة تفتقر إلى مواصفة توليد مكتملة (
              JOB_PROVENANCE_INSUFFICIENT) ولا يمكن تشغيلها حفاظاً على سلامة
              التتبع.
            </p>
          )}

          {job.awaitingReviewReason && (
            <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-amber-900 font-medium">
              سبب التوقف للمراجعة: {job.awaitingReviewReason}
            </p>
          )}

          {job.lastError && (
            <p
              className="rounded-xl border border-rose-200 bg-rose-50 p-3 font-mono text-rose-800"
              data-testid="active-job-error"
            >
              آخر خطأ: {job.lastError}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
