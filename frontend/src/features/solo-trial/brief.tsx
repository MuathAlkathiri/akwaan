"use client";

import type { ReactNode } from "react";
import { WorldRays } from "@/components/akwaan/world-rays";
import { Stamp } from "@/features/live-game-session/components/marhala-phone-screen";
import { BriefDrawing, type BriefArt } from "./brief-drawings";
import { TrialButton, useScreen } from "./challenges/shared";
import type { RyoTurn, TrialChallenge } from "./pack";
import { COLOUR_LOOK_SECONDS, type Side } from "./rules";

export interface BriefStep {
  text: ReactNode;
  art: BriefArt;
}

/** A signed number that keeps its sign on the left inside Arabic. */
const signed = (value: string) => <bdi dir="ltr">{value}</bdi>;

/** «اقرأ خصمك» is two games in one; each half is explained when it comes. */
export function ryoSteps(
  by: RyoTurn["by"],
  opponentName: string,
): readonly BriefStep[] {
  return by === "player"
    ? [
        { text: "جاوب على السؤال.", art: "answer" },
        { text: `${opponentName} يتوقع: بتعرفها أو لا؟`, art: "opponent-read" },
        {
          text: "جاوبت صح وهو شاك فيك؟ النقطة لك. متأكد منك؟ النقطة له.",
          art: "either-point",
        },
      ]
    : [
        { text: `${opponentName} يجاوب، وجوابه مخفي عنك.`, art: "hidden" },
        {
          text: "تتوقع جاوب صح؟ اختر «متأكد منه» أو «شاك فيه».",
          art: "read",
        },
        {
          text: (
            <>
              <span className="inline-block">توقعك صح: {signed("+1")}.</span>{" "}
              <span className="inline-block">توقعك غلط: {signed("−1")}.</span>
            </>
          ),
          art: "plus-minus",
        },
      ];
}

/** How to play a challenge, as the player first meets it. */
export function briefSteps(
  challenge: TrialChallenge,
  opponentName: string,
): readonly BriefStep[] {
  switch (challenge.kind) {
    case "colour":
      return [
        {
          text: `شوف الصورة ${COLOUR_LOOK_SECONDS} ثواني واحفظ لونها.`,
          art: "look",
        },
        { text: "يختفي اللون، وأنت ترجّعه بالمؤشر.", art: "pointer" },
        { text: "الأقرب للون الصح ياخذ النقطة.", art: "nearest" },
      ];
    case "closest":
      return [
        {
          text: `لون: شوف الشعار ${COLOUR_LOOK_SECONDS} ثواني، ثم رجّع لونه.`,
          art: "look",
        },
        { text: "رقم: حط المؤشر على الرقم اللي تتوقعه.", art: "number" },
        { text: "الأقرب للصح ياخذ النقطة.", art: "nearest" },
      ];
    case "top5":
      return [
        {
          text: `${challenge.cards.length} أسماء، 5 منهم بس من أفضل 5. دورك ثم دور ${opponentName}.`,
          art: "deal",
        },
        {
          text: `تحسه منهم؟ احتفظ فيه. تحسه فخ؟ دسّه على ${opponentName}.`,
          art: "keep-or-give",
        },
        { text: "الكشف بالنهاية: اللي عنده أكثر من الـ5 يفوز.", art: "more" },
      ];
    case "ryo":
      return ryoSteps(challenge.turns[0]?.by ?? "player", opponentName);
    case "race":
      return [
        {
          text: "اختر المستوى: كل ما صعب السؤال، مشيت أكثر.",
          art: "levels",
        },
        {
          text: "جاوبت صح؟ ارم النرد وامش. غلطت؟ تبقى مكانك.",
          art: "die",
        },
        {
          text: `السلم يرفعك والزحليقة ترجعك. الأبعد بعد ${challenge.turns.length} أدوار يفوز، أو أول واصل للنهاية.`,
          art: "ladder",
        },
      ];
  }
}

/** Three short steps and «يلا». No clock runs while it is on screen. */
export function TrialBrief({
  tag,
  title,
  standing,
  opponentName,
  steps,
  onPlay,
}: {
  /** «التحدي 2 من 3»; absent where a header above says where we are. */
  tag?: string;
  title: string;
  /** Challenges won so far; absent before the first is over. */
  standing?: Record<Side, number>;
  opponentName: string;
  steps: readonly BriefStep[];
  onPlay: () => void;
}) {
  useScreen(`${tag} ${title}`);
  return (
    <main className="flex min-h-0 flex-1 flex-col px-[18px] pb-[clamp(14px,3dvh,26px)] pt-[min(2dvh,18px)] text-center font-play text-brand-navy">
      <WorldRays color="#EAE4FA" centerY="42%" className="-z-10" />
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-[min(2.4dvh,22px)]">
        {tag && (
          <p className="m-0 text-[18px] font-medium leading-7 text-brand-slate">
            {tag}
          </p>
        )}
        <h1 className="m-0 pb-1">
          <Stamp tone="green" size={36}>
            {title}
          </Stamp>
        </h1>
        {standing && (
          <p
            data-testid="trial-standing"
            className="m-0 rounded-full border-[2.5px] border-brand-navy bg-white px-5 text-[19px] font-bold leading-[34px]"
          >
            أنت {standing.player} - <bdi>{opponentName}</bdi>{" "}
            {standing.opponent}
          </p>
        )}
        <ol className="m-0 flex w-full list-none flex-col gap-[min(1.7dvh,14px)] p-0">
          {steps.map(({ text, art }, index) => (
            <li
              key={art}
              className="box-border flex min-h-[clamp(82px,13.5dvh,112px)] items-center gap-3 rounded-[22px] border-[3px] border-brand-navy bg-white px-3 py-2 text-right shadow-[4px_5px_0_hsl(var(--brand-navy))]"
            >
              <span className="flex size-8 flex-none items-center justify-center rounded-full bg-brand-navy text-[19px] font-bold leading-none text-white">
                {index + 1}
              </span>
              <p className="m-0 min-w-0 flex-1 text-[clamp(18px,2.8dvh,21px)] font-bold leading-[1.5] [text-wrap:balance]">
                {text}
              </p>
              <BriefDrawing art={art} />
            </li>
          ))}
        </ol>
      </div>
      <div className="mt-3 flex-none">
        <TrialButton onClick={onPlay}>يلا</TrialButton>
      </div>
    </main>
  );
}
