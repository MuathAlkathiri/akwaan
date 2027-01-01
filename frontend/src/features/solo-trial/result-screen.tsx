"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { LookButton } from "@/components/look/look-button";
import { LookTitle } from "@/components/look/look-title";
import { PHONE_GOLD_BUTTON } from "@/features/live-game-session/components/bomb-phone-screen";
import { TeamMascot } from "@/features/live-game-session/match/components/stage/team-mascot";
import { downloadBlob, shareImageOrDownload, shareOrCopy } from "@/lib/share";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { xReplyUrl } from "@/lib/x-reply";
import { cn } from "@/lib/utils";
import {
  OpponentSays,
  TRIAL_TEXT_BUTTON,
  TrialButton,
  useScreen,
} from "./challenges/shared";
import type { TrialPack } from "./pack";
import { resultPath } from "./result-link";
import type { Side, TrialResult } from "./rules";
import { resultTaunt } from "./taunts";
import type { TrialEvent } from "./track";
import { renderTrialCardPng, trialShareText } from "./trial-card-image";

const SITE_LABEL = `${new URL(SITE_URL).host}/try`;

/** What gives way to the reply button where the screen is short. */
const SHORT_PHONE_HIDES = "[@media(max-height:740px)]:hidden";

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
        "box-border flex min-w-0 flex-1 flex-col items-center justify-between gap-1 rounded-2xl px-1 py-[min(0.9dvh,7px)]",
        winner === "player"
          ? "bg-[var(--look-gold)] text-[color:var(--look-ink)]"
          : "bg-[var(--look-surface-3)] text-white",
      )}
    >
      <span className="whitespace-nowrap text-[17px] font-normal leading-6 [font-family:var(--look-title-font)]">
        {name}
      </span>
      <span className="sr-only">: </span>
      {winner === null ? (
        <span className="flex h-[clamp(30px,5.4dvh,46px)] items-center text-[17px] font-bold">
          تعادل
        </span>
      ) : (
        <>
          <span aria-hidden>
            <TeamMascot
              slot={winner === "player" ? "1" : "2"}
              pose="cheer"
              className="block h-[clamp(30px,5.4dvh,46px)] w-auto"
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
  replyTo,
  rounds,
  onReplay,
  onEvent,
}: {
  pack: TrialPack;
  result: TrialResult;
  shared: TrialResult;
  /** The post on X results are gathered under; no button without one. */
  replyTo?: string;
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
    <main
      data-trial-page="dark"
      className="relative isolate flex min-h-0 flex-1 flex-col px-[18px] pb-[clamp(10px,2dvh,18px)] pt-3 text-center font-play"
    >
      <Link
        href="/"
        aria-label="أكوان، الصفحة الرئيسية"
        className="mx-auto flex-none"
      >
        <Image
          src="/brand/logo-header-dark.svg"
          alt=""
          width={132}
          height={62}
          unoptimized
          className="h-[clamp(36px,6dvh,52px)] w-auto"
        />
      </Link>
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-[1.2dvh]">
        {/* The card, once on screen, says all of this itself. A short phone
            has room for the characters on the challenges only, and so does any
            phone once the reply button is there. */}
        <div
          className={cn(
            "flex items-end justify-center gap-5 [@media(max-height:700px)]:hidden",
            (cardUrl || replyTo) && "hidden",
          )}
          aria-hidden
        >
          <TeamMascot
            slot="1"
            pose={won ? "cheer" : lost ? "sad" : "stand"}
            className={cn("w-auto", lost ? "h-[9dvh]" : "h-[12dvh]")}
          />
          <TeamMascot
            slot="2"
            pose={lost ? "cheer" : won ? "sad" : "stand"}
            className={cn("w-auto", won ? "h-[9dvh]" : "h-[12dvh]")}
          />
        </div>
        <LookTitle
          className="text-[clamp(36px,10.4vw,42px)]"
          mark={
            <bdi dir="ltr">
              {lost ? `${opponent}-${player}` : `${player}-${opponent}`}
            </bdi>
          }
        >
          {won
            ? `غلبت ${opponentName} `
            : lost
              ? `${opponentName} غلبك `
              : `تعادلت مع ${opponentName} `}
        </LookTitle>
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
            "m-0 text-[24px] font-bold leading-none",
            cardUrl && "hidden",
          )}
        >
          <strong className="text-[clamp(56px,10.5dvh,84px)] font-extrabold leading-[1.25] text-[color:var(--look-gold)] [font-family:var(--look-number-font)]">
            {result.score}
          </strong>{" "}
          من {result.max}
        </p>
        {!cardUrl && (
          <div className={cn(replyTo && SHORT_PHONE_HIDES)}>
            <OpponentSays
              opponentName={opponentName}
              line={resultTaunt(result)}
            />
          </div>
        )}
      </div>

      {cardUrl ? (
        <section className="flex min-h-0 flex-none flex-col items-center gap-1">
          {/* Some in-app browsers refuse a download; a long press still saves. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={cardUrl}
            alt="بطاقة نتيجتك"
            className="h-[56dvh] rounded-[20px] ring-2 ring-white/20"
          />
          <p className="m-0 text-[17px] leading-7 text-[color:var(--look-on-soft)]">
            إذا ما انحفظت، اضغط على الصورة مطوّل واحفظها
          </p>
          <button
            type="button"
            onClick={() => setCardUrl(undefined)}
            className={TRIAL_TEXT_BUTTON}
          >
            رجوع
          </button>
        </section>
      ) : (
        <div className="flex flex-none flex-col gap-[min(1.6dvh,14px)]">
          {replyTo && (
            // A real link: on a phone it is what opens the X app.
            <a
              href={xReplyUrl(
                replyTo,
                `${resultPath(pack.id, shared)}?from=friends`,
                trialShareText(shared, opponentName),
              )}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => onEvent("reply-x")}
              className={PHONE_GOLD_BUTTON}
            >
              ردّ بنتيجتك على X
            </a>
          )}
          <TrialButton onClick={publish} disabled={card === undefined}>
            انشر نتيجتك
          </TrialButton>
          <div>
            {/* An ordinary link: the count is sent on its own and waits for
                nothing. */}
            <LookButton
              asChild
              tone="cream"
              className="h-[clamp(48px,7.6dvh,62px)] w-full rounded-[20px] text-[23px]"
            >
              <Link href="/" onClick={() => onEvent("with-friends")}>
                العب أكوان مع أصحابك
              </Link>
            </LookButton>
            <p
              className={cn(
                "m-0 mt-1.5 text-[16px] leading-6 text-[color:var(--look-on-soft)]",
                replyTo && SHORT_PHONE_HIDES,
              )}
            >
              عوالم وتحديات أكثر، على شاشة كبيرة وجوالاتكم
            </p>
          </div>
          <div className="flex justify-center gap-2">
            {card && (
              <button type="button" onClick={save} className={TRIAL_TEXT_BUTTON}>
                احفظ الصورة
              </button>
            )}
            <button type="button" onClick={onReplay} className={TRIAL_TEXT_BUTTON}>
              العب مرة ثانية
            </button>
          </div>
        </div>
      )}
      <p
        role="status"
        className="m-0 min-h-[24px] text-[16px] leading-6 text-[color:var(--look-on-soft)]"
      >
        {notice ||
          (shared !== result &&
            `تنشر أول نتيجة لك: ${shared.score} من ${shared.max}`)}
      </p>
      <p className="m-0 text-[15px] leading-[22px] text-[color:var(--look-on-soft)] [text-wrap:balance]">
        {pack.disclaimer}
      </p>
    </main>
  );
}
