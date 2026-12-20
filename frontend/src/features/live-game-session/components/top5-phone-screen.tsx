"use client";

import { BidiText } from "@/components/akwaan/bidi-text";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { PhoneFrameBody } from "../match/components/stage/phone-frame";
import { PlayerAvatar } from "../match/components/stage/player-badge";
import { RingTimer } from "../match/components/stage/ring-timer";
import { TeamMascot } from "../match/components/stage/team-mascot";
import { MobileActionArea } from "../match/components/mobile-action-area";
import { Top5BigCard } from "./top5-tv-screen";
import {
  TOP5_COPY,
  top5CardLine,
  top5DeciderLine,
  top5DecidingLine,
} from "./top5-view-model";

/** The two decisions: the same size and weight, neither dressed as danger. */
const DECISION =
  "box-border flex min-h-[clamp(48px,13.3dvh,104px)] w-full flex-col items-center justify-center rounded-3xl border-[3px] border-[hsl(var(--brand-navy))] px-[18px] py-[clamp(6px,1.5dvh,12px)] text-center font-play text-[18px] font-medium leading-[27px] text-[hsl(var(--brand-navy))] shadow-[5px_6px_0_hsl(var(--brand-navy))] transition-transform active:translate-x-px active:translate-y-px disabled:opacity-60";

/**
 * The deciding team's phone: the topic, the card's clock and count, the card,
 * and — on the one phone the server lets decide — «احتفظ فيها» and «دسّها
 * عليهم». A teammate sees the same card without the buttons, and who decides.
 */
export function Top5PhoneDecide({
  title,
  label,
  cardNumber,
  cardCount,
  clock,
  canDecide,
  deciding,
  disabled,
  onDecide,
  decider,
  copy = TOP5_COPY,
}: {
  title: string;
  label: string;
  cardNumber: number;
  cardCount: number;
  clock?: { seconds: number; fraction: number };
  canDecide: boolean;
  deciding: "keep" | "give" | undefined;
  disabled: boolean;
  onDecide: (action: "keep" | "give") => void;
  /** For a teammate: who decides. */
  decider?: { name: string; avatarKey: string | undefined; slot: TeamSlot };
  /** The two decisions' words, when one person plays and not a team. */
  copy?: Record<"keep" | "keepLine" | "give" | "giveLine", string>;
}) {
  return (
    <PhoneFrameBody>
      <main
        data-testid="top5-panel"
        data-watch-only={canDecide ? "false" : "true"}
        className="box-border flex min-h-0 flex-1 flex-col px-[18px] pb-[clamp(12px,3.3dvh,26px)] pt-1"
      >
        <span data-testid="top5-card-counter" className="sr-only">
          {top5CardLine(cardNumber, cardCount)}
        </span>
        <strong className="block flex-none rounded-[18px] bg-[hsl(var(--brand-navy))] px-4 py-[clamp(6px,1.5dvh,12px)] text-center font-question text-[19px] font-bold leading-[30px] text-white [text-wrap:balance]">
          <BidiText>{title}</BidiText>
        </strong>
        <div className="mt-[clamp(4px,1dvh,14px)] flex flex-none items-center justify-center gap-3.5 [@media(max-height:700px)]:-my-[7px]">
          {clock && (
            <RingTimer
              seconds={clock.seconds}
              fraction={clock.fraction}
              size="phone-sm"
              className="[@media(max-height:700px)]:scale-[0.8]"
             
            />
          )}
          <span className="text-[18px] font-medium leading-[27px] text-brand-slate">
            {top5CardLine(cardNumber, cardCount)}
          </span>
        </div>
        <div className="flex min-h-0 flex-1 items-center justify-center px-2.5 pb-[clamp(4px,1dvh,14px)]">
          <Top5BigCard
            key={label}
            label={label}
            size="phone"
            testId="top5-current-card"
          />
        </div>
        {canDecide ? (
          <MobileActionArea className="pt-2">
            <div data-testid="top5-decider-controls" className="contents" />
            {deciding && (
              <p
                role="status"
                className="m-0 text-center text-[16px] font-bold text-brand-plum"
              >
                {TOP5_COPY.sending}
              </p>
            )}
            <div className="flex flex-col gap-[clamp(8px,1.6dvh,18px)]">
              <button
                type="button"
                disabled={disabled || Boolean(deciding)}
                onClick={() => onDecide("keep")}
                data-testid="top5-keep"
                className={cn(DECISION, "bg-[hsl(var(--brand-gold))]")}
              >
                <strong className="block text-[28px] font-bold leading-10">
                  {copy.keep}
                </strong>
                {copy.keepLine}
              </button>
              <button
                type="button"
                disabled={disabled || Boolean(deciding)}
                onClick={() => onDecide("give")}
                data-testid="top5-give"
                className={cn(DECISION, "bg-[#EAE4FA]")}
              >
                <strong className="block text-[28px] font-bold leading-10">
                  {copy.give}
                </strong>
                {copy.giveLine}
              </button>
            </div>
          </MobileActionArea>
        ) : (
          decider && (
            <p
              data-testid="top5-decider-name"
              className="m-0 flex min-h-[clamp(48px,13.3dvh,104px)] flex-none items-center justify-center gap-2 text-center text-[19px] font-medium leading-[30px] text-brand-slate"
            >
              <PlayerAvatar
                avatarKey={decider.avatarKey}
                slot={decider.slot}
                size={36}
              />
              <bdi>{top5DeciderLine(decider.name)}</bdi>
            </p>
          )
        )}
      </main>
    </PhoneFrameBody>
  );
}

