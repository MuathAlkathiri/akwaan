"use client";

import { useContext, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { teamIdentityOf, type TeamSlot } from "@/lib/team-identity";
import { buildJoinInvite, shareOrCopy } from "@/lib/share";
import { cn, getApiErrorMessage } from "@/lib/utils";
import { useLiveSession } from "../../hooks/live-session-context";
import { InviteCodeContext } from "../../components/invite-friends";
import { playersInRoom } from "../../participants";
import { PlayerCharacterIcon } from "../../components/player-characters";
import { PhoneFrameBody, PhoneFrameHeader } from "./stage/phone-frame";
import { useMobileParticipantId } from "./mobile-gameplay-shell";
import stageStyles from "./stage/stage.module.css";

const RING: Record<TeamSlot, string> = {
  "1": "border-team-1-base bg-[color-mix(in_srgb,hsl(var(--team-1-base))_15%,white)]",
  "2": "border-team-2-base bg-[color-mix(in_srgb,hsl(var(--team-2-base))_16%,white)]",
};

/** A character in a ring of the team's colour, sized by the phone's height. */
function Ringed({
  avatarKey,
  slot,
  className,
}: {
  avatarKey: string | undefined;
  slot: TeamSlot;
  className: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "box-border block flex-none rounded-full border-solid [&_svg]:size-full",
        RING[slot],
        className,
      )}
    >
      <PlayerCharacterIcon characterKey={avatarKey} size={120} />
    </span>
  );
}

/** This phone's player, their team, and the other team, from the snapshot. */
function usePhoneSeat(given?: string) {
  const { snapshot } = useLiveSession();
  const fromShell = useMobileParticipantId();
  const participantId = given ?? fromShell;
  const me = snapshot?.participants.find(
    (person) => person.id === participantId,
  );
  const team = snapshot?.teams.find((item) => item.id === me?.teamId);
  const other = snapshot?.teams.find(
    (item) => item.active && item.id !== me?.teamId,
  );
  if (!snapshot || !me || !team) return undefined;
  const totals = snapshot.match?.scoring?.matchTotals ?? [];
  return {
    snapshot,
    me,
    team,
    other,
    slot: teamIdentityOf(team.id, snapshot.teams).slot,
    score: other
      ? {
          own: totals.find((entry) => entry.teamId === team.id)?.displayTotal ?? 0,
          other:
            totals.find((entry) => entry.teamId === other.id)?.displayTotal ?? 0,
          otherSlot: teamIdentityOf(other.id, snapshot.teams).slot,
        }
      : undefined,
  };
}

/**
 * JoinWait: the phone in the room before the match starts — «حيّاك يا سارة!»,
 * who is on your side, «نادِ أصحابك» (the phone's own share sheet) and
 * «بدّل فريقك».
 */
