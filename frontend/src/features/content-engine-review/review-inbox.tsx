"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { Check, ExternalLink, RotateCcw, Undo2, X } from "lucide-react";

import {
  AdminButton,
  AdminCard,
  AdminErrorBanner,
  AdminInput,
  AdminSelect,
} from "@/components/admin";
import { getMediaUrl } from "@/lib/api/media-url";
import { cn } from "@/lib/utils";
import * as api from "./api";
import {
  CandidateQuestionView,
  gameplaySlot,
  isAudioSlot,
  pictureOf,
  sourcesOf,
} from "./candidate-question-view";
import { MISSING_DISPLAY_NAME, useEngineNames } from "./engine-names";
import { OWNER_REJECT_REASONS, type OwnerRejectReason } from "./reject-reasons";
import { CANDIDATE_URL_PARAM } from "./review-navigation";
import type { InboxEntry, ReviewCandidate } from "./types";
import { INBOX_QUERY } from "./use-inbox-count";
import { useInboxDecisions } from "./use-inbox-decisions";

/** Cards asked for at once, and how few may be left before asking again. */
const CARDS_PER_LOAD = 5;
const CARDS_LEFT = 2;

const LOAD_ERROR = "ما قدرنا نجيب الأسئلة.";

const REFUSALS: Record<string, string> = {
  HISTORICAL_DUPLICATE_OR_OVERLAP: "فيه سؤال ثاني مثله.",
  DUPLICATE_IN_BATCH: "فيه سؤال ثاني مثله في نفس الدفعة.",
  OVERLAP_ACKNOWLEDGMENT_REQUIRED: "يشبه سؤال ثاني.",
  OVERLAP_EVIDENCE_UNVERIFIABLE: "يشبه سؤال ثاني.",
  DUPLICATE_ACCEPTED_ANSWER: "فيه إجابة مقبولة مكررة.",
  APPROVED_CONTENT_CHANGED: "السؤال تغيّر بعد ما قبلته.",
  MEDIA_NOT_READY: "الصورة أو حقوقها مو جاهزة.",
};

/** One proven repeat or possible one, wherever the other question is. */
const refusalOf = (code: string): string | undefined =>
  REFUSALS[code] ??
  (/^DUPLICATE_(HISTORICAL_|APPROVED_CANDIDATE)/.test(code)
    ? "فيه سؤال ثاني مثله."
    : code.startsWith("POTENTIAL_OVERLAP_")
      ? "يشبه سؤال ثاني."
      : undefined);

/** A server refusal in the owner's words: no codes and no English sentences. */
function refusalText(message: string | undefined, code?: string): string {
  const known = code && refusalOf(code);
  if (known) return known;
  const plain = (message ?? "").replace(/\s*\([A-Z0-9_, ]+\)/g, "").trim();
  return /^[^A-Za-z]*[\u0600-\u06FF]/.test(plain) ? plain : "ما عدّى الفحص الأخير قبل النشر.";
}

/**
 * صندوق المراجعة: every question that waits for the owner, one at a time
 * (engine autopilot, phase 1 §5.4). The server gives the order once; after
 * that a decision only takes a question out of this list, and one that was not
 * saved goes to its end, so nothing the owner is about to read ever moves.
 */
