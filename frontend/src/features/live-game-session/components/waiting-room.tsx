"use client";

import { useContext, useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ScannableQr } from "@/components/akwaan/scannable-qr";
import { buildJoinInvite, copyToClipboard, shareOrCopy } from "@/lib/share";
import { teamIdentities, type TeamSlot } from "@/lib/team-identity";
import { LookButton } from "@/components/look/look-button";
import { LookCharacter } from "@/components/look/look-character";
import look from "@/components/look/look.module.css";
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
import { usePhonesOnly } from "../hooks/use-phones-only";
import { localizeMatchError } from "../match/errors/match-errors";
import { InviteCodeContext } from "./invite-friends";
import { FarFriendButton } from "../far/far-friend-button";
import { CaptainPicker } from "../match/components/captain-control";
import { CaptainCrown } from "../match/components/captain-crown";
import { KeyWordTitle } from "../match/components/key-word-title";
import { TeamMascot } from "../match/components/stage/team-mascot";
import { usePlaySound } from "../match/components/stage/play-sound";
import layout from "./waiting-room.module.css";
import stageStyles from "../match/components/stage/stage.module.css";
import { RoomScopes } from "./room-scopes";
import {
  PHONES_MAX_PLAYERS,
  PHONES_TEAM_CAPACITY,
} from "../hooks/one-player-a-side";
import { TeamNameEditor } from "./team-name-editor";

/**
 * The room everybody sits in before the first challenge, on the charcoal page
 * the Match shell draws.
 *
 * Each side holds its players and nobody else: a seat appears with its player
 * and goes with them, so the room never says how many a team should be.
 *
 * On the big screen each team's side has its own QR, which joins that team; the
 * code stands small in the bottom bar for whoever cannot scan. On the
 * host's phone there is one QR between the sides, and it asks for the team. A
 * tap on a player opens what the host can do with them, a tap on a team's crown
 * chooses its captain, and a tap on the code copies it. There is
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

/** The most players the server lets a side have. */
const TEAM_FULL = JOIN_ACCESS_DEFAULTS.teamCapacity;

const PANEL: Record<TeamSlot, string> = {
  "1": "ring-team-1-base",
  "2": "ring-team-2-base",
};
const NAME: Record<TeamSlot, string> = {
  "1": "bg-team-1-fill text-team-1-fill-foreground",
  "2": "bg-team-2-fill text-team-2-fill-foreground",
};

