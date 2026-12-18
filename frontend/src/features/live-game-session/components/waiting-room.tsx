"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ScannableQr } from "@/components/akwaan/scannable-qr";
import { buildJoinInvite, copyToClipboard } from "@/lib/share";
import { teamIdentities, type TeamSlot } from "@/lib/team-identity";
import { cn, getApiErrorMessage } from "@/lib/utils";
import { planSplit } from "../plan-split";
import { playersInRoom } from "../participants";
import {
  assignParticipantTeam,
  createJoinAccess,
  getJoinAccess,
  removeLiveParticipant,
  renameTeam,
  setTeamCaptain,
} from "../api/live-session-api";
import {
  useLiveSession,
  useLiveSessionCommands,
} from "../hooks/live-session-context";
import { PlayerAvatar } from "../match/components/stage/player-badge";
import { TeamMascot } from "../match/components/stage/team-mascot";
import { usePlaySound } from "../match/components/stage/play-sound";
import stageStyles from "../match/components/stage/stage.module.css";
import { TeamNameEditor } from "./team-name-editor";

/**
 * The room everybody sits in before the first challenge (batch 3: RoomEmpty,
 * RoomFill, RoomReady, RoomPlayer).
 *
 * The two teams stand either side of the way in — the QR and the code in the
 * middle, because every phone in the room is pointed there. A tap on a player
 * opens what the host can do with them; a tap on the code copies it. There is
 * no invite link or WhatsApp button here: each phone waiting in the room has
 * its own «نادِ أصحابك».
 *
 * The match starts with at least one player on each side (owner decision,
 * batch 3) — the old «نبدأ واللي يتأخر يلحقنا» is gone.
 */
/**
 * What the room asks for when it issues its own join code. The server holds
 * every room to 12 players and 6 a side whatever is asked; asking for exactly
 * that keeps the two in step.
 */
const JOIN_ACCESS_DEFAULTS = {
  assignmentPolicy: "explicit" as const,
  maximumParticipantCount: 12,
  teamCapacity: 6,
  expiresInMinutes: 120,
};

/** A side's most players: the slots the panel can show. */
const TEAM_SEATS = 6;

const PANEL: Record<TeamSlot, string> = {
  "1": "bg-[color-mix(in_srgb,hsl(var(--team-1-base))_15%,white)]",
  "2": "bg-[color-mix(in_srgb,hsl(var(--team-2-base))_16%,white)]",
};