export function JoinWait({ participantId }: { participantId?: string }) {
  const seat = usePhoneSeat(participantId);
  const { chooseOwnTeam } = useLiveSession();
  const joinCode = useContext(InviteCodeContext);
  const [switching, setSwitching] = useState(false);
  if (!seat) return null;
  const { snapshot, me, team, other, slot } = seat;
  const mates = playersInRoom(snapshot).filter(
    (person) => person.teamId === team.id && person.id !== me.id,
  );

  const invite = async () => {
    if (!joinCode) return;
    const outcome = await shareOrCopy(buildJoinInvite(joinCode));
    if (outcome === "copied") toast.success("نسخنا رابط الدعوة");
    else if (outcome === "failed") toast.error("ما قدرنا نشارك الرابط.");
  };
  const switchTeam = async () => {
    if (!chooseOwnTeam || !other) return;
    setSwitching(true);
    try {
      await chooseOwnTeam(me.id, other.id);
    } catch (error) {
      toast.error(getApiErrorMessage(error, "ما قدرنا نبدّل فريقك."));
    } finally {
      setSwitching(false);
    }
  };

  return (
    <PhoneFrameBody tone="lavender" className="[container-type:size]">
      <section
        data-testid="join-wait"
        className="box-border flex min-h-0 flex-1 flex-col px-[18px] pb-[min(3.592cqh,28px)] pt-[min(2.053cqh,16px)] text-center"
      >
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center">
          <Ringed
            avatarKey={me.avatarKey}
            slot={slot}
            className="size-[min(24.361cqh,190px)] border-[9px] p-[min(1.669cqh,13px)]"
          />
          <h1 className="m-0 mt-[min(2.053cqh,16px)] text-[36px] font-bold leading-[52px]">
            حيّاك يا <bdi>{me.displayName}</bdi>!
          </h1>
          <p className="m-0 mb-[min(4.361cqh,34px)] mt-0.5 text-[20px] leading-[31px] text-[#4A5468]">
            ننتظر الباقين، والمباراة تبدأ من الشاشة
          </p>
          {mates.length > 0 && (
            <>
              <strong className="mb-[min(1.54cqh,12px)] text-[20px] leading-[30px]">
                معك في الفريق
              </strong>
              <ul
                aria-label="فريقك"
                className="m-0 flex list-none flex-wrap justify-center gap-4 p-0"
              >
                {mates.map((mate) => (
                  <li
                    key={mate.id}
                    className={cn(
                      "flex w-[72px] flex-col items-center gap-1 text-[18px] font-bold leading-[26px]",
                      stageStyles.inn,
                    )}
                  >
                    <Ringed
                      avatarKey={mate.avatarKey}
                      slot={slot}
                      className="size-[min(8.464cqh,66px)] border-[3px] p-[5px]"
                    />
                    <span className="w-full truncate">{mate.displayName}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
        {joinCode && (
          <button
            type="button"
            data-testid="invite-friends"
            onClick={() => void invite()}
            className="box-border h-[clamp(48px,9.746cqh,76px)] w-full flex-none rounded-[22px] border-[3px] border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-gold))] text-[26px] font-bold text-[hsl(var(--brand-navy))] shadow-[5px_6px_0_hsl(var(--brand-navy))]"
          >
            نادِ أصحابك
          </button>
        )}
        {other && chooseOwnTeam && (
          <button
            type="button"
            data-testid="join-wait-switch"
            disabled={switching}
            onClick={() => void switchTeam()}
            className="mt-[min(1.797cqh,14px)] h-12 flex-none bg-transparent text-[19px] font-bold text-[#57429F] underline underline-offset-[5px] disabled:opacity-60"
          >
            بدّل فريقك
          </button>
        )}
      </section>
    </PhoneFrameBody>
  );
}

/**
 * JoinOffline: the phone lost its connection. The whole phone says so, over
 * whatever it was showing, and goes back to its place by itself once the
 * socket is back («مكانك محفوظ»).
 */
export function PhoneOffline({ header }: { header?: ReactNode }) {
  const seat = usePhoneSeat();
  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="match-disconnect-strip"
      dir="rtl"
      className="fixed inset-0 z-50 flex flex-col bg-white pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)]"
    >
      {header ??
        (seat && (
          <PhoneFrameHeader
            teamName={seat.team.name}
            slot={seat.slot}
            {...(seat.score ? { score: seat.score } : {})}
          />
        ))}
      <PhoneFrameBody tone="lavender" className="[container-type:size]">
        <div className="box-border flex flex-1 flex-col items-center justify-center gap-[min(1.54cqh,12px)] px-[18px] pb-[min(4.361cqh,34px)] pt-[min(2.053cqh,16px)] text-center">
          {seat && (
            <span className="opacity-45">
              <Ringed
                avatarKey={seat.me.avatarKey}
                slot={seat.slot}
                className="size-[min(20.515cqh,160px)] border-[7px] p-[min(1.412cqh,11px)]"
              />
            </span>
          )}
          <h1 className="m-0 mt-[min(1.284cqh,10px)] text-[34px] font-bold leading-[50px]">
            راح النت عنك
          </h1>
          <p className="m-0 text-balance text-[20px] leading-8 text-[#4A5468]">
            نحاول نرجّعك، ومكانك محفوظ
          </p>
          <span
            style={{ "--lit-ring": "rgba(124,98,213,.25)" } as React.CSSProperties}
            className={cn(
              "mt-[min(2.31cqh,18px)] rounded-full border-[2.5px] border-[hsl(var(--brand-navy))] bg-white px-[26px] pb-[7px] pt-1 text-[20px] font-bold leading-9",
              stageStyles.lit,
            )}
          >
            لحظة...
          </span>
        </div>
      </PhoneFrameBody>
    </div>
  );
}