/**
 * The other team's phone while a card is decided: the deciding team's
 * character, «… يقررون», the warning that it may come their way, and the
 * cards they already hold — with the ones slipped to them marked.
 */
export function Top5PhoneWait({
  decidingTeam,
  cards,
}: {
  decidingTeam: { name: string; slot: TeamSlot };
  cards: ReadonlyArray<{ id: string; label: string; slipped: boolean }>;
}) {
  const twoAbreast = cards.length > 4;
  return (
    <PhoneFrameBody tone="lavender">
      <main
        data-testid="top5-waiting"
        className="box-border flex min-h-0 flex-1 flex-col px-[18px] pb-[clamp(14px,3.6dvh,28px)] pt-1"
      >
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-2 text-center">
          <span className="block h-[clamp(56px,14.4dvh,112px)] w-[110px]">
            <TeamMascot slot={decidingTeam.slot} className="size-full" />
          </span>
          <strong className="text-[27px] font-bold leading-10">
            <bdi>{top5DecidingLine(decidingTeam.name)}</bdi>
          </strong>
          <span className="text-[19px] leading-[30px] text-brand-slate">
            {TOP5_COPY.mayGive}
          </span>
        </div>
        {cards.length > 0 && (
          <>
            <h2 className="m-0 mb-[clamp(6px,1.5dvh,12px)] font-play text-[20px] font-bold leading-[30px]">
              {TOP5_COPY.yourCards}
            </h2>
            <ul
              data-testid="top5-own-cards"
              className={cn(
                "m-0 grid list-none p-0",
                twoAbreast
                  ? "grid-cols-2 gap-2"
                  : "grid-cols-1 gap-[clamp(6px,1.3dvh,10px)]",
              )}
            >
              {cards.map((owned) => (
                <li
                  key={owned.id}
                  data-slipped={owned.slipped ? "true" : "false"}
                  className={cn(
                    "box-border flex min-w-0 items-center justify-between gap-2 rounded-2xl border-[2.5px] border-[hsl(var(--brand-navy))] bg-white font-bold",
                    twoAbreast
                      ? "h-[clamp(36px,5.6dvh,44px)] px-2.5 text-[16px]"
                      : "h-[clamp(40px,6.9dvh,54px)] px-4 text-[20px]",
                  )}
                >
                  <bdi className="min-w-0 truncate">{owned.label}</bdi>
                  {owned.slipped && (
                    <span
                      data-testid="top5-slipped-tag"
                      className={cn(
                        "flex-none font-medium text-brand-slate",
                        twoAbreast ? "text-[12px]" : "text-[15px]",
                      )}
                    >
                      {TOP5_COPY.slippedTag}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </>
        )}
      </main>
    </PhoneFrameBody>
  );
}

/** Every card dealt: the reveal is on the room's screen. */
export function Top5PhoneDone() {
  return (
    <PhoneFrameBody tone="lavender">
      <main className="flex flex-1 items-center justify-center px-6 text-center">
        <p
          data-testid="top5-awaiting-result"
          className="m-0 font-play text-[24px] font-bold leading-[36px]"
        >
          {TOP5_COPY.done}
        </p>
      </main>
    </PhoneFrameBody>
  );
}