export function ReviewInbox() {
  const client = useQueryClient();
  const names = useEngineNames();
  const [status, setStatus] = useState<"loading" | "error" | "ready">("loading");
  /** Every question of the last load, for the filters. */
  const [loaded, setLoaded] = useState<InboxEntry[]>([]);
  const [queue, setQueue] = useState<InboxEntry[]>([]);
  const [cards, setCards] = useState<ReadonlyMap<string, ReviewCandidate>>(() => new Map());
  const [cardsFailed, setCardsFailed] = useState(false);
  const [asking, setAsking] = useState(false);
  /** Why a decision taken here was not saved. */
  const [refusals, setRefusals] = useState<ReadonlyMap<string, string>>(() => new Map());
  const [worldKey, setWorldKey] = useState("");
  const [mechanicKey, setMechanicKey] = useState("");
  /** Questions decided here and not known to be saved, by id. */
  const decided = useRef(new Map<string, { entry: InboxEntry; kind: "accept" | "reject" }>());
  const decidedSinceLoad = useRef(false);

  const load = useCallback(async () => {
    try {
      const { entries } = await client.fetchQuery({ ...INBOX_QUERY, staleTime: 0 });
      setLoaded(entries);
      setQueue(entries);
      setCards(new Map());
      setRefusals(new Map());
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }, [client]);
  useEffect(() => {
    void load();
  }, [load]);

  const { decide, undo, held, saving } = useInboxDecisions({
    onSaved: (candidateId) => {
      const saved = decided.current.get(candidateId);
      decided.current.delete(candidateId);
      // The menu's number, without asking for the whole inbox after every tap.
      client.setQueryData<Awaited<ReturnType<typeof api.getInbox>>>(INBOX_QUERY.queryKey, (inbox) =>
        inbox && saved && inbox.entries.some((entry) => entry.candidateId === candidateId)
          ? {
              entries: inbox.entries.filter((entry) => entry.candidateId !== candidateId),
              counts: {
                ...inbox.counts,
                [saved.entry.section]: Math.max(0, inbox.counts[saved.entry.section] - 1),
              },
            }
          : inbox,
      );
    },
    onFailed: ({ candidateId }, reason) => {
      const failed = decided.current.get(candidateId);
      if (!failed) return;
      decided.current.delete(candidateId);
      setRefusals((current) => new Map(current).set(candidateId, reason));
      // Its card is asked for again: part of the accept may have been recorded,
      // or all of it, and then the question is no longer in the inbox.
      setCards((current) => {
        const next = new Map(current);
        next.delete(candidateId);
        return next;
      });
      setQueue((current) => [
        ...current,
        // Only an accept can be tried again: «جرّب مرة ثانية» publishes.
        failed.kind === "accept" ? { ...failed.entry, section: "publish_failed" } : failed.entry,
      ]);
    },
  });

  const visible = useMemo(
    () =>
      queue.filter(
        (entry) =>
          (!worldKey || entry.worldKey === worldKey) &&
          (!mechanicKey || entry.mechanicKey === mechanicKey),
      ),
    [queue, worldKey, mechanicKey],
  );
  const current = visible[0];
  const card = current && cards.get(current.candidateId);

  // Cards ahead of the owner, a few at a time.
  const missing = visible.filter((entry) => !cards.has(entry.candidateId));
  const firstMissing = visible.findIndex((entry) => !cards.has(entry.candidateId));
  const wanted =
    firstMissing >= 0 && firstMissing <= CARDS_LEFT
      ? missing.slice(0, CARDS_PER_LOAD).map((entry) => entry.candidateId).join(",")
      : "";
  useEffect(() => {
    if (!wanted || asking || cardsFailed) return;
    const ids = wanted.split(",");
    setAsking(true);
    api
      .getInboxCards(ids)
      .then((rows) => {
        const found = new Set(rows.map((row) => row.candidateId));
        setCards((existing) => new Map([...existing, ...rows.map((row) => [row.candidateId, row] as const)]));
        // One the server no longer lists was decided somewhere else.
        setQueue((entries) =>
          entries.filter((entry) => !ids.includes(entry.candidateId) || found.has(entry.candidateId)),
        );
      })
      .catch(() => setCardsFailed(true))
      .finally(() => setAsking(false));
  }, [wanted, asking, cardsFailed]);

  // The next picture is fetched while this one is being judged.
  const nextCard = visible[1] && cards.get(visible[1].candidateId);
  const nextPicture =
    nextCard && !isAudioSlot(gameplaySlot(nextCard), nextCard) ? pictureOf(nextCard) : null;
  useEffect(() => {
    if (nextPicture) new Image().src = getMediaUrl(nextPicture);
  }, [nextPicture]);

  // Finished: look once for what arrived meanwhile, or was edited elsewhere.
  const finished = status === "ready" && queue.length === 0 && !held && saving === 0;
  useEffect(() => {
    if (!finished || !decidedSinceLoad.current) return;
    decidedSinceLoad.current = false;
    void load();
  }, [finished, load]);

  const take = (kind: "accept" | "reject", reason?: OwnerRejectReason, note?: string) => {
    if (!current || !card) return;
    decided.current.set(current.candidateId, { entry: current, kind });
    decidedSinceLoad.current = true;
    setQueue((entries) => entries.filter((entry) => entry.candidateId !== current.candidateId));
    if (kind === "reject" && reason) decide({ kind, candidate: card, reason, note });
    else decide({ kind: "accept", candidate: card });
  };

  const takeBack = () => {
    const candidate = undo();
    const back = candidate && decided.current.get(candidate.candidateId);
    if (!candidate || !back) return;
    decided.current.delete(candidate.candidateId);
    setCards((existing) => new Map(existing).set(candidate.candidateId, candidate));
    setQueue((entries) => [back.entry, ...entries]);
    if (worldKey && back.entry.worldKey !== worldKey) setWorldKey("");
    if (mechanicKey && back.entry.mechanicKey !== mechanicKey) setMechanicKey("");
  };

  const retryLoad = () => {
    if (status === "error") {
      setStatus("loading");
      void load();
    }
    setCardsFailed(false);
  };

  // A name is only missing once the names themselves have arrived.
  const named = (name: string | null) => name ?? (names.worlds.length ? MISSING_DISPLAY_NAME : "…");
  const optionsOf = (key: "worldKey" | "mechanicKey", name: (value: string) => string | null) =>
    [...new Set(loaded.map((entry) => entry[key]))].map((value) => (
      <option key={value} value={value}>
        {named(name(value))}
      </option>
    ));

  const failed = status === "error" || (cardsFailed && !card);
  const empty = status === "ready" && !current;

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="sr-only">صندوق المراجعة</h1>
      <header className="mb-3 space-y-2">
        <p className="text-lead font-black text-brand-navy" aria-live="polite">
          {status === "ready" ? `تنتظرك: ${visible.length}` : "تنتظرك: …"}
        </p>
        <div className="grid grid-cols-2 gap-2">
          <AdminSelect
            aria-label="العالم"
            className="min-h-12"
            value={worldKey}
            onChange={(event) => setWorldKey(event.target.value)}
          >
            <option value="">كل العوالم</option>
            {optionsOf("worldKey", names.world)}
          </AdminSelect>
          <AdminSelect
            aria-label="التحدي"
            className="min-h-12"
            value={mechanicKey}
            onChange={(event) => setMechanicKey(event.target.value)}
          >
            <option value="">كل التحديات</option>
            {optionsOf("mechanicKey", names.mechanic)}
          </AdminSelect>
        </div>
      </header>

      {failed ? (
        <AdminErrorBanner message={LOAD_ERROR} retryLabel="إعادة المحاولة" onRetry={retryLoad} />
      ) : empty ? (
        <AdminCard className="py-10 text-center text-body">
          <p>ما فيه شي ينتظرك.</p>
          {queue.length > 0 && (
            <AdminButton
              className="mt-4 min-h-12"
              onClick={() => {
                setWorldKey("");
                setMechanicKey("");
              }}
            >
              اعرض الكل
            </AdminButton>
          )}
        </AdminCard>
      ) : !current || !card ? (
        <AdminCard className="py-10 text-center text-body text-brand-slate">جارٍ التحميل…</AdminCard>
      ) : (
        <InboxQuestion
          key={current.candidateId}
          card={card}
          place={[
            named(names.world(current.worldKey)),
            named(names.scope(current.scopeKey, current.worldKey)),
            named(names.mechanic(current.mechanicKey)),
          ].join(" · ")}
          problem={problemOf(current, card, refusals.get(current.candidateId))}
        />
      )}

      <InboxBar
        key={current && card ? `decide-${current.candidateId}` : "idle"}
        entry={failed || !card ? undefined : current}
        hasDraft={Boolean(card?.publishedContentItemId)}
        hopeless={current?.section === "publish_failed" && card?.publishFailure?.retry === false}
        onAccept={() => take("accept")}
        onReject={(reason, note) => take("reject", reason, note)}
        onUndo={held ? takeBack : undefined}
      />
    </div>
  );
}

