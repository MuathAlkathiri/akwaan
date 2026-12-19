"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { WorldRays } from "@/components/akwaan/world-rays";
import { TeamMascot } from "@/features/live-game-session/match/components/stage/team-mascot";
import { downloadBlob, shareImageOrDownload, shareOrCopy } from "@/lib/share";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { cn } from "@/lib/utils";
import { TrialButton, useScreen } from "./challenges/shared";
import type { TrialPack } from "./pack";
import type { TrialResult } from "./rules";
import type { TrialEvent } from "./track";
import { renderTrialCardPng, trialShareText } from "./trial-card-image";

const SITE_LABEL = `${new URL(SITE_URL).host}/try`;

const WHITE_BUTTON =
  "box-border flex h-[clamp(46px,7.6dvh,60px)] w-full flex-none items-center justify-center rounded-[22px] border-[3px] border-brand-navy bg-white text-[21px] font-bold text-brand-navy no-underline shadow-[4px_5px_0_hsl(var(--brand-navy))] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_2px_0_hsl(var(--brand-navy))]";
const TEXT_BUTTON =
  "min-h-[44px] px-3 text-[18px] font-bold text-brand-navy underline decoration-2 underline-offset-[6px]";

/**
 * How the trial went. `result` is this run; `shared` is the first run on this
 * phone, and the only one that leaves it: everyone answers the same questions,
 * so a second go does not count.
 */