export function WaitingRoom() {
  const { snapshot, connection } = useLiveSession();
  const command = useLiveSessionCommands();
  const play = usePlaySound();
  const [splitting, setSplitting] = useState(false);
  const [openPlayerId, setOpenPlayerId] = useState<string>();
  // The server's own reason, not a shrug: a refused move and a stale revision
  // are different problems with different fixes.
  const [failure, setFailure] = useState<string>();

  const queryClient = useQueryClient();
  const access = useQuery({
    queryKey: ["live-game-session", snapshot?.sessionId, "join-access"],
    queryFn: () => getJoinAccess(snapshot!.sessionId),
    enabled: Boolean(snapshot?.sessionId),
    retry: false,
  });
  // A room with no way into it is not a room. Nothing in the unified setup
  // flow issues a join code, so the room issues its own the first time it
  // finds none, once per mount; only the controller can.
  const issuing = useRef(false);
  const issue = useMutation({
    mutationFn: () =>
      createJoinAccess(snapshot!.sessionId, JOIN_ACCESS_DEFAULTS),
    onSuccess: (created) => {
      queryClient.setQueryData(
        ["live-game-session", snapshot!.sessionId, "join-access"],
        created,
      );
    },
    onError: (error) =>
      setFailure(getApiErrorMessage(error, "ما قدرنا نفتح باب الغرفة.")),
  });
  useEffect(() => {
    if (!snapshot?.sessionId || !access.isFetched || issuing.current) return;
    if (access.data?.enabled) return;
    issuing.current = true;
    issue.mutate();
  }, [access.data?.enabled, access.isFetched, issue, snapshot?.sessionId]);
  const joinCode = access.data?.enabled ? access.data.joinCode : undefined;
  const invite =
    typeof window === "undefined" || !joinCode
      ? undefined
      : buildJoinInvite(joinCode);

  const move = useMutation({
    mutationFn: (input: { participantId: string; teamId: string }) =>
      assignParticipantTeam(
        snapshot!.sessionId,
        input.participantId,
        input.teamId,
        snapshot!.revision,
      ),
    onError: (error) =>
      setFailure(getApiErrorMessage(error, "ما قدرنا ننقل اللاعب.")),
  });
  const captain = useMutation({
    mutationFn: (input: { teamId: string; participantId: string | null }) =>
      setTeamCaptain(
        snapshot!.sessionId,
        input.teamId,
        input.participantId,
        snapshot!.revision,
      ),
    onError: (error) =>
      setFailure(getApiErrorMessage(error, "ما قدرنا نغيّر الكابتن.")),
  });
  const rename = useMutation({
    mutationFn: (input: { teamId: string; name: string }) =>
      renameTeam(
        snapshot!.sessionId,
        input.teamId,
        input.name,
        snapshot!.revision,
      ),
    onError: (error) =>
      setFailure(getApiErrorMessage(error, "ما قدرنا نغيّر اسم الفريق.")),
  });
  const remove = useMutation({
    mutationFn: (participantId: string) =>
      removeLiveParticipant(
        snapshot!.sessionId,
        participantId,
        snapshot!.revision,
      ),
    onError: (error) =>
      setFailure(getApiErrorMessage(error, "ما قدرنا نطلّع اللاعب.")),
  });

  const teams = useMemo(
    () => teamIdentities((snapshot?.teams ?? []).filter((team) => team.active)),
    [snapshot?.teams],
  );
  const players = useMemo(() => playersInRoom(snapshot), [snapshot]);

  // pop for every player who walks in, a step higher each time (i from 0).
  // The room as it stood when this screen opened is not an arrival.
  const seen = useRef<number>();
  useEffect(() => {
    const count = players.length;
    if (seen.current !== undefined && count > seen.current) {
      play("pop", count - 1);
    }
    seen.current = count;
  }, [players.length, play]);

  // A tap anywhere else, or Escape, closes a player's options.
  useEffect(() => {
    if (!openPlayerId) return;
    const close = (event: Event) => {
      if (
        event instanceof KeyboardEvent
          ? event.key === "Escape"
          : !(event.target as Element | null)?.closest?.(
              "[data-room-player-options]",
            )
      ) {
        setOpenPlayerId(undefined);
      }
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, [openPlayerId]);

  if (!snapshot || teams.length < 2) return null;

  const [first, second] = teams;
  const sideOf = (teamId: string) =>
    players.filter((person) => person.teamId === teamId);
  const unplaced = players.filter(
    (person) => !teams.some((team) => team.id === person.teamId),
  );
  const otherTeam = (teamId: string) => (teamId === first.id ? second : first);
  const busy =
    connection !== "connected" ||
    move.isPending ||
    captain.isPending ||
    rename.isPending ||
    remove.isPending ||
    splitting;
  /** A captain who has since left the side reads as no captain. */
  const captainOf = (teamId: string) => {
    const id = snapshot.teams.find(
      (team) => team.id === teamId,
    )?.captainParticipantId;
    return id && sideOf(teamId).some((person) => person.id === id)
      ? id
      : undefined;
  };

  /**
   * Hands out the players so the two sides come out even. One move at a time:
   * each bumps the session's revision, and each answer carries the revision
   * the next move has to send.
   */
  const splitThem = async () => {
    setSplitting(true);
    setFailure(undefined);
    setOpenPlayerId(undefined);
    const moves = planSplit({
      firstSide: sideOf(first.id).map((person) => person.id),
      secondSide: sideOf(second.id).map((person) => person.id),
      unplaced: unplaced.map((person) => person.id),
      firstTeamId: first.id,
      secondTeamId: second.id,
    });
    let revision = snapshot.revision;
    try {
      for (const next of moves) {
        const updated = await assignParticipantTeam(
          snapshot.sessionId,
          next.participantId,
          next.teamId,
          revision,
        );
        revision = updated.revision;
      }
    } catch (error) {
      setFailure(getApiErrorMessage(error, "ما قدرنا نقسّم الفريقين."));
    } finally {
      setSplitting(false);
    }
  };

  // `begin` is the room's own start; `start` is the fallback for a session
  // already carried to `ready` by the older flow.
  const startAction = ["begin", "start"].find((action) =>
    snapshot.availableActions.includes(action),
  );
  const emptyTeam = teams.find((team) => sideOf(team.id).length === 0);
  const canStart = !emptyTeam && Boolean(startAction) && !busy;

  const act = (run: () => void) => {
    setFailure(undefined);
    setOpenPlayerId(undefined);
    run();
  };

  return (
    <section
      dir="rtl"
      data-testid="waiting-room"
      className="flex flex-1 flex-col font-play text-[hsl(var(--brand-navy))]"
    >
      <div className="mx-auto box-border flex w-full max-w-[1400px] flex-1 items-center justify-center gap-[34px] px-[34px] pt-[22px]">
        {[first, second].map((team, index) => {
          const side = sideOf(team.id);
          const captainId = captainOf(team.id);
          const slot = team.identity.slot;
          const panel = (
            <section
              key={team.id}
              data-testid={`waiting-room-side-${team.id}`}
              className={cn(
                "relative box-border min-w-0 max-w-[440px] flex-1 basis-0 self-center rounded-[32px] min-[900px]:w-[400px] min-[900px]:flex-none min-[900px]:basis-auto border-[3.5px] border-[hsl(var(--brand-navy))] px-5 pb-[22px] shadow-[6px_7px_0_hsl(var(--brand-navy))]",
                PANEL[slot],
              )}
            >
              <span className="mx-auto -mt-[62px] mb-1 block h-[117px] w-[108px]">
                <TeamMascot slot={slot} className="size-full" />
              </span>
              <h2
                className={cn(
                  "mb-3.5 flex justify-center text-center font-bold leading-[42px]",
                  // A twenty-character name stays whole beside its pencil.
                  team.name.length > 12
                    ? "text-[26px] leading-[34px]"
                    : "text-[30px]",
                )}
              >
                <TeamNameEditor
                  teamId={team.id}
                  name={team.name}
                  disabled={busy}
                  wrap
                  onRename={(name) => act(() => rename.mutate({ teamId: team.id, name }))}
                />
              </h2>
              {side.length === 0 ? (
                <p
                  data-testid="waiting-room-empty-side"
                  className="m-0 rounded-[20px] border-[2.5px] border-dashed border-[#B9AEDD] py-[30px] text-center text-[21px] leading-[32px] text-[#4A5468]"
                >
                  ننتظر أول لاعب
                </p>
              ) : (
                <ul
                  aria-label={`لاعبين ${team.name}`}
                  className="m-0 grid list-none grid-cols-2 gap-[11px] p-0"
                >
                  {side.map((person) => {
                    const open = openPlayerId === person.id;
                    const isCaptain = person.id === captainId;
                    return (
                      <li
                        key={person.id}
                        data-testid="waiting-room-player"
                        data-room-player-options={open || undefined}
                        className={cn("relative", stageStyles.inn)}
                      >
                        <button
                          type="button"
                          aria-expanded={open}
                          aria-haspopup="dialog"
                          aria-label={`خيارات ${person.displayName}`}
                          disabled={busy}
                          onClick={() =>
                            setOpenPlayerId(open ? undefined : person.id)
                          }
                          className={cn(
                            "box-border flex h-16 w-full items-center gap-2 rounded-[20px] border-[2.5px] border-[hsl(var(--brand-navy))] bg-white pe-2 ps-2.5 text-start text-[hsl(var(--brand-navy))] disabled:cursor-default",
                            open && "border-[3px] bg-[hsl(var(--brand-gold))]",
                            !person.connected && "opacity-60",
                          )}
                        >
                          {/* The crown sits on the avatar, so it never
                              takes room from the name. */}
                          <span className="relative flex-none">
                            <PlayerAvatar
                              avatarKey={person.avatarKey}
                              slot={slot}
                              size={46}
                            />
                            {isCaptain && (
                              <span className="absolute -top-[15px] left-1/2 -translate-x-1/2">
                                <CaptainCrown />
                              </span>
                            )}
                          </span>
                          <strong className="min-w-0 flex-1 truncate text-[20px]">
                            {person.displayName}
                          </strong>
                        </button>
                        {open && (
                          <div
                            role="dialog"
                            aria-label={`خيارات ${person.displayName}`}
                            data-testid="waiting-room-player-options"
                            className="absolute left-1/2 top-[calc(100%+14px)] z-30 box-border flex w-[250px] -translate-x-1/2 flex-col gap-2.5 rounded-[24px] border-[3px] border-[hsl(var(--brand-navy))] bg-[#F5F2FD] p-3 shadow-[5px_6px_0_hsl(var(--brand-navy))]"
                          >
                            <i
                              aria-hidden
                              className="absolute -top-[13px] left-1/2 size-5 -translate-x-1/2 rotate-45 border-[3px] border-b-0 border-r-0 border-[hsl(var(--brand-navy))] bg-[#F5F2FD]"
                            />
                            <button
                              type="button"
                              disabled={busy || isCaptain}
                              aria-pressed={isCaptain}
                              onClick={() =>
                                act(() =>
                                  captain.mutate({
                                    teamId: team.id,
                                    participantId: person.id,
                                  }),
                                )
                              }
                              className={ROOM_OPTION}
                              style={{ background: "hsl(var(--brand-gold))" }}
                            >
                              خلّه الكابتن
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                act(() =>
                                  move.mutate({
                                    participantId: person.id,
                                    teamId: otherTeam(team.id).id,
                                  }),
                                )
                              }
                              className={ROOM_OPTION}
                            >
                              انقله للفريق الثاني
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                act(() => remove.mutate(person.id))
                              }
                              className={ROOM_OPTION}
                            >
                              طلّعه من الغرفة
                            </button>
                          </div>
                        )}
                      </li>
                    );
                  })}
                  {side.length % 2 === 1 && side.length < TEAM_SEATS && (
                    <li
                      aria-hidden
                      className="box-border h-16 rounded-[20px] border-[2.5px] border-dashed border-[#B9AEDD]"
                    />
                  )}
                </ul>
              )}
            </section>
          );
          return index === 0 ? (
            <FragmentWithJoin
              key={team.id}
              panel={panel}
              join={
                <JoinCard
                  someoneJoined={players.length > 0}
                  joinCode={joinCode}
                  inviteUrl={invite?.url}
                />
              }
            />
          ) : (
            panel
          );
        })}
      </div>

      {unplaced.length > 0 && (
        <div
          data-testid="waiting-room-unplaced"
          className="mx-auto mt-3 flex flex-wrap items-center justify-center gap-2.5"
        >
          {unplaced.map((person) => (
            <span
              key={person.id}
              className="flex items-center gap-2 rounded-full border-[2.5px] border-[hsl(var(--brand-navy))] bg-white py-1 pe-1 ps-3 text-[18px] font-bold"
            >
              {person.displayName}
              {teams.map((team) => (
                <button
                  key={team.id}
                  type="button"
                  disabled={busy}
                  aria-label={`حط ${person.displayName} في ${team.name}`}
                  onClick={() =>
                    act(() =>
                      move.mutate({ participantId: person.id, teamId: team.id }),
                    )
                  }
                  className="rounded-full border-2 border-[hsl(var(--brand-navy))] px-3 text-small font-bold"
                >
                  {team.name}
                </button>
              ))}
            </span>
          ))}
        </div>
      )}

      <div className="flex items-center justify-center gap-[18px] pb-[22px] pt-3.5">
        <button
          type="button"
          data-testid="waiting-room-start"
          disabled={!canStart}
          onClick={() => startAction && command(startAction, {})}
          style={
            canStart
              ? ({ "--lit-ring": "rgba(217,177,104,.4)" } as React.CSSProperties)
              : undefined
          }
          className={cn(
            "box-border h-[68px] min-w-[340px] whitespace-nowrap rounded-full px-[34px] font-bold",
            canStart
              ? cn(
                  "border-[3px] border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-gold))] text-[27px] text-[hsl(var(--brand-navy))] shadow-[4px_5px_0_hsl(var(--brand-navy))]",
                  stageStyles.lit,
                )
              : "cursor-default border-[3px] border-dashed border-[#9C92C4] bg-white/70 text-[23px] text-[#4A5468]",
          )}
        >
          {players.length === 0
            ? "ننتظر أول لاعب"
            : emptyTeam
              ? `ننتظر لاعب من ${emptyTeam.name}`
              : "ابدأ المباراة"}
        </button>
        {players.length >= 2 && (
          <button
            type="button"
            data-testid="waiting-room-split"
            disabled={busy}
            onClick={() => void splitThem()}
            className="h-14 rounded-full border-[2.5px] border-[hsl(var(--brand-navy))] bg-white px-[26px] text-[20px] font-bold text-[hsl(var(--brand-navy))] disabled:opacity-40"
          >
            قسّمونا عشوائي
          </button>
        )}
      </div>

      {failure && (
        <p
          role="alert"
          data-testid="waiting-room-failure"
          className="mx-auto mb-3 rounded-2xl border-[2.5px] border-[hsl(var(--brand-navy))] bg-white px-4 py-2 text-[18px] font-bold"
        >
          {failure}
        </p>
      )}
    </section>
  );
}