/** The one line that says why this question is not a plain «قبول». */
function problemOf(entry: InboxEntry, card: ReviewCandidate, refusal?: string): string | null {
  if (entry.section === "publish_failed") {
    const failure = card.publishFailure;
    // The stored code names the stored refusal, not a network error on top of it.
    if (refusal && refusal !== failure?.message) return refusalText(refusal);
    return failure ? refusalText(failure.message, failure.code) : "قبلته قبل وما انتشر.";
  }
  if (refusal) return refusalText(refusal);
  if (entry.section === "needs_work") {
    const reason = card.reviewEligibility?.quickReview?.reasons?.[0];
    return reason ? refusalText(reason) : null;
  }
  return null;
}

function InboxQuestion({
  card,
  place,
  problem,
}: {
  card: ReviewCandidate;
  place: string;
  problem: string | null;
}) {
  const picture = pictureOf(card);
  const audio = isAudioSlot(gameplaySlot(card), card);
  const sources = sourcesOf(card);

  // Each question starts from its top, wherever the last one was left.
  useEffect(() => {
    document.documentElement.scrollTop = 0;
  }, []);

  return (
    <AdminCard className="space-y-3">
      <p className="text-small text-brand-slate">{place}</p>
      {problem && (
        <p role="status" className="rounded-xl bg-brand-gold-tint px-3 py-2 text-body font-bold text-brand-bronze">
          {problem}
        </p>
      )}
      {card.searchContradiction && <SearchWarning sources={card.searchContradiction.sources} />}
      {picture &&
        (audio ? (
          <audio controls preload="metadata" src={getMediaUrl(picture)} className="w-full" />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={getMediaUrl(picture)}
            alt="صورة السؤال"
            className="max-h-[45dvh] w-full rounded-xl bg-muted object-contain"
          />
        ))}
      <div className="flex flex-col gap-3 text-lead [overflow-wrap:anywhere]">
        <CandidateQuestionView candidate={card} showOptions />
      </div>
      {sources.length > 0 && (
        <details>
          <summary className="flex min-h-12 cursor-pointer items-center text-body font-bold">المصدر</summary>
          <ul className="space-y-2 pb-1">
            {sources.map((source) => (
              <li key={source.url} className="text-small">
                <a
                  href={source.url}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="inline-flex min-h-12 items-center font-bold underline"
                >
                  {source.name}
                </a>
                {source.excerpt && (
                  <p dir="auto" className="text-brand-slate [overflow-wrap:anywhere]">
                    {source.excerpt}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </details>
      )}
    </AdminCard>
  );
}

/**
 * What the automated search found against the answer, in its own words. It is
 * sometimes wrong, so this never says the answer is: the owner reads and decides.
 */
function SearchWarning({
  sources,
}: NonNullable<ReviewCandidate["searchContradiction"]>) {
  const titleId = useId();
  return (
    <section
      aria-labelledby={titleId}
      className="rounded-xl border-2 border-brand-bronze bg-brand-gold-tint px-3 py-2"
    >
      <h2 id={titleId} className="text-body font-bold text-brand-bronze">
        البحث لقى كلام يخالف الجواب
      </h2>
      {sources.length > 0 && (
        // Long pages scroll in here, so the question stays near the top; the
        // source comes first so a long text never hides it.
        <ul tabIndex={0} aria-label="كلام المصادر" className="mt-1 max-h-40 space-y-2 overflow-y-auto">
          {sources.map((source, index) => (
            <li key={index} className="text-small text-brand-navy">
              {source.url && /^https?:\/\//i.test(source.url) ? (
                <a
                  href={source.url}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="inline-flex min-h-12 items-center font-bold underline"
                >
                  {source.name ?? source.url.split("/")[2]}
                </a>
              ) : (
                source.name && <p className="font-bold">{source.name}</p>
              )}
              <p dir="auto" className="[overflow-wrap:anywhere]">
                {source.excerpt}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/**
 * The decision, always under the thumb. Remounted for every question, so open
 * reasons and a typed note never carry over to the next one.
 */
function InboxBar({
  entry,
  hasDraft,
  hopeless,
  onAccept,
  onReject,
  onUndo,
}: {
  entry: InboxEntry | undefined;
  /** Accepted, with a content item that is not published: the server refuses to reject it. */
  hasDraft: boolean;
  /** Refused by a rule about the question itself: the same accept fails again. */
  hopeless: boolean;
  onAccept: () => void;
  onReject: (reason: OwnerRejectReason, note: string) => void;
  onUndo?: () => void;
}) {
  const [reasonsOpen, setReasonsOpen] = useState(false);
  const [note, setNote] = useState("");
  if (!entry && !onUndo) return null;

  const big = "min-h-14 flex-1 text-lead";
  const openIt = entry && (
    <Link
      href={`/admin/content-engine?surface=review&${CANDIDATE_URL_PARAM}=${encodeURIComponent(entry.candidateId)}`}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-[10px] border-2 border-brand-navy bg-white px-3 font-bold text-brand-navy hover:bg-brand-lavender",
        big,
      )}
    >
      <ExternalLink className="size-5" aria-hidden />
      افتحه وكمّله
    </Link>
  );
  return (
    <>
      {/* The room the fixed bar covers, so the end of a long question can be read. */}
      <div aria-hidden className={reasonsOpen ? "h-80" : "h-44"} />
      <div className="fixed bottom-0 end-0 start-0 z-20 border-t-2 border-brand-navy bg-white px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 lg:start-[248px]">
        <div className="mx-auto max-w-2xl space-y-2">
          {/* Above the decision: a quick second tap must never land on it. */}
          {onUndo && (
            <AdminButton className="min-h-12 w-full border-transparent" onClick={onUndo}>
              <Undo2 className="size-5" aria-hidden />
              تراجع
            </AdminButton>
          )}
          {entry && reasonsOpen && (
            <>
              <AdminInput
                aria-label="ملاحظة (اختياري)"
                placeholder="ملاحظة (اختياري)"
                className="min-h-12"
                maxLength={300}
                value={note}
                onChange={(event) => setNote(event.target.value)}
              />
              <div role="group" aria-label="سبب الرفض" className="flex flex-wrap gap-2">
                {OWNER_REJECT_REASONS.map((reason) => (
                  <AdminButton
                    key={reason.key}
                    className="min-h-12 grow px-3"
                    onClick={() => onReject(reason, note)}
                  >
                    {reason.label}
                  </AdminButton>
                ))}
              </div>
            </>
          )}
          {entry && (
            <div className="flex gap-3">
              {hasDraft ? (
                openIt
              ) : (
                <AdminButton
                  variant="destructive"
                  className={big}
                  aria-expanded={reasonsOpen}
                  onClick={() => setReasonsOpen((open) => !open)}
                >
                  <X className="size-5" aria-hidden />
                  رفض
                </AdminButton>
              )}
              {entry.section === "needs_work" || hopeless ? (
                !hasDraft && openIt
              ) : (
                <AdminButton variant="primary" className={big} onClick={onAccept}>
                  {entry.section === "publish_failed" ? (
                    <>
                      <RotateCcw className="size-5" aria-hidden />
                      جرّب مرة ثانية
                    </>
                  ) : (
                    <>
                      <Check className="size-5" aria-hidden />
                      قبول
                    </>
                  )}
                </AdminButton>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
