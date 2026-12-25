"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { AdminButton, AdminCard, AdminInput } from "@/components/admin";
import {
  getMediaFetchService,
  linkMediaFetchService,
  revokeMediaFetchService,
  type MediaFetchServiceStatus,
} from "./api";
import { ARABIC } from "./engine-blockers";
import { extractApiError } from "./job-status-helpers";

/**
 * The owner's machine brings the YouTube clips, because YouTube refuses the
 * server. When it stopped (2026-12-22) Admin only said «بانتظار الجلب» for
 * days; here it says what is wrong and what to do.
 */

const QUERY_KEY = ["content-engine-media-fetch-service"];
const CODE = /^[0-9a-f]{64}$/;
const NOT_SAVED = "ما انحفظ التغيير. جرّب مرة ثانية.";

const useService = () =>
  useQuery({
    queryKey: QUERY_KEY,
    queryFn: getMediaFetchService,
    staleTime: 30_000,
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
  });

const when = (at: string) =>
  new Intl.DateTimeFormat("ar-SA-u-ca-gregory-nu-latn", { dateStyle: "medium", timeStyle: "short" }).format(
    new Date(at),
  );

/** What the machine is doing, in one or two sentences. */
export function serviceWords({ state, lastSeenAt }: MediaFetchServiceStatus): string {
  switch (state) {
    case "ok":
      return "شغّالة، وتجيب المقاطع لحالها.";
    case "silent":
      return `جهازك ما عاد يرد${lastSeenAt ? ` من ${when(lastSeenAt)}` : ""}. تأكد إنه شغّال ومتصل بالنت.`;
    case "refused":
      return "جهازك يحاول والموقع يرفضه، لأن الربط اللي عنده قديم. اربطه من جديد.";
    case "never-seen":
      return "انربط جهازك، بس ما وصل منه شي للحين. تأكد إن الخدمة شغّالة عليه.";
    case "not-linked":
      return "جهازك مو مربوط، فما فيه أحد يجيب المقاطع.";
  }
}

const waitingWords = (waiting: number) => (waiting ? ` أسئلة تنتظر صوتها: ${waiting}.` : "");

/** For the review pages: nothing while it works, or while nobody needs it. */
export function MediaFetchServiceNotice() {
  const { data } = useService();
  if (!data || data.state === "ok" || !data.waiting) return null;
  return (
    <p role="alert" className="mb-4 rounded-xl bg-brand-gold-tint px-3 py-2 text-body font-bold text-brand-bronze">
      {serviceWords(data)}
      {waitingWords(data.waiting)}{" "}
      <Link href="/admin/content-engine?surface=generate" className="underline">
        خدمة المقاطع
      </Link>
    </p>
  );
}

/** Its state, and the link: made with the code the machine printed, or revoked. */
export function MediaFetchServicePanel() {
  const client = useQueryClient();
  const query = useService();
  const [code, setCode] = useState("");
  const [sure, setSure] = useState(false);
  const change = useMutation({
    mutationFn: (send: () => Promise<MediaFetchServiceStatus>) => send(),
    onSuccess: async (status) => {
      await client.cancelQueries({ queryKey: QUERY_KEY });
      client.setQueryData(QUERY_KEY, status);
      setCode("");
      setSure(false);
    },
  });
  const status = query.data;
  // The page can be newer than the server for a few minutes.
  if (query.isError && extractApiError(query.error, "").status === 404) return null;

  const typed = code.trim().toLowerCase();
  const { message } = extractApiError(change.error, NOT_SAVED);
  return (
    <AdminCard
      aria-labelledby="media-fetch-service-heading"
      data-testid="media-fetch-service"
      className="mb-6 space-y-3 text-brand-navy"
    >
      <h2 id="media-fetch-service-heading" className="font-display text-h3 font-black">
        خدمة المقاطع
      </h2>
      {status && (
        <p className="text-body">
          {serviceWords(status)}
          {waitingWords(status.waiting)}
        </p>
      )}
      {query.isError && <p className="text-small font-semibold text-brand-bronze">ما قدرنا نقرأ حالة خدمة المقاطع</p>}
      {status && (
        <form
          className="flex flex-wrap items-end gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            if (CODE.test(typed)) change.mutate(() => linkMediaFetchService(typed));
          }}
        >
          <label className="min-w-0 grow space-y-1 text-small font-bold">
            رمز الربط
            <AdminInput
              dir="ltr"
              autoComplete="off"
              placeholder="الصق الرمز اللي طلع في جهازك"
              value={code}
              onChange={(event) => setCode(event.target.value)}
            />
          </label>
          <AdminButton type="submit" disabled={!CODE.test(typed) || change.isPending}>
            {status.linked ? "اربط من جديد" : "اربط"}
          </AdminButton>
          {status.linked && (
            <AdminButton
              type="button"
              variant="destructive"
              disabled={change.isPending}
              onClick={() => (sure ? change.mutate(revokeMediaFetchService) : setSure(true))}
            >
              {sure ? "أكيد، ألغِه" : "ألغِ الربط"}
            </AdminButton>
          )}
        </form>
      )}
      {change.isError && (
        <p role="alert" className="text-small font-semibold text-brand-bronze">
          {ARABIC.test(message) ? message : NOT_SAVED}
        </p>
      )}
    </AdminCard>
  );
}
