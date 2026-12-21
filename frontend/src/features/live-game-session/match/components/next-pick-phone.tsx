"use client";

import { Loader2 } from "lucide-react";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { PHONE_GOLD_BUTTON } from "../../components/bomb-phone-screen";
import {
  NEXT_PICK_COPY,
  PAUSED_POSITION_COPY,
  isPickable,
  type PickGroup,
} from "../next-pick";
import { PhoneFrameBody } from "./stage/phone-frame";
import { PlayerAvatar } from "./stage/player-badge";
import { personPhrase } from "../person-phrases";

/** Each World card's wash, in board order (mint, lavender, sky). */
const WORLD_WASH = [
  "bg-brand-mint/15",
  "bg-brand-lavender",
  "bg-brand-cyan/15",
] as const;

/**
 * CtlPick: the picker's phone after a challenge — «اختاروا التحدي الجاي» and
 * the board as three World cards. Played and unavailable challenges are dotted
 * and cannot be pressed; one tap sends, and every card waits while it does.
 */
export function NextPickPhone({
  groups,
  pendingKey,
  error,
  onPick,
}: {
  groups: PickGroup[];
  /** The position being sent, while it is. */
  pendingKey?: string;
  error?: string;
  onPick: (group: PickGroup, positionKey: string) => void;
}) {
  const sending = pendingKey !== undefined;
  const somethingPaused = groups.some((group) =>
    group.positions.some((position) => Boolean(position.pausedAt)),
  );
  return (
    <PhoneFrameBody>
      <main
        data-testid="next-pick-phone"
        className="box-border flex min-h-0 flex-1 flex-col gap-[clamp(5px,1.8dvh,14px)] overflow-hidden px-[18px] pb-[clamp(8px,3.3dvh,26px)] pt-1"
      >
        <h1 className="m-0 mb-0.5 -rotate-1 self-center rounded-[14px] border-[2.5px] border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-gold))] px-[18px] pb-1.5 pt-1 font-play text-[24px] font-bold leading-[38px] shadow-[4px_5px_0_hsl(var(--brand-purple))]">
          {NEXT_PICK_COPY.title}
        </h1>
        {groups.map((group, index) => (
          <section
            key={group.occurrenceIndex}
            data-testid="next-pick-world"
            className={cn(
              "flex min-h-0 flex-col rounded-[22px] border-[2.5px] border-[hsl(var(--brand-navy))] px-3.5 pb-[clamp(8px,2dvh,16px)] pt-[clamp(6px,1.5dvh,12px)]",
              WORLD_WASH[index % WORLD_WASH.length],
            )}
          >
            <h2 className="m-0 mb-[clamp(2px,1dvh,8px)] flex-none truncate font-play text-[20px] font-bold leading-[clamp(30px,4.6dvh,44px)]">
              {group.worldName}
            </h2>
            <div className="grid grid-cols-2 gap-x-3 gap-y-[clamp(6px,1.5dvh,12px)]">
              {group.positions.map((position) => {
                // While one waits on the board, it is the only one to pick.
                const open = somethingPaused
                  ? Boolean(position.pausedAt)
                  : isPickable(position);
                const mine = pendingKey === position.positionKey;
                return (
                  <button
                    key={position.positionKey}
                    type="button"
                    data-testid="next-pick-option"
                    data-position-key={position.positionKey}
                    data-open={open ? "true" : "false"}
                    {...(position.unavailableReason
                      ? { "aria-label": `${position.challengeName} — غير متاح` }
                      : {})}
                    disabled={!open || sending}
                    aria-busy={mine || undefined}
                    onClick={() => onPick(group, position.positionKey)}
                    className={cn(
                      "box-border flex h-[clamp(40px,6dvh,52px)] min-w-0 items-center justify-center gap-1.5 truncate rounded-[14px] px-2 font-play text-[18px] font-bold",
                      open
                        ? "border-[2.5px] border-[hsl(var(--brand-navy))] bg-white text-[hsl(var(--brand-navy))] shadow-[3px_4px_0_hsl(var(--brand-navy))] active:translate-x-px active:translate-y-px active:shadow-[1px_2px_0_hsl(var(--brand-navy))] disabled:opacity-70"
                        : "cursor-default border-[2.5px] border-dashed border-brand-spent bg-transparent text-brand-spent-ink",
                    )}
                  >
                    {mine && (
                      <Loader2
                        className="size-4 flex-none animate-spin"
                        aria-hidden
                      />
                    )}
                    <span className="truncate">
                      {position.pausedAt
                        ? `${PAUSED_POSITION_COPY.resume} ${position.challengeName}`
                        : position.challengeName}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        ))}
        {error && (
          <p
            role="alert"
            className="m-0 text-center text-[16px] font-bold leading-6 text-[hsl(var(--brand-navy))]"
          >
            {error}
          </p>
        )}
      </main>
    </PhoneFrameBody>
  );
}

/**
 * JoinNext: every other phone while the picker chooses — their character in
 * their team's ring, «اختيار التحدي الجاي عند خالد», «خلوا جوالاتكم بيدكم».
 */
export function NextPickWait({
  name,
  avatarKey,
  slot,
}: {
  name: string;
  avatarKey: string | undefined;
  slot: TeamSlot;
}) {
  return (
    <PhoneFrameBody tone="lavender">
      <main
        data-testid="next-pick-wait"
        className="box-border flex min-h-0 flex-1 flex-col items-center justify-center gap-3 overflow-hidden px-[18px] pb-[clamp(16px,4.4dvh,34px)] pt-[clamp(8px,2dvh,16px)] text-center"
      >
        <PlayerAvatar
          avatarKey={avatarKey}
          slot={slot}
          size={170}
          ring={8}
          className="!size-[clamp(110px,21.8dvh,170px)] [&>svg]:!size-[82%]"
        />
        <h1 className="m-0 mt-[clamp(4px,1.3dvh,10px)] font-play text-[32px] font-bold leading-[47px]">
          {personPhrase("pick", name)}
        </h1>
        <p className="m-0 font-play text-[20px] leading-[31px] text-brand-slate">
          {NEXT_PICK_COPY.keepPhones}
        </p>
      </main>
    </PhoneFrameBody>
  );
}

/**
 * The picker's phone once the challenge is prepared: what is about to start
 * and «ابدأ التحدي». Off (with the reason) while the server says the room is
 * not ready, and off while the tap is on its way, so it can never start twice.
 */
export function PickerStartPhone({
  challengeName,
  worldName,
  canStart,
  starting,
  blockedLine,
  error,
  onStart,
}: {
  challengeName: string;
  worldName?: string;
  canStart: boolean;
  starting: boolean;
  blockedLine?: string;
  error?: string;
  onStart: () => void;
}) {
  return (
    <PhoneFrameBody>
      <main
        data-testid="picker-start-phone"
        className="box-border flex min-h-0 flex-1 flex-col items-center justify-center gap-[clamp(10px,2.6dvh,20px)] overflow-hidden px-[18px] pb-[clamp(14px,3.3dvh,26px)] text-center"
      >
        {worldName && (
          <p className="m-0 font-play text-[20px] font-medium leading-[30px] text-brand-slate">
            {worldName}
          </p>
        )}
        <h1 className="m-0 -rotate-1 rounded-[14px] border-[2.5px] border-[hsl(var(--brand-navy))] bg-white px-[18px] pb-1.5 pt-1 font-play text-[30px] font-bold leading-[44px] shadow-[4px_5px_0_hsl(var(--brand-purple))]">
          {challengeName}
        </h1>
        <button
          type="button"
          data-testid="picker-start"
          disabled={!canStart || starting}
          aria-busy={starting || undefined}
          onClick={onStart}
          className={cn(PHONE_GOLD_BUTTON, "mt-[clamp(6px,2dvh,16px)]")}
        >
          {starting && <Loader2 className="size-6 animate-spin" aria-hidden />}
          {NEXT_PICK_COPY.start}
        </button>
        {!canStart && blockedLine && (
          <p
            data-testid="picker-start-blocked"
            className="m-0 font-play text-[18px] font-medium leading-7 text-brand-slate"
          >
            {blockedLine}
          </p>
        )}
        {error && (
          <p
            role="alert"
            className="m-0 font-play text-[16px] font-bold leading-6 text-[hsl(var(--brand-navy))]"
          >
            {error}
          </p>
        )}
      </main>
    </PhoneFrameBody>
  );
}
