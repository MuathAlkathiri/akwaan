"use client";

import { useContext, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { teamIdentityOf, type TeamSlot } from "@/lib/team-identity";
import { buildJoinInvite, shareOrCopy } from "@/lib/share";
import { cn, getApiErrorMessage } from "@/lib/utils";
import { useLiveSession } from "../../hooks/live-session-context";
import { InviteCodeContext } from "../../components/invite-friends";
import { MicAsk } from "../../components/mic-ask";
import {
  isOnePlayerASide,
  PHONES_MAX_PLAYERS,
  PHONES_TEAM_CAPACITY,
} from "../../hooks/one-player-a-side";
import { usePhonesOnly } from "../../hooks/use-phones-only";
import { useMicPermission } from "../../mic-permission";
import { playersInRoom } from "../../participants";
import look from "@/components/look/look.module.css";
import { LookCharacter, type LookPose } from "@/components/look/look-character";
import { LookStage } from "@/components/look/look-stage";
import { LookTitle } from "@/components/look/look-title";
import { personPhrase } from "../person-phrases";
import { CaptainBadge, CaptainCrown } from "./captain-crown";
import { PhoneFrameBody, PhoneFrameHeader } from "./stage/phone-frame";
import sideways from "./phone-sideways.module.css";
import { TeamMascot } from "./stage/team-mascot";
import { useMobileParticipantId } from "./mobile-gameplay-shell";
import stageStyles from "./stage/stage.module.css";

/**
 * A player's character, whole, sized by the phone's height. A player without
 * one stands as the team's own character.
 */
function Player({
  avatarKey,
  slot,
  pose,
  className,
}: {
  avatarKey: string | undefined;
  slot: TeamSlot;
  pose: LookPose;
  className: string;
}) {
  const shape = cn("block w-auto flex-none", className);
  return avatarKey ? (
    <LookCharacter characterKey={avatarKey} pose={pose} className={shape} />
  ) : (
    <TeamMascot slot={slot} pose={pose} className={shape} />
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
  const phonesOnly = usePhonesOnly(participantId);
  const mic = useMicPermission();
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

  // Four and five teammates stand on one line, so nobody ends up under the
  // button on a short phone.
  const crowded = mates.length > 3;
  const isCaptain = team.captainParticipantId === me.id;
  // With no TV the sides are teams from the third player on: the room is theirs
  // to fill and to sort out. One against one there is nothing here to press.
  const inTeams = !phonesOnly || !phonesOnly.onePlayerASide;
  const players = playersInRoom(snapshot);
  const canInvite =
    inTeams && !(phonesOnly && players.length >= PHONES_MAX_PLAYERS);
  const canSwitch =
    inTeams &&
    !(
      phonesOnly &&
      (players.length < 3 ||
        players.filter((person) => person.teamId === other?.id).length >=
          PHONES_TEAM_CAPACITY)
    );
  // The line about the microphone takes its room from the player's own
  // character on a short phone, never from the teammates under it.
  const micLine = mic === "unasked" || mic === "blocked";
  return (
    <LookStage
      data-testid="phone-frame-body"
      glow={`hsl(var(--team-${slot}-base))`}
      className="flex min-h-0 flex-1 flex-col font-play [container-type:size]"
    >
      <section
        data-testid="join-wait"
        data-crowded={crowded ? "true" : "false"}
        className={cn(
          "box-border flex min-h-0 flex-1 flex-col px-[18px] pb-[min(3.592cqh,28px)] pt-[min(2.053cqh,16px)] text-center",
          sideways.room,
        )}
      >
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center">
          <span className="relative block flex-none">
            <Player
              avatarKey={me.avatarKey}
              slot={slot}
              pose="cheer"
              className={
                micLine
                  ? crowded
                    ? "h-[clamp(44px,calc(75cqh_-_400px),150px)]"
                    : isCaptain
                      ? // The badge under the name takes its room from here.
                        "h-[clamp(44px,calc(75cqh_-_430px),172px)]"
                      : "h-[clamp(44px,calc(75cqh_-_360px),226px)]"
                  : crowded
                    ? "h-[min(19cqh,150px)]"
                    : isCaptain
                      ? "h-[min(22cqh,172px)]"
                      : "h-[min(29cqh,226px)]"
              }
            />
            {isCaptain && <CaptainCrown wearer={me.avatarKey ?? slot} />}
          </span>
          <LookTitle
            mark={
              <>
                <bdi>{me.displayName}</bdi>!
              </>
            }
            className={cn(
              "!mt-[min(2.053cqh,16px)] [overflow-wrap:anywhere]",
              // A long name on two lines, not three over the teammates.
              me.displayName.length > 12
                ? "text-[29px] leading-[40px]"
                : "text-[40px] leading-[56px]",
            )}
          >
            حيّاك يا{" "}
          </LookTitle>
          {isCaptain && <CaptainBadge className="mt-[min(1.2cqh,12px)]" />}
          <p
            className={cn(
              "m-0 mt-3 text-[20px] leading-[31px] text-[color:var(--look-on-soft)]",
              micLine
                ? "mb-[clamp(8px,calc(12cqh_-_52px),34px)]"
                : "mb-[min(4.361cqh,34px)]",
            )}
          >
            {phonesOnly?.host ? (
              <bdi>{personPhrase("start", phonesOnly.host.displayName)}</bdi>
            ) : (
              "ننتظر الباقين، والمباراة تبدأ من الشاشة"
            )}
          </p>
          {mates.length > 0 && (
            <>
              <strong
                className={cn(
                  "mb-[min(1.54cqh,12px)] text-[20px] leading-[30px]",
                  // On the shortest phones the captain's badge takes its line.
                  isCaptain && "[@container_(max-height:520px)]:hidden",
                )}
              >
                معك في الفريق
              </strong>
              <ul
                aria-label="فريقك"
                className={cn(
                  "m-0 flex list-none justify-center p-0",
                  crowded ? "gap-1.5" : "flex-wrap gap-4",
                )}
              >
                {mates.map((mate) => (
                  <li
                    key={mate.id}
                    className={cn(
                      "flex flex-col items-center gap-1 font-bold leading-[26px]",
                      crowded ? "w-[60px] min-w-0 text-[15px]" : "w-[72px] text-[18px]",
                      stageStyles.inn,
                    )}
                  >
                    <Player
                      avatarKey={mate.avatarKey}
                      slot={slot}
                      pose="stand"
                      className={
                        crowded ? "h-[min(8cqh,62px)]" : "h-[min(10.5cqh,82px)]"
                      }
                    />
                    <span className="w-full truncate">{mate.displayName}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
        {!phonesOnly && (
          <MicAsk explainBlocked className="mt-2 mb-[min(1.797cqh,14px)] flex-none" />
        )}
        {joinCode && canInvite && (
          <button
            type="button"
            data-testid="invite-friends"
            onClick={() => void invite()}
            className="box-border h-[clamp(48px,9.746cqh,76px)] w-full flex-none rounded-full bg-[var(--look-gold)] text-[28px] font-normal text-[color:var(--look-ink)] transition-transform [font-family:var(--look-title-font)] active:scale-[0.98]"
          >
            نادِ أصحابك
          </button>
        )}
        {other && chooseOwnTeam && canSwitch && (
          <button
            type="button"
            data-testid="join-wait-switch"
            disabled={switching}
            onClick={() => void switchTeam()}
            className="mt-[min(1.797cqh,14px)] h-12 flex-none bg-transparent text-[19px] font-bold text-[color:var(--look-on-soft)] underline underline-offset-[5px] disabled:opacity-60"
          >
            بدّل فريقك
          </button>
        )}
      </section>
    </LookStage>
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
      className={cn(
        look.light,
        "fixed inset-0 z-50 flex flex-col bg-[var(--look-cream)] pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)]",
      )}
    >
      {header ??
        (seat && (
          <PhoneFrameHeader
            teamName={seat.team.name}
            slot={seat.slot}
            alone={isOnePlayerASide(seat.snapshot)}
            {...(seat.score ? { score: seat.score } : {})}
          />
        ))}
      <PhoneFrameBody tone="lavender" className="[container-type:size]">
        <div className="box-border flex flex-1 flex-col items-center justify-center gap-[min(1.54cqh,12px)] px-[18px] pb-[min(4.361cqh,34px)] pt-[min(2.053cqh,16px)] text-center">
          {seat && (
            <span className="opacity-45">
              <Player
                avatarKey={seat.me.avatarKey}
                slot={seat.slot}
                pose="sad"
                className="h-[min(25cqh,195px)]"
              />
            </span>
          )}
          <h1 className="m-0 mt-[min(1.284cqh,10px)] text-[38px] font-normal leading-[54px] [font-family:var(--look-title-font)]">
            راح النت عنك
          </h1>
          <p className="m-0 text-balance text-[20px] leading-8 text-[color:var(--look-on-soft)]">
            نحاول نرجّعك، ومكانك محفوظ
          </p>
          <span
            style={{ "--lit-ring": "rgba(124,98,213,.25)" } as React.CSSProperties}
            className={cn(
              "mt-[min(2.31cqh,18px)] rounded-full bg-white px-[26px] pb-[7px] pt-1 text-[20px] font-bold leading-9",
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