export function ResultScreen({
  pack,
  result,
  shared,
  onReplay,
  onEvent,
}: {
  pack: TrialPack;
  result: TrialResult;
  shared: TrialResult;
  onReplay: () => void;
  onEvent: (event: TrialEvent) => void;
}) {
  const opponentName = pack.opponent.name;
  // Drawn before it is asked for: a share sheet only opens inside the tap.
  const [card, setCard] = useState<Blob | null | undefined>(undefined);
  const [cardUrl, setCardUrl] = useState<string>();
  const [notice, setNotice] = useState("");
  const [withFriends, setWithFriends] = useState(false);
  useScreen(withFriends ? "friends" : cardUrl ? "card" : "result");

  useEffect(() => {
    let current = true;
    renderTrialCardPng({
      result: shared,
      opponentName,
      siteLabel: SITE_LABEL,
    })
      .catch(() => null)
      .then((blob) => current && setCard(blob));
    return () => {
      current = false;
    };
  }, [shared, opponentName]);

  useEffect(
    () => () => {
      if (cardUrl) URL.revokeObjectURL(cardUrl);
    },
    [cardUrl],
  );

  const tell = (outcome: string) =>
    setNotice(
      outcome === "copied"
        ? "انتسخ النص والرابط"
        : outcome === "failed"
          ? "ما قدرنا نشاركها، جرّب مرة ثانية"
          : "",
    );

  const publish = async () => {
    const message = {
      title: SITE_NAME,
      text: trialShareText(shared, opponentName),
      url: `${SITE_URL}/try/${pack.id}?from=friends`,
    };
    const outcome = card
      ? await shareImageOrDownload({
          ...message,
          blob: card,
          filename: `akwaan-${pack.id}.png`,
        })
      : await shareOrCopy(message);
    tell(outcome);
    if (outcome === "shared" || outcome === "copied") onEvent("share");
  };

  const save = () => {
    if (!card) return;
    downloadBlob(card, `akwaan-${pack.id}.png`);
    setCardUrl(URL.createObjectURL(card));
  };

  const sendGame = async () =>
    tell(
      await shareOrCopy({
        title: SITE_NAME,
        text: "جرّبنا أكوان؟ لعبة نلعبها كلنا على شاشة وحدة ومن جوالاتنا",
        url: SITE_URL,
      }),
    );

  const { player, opponent } = result.wins;
  const won = result.winner === "player";
  const lost = result.winner === "opponent";

  return (
    <main className="relative isolate flex min-h-0 flex-1 flex-col px-[18px] pb-[clamp(10px,2dvh,18px)] pt-4 text-center font-play text-brand-navy">
      <WorldRays color="#EAE4FA" centerY="30%" className="-z-10" />
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-[1.2dvh]">
        {/* The card, once on screen, says all of this itself. */}
        <div
          className={cn(
            "flex items-end justify-center gap-5",
            cardUrl && "hidden",
          )}
          aria-hidden
        >
          <TeamMascot
            slot="1"
            className={cn("w-auto", lost ? "h-[9dvh]" : "h-[14dvh]")}
          />
          <TeamMascot
            slot="2"
            className={cn("w-auto", won ? "h-[9dvh]" : "h-[14dvh]")}
          />
        </div>
        <h1 className="m-0 text-[34px] font-bold leading-[48px]">
          {won
            ? `غلبت ${opponentName} `
            : lost
              ? `${opponentName} غلبك `
              : `تعادلت مع ${opponentName} `}
          <bdi dir="ltr">
            {lost ? `${opponent}-${player}` : `${player}-${opponent}`}
          </bdi>
        </h1>
        <p
          data-testid="trial-score-total"
          className={cn(
            "m-0 rounded-3xl border-[3px] border-brand-navy bg-white px-7 text-[24px] font-bold leading-none shadow-[4px_5px_0_hsl(var(--brand-navy))]",
            cardUrl && "hidden",
          )}
        >
          <strong className="akwaan-numeral text-[clamp(52px,10dvh,76px)] leading-[1.35]">
            {result.score}
          </strong>{" "}
          من {result.max}
        </p>
        {shared !== result && (
          <p className="m-0 text-[17px] leading-7 text-brand-slate">
            تنشر أول نتيجة لك: {shared.score} من {shared.max}
          </p>
        )}
      </div>

      {withFriends ? (
        <section className="flex flex-none flex-col gap-3 rounded-3xl border-[3px] border-brand-navy bg-white p-4">
          <h2 className="m-0 text-[22px] font-bold leading-9">
            تحتاجون شاشة كبيرة وجوالاتكم
          </h2>
          <Link
            href="/"
            className={cn(WHITE_BUTTON, "bg-[hsl(var(--brand-gold))]")}
          >
            ابدأ الحين
          </Link>
          <button type="button" onClick={sendGame} className={WHITE_BUTTON}>
            أرسلها للقروب
          </button>
          <button
            type="button"
            onClick={() => setWithFriends(false)}
            className={TEXT_BUTTON}
          >
            رجوع
          </button>
        </section>
      ) : cardUrl ? (
        <section className="flex min-h-0 flex-none flex-col items-center gap-1">
          {/* Some in-app browsers refuse a download; a long press still saves. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={cardUrl}
            alt="بطاقة نتيجتك"
            className="h-[56dvh] rounded-2xl border-[3px] border-brand-navy"
          />
          <p className="m-0 text-[17px] leading-7 text-brand-slate">
            إذا ما انحفظت، اضغط على الصورة مطوّل واحفظها
          </p>
          <button
            type="button"
            onClick={() => setCardUrl(undefined)}
            className={TEXT_BUTTON}
          >
            رجوع
          </button>
        </section>
      ) : (
        <div className="flex flex-none flex-col gap-[min(1.6dvh,14px)]">
          <TrialButton onClick={publish} disabled={card === undefined}>
            انشر نتيجتك
          </TrialButton>
          <button
            type="button"
            onClick={() => {
              setWithFriends(true);
              onEvent("with-friends");
            }}
            className={WHITE_BUTTON}
          >
            العبها مع أصحابك
          </button>
          <div className="flex justify-center gap-2">
            {card && (
              <button type="button" onClick={save} className={TEXT_BUTTON}>
                احفظ الصورة
              </button>
            )}
            <button type="button" onClick={onReplay} className={TEXT_BUTTON}>
              العب مرة ثانية
            </button>
          </div>
        </div>
      )}
      <p
        role="status"
        className="m-0 min-h-[24px] text-[16px] leading-6 text-brand-slate"
      >
        {notice}
      </p>
      <p className="m-0 text-[15px] leading-[22px] text-brand-slate [text-wrap:balance]">
        {pack.disclaimer}
      </p>
    </main>
  );
}
