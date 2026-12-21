"use client";

import { useRef, useState } from "react";

import { SUPPORT_EMAIL } from "@/lib/support";

import {
  consentToKeepVoiceClip,
  resolveLiveSessionAuthToken,
} from "../api/live-session-api";

/**
 * Names the wording below. Change the words, and this changes too, here and in
 * the backend's `VOICE_CLIP_CONSENT_VERSIONS`: a saved clip records which one
 * its player said yes to.
 */
export const VOICE_CLIP_CONSENT_VERSION = "2026-12-22";

const BUTTON =
  "box-border flex h-11 flex-1 items-center justify-center rounded-full border-[2.5px] border-[hsl(var(--brand-navy))] bg-white font-play text-[17px] font-bold text-[hsl(var(--brand-navy))] disabled:opacity-60";

/**
 * Asked at the reveal, on the phone that recorded the take and nowhere else.
 * No answer is a no: nothing is sent, and the take expires by itself.
 */
export function VoiceClipConsent({
  sessionId,
  clipId,
}: {
  sessionId: string;
  clipId: string;
}) {
  const [state, setState] = useState<
    "asking" | "sending" | "failed" | "saved" | "declined" | "gone"
  >("asking");
  const sent = useRef(false);

  const agree = async () => {
    const credential = resolveLiveSessionAuthToken(sessionId, true);
    if (sent.current) return;
    if (!credential) {
      setState("failed");
      return;
    }
    sent.current = true;
    setState("sending");
    try {
      await consentToKeepVoiceClip(
        sessionId,
        credential,
        clipId,
        VOICE_CLIP_CONSENT_VERSION,
      );
      setState("saved");
    } catch (error) {
      sent.current = false;
      const status = (error as { response?: { status?: number } })?.response
        ?.status;
      setState(status === 410 ? "gone" : "failed");
    }
  };

  const settled = {
    saved: "وصلت موافقتك، وحفظنا صوتك.",
    declined: "ما راح نحفظ صوتك.",
    gone: "راح التسجيل قبل ما نحفظه.",
  } as const;
  if (state === "saved" || state === "declined" || state === "gone") {
    return (
      <p
        role="status"
        data-testid="voice-clip-consent-settled"
        className="m-0 text-[15px] font-medium leading-6 text-brand-slate"
      >
        {settled[state]}
      </p>
    );
  }

  return (
    <section
      data-testid="voice-clip-consent"
      aria-label="نحفظ صوتك؟"
      className="rounded-[18px] border-2 border-[hsl(var(--brand-navy))] bg-white px-3.5 py-2.5"
    >
      <p className="m-0 text-[16px] font-bold leading-7">
        نحفظ صوتك وننشره في حسابات أكوان؟
      </p>
      <p className="m-0 mt-0.5 text-[13px] leading-5 text-brand-slate">
        «إيه» تعني إن عمرك 18 سنة أو أكثر. وتقدر تطلب حذفه متى ما بغيت:{" "}
        <bdi dir="ltr">{SUPPORT_EMAIL}</bdi>
      </p>
      <div className="mt-2 flex gap-2.5">
        <button
          type="button"
          data-testid="voice-clip-consent-yes"
          disabled={state === "sending"}
          onClick={() => void agree()}
          className={BUTTON}
        >
          إيه، انشروه
        </button>
        <button
          type="button"
          data-testid="voice-clip-consent-no"
          disabled={state === "sending"}
          onClick={() => setState("declined")}
          className={BUTTON}
        >
          لا
        </button>
      </div>
      {state === "failed" && (
        <p role="alert" className="m-0 mt-1.5 text-[13px] font-bold leading-5">
          ما قدرنا نحفظه. جرّب مرة ثانية.
        </p>
      )}
    </section>
  );
}
