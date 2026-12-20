"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { WorldRays } from "@/components/akwaan/world-rays";
import { TeamMascot } from "@/features/live-game-session/match/components/stage/team-mascot";
import { downloadBlob, shareImageOrDownload, shareOrCopy } from "@/lib/share";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { cn } from "@/lib/utils";
import { OpponentSays, TrialButton, useScreen } from "./challenges/shared";
import type { TrialPack } from "./pack";
import type { Side, TrialResult } from "./rules";
import { resultTaunt } from "./taunts";
import type { TrialEvent } from "./track";
import { renderTrialCardPng, trialShareText } from "./trial-card-image";

const SITE_LABEL = `${new URL(SITE_URL).host}/try`;

const WHITE_BUTTON =
  "box-border flex h-[clamp(46px,7.6dvh,60px)] w-full flex-none items-center justify-center rounded-[22px] border-[3px] border-brand-navy bg-white text-[21px] font-bold text-brand-navy no-underline shadow-[4px_5px_0_hsl(var(--brand-navy))] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_2px_0_hsl(var(--brand-navy))]";
const TEXT_BUTTON =
  "min-h-[44px] px-3 text-[18px] font-bold text-brand-navy underline decoration-2 underline-offset-[6px]";

export interface Round {
  name: string;
  winner: Side | null;
}

/** One challenge and whose it was: its winner's character, or a draw. */
function RoundChip({
  round,
  opponentName,
}: {
  round: Round;
  opponentName: string;
}) {
  const { name, winner } = round;
  return (
    <li
      className={cn(
        "box-border flex min-w-0 flex-1 flex-col items-center justify-between gap-1 rounded-2xl border-[2.5px] border-brand-navy px-1 py-[min(0.9dvh,7px)]",
        winner === "player" ? "bg-brand-mint" : "bg-white",
      )}
    >
      <span className="whitespace-nowrap text-[15px] font-bold leading-6">
        {name}
      </span>
      <span className="sr-only">: </span>
      {winner === null ? (
        <span className="flex h-[clamp(26px,4.6dvh,38px)] items-center text-[17px] font-bold">
          تعادل
        </span>
      ) : (
        <>
          <span aria-hidden>
            <TeamMascot
              slot={winner === "player" ? "1" : "2"}
              className="block h-[clamp(26px,4.6dvh,38px)] w-auto"
            />
          </span>
          <span className="sr-only">
            {winner === "player" ? "لك" : `ل${opponentName}`}
          </span>
        </>
      )}
    </li>
  );
}

/**
 * How the trial went. `result` is this run; `shared` is the first run on this
 * phone, and the only one that leaves it: everyone answers the same questions,
 * so a second go does not count.
 */
export function ResultScreen({
  pack,
  result,
  shared,
  rounds,
  onReplay,
  onEvent,
}: {
  pack: TrialPack;
  result: TrialResult;
  shared: TrialResult;
  /** Who took each challenge, in the order they were played. */
  rounds: readonly Round[];
  onReplay: () => void;
  onEvent: (event: TrialEvent) => void;
}) {
  const opponentName = pack.opponent.name;
  // Drawn before it is asked for: a share sheet only opens inside the tap.
  const [card, setCard] = useState<Blob | null | undefined>(undefined);
  const [cardUrl, setCardUrl] = useState<string>();
  const [notice, setNotice] = useState("");
  useScreen(cardUrl ? "card" : "result");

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

  const { player, opponent } = result.wins;
  const won = result.winner === "player";
  const lost = result.winner === "opponent";

  return (
    <main className="relative isolate flex min-h-0 flex-1 flex-col px-[18px] pb-[clamp(10px,2dvh,18px)] pt-3 text-center font-play text-brand-navy">
      <WorldRays color="#EAE4FA" centerY="30%" className="-z-10" />
      <Link
        href="/"
        aria-label="أكوان، الصفحة الرئيسية"
        className="mx-auto flex-none"
      >
        <Image
          src="/brand/logo-header.svg"
          alt=""
          width={132}
          height={62}
          unoptimized
          className="h-[clamp(36px,6dvh,52px)] w-auto"
        />
      </Link>
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-[1.2dvh]">
        {/* The card, once on screen, says all of this itself. A short phone
            has room for the characters on the challenges only. */}
        <div
          className={cn(
            "flex items-end justify-center gap-5 [@media(max-height:700px)]:hidden",
            cardUrl && "hidden",
          )}
          aria-hidden
        >
          <TeamMascot
            slot="1"
            className={cn("w-auto", lost ? "h-[6dvh]" : "h-[10dvh]")}
          />
          <TeamMascot
            slot="2"
            className={cn("w-auto", won ? "h-[6dvh]" : "h-[10dvh]")}
          />
        </div>
        <h1 className="akwaan-logo-title m-0 text-[38px] leading-[54px]">
          {won
            ? `غلبت ${opponentName} `
            : lost
              ? `${opponentName} غلبك `
              : `تعادلت مع ${opponentName} `}
          <bdi dir="ltr">
            {lost ? `${opponent}-${player}` : `${player}-${opponent}`}
          </bdi>
        </h1>
        <ul
          className={cn(
            "m-0 flex w-full list-none gap-2 p-0",
            cardUrl && "hidden",
          )}
        >
          {rounds.map((round) => (
            <RoundChip
              key={round.name}
              round={round}
              opponentName={opponentName}
            />
          ))}
        </ul>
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
        {!cardUrl && (
          <OpponentSays
            opponentName={opponentName}
            line={resultTaunt(result)}
          />
        )}
      </div>

      {cardUrl ? (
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
          <div>
            {/* An ordinary link: the count is sent on its own and waits for
                nothing. */}
            <Link
              href="/"
              onClick={() => onEvent("with-friends")}
              className={WHITE_BUTTON}
            >
              العب أكوان مع أصحابك
            </Link>
            <p className="m-0 mt-1.5 text-[16px] leading-6 text-brand-slate">
              عوالم وتحديات أكثر، على شاشة كبيرة وجوالاتكم
            </p>
          </div>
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
        {notice ||
          (shared !== result &&
            `تنشر أول نتيجة لك: ${shared.score} من ${shared.max}`)}
      </p>
      <p className="m-0 text-[15px] leading-[22px] text-brand-slate [text-wrap:balance]">
        {pack.disclaimer}
      </p>
    </main>
  );
}
