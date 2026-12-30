"use client";

import { Loader2 } from "lucide-react";
import { LookButton } from "@/components/look/look-button";
import { LookStage } from "@/components/look/look-stage";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import {
  NEXT_PICK_ALONE,
  NEXT_PICK_COPY,
  PAUSED_POSITION_COPY,
  isPickable,
  type PickGroup,
} from "../next-pick";
import { PhoneFrameBody } from "./stage/phone-frame";
import { PlayerAvatar } from "./stage/player-badge";
import { HowToPlayButton } from "./how-to-play-button";
import { KeyWordTitle } from "./key-word-title";
import styles from "./next-pick-phone.module.css";
import { personPhrase } from "../person-phrases";

/**
 * CtlPick: the picker's phone after a challenge — «اختاروا التحدي الجاي» and
 * the board as three World cards. Played and unavailable challenges are dotted
 * and cannot be pressed; one tap sends, and every card waits while it does.
 */
export function NextPickPhone({
  groups,
  pendingKey,
  error,
  alone = false,
  onPick,
}: {
  groups: PickGroup[];
  /** The position being sent, while it is. */
  pendingKey?: string;
  error?: string;
  /** One player a side, each on their own phone. */
  alone?: boolean;
  onPick: (group: PickGroup, positionKey: string) => void;
}) {
  const sending = pendingKey !== undefined;
  const somethingPaused = groups.some((group) =>
    group.positions.some((position) => Boolean(position.pausedAt)),
  );
  return (
    <PhoneFrameBody>
      <LookStage
        data-testid="next-pick-phone"
        className={cn(
          "box-border flex min-h-0 flex-1 flex-col gap-[clamp(5px,1.8dvh,14px)] overflow-hidden px-[18px] pb-[clamp(8px,3.3dvh,26px)] pt-1",
          styles.stage,
        )}
      >
        <KeyWordTitle
          text={(alone ? NEXT_PICK_ALONE : NEXT_PICK_COPY).title}
          className="!mb-3 self-center text-[30px] leading-[42px]"
        />
        <div className={cn("flex min-h-0 flex-col gap-[clamp(6px,1.8dvh,14px)]", styles.worlds)}>
        {groups.map((group) => (
          <section
            key={group.occurrenceIndex}
            data-testid="next-pick-world"
            className="flex min-h-0 flex-col rounded-[24px] bg-[var(--look-surface-3)] px-3.5 pb-[clamp(8px,2dvh,16px)] pt-[clamp(6px,1.5dvh,12px)]"
          >
            <h2 className="m-0 mb-[clamp(2px,1dvh,8px)] flex-none truncate text-[21px] font-normal leading-[clamp(30px,4.6dvh,44px)] [font-family:var(--look-title-font)]">
              {group.worldName}
            </h2>
            <div className={cn(styles.options, "grid grid-cols-2 gap-x-3 gap-y-[clamp(6px,1.5dvh,12px)]")}>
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
                      "box-border flex h-[clamp(40px,6dvh,52px)] min-w-0 items-center justify-center gap-1.5 truncate rounded-[16px] px-2 font-play text-[18px] font-bold",
                      open
                        ? "bg-[var(--look-cream)] text-[color:var(--look-ink)] transition-transform active:scale-[0.97] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--look-gold-deep)] disabled:opacity-70 motion-reduce:transition-none"
                        : "cursor-default bg-transparent text-[color:var(--look-lavender)]",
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
        </div>
        {error && (
          <p
            role="alert"
            className="m-0 text-center text-[16px] font-bold leading-6 text-[color:var(--look-gold)]"
          >
            {error}
          </p>
        )}
      </LookStage>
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
  alone = false,
}: {
  name: string;
  avatarKey: string | undefined;
  slot: TeamSlot;
  /** One player a side, each on their own phone. */
  alone?: boolean;
}) {
  return (
    <PhoneFrameBody tone="lavender">
      <LookStage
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
        <KeyWordTitle
          text={personPhrase("pick", name)}
          className="!mt-[clamp(4px,1.3dvh,10px)] max-w-full text-[32px] leading-[47px] [overflow-wrap:anywhere]"
        />
        <p className="m-0 font-play text-[20px] leading-[31px] text-[color:var(--look-on-soft)]">
          {(alone ? NEXT_PICK_ALONE : NEXT_PICK_COPY).keepPhones}
        </p>
      </LookStage>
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
  howToPlay,
  onStart,
}: {
  challengeName: string;
  worldName?: string;
  canStart: boolean;
  starting: boolean;
  blockedLine?: string;
  error?: string;
  /** The challenge to explain on request, where no TV shows its card. */
  howToPlay?: string;
  onStart: () => void;
}) {
  return (
    <PhoneFrameBody>
      <LookStage
        data-testid="picker-start-phone"
        className="box-border flex min-h-0 flex-1 flex-col items-center justify-center gap-[clamp(10px,2.6dvh,20px)] overflow-hidden px-[18px] pb-[clamp(14px,3.3dvh,26px)] text-center"
      >
        {worldName && (
          <p className="m-0 font-play text-[20px] font-medium leading-[30px] text-[color:var(--look-on-soft)]">
            {worldName}
          </p>
        )}
        <KeyWordTitle
          text={challengeName}
          className="text-[42px] leading-[58px]"
        />
        <LookButton
          data-testid="picker-start"
          disabled={!canStart || starting}
          aria-busy={starting || undefined}
          onClick={onStart}
          className="mt-[clamp(6px,2dvh,16px)] min-h-[64px] w-full max-w-[420px] text-[27px]"
        >
          {starting && <Loader2 className="size-6 animate-spin" aria-hidden />}
          {NEXT_PICK_COPY.start}
        </LookButton>
        {howToPlay && <HowToPlayButton challengeKey={howToPlay} />}
        {!canStart && blockedLine && (
          <p
            data-testid="picker-start-blocked"
            className="m-0 font-play text-[18px] font-medium leading-7 text-[color:var(--look-on-soft)]"
          >
            {blockedLine}
          </p>
        )}
        {error && (
          <p
            role="alert"
            className="m-0 font-play text-[16px] font-bold leading-6 text-[color:var(--look-gold)]"
          >
            {error}
          </p>
        )}
      </LookStage>
    </PhoneFrameBody>
  );
}
