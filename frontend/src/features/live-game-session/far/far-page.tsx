"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore, type ReactNode } from "react";
import { MonitorPlay, Smartphone } from "lucide-react";
import { toast } from "sonner";
import { AkwaanLoader } from "@/components/akwaan/akwaan-loader";
import { ScannableQr } from "@/components/akwaan/scannable-qr";
import { LookButton } from "@/components/look/look-button";
import { LookStage } from "@/components/look/look-stage";
import { buildJoinInvite, shareOrCopy } from "@/lib/share";
import { KeyWordTitle } from "../match/components/key-word-title";
import { FarProblemScreen } from "./far-problem";
import { useWatchedRoom } from "./use-watched-room";
import { farPageUrl } from "./viewer-link-api";

/** A screen held in the hand: narrow, or a phone on its side. */
const IN_HAND = "(max-width: 767px), (max-height: 480px)";

function useInHand() {
  return useSyncExternalStore(
    (notify) => {
      const media = window.matchMedia(IN_HAND);
      media.addEventListener("change", notify);
      return () => media.removeEventListener("change", notify);
    },
    () => window.matchMedia(IN_HAND).matches,
    () => false,
  );
}

/** A far friend's link: which way they will play. */
export function FarPage({ token }: { token: string }) {
  const router = useRouter();
  const { room, problem, retry } = useWatchedRoom(token);
  const inHand = useInHand();
  const [secondScreen, setSecondScreen] = useState(false);

  if (problem) return <FarProblemScreen problem={problem} onAgain={retry} />;
  if (!room) {
    return (
      <Page>
        <AkwaanLoader label="نجهّز المباراة..." />
      </Page>
    );
  }
  const openHere = () =>
    router.push(`/far/${encodeURIComponent(token)}/screen`);

  if (!secondScreen) {
    return (
      <Page>
        <KeyWordTitle
          text="كيف تبي تلعب؟"
          className="text-[38px] sm:text-[48px]"
        />
        <div className="grid w-full max-w-[720px] gap-4 sm:grid-cols-2">
          <Choice
            icon={<MonitorPlay className="size-10" aria-hidden />}
            title="على شاشة ثانية"
            line="تطلع لك شاشة المباراة على لابتوب أو آيباد أو تلفزيون، وتجاوب من جوالك."
            testId="far-second-screen"
            onPick={() => setSecondScreen(true)}
          />
          <Choice
            icon={<Smartphone className="size-10" aria-hidden />}
            title="كل شي على جوالي"
            line="قريب"
            testId="far-on-phone"
          />
        </div>
      </Page>
    );
  }

  const invite = room.joinCode ? buildJoinInvite(room.joinCode) : undefined;
  if (inHand) {
    const url = farPageUrl(token);
    const send = async () => {
      const outcome = await shareOrCopy({
        title: "شاشة المباراة في أكوان",
        text: "افتحه على الشاشة الثانية",
        url,
      });
      if (outcome === "copied") toast.success("نسخنا الرابط");
      else if (outcome === "failed") toast.error("ما قدرنا نشارك الرابط.");
    };
    return (
      <Page testId="far-other-device">
        <KeyWordTitle
          text="افتحه على الشاشة الثانية"
          className="text-[32px] leading-[44px]"
        />
        <p className="m-0 max-w-[340px] text-[19px] leading-[29px] text-[color:var(--look-on-soft)]">
          آيباد؟ صوّر الباركود بكاميرته. لابتوب أو تلفزيون؟ أرسل الرابط لنفسك
          وافتحه هناك.
        </p>
        <div className="size-[190px] rounded-[24px] bg-white p-3.5">
          <ScannableQr
            value={url}
            fluid
            enlargedTitle="كبّر الباركود"
            dialogTitle="صوّره بالشاشة الثانية"
            className="rounded-none border-0 p-0 hover:shadow-none"
          />
        </div>
        <div className="flex w-full max-w-[340px] flex-col gap-2.5">
          <LookButton onClick={() => void send()}>أرسل الرابط</LookButton>
          {invite && (
            <LookButton asChild tone="cream" className="no-underline">
              <Link href={new URL(invite.url).pathname}>
                ادخل اللعب بهالجوال
              </Link>
            </LookButton>
          )}
          <LookButton tone="quiet" onClick={openHere} className="text-[18px]">
            افتح الشاشة هنا
          </LookButton>
        </div>
      </Page>
    );
  }

  return (
    <Page testId="far-this-device">
      <KeyWordTitle
        text={invite ? "ادخل اللعب بجوالك" : "شاشتك جاهزة"}
        className="text-[38px] sm:text-[48px]"
      />
      {invite && (
        <>
          <p className="m-0 text-[21px] leading-[32px] text-[color:var(--look-on-soft)]">
            امسح الباركود واختر فريقك. منه تجاوب، وهنا تشوف.
          </p>
          <div className="size-[260px] rounded-[28px] bg-white p-4">
            <ScannableQr
              value={invite.url}
              fluid
              className="rounded-none border-0 p-0 hover:shadow-none"
            />
          </div>
          <strong
            dir="ltr"
            className="font-question text-[28px] leading-[36px] tracking-[4px] text-[color:var(--look-gold)]"
          >
            {room.joinCode}
          </strong>
        </>
      )}
      {/* This tap is also what lets the browser play the match's sounds. */}
      <LookButton
        data-testid="far-open-screen"
        onClick={openHere}
        className="min-h-[62px] min-w-[280px] text-[26px]"
      >
        افتح الشاشة
      </LookButton>
    </Page>
  );
}

function Page({ children, testId }: { children: ReactNode; testId?: string }) {
  return (
    <LookStage
      data-testid={testId ?? "far-page"}
      className="flex min-h-dvh flex-col font-play"
    >
      <main
        dir="rtl"
        className="flex flex-1 flex-col items-center justify-center gap-5 px-5 py-8 text-center"
      >
        {children}
      </main>
    </LookStage>
  );
}

/** One way to play. Without `onPick` it is on its way and cannot be chosen. */
function Choice({
  icon,
  title,
  line,
  testId,
  onPick,
}: {
  icon: ReactNode;
  title: string;
  line: string;
  testId: string;
  onPick?: () => void;
}) {
  return (
    <button
      type="button"
      data-testid={testId}
      disabled={!onPick}
      onClick={onPick}
      className="flex min-h-[170px] flex-col items-center justify-center gap-2.5 rounded-[28px] bg-[var(--look-surface-2)] p-5 text-white transition-colors hover:bg-[var(--look-surface-3)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--look-gold)] disabled:opacity-55 disabled:hover:bg-[var(--look-surface-2)]"
    >
      <span className="text-[color:var(--look-gold)]">{icon}</span>
      <strong className="text-[27px] font-normal leading-[38px] [font-family:var(--look-title-font)]">
        {title}
      </strong>
      <span className="text-[18px] leading-[27px] text-[color:var(--look-on-soft)]">
        {line}
      </span>
    </button>
  );
}