export function WaitingRoom() {
  const { snapshot, connection, miniMatch, watchOnly } = useLiveSession();
  // A mini match: the first player's phone is the host's screen, and there is
  // no account, so nothing here may ask for one.
  const phonesPlayer = usePhonesOnly();
  const phonesOnly = Boolean(phonesPlayer);
  /** Two sides beside each other on one phone: everything in them is small. */
  const phoneTeams = phonesPlayer?.onePlayerASide === false;
  const inviteCode = useContext(InviteCodeContext);
  // Neither a phones-only room nor a copy of the TV has the host's account:
  // the code comes with the page.
  const codeGiven = phonesOnly || watchOnly === true;
  const command = useLiveSessionCommands();
  const play = usePlaySound();
  const [splitting, setSplitting] = useState(false);
  /** The team whose name is being typed: the field takes the whole line. */
  const [renaming, setRenaming] = useState<string>();
  const [openPlayerId, setOpenPlayerId] = useState<string>();
  // The server's own reason, not a shrug: a refused move and a stale revision
  // are different problems with different fixes.
  const [failure, setFailure] = useState<string>();

  const queryClient = useQueryClient();
  const access = useQuery({
    queryKey: ["live-game-session", snapshot?.sessionId, "join-access"],
    queryFn: () => getJoinAccess(snapshot!.sessionId),
    enabled: Boolean(snapshot?.sessionId) && !codeGiven,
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
    if (codeGiven) return;
    if (!snapshot?.sessionId || !access.isFetched || issuing.current) return;
    if (access.data?.enabled) return;
    issuing.current = true;
    issue.mutate();
  }, [
    access.data?.enabled,
    access.isFetched,
    issue,
    codeGiven,
    snapshot?.sessionId,
  ]);
  const joinCode = codeGiven
    ? inviteCode
    : access.data?.enabled
      ? access.data.joinCode
      : undefined;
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
      setFailure(getApiErrorMessage(error, "ما قدرنا نغيّر القائد.")),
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

  const beginAlone = useMutation({
    mutationFn: async () => miniMatch?.begin(),
    onError: (error) => setFailure(localizeMatchError(error).message),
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
    beginAlone.isPending ||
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
  const startAction = phonesOnly
    ? "begin"
    : ["begin", "start"].find((action) =>
        snapshot.availableActions.includes(action),
      );
  const emptyTeam = teams.find((team) => sideOf(team.id).length === 0);
  const canStart =
    !emptyTeam && Boolean(startAction) && !busy && !watchOnly;

  const act = (run: () => void) => {
    setFailure(undefined);
    setOpenPlayerId(undefined);
    run();
  };

  return (
    <section
      dir="rtl"
      data-testid="waiting-room"
      className="flex flex-1 flex-col font-play text-[color:var(--look-on)]"
    >
      <div className={cn(
          "mx-auto box-border grid w-full max-w-[1360px] flex-1 content-center items-center gap-x-7 gap-y-5 px-1 pt-2 sm:px-6",
          phonesOnly
            ? "max-w-[560px] grid-cols-2 gap-x-3 px-[18px] sm:px-[18px]"
            : layout.room,
          // Eight players and the start button, on the shortest phone.
          phoneTeams && "[@media(max-height:700px)]:gap-y-2 [@media(max-height:700px)]:pt-1",
        )}>
        {phonesOnly ? (
          <FriendInvite
            {...(joinCode && players.length < PHONES_MAX_PLAYERS
              ? { joinCode }
              : {})}
            first={Boolean(emptyTeam)}
          />
        ) : (
          <JoinCard
            joinCode={joinCode}
            inviteUrl={invite?.url}
          />
        )}
        {[first, second].map((team, index) => {
          const side = sideOf(team.id);
          const captainId = captainOf(team.id);
          const slot = team.identity.slot;
          // Four stand two by two; everyone else at most three to a line.
          const perLine = side.length === 4 || phoneTeams ? 2 : 3;
          const lastLineOf = (each: number) =>
            side.length > each
              ? Math.floor((side.length - 1) / each) * each
              : Number.POSITIVE_INFINITY;
          const lastLine = lastLineOf(perLine);
          // Beside their QR, on the big screen, they stand two to a line.
          const lastWideLine = lastLineOf(2);
          return (
            <section
              key={team.id}
              data-testid={`waiting-room-side-${team.id}`}
              className={cn(
                "relative box-border flex min-w-0 flex-col self-stretch rounded-[28px] bg-[var(--look-surface-2)] p-4 ring-[3px] ring-inset",
                !phonesOnly && (index === 0 ? layout.first : layout.second),
                PANEL[slot],
                // And over the other side, which is drawn after this one.
                side.some((person) => person.id === openPlayerId) && "z-10",
              )}
            >
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                <h2
                  className={cn(
                    "m-0 flex min-w-0 max-w-full rounded-[24px] py-0.5 font-normal [font-family:var(--look-title-font)]",
                    phoneTeams ? "ps-3" : "pe-1.5 ps-5",
                    // A twenty-character name stays whole beside its pencil.
                    phoneTeams
                      ? "text-[22px] leading-[34px]"
                      : team.name.length > 12
                        ? "text-[21px] leading-[28px]"
                        : "text-[26px] leading-[38px]",
                    NAME[slot],
                  )}
                >
                  {phonesOnly ? (
                    <bdi
                      className={cn(
                        "min-w-0 [overflow-wrap:anywhere]",
                        phoneTeams ? "pe-3" : "pe-3.5",
                      )}
                    >
                      {/* The side is its player, and nobody's until they come. */}
                      {side.length > 0 ? team.name : "خويك"}
                    </bdi>
                  ) : watchOnly ? (
                    <bdi className="min-w-0 pe-3.5 [overflow-wrap:anywhere]">
                      {team.name}
                    </bdi>
                  ) : (
                    <TeamNameEditor
                      teamId={team.id}
                      name={team.name}
                      disabled={busy}
                      wrap
                      onEditing={(editing) =>
                        setRenaming(editing ? team.id : undefined)
                      }
                      onRename={(name) =>
                        act(() => rename.mutate({ teamId: team.id, name }))
                      }
                    />
                  )}
                </h2>
                {!phonesOnly && side.length > 0 && renaming !== team.id && (!watchOnly || captainId) && (
                  <CaptainPicker
                    teamId={team.id}
                    teamName={team.name}
                    players={side}
                    captainId={captainId}
                    disabled={busy}
                    // Under a long name on a phone it keeps to the same edge,
                    // so its list opens over the panel.
                    className="ms-auto"
                    {...(watchOnly
                      ? {}
                      : {
                          onChoose: (participantId: string | null) =>
                            act(() =>
                              captain.mutate({ teamId: team.id, participantId }),
                            ),
                        })}
                  />
                )}
              </div>
              <div
                className={cn(
                  "flex min-h-0 flex-1",
                  // The QRs stand at the outer edges, as far apart as can be.
                  index === 1 && "flex-row-reverse",
                )}
              >
              {!phonesOnly && (
                <TeamQr
                  teamName={team.name}
                  {...(joinCode && typeof window !== "undefined"
                    ? { url: buildJoinInvite(joinCode, team.id).url }
                    : {})}
                />
              )}
              {side.length === 0 ? (
                <div className="flex min-w-0 flex-1 flex-col items-center justify-center gap-3 py-5">
                  <TeamMascot
                    slot={slot}
                    pose="phone"
                    className="block h-[210px] w-auto max-md:h-[130px]"
                  />
                  <p
                    data-testid="waiting-room-empty-side"
                    className="m-0 text-center text-[22px] leading-[34px] text-[color:var(--look-on-soft)]"
                  >
                    {phonesOnly ? "ننتظر خويك" : "ننتظر أول لاعب"}
                  </p>
                </div>
              ) : (
                <ul
                  aria-label={`لاعبين ${team.name}`}
                  className={cn(
                    "m-0 flex min-w-0 flex-1 list-none flex-wrap content-center items-start justify-center p-0",
                    phoneTeams ? "pt-1" : "gap-y-3 pt-3",
                    // Three lines of two, without making the page any taller:
                    // a taller page is a smaller QR.
                    side.length > 4 && "min-[1000px]:gap-y-0",
                  )}
                >
                  {side.map((person, seat) => {
                    const open = openPlayerId === person.id;
                    const isCaptain = person.id === captainId;
                    const inLine = Math.min(
                      perLine,
                      side.length - Math.floor(seat / perLine) * perLine,
                    );
                    return (
                      <li
                        key={person.id}
                        data-testid="waiting-room-player"
                        data-room-player-options={open || undefined}
                        className={cn(
                          "relative min-w-0",
                          perLine === 2 ? "w-1/2" : "w-1/3",
                          side.length === 1 && "w-2/3",
                          side.length === 2 && "w-1/2",
                          side.length > 1 && "min-[1000px]:w-1/2",
                          stageStyles.inn,
                          // Its options stand over the players beside it.
                          open && "z-30",
                        )}
                      >
                        <button
                          type="button"
                          {...(codeGiven
                            ? { "aria-label": person.displayName }
                            : {
                                "aria-expanded": open,
                                "aria-haspopup": "dialog" as const,
                                "aria-label": `خيارات ${person.displayName}`,
                              })}
                          disabled={busy || codeGiven}
                          onClick={() =>
                            setOpenPlayerId(open ? undefined : person.id)
                          }
                          className={cn(
                            "box-border flex w-full flex-col items-center gap-1 rounded-[20px] px-1 pb-1.5 transition-colors hover:bg-[var(--look-surface-3)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--look-gold-deep)] disabled:cursor-default",
                            phoneTeams
                              ? "px-0 pt-3.5 [@media(max-height:700px)]:pt-2.5"
                              : "pt-4",
                            open && "bg-[var(--look-surface-3)]",
                            side.length > 4 && "min-[1000px]:pt-2.5",
                            !person.connected && "opacity-60",
                          )}
                        >
                          <span className="relative block max-w-full flex-none">
                            <SeatCharacter
                              avatarKey={person.avatarKey}
                              slot={slot}
                              className={cn(
                                "block w-auto max-w-full",
                                // Up to four a side, and the start stays in sight.
                                phoneTeams
                                  ? "max-md:h-[46px] [@media(max-height:700px)]:h-[38px]"
                                  : "max-md:h-[84px]",
                                side.length <= 2
                                  ? "h-[196px]"
                                  : side.length === 3
                                    ? "h-[156px]"
                                    : "h-[118px]",
                                side.length === 2 && "min-[1000px]:h-[150px]",
                                side.length === 3 && "min-[1000px]:h-[132px]",
                                side.length > 4 && "min-[1000px]:h-[72px]",
                              )}
                            />
                            {/* Over the head, so it never takes room from the
                                name. */}
                            {isCaptain && (
                              <CaptainCrown
                                wearer={person.avatarKey ?? slot}
                                testId="waiting-room-captain-badge"
                              />
                            )}
                          </span>
                          <strong
                            className={cn(
                              "line-clamp-2 w-full text-center font-bold [overflow-wrap:anywhere]",
                              person.displayName.length > 12 ||
                                (phoneTeams && person.displayName.length > 6)
                                ? "text-[17px] leading-[22px]"
                                : "text-[21px] leading-[28px]",
                              // Half a phone's half: a long first name keeps to one line.
                              phoneTeams &&
                                person.displayName.length > 8 &&
                                "text-[12px] leading-[20px]",
                            )}
                          >
                            {person.displayName}
                          </strong>
                        </button>
                        {open && (
                          <div
                            role="dialog"
                            aria-label={`خيارات ${person.displayName}`}
                            data-testid="waiting-room-player-options"
                            className={cn(
                              look.light,
                              "absolute left-1/2 z-30 box-border flex w-[250px] -translate-x-1/2 flex-col gap-2 rounded-[24px] bg-[var(--look-cream)] p-3",
                              // On a phone the outer seats' open inwards.
                              inLine > 1 &&
                                seat % perLine === 0 &&
                                "max-md:left-auto max-md:right-0 max-md:translate-x-0",
                              inLine > 1 &&
                                seat % perLine === inLine - 1 &&
                                "max-md:left-0 max-md:translate-x-0",
                              // The bottom line's opens upwards: the screen
                              // ends right under it.
                              seat >= lastLine
                                ? "max-[999px]:bottom-[calc(100%-46px)]"
                                : "max-[999px]:top-[calc(100%-46px)]",
                              seat >= lastWideLine
                                ? "min-[1000px]:bottom-[calc(100%-46px)]"
                                : "min-[1000px]:top-[calc(100%-46px)]",
                            )}
                          >
                            <LookButton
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
                            >
                              خلّه القائد
                            </LookButton>
                            <LookButton
                              tone="cream"
                              disabled={busy}
                              onClick={() =>
                                act(() =>
                                  move.mutate({
                                    participantId: person.id,
                                    teamId: otherTeam(team.id).id,
                                  }),
                                )
                              }
                              className={cn(ROOM_OPTION, "bg-white")}
                            >
                              انقله للفريق الثاني
                            </LookButton>
                            <LookButton
                              tone="cream"
                              disabled={busy}
                              onClick={() =>
                                act(() => remove.mutate(person.id))
                              }
                              className={cn(ROOM_OPTION, "bg-white")}
                            >
                              طلّعه من الغرفة
                            </LookButton>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
              </div>
              {side.length >=
                (phonesOnly ? PHONES_TEAM_CAPACITY : TEAM_FULL) && (
                <p
                  className={cn(
                    "m-0 text-center text-[18px] font-bold leading-[26px] text-[color:var(--look-on-soft)]",
                    // Under the team's QR on the big screen, where whoever is
                    // about to scan is looking, and taking no height there.
                    !phonesOnly &&
                      "min-[1000px]:absolute min-[1000px]:bottom-3 min-[1000px]:w-[min(300px,50%)]",
                    !phonesOnly &&
                      (index === 0
                        ? "min-[1000px]:start-4"
                        : "min-[1000px]:end-4"),
                  )}
                >
                  الفريق مليان
                </p>
              )}
            </section>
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
              className="flex flex-wrap items-center gap-2 rounded-[24px] bg-[var(--look-surface-3)] py-1.5 pe-1.5 ps-4 text-[18px] font-bold"
            >
              {person.displayName}
              {!watchOnly && teams.map((team) => (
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
                  className="inline-flex min-h-9 items-center gap-2 rounded-full bg-[var(--look-cream)] px-3.5 text-small font-bold text-[color:var(--look-ink)] hover:bg-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--look-gold-deep)] disabled:opacity-50"
                >
                  <span
                    aria-hidden
                    className={cn("size-3 rounded-full", team.identity.dot)}
                  />
                  {team.name}
                </button>
              ))}
            </span>
          ))}
        </div>
      )}

      <RoomScopes />

      {/* On the big screen the code has its own third of the bar, so it never
          moves the start button or sits on it. */}
      <div
        data-testid="waiting-room-bar"
        className={cn(
          "mx-auto box-border w-full max-w-[1360px] items-center gap-x-4 px-1 pb-5 pt-4 sm:px-6 min-[1000px]:grid min-[1000px]:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]",
          phoneTeams && "[@media(max-height:700px)]:py-2",
        )}
      >
      {!codeGiven && (
        <div className="mb-3 flex justify-center min-[1000px]:mb-0 min-[1000px]:justify-start">
          <FarFriendButton sessionId={snapshot.sessionId} />
        </div>
      )}
      <div className="flex flex-wrap items-center justify-center gap-x-[18px] gap-y-3 min-[1000px]:col-start-2">
        <LookButton
          data-testid="waiting-room-start"
          tone={canStart ? "gold" : "quiet"}
          disabled={!canStart}
          onClick={() =>
            phonesOnly
              ? act(() => beginAlone.mutate())
              : startAction && command(startAction, {})
          }
          style={
            canStart
              ? ({ "--lit-ring": "rgba(217,177,104,.4)" } as React.CSSProperties)
              : undefined
          }
          className={cn(
            // A long team name wraps instead of widening a phone.
            "min-h-[66px] min-w-[min(340px,86vw)] max-w-full whitespace-normal px-8",
            canStart
              ? cn("text-[29px]", stageStyles.lit)
              : // Waiting, not broken: the line is read from across the room.
                "text-[23px] disabled:opacity-100",
          )}
        >
          {phonesOnly && emptyTeam
            ? "ننتظر خويك"
            : players.length === 0
              ? "ننتظر أول لاعب"
              : emptyTeam
                ? `ننتظر لاعب من ${emptyTeam.name}`
                : watchOnly
                  ? "ننتظر البداية"
                  : "ابدأ المباراة"}
        </LookButton>
        {!codeGiven && players.length >= 2 && (
          <LookButton
            tone="quiet"
            data-testid="waiting-room-split"
            disabled={busy}
            onClick={() => void splitThem()}
            className="min-h-[56px]"
          >
            قسّمونا عشوائي
          </LookButton>
        )}
      </div>
      {!phonesOnly && joinCode && (
        <RoomCode
          joinCode={joinCode}
          testId="waiting-room-code"
          className="hidden justify-end min-[1000px]:flex"
        />
      )}
      </div>

      {failure && (
        <p
          role="alert"
          data-testid="waiting-room-failure"
          className="mx-auto mb-3 rounded-2xl bg-[var(--look-cream)] px-4 py-2 text-[18px] font-bold text-[color:var(--look-ink)]"
        >
          {failure}
        </p>
      )}
    </section>
  );
}

const ROOM_OPTION =
  "min-h-12 w-full px-4 py-1 text-[19px] font-bold [font-family:inherit]";

/** A player's own character, whole; without one, their team's. */
function SeatCharacter({
  avatarKey,
  slot,
  className,
}: {
  avatarKey: string | undefined;
  slot: TeamSlot;
  className: string;
}) {
  return avatarKey ? (
    <LookCharacter characterKey={avatarKey} pose="stand" className={className} />
  ) : (
    <TeamMascot slot={slot} className={className} />
  );
}

/** A team's own way in, on the big screen: whoever scans it joins this team. */
function TeamQr({ teamName, url }: { teamName: string; url?: string }) {
  return (
    <div
      data-testid="waiting-room-team-qr"
      data-join-url={url}
      className="hidden aspect-square w-[min(300px,54%)] flex-none place-items-center self-center rounded-[28px] bg-white p-4 text-[color:var(--look-ink)] min-[1000px]:grid"
    >
      {url ? (
        <ScannableQr
          value={url}
          fluid
          enlargedTitle={`كبّر رمز ${teamName}`}
          dialogTitle={teamName}
          className="rounded-none border-0 p-0 hover:shadow-none"
        />
      ) : (
        <span className="text-[18px] font-bold">نجهّز الرمز…</span>
      )}
    </div>
  );
}

/** A mini match's way in: one link, sent from the phone's own share sheet. */
function FriendInvite({
  joinCode,
  first,
}: {
  joinCode?: string;
  /** Nobody is in yet to play against. */
  first: boolean;
}) {
  const invite = async () => {
    const outcome = await shareOrCopy(buildJoinInvite(joinCode!));
    if (outcome === "copied") toast.success("نسخنا رابط الدعوة");
    else if (outcome === "failed") toast.error("ما قدرنا نشارك الرابط.");
  };
  if (!joinCode) return null;
  return (
    <section
      aria-label="الانضمام"
      className="col-span-2 flex min-w-0 flex-col items-center gap-3 text-center"
    >
      <LookButton
        data-testid="invite-friends"
        onClick={() => void invite()}
        {...(first ? {} : { tone: "quiet" as const })}
        className={cn(
          "w-full",
          first ? "min-h-[60px] text-[25px]" : "min-h-[50px] text-[20px]",
        )}
      >
        {first ? "أرسل الرابط لخويك" : "أرسل الرابط"}
      </LookButton>
      {first && (
        <p className="m-0 text-[18px] font-bold leading-[27px] text-[color:var(--look-on-soft)]">
          خلّ الصفحة مفتوحة، وتبدأون أول ما يدخل
        </p>
      )}
    </section>
  );
}

/**
 * What to do, and on the host's phone the one QR that asks for a team, with the
 * code under it.
 */
function JoinCard({
  joinCode,
  inviteUrl,
}: {
  joinCode: string | undefined;
  inviteUrl: string | undefined;
}) {
  return (
    <section
      aria-label="الانضمام"
      className={cn(
        "flex min-w-0 flex-col items-center text-center",
        layout.join,
      )}
    >
      <KeyWordTitle
        text="يلا ادخلوا"
        className="text-[38px] leading-[52px] min-[1000px]:text-[44px] min-[1000px]:leading-[58px]"
      />
      <p className="m-0 mt-1 text-[19px] font-bold leading-[28px] text-[color:var(--look-on-soft)] min-[1000px]:text-[22px] min-[1000px]:leading-[32px]">
        <span className="min-[1000px]:hidden">
          كل واحد يمسح الباركود ويختار فريقه
        </span>
        <span className="hidden min-[1000px]:inline">
          كل واحد يمسح باركود فريقه
        </span>
      </p>
      <div
        data-testid="waiting-room-qr"
        data-join-code={joinCode ?? ""}
        data-join-url={inviteUrl}
        className="mt-4 grid aspect-square w-full max-w-[300px] place-items-center rounded-[28px] bg-white p-4 text-[color:var(--look-ink)] max-md:max-w-[200px] min-[1000px]:hidden"
      >
        {inviteUrl ? (
          <ScannableQr
            value={inviteUrl}
            fluid
            className="rounded-none border-0 p-0 hover:shadow-none"
          />
        ) : (
          <span className="text-[18px] font-bold">نجهّز الرمز…</span>
        )}
      </div>
      {joinCode && (
        <RoomCode
          joinCode={joinCode}
          testId="waiting-room-code-phone"
          className="mt-2 flex justify-center min-[1000px]:hidden"
        />
      )}
    </section>
  );
}

/** The room's code for whoever cannot scan: small, and a tap copies it. */
function RoomCode({
  joinCode,
  testId,
  className,
}: {
  joinCode: string;
  testId: string;
  className: string;
}) {
  return (
    <p
      className={cn(
        "m-0 min-w-0 flex-wrap items-center gap-x-3 text-[18px] font-bold leading-[26px] text-[color:var(--look-on-soft)]",
        className,
      )}
    >
      <span>ما ضبط الباركود؟</span>
      <button
        type="button"
        data-testid={testId}
        aria-label={`انسخ كود الغرفة ${joinCode}`}
        onClick={async () => {
          const copied = await copyToClipboard(joinCode);
          if (copied) toast.success("نسخنا كود الغرفة!");
        }}
        dir="ltr"
        // The question's face has letters and digits both; the numbers' has
        // digits only, and drew the code in two faces.
        // The tap area reaches past the letters: a zoomed-out room draws them
        // smaller than a fingertip.
        className="font-question relative min-h-11 min-w-11 rounded-xl after:absolute after:-inset-x-2 after:-inset-y-3 after:content-[''] bg-transparent text-[21px] leading-[28px] tracking-[1.5px] text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--look-gold-deep)]"
      >
        {joinCode}
      </button>
    </p>
  );
}