const ROOM_OPTION =
  "box-border h-12 w-full rounded-2xl border-[2.5px] border-[hsl(var(--brand-navy))] bg-white text-[19px] font-bold text-[hsl(var(--brand-navy))] disabled:cursor-default disabled:opacity-60";

/** The first team, then the way in, in reading order (right to left). */
function FragmentWithJoin({
  panel,
  join,
}: {
  panel: React.ReactNode;
  join: React.ReactNode;
}) {
  return (
    <>
      {panel}
      {join}
    </>
  );
}

/** The crown beside a team's captain. */
function CaptainCrown() {
  return (
    <svg
      width="30"
      height="22"
      viewBox="0 0 92 66"
      role="img"
      aria-label="الكابتن"
      data-testid="waiting-room-captain-badge"
      className="flex-none"
    >
      <path
        d="M8 58L4 16l22 17L46 5l20 28 22-17-4 42z"
        fill="hsl(var(--brand-gold))"
        stroke="hsl(var(--brand-navy))"
        strokeWidth="8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** The way in: the QR, and under it the code, which a tap copies. */
function JoinCard({
  someoneJoined,
  joinCode,
  inviteUrl,
}: {
  someoneJoined: boolean;
  joinCode: string | undefined;
  inviteUrl: string | undefined;
}) {
  return (
    <section
      aria-label="الانضمام"
      className="box-border flex w-[340px] flex-none flex-col items-center self-center rounded-[28px] border-[9px] border-[hsl(var(--brand-gold))] bg-white pb-3.5 shadow-[0_0_0_3px_hsl(var(--brand-navy)),8px_10px_0_2px_hsl(var(--brand-navy))]"
    >
      <h1 className="m-0 mb-4 self-stretch bg-[hsl(var(--brand-gold))] px-2.5 pb-3 pt-0.5 text-center text-[28px] font-bold leading-[42px]">
        {someoneJoined ? "باقي أحد؟ امسحوا" : "امسحوا وادخلوا"}
      </h1>
      <div
        data-testid="waiting-room-qr"
        data-join-code={joinCode ?? ""}
        className="grid size-[252px] place-items-center"
      >
        {inviteUrl ? (
          <ScannableQr value={inviteUrl} fluid />
        ) : (
          <span className="text-[18px] font-bold text-[#4A5468]">
            نجهّز الرمز…
          </span>
        )}
      </div>
      {joinCode && (
        <button
          type="button"
          data-testid="waiting-room-code"
          aria-label={`انسخ كود الغرفة ${joinCode}`}
          onClick={async () => {
            const copied = await copyToClipboard(joinCode);
            if (copied) toast.success("نسخنا كود الغرفة!");
          }}
          dir="ltr"
          className="mt-2.5 bg-transparent text-[34px] font-bold leading-[46px] tracking-[6px] text-[hsl(var(--brand-navy))]"
        >
          {joinCode}
        </button>
      )}
    </section>
  );
}
