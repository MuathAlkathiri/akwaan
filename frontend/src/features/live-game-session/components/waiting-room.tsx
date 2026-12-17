"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeftRight,
  Check,
  Copy,
  Crown,
  MessageCircle,
  Share2,
  Shuffle,
  UserMinus,
} from "lucide-react";
import { toast } from "sonner";
import { ConfirmationDialog } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { ScannableQr } from "@/components/akwaan/scannable-qr";
import { matchBoardRoute } from "@/features/match-setup/routes";
import {
  buildWhatsAppUrl,
  copyToClipboard,
  shareOrCopy,
} from "@/lib/share";
import { teamIdentities } from "@/lib/team-identity";
import { cn, getApiErrorMessage } from "@/lib/utils";
import { GoldPill, STICKER } from "@/components/akwaan/sticker";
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
import {
  BigScreenLink,
  LobbyGuide,
  LobbyGuideButton,
  useLobbyGuide,
} from "./lobby-guide";
import { PlayerCharacterIcon } from "./player-characters";
import { TeamNameEditor } from "./team-name-editor";

/**
 * The room everybody sits in before the first challenge.
 *
 * It replaces team creation rather than dressing it up: the two teams already
 * exist and are named by their colour, so nobody builds anything here. A player
 * arrives from the QR, lands on a side, and the host's only jobs are moving
 * somebody across and saying go.
 *
 * Starting is never blocked here, even with a side empty — the QR stays up on the
 * challenge screen, so a latecomer joins mid-game. What a missing team blocks is
 * the challenge's own start button, which is where the block belongs.
 */
/**
 * What the room asks for when it issues its own join code.
 *
 * Matches the host panel's long-standing defaults so a code made here behaves
 * exactly like one made there: players pick their own side, and the code
 * outlives a long match.
 */
const JOIN_ACCESS_DEFAULTS = {
  assignmentPolicy: "explicit" as const,
  maximumParticipantCount: 24,
  teamCapacity: 12,
  expiresInMinutes: 120,
};

export function WaitingRoom() {
  const { snapshot, connection } = useLiveSession();
  const command = useLiveSessionCommands();
  const [splitting, setSplitting] = useState(false);
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [copiedScreen, setCopiedScreen] = useState(false);
  const guide = useLobbyGuide();
  // The server's own reason, not a shrug. «ما قدرنا نحدّث الغرفة» told the host
  // nothing and told whoever they called even less: a refused move and a stale
  // revision are different problems with different fixes.
  const [failure, setFailure] = useState<string>();

  const queryClient = useQueryClient();
  const access = useQuery({
    queryKey: ["live-game-session", snapshot?.sessionId, "join-access"],
    queryFn: () => getJoinAccess(snapshot!.sessionId),
    enabled: Boolean(snapshot?.sessionId),
    retry: false,
  });
  // A room with no way into it is not a room.
  //
  // Join access is a separate record from the session, and nothing in the
  // unified setup flow issues one, so the server answers this query with
  // nothing and the QR never appears — which is the whole point of this
  // screen. Rather than make every caller remember, the room issues its own
  // code the first time it finds none, once per mount, and only the
  // controller can: the endpoint refuses anybody else.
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
  const joinUrl =
    typeof window === "undefined" || !access.data?.enabled
      ? undefined
      : `${window.location.origin}/join/live-session/${access.data.joinCode}`;

  const inviteMessage =
    joinUrl && access.data?.joinCode
      ? `يلا ادخلوا غرفة أكوان — المنافسة بتبدأ الحين! (كود الغرفة: ${access.data.joinCode})`
      : undefined;

  const copyLink = async (
    url: string,
    confirmation: string,
    setCopied: (copied: boolean) => void,
  ) => {
    const copied = await copyToClipboard(url);
    if (copied) {
      setCopied(true);
      toast.success(confirmation);
      window.setTimeout(() => setCopied(false), 2000);
    } else {
      toast.error("ما قدرنا ننسخ الرابط تلقائيًا.");
    }
  };

  const handleCopyInvite = async () => {
    if (!joinUrl) return;
    await copyLink(
      joinUrl,
      "نسخنا رابط الغرفة — أرسله للي معك!",
      setCopiedInvite,
    );
  };

  // This screen's own address, not the invite: the invite would sit the
  // television down as a player. It opens for the host's account only.
  const handleCopyScreen = () =>
    copyLink(
      `${window.location.origin}${matchBoardRoute(snapshot!.sessionId)}`,
      "نسخنا رابط الشاشة — افتحه هناك وأنت داخل بنفس حسابك.",
      setCopiedScreen,
    );

  const handleShareInvite = async () => {
    if (!joinUrl || !inviteMessage) return;
    const outcome = await shareOrCopy({
      title: "انضم لمباراتنا في أكوان",
      text: inviteMessage,
      url: joinUrl,
    });
    if (outcome === "copied") {
      setCopiedInvite(true);
      toast.success("نسخنا رسالة الدعوة مع الرابط — الصقها في قروبكم!");
      window.setTimeout(() => setCopiedInvite(false), 2000);
    } else if (outcome === "failed") {
      toast.error("ما قدرنا نشارك الرابط تلقائيًا.");
    }
  };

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
      setFailure(getApiErrorMessage(error, "ما قدرنا نطرد اللاعب.")),
  });

  const teams = useMemo(
    () => teamIdentities((snapshot?.teams ?? []).filter((team) => team.active)),
    [snapshot?.teams],
  );
  const players = useMemo(() => playersInRoom(snapshot), [snapshot]);
  if (!snapshot || teams.length < 2) return null;

  const [first, second] = teams;
  const sideOf = (teamId: string) =>
    players.filter((person) => person.teamId === teamId);
  const unplaced = players.filter(
    (person) => !teams.some((team) => team.id === person.teamId),
  );
  const otherSide = (teamId: string) =>
    teamId === first.id ? second.id : first.id;
  const busy =
    connection !== "connected" ||
    move.isPending ||
    captain.isPending ||
    rename.isPending ||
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
   * Hands out the players so the two sides come out even.
   *
   * The moves go one at a time because every one of them bumps the session's
   * revision, and each call answers with the revision the next one has to send.
   * Firing them together would make all but the first stale.
   */
  const splitThem = async () => {
    setSplitting(true);
    setFailure(undefined);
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

  // `begin` is the room's own start: it does not ask whether every side has a
  // ready player, because nobody presses ready any more. `start` is the fallback
  // for a session already carried to `ready` by the older flow.
  const startAction = ["begin", "start"].find((action) =>
    snapshot.availableActions.includes(action),
  );
  // Nobody is being waited for once both sides have somebody.
  const everySideHasPlayer = teams.every((team) => sideOf(team.id).length > 0);
  const occurrences = snapshot.match?.unified?.occurrences ?? [];
  const countLabel = (count: number) =>
    count === 1 ? "لاعب واحد" : count === 2 ? "لاعبين" : `${count} لاعبين`;

  return (
    <section
      dir="rtl"
      data-testid="waiting-room"
      // Already laid out against the viewport (the QR sizes itself to the
      // screen's height, the roster scrolls inside its column), so FitStage
      // may shrink it but must not blow it up: zoomed past 1 its panels were
      // squeezed until the steps under the QR ran into each other.
      data-fit-max-zoom="1"
      className="flex flex-1 flex-col gap-5"
    >
      {/* What this room is for, before anybody reads a team: which Worlds, in
          which order, and how many people have made it in. */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-4">
        {occurrences.length > 0 ? (
          <ol
            aria-label="عوالم المباراة"
            className="m-0 flex list-none flex-wrap items-center gap-x-6 gap-y-2 rounded-full border-2 border-[hsl(var(--brand-navy))] bg-brand-lavender px-5 py-2.5"
          >
            {occurrences.map((occurrence, index) => (
              <li
                key={occurrence.occurrenceIndex}
                className="inline-flex items-center gap-2 text-body font-bold text-[hsl(var(--brand-navy))]"
              >
                <span className="grid size-6 place-items-center rounded-full bg-[hsl(var(--brand-navy))] text-small font-extrabold text-white">
                  {index + 1}
                </span>
                {occurrence.worldName ?? "عالم"}
              </li>
            ))}
          </ol>
        ) : (
          <span />
        )}
        <div className="flex items-center gap-3">
          <span
            data-testid="waiting-room-count"
            className="inline-flex min-h-12 items-center gap-2 rounded-full border-[3px] border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-gold))] px-5 text-lead font-bold text-[hsl(var(--brand-navy))]"
          >
            {players.length === 0 ? (
              "ننتظر أول لاعب"
            ) : (
              <>
                انضم{" "}
                <span className="text-h3 font-extrabold">
                  {players.length}
                </span>{" "}
                {players.length === 1 ? "لاعب" : "لاعبين"}
              </>
            )}
          </span>
          {!guide.open && <LobbyGuideButton onClick={guide.show} />}
        </div>
      </div>

      <BigScreenLink
        copied={copiedScreen}
        onCopy={() => void handleCopyScreen()}
      />

      {guide.open && (
        <LobbyGuide
          someoneJoined={players.length > 0}
          everySideHasPlayer={everySideHasPlayer}
          onClose={guide.hide}
        />
      )}

      <div className="grid flex-1 items-stretch gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        {/* The way in. One panel, one job: the code is the largest thing in
            the room because every phone in it is pointed here. */}
        <section
          className={cn(
            "flex flex-col gap-5 rounded-[28px] bg-brand-lavender px-6 py-6 sm:px-[30px]",
            STICKER.base,
          )}
        >
          <h1 className="font-display text-display font-black text-[hsl(var(--brand-navy))]">
            امسحوا الرمز واختاروا فريقكم
          </h1>
          {/* Never shrinks below its content: squeezed, the steps overflowed
              onto «مسحة وحدة…» below them where nothing could see it. Too tall
              now shows as overflow, which FitStage answers by zooming out. */}
          <div className="flex shrink-0 flex-col items-center gap-4">
            <div
              data-testid="waiting-room-qr"
              data-join-code={access.data?.enabled ? access.data.joinCode : ""}
              // A short screen takes the square down rather than pushing the
              // start button off the bottom; the code stays the biggest thing
              // in the room on a tall one.
              className="grid aspect-square w-full max-w-[clamp(11rem,calc(100dvh/var(--host-zoom,1)_-_33rem),340px)] place-items-center rounded-3xl border-4 border-[hsl(var(--brand-navy))] bg-white p-4 shadow-[7px_8px_0_hsl(var(--brand-navy))]"
            >
              {joinUrl ? (
                <ScannableQr value={joinUrl} fluid />
              ) : (
                <span className="text-body font-semibold text-brand-plum">
                  نجهّز الرمز…
                </span>
              )}
            </div>
            {access.data?.enabled && access.data.joinCode && (
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <span className="text-small font-bold text-brand-slate">
                  أو ادخلوا بالكود:
                </span>
                <button
                  type="button"
                  data-testid="waiting-room-code"
                  aria-label={`انسخ كود الغرفة ${access.data.joinCode}`}
                  onClick={async () => {
                    const ok = await copyToClipboard(access.data!.joinCode);
                    if (ok) toast.success("نسخنا كود الغرفة!");
                  }}
                  dir="ltr"
                  className={cn(
                    "inline-flex min-h-11 items-center gap-2 rounded-2xl bg-white px-4 font-mono text-h3 font-black tracking-[0.22em] text-[hsl(var(--brand-navy))] transition-transform hover:-translate-y-0.5",
                    STICKER.small,
                  )}
                >
                  {access.data.joinCode}
                </button>
              </div>
            )}
            <ol className="m-0 flex w-full list-none flex-wrap items-center justify-between gap-3 p-0">
              {["امسح الرمز", "اختر شخصيتك", "اختر فريقك"].map(
                (step, index) => (
                  <li
                    key={step}
                    className="inline-flex items-center gap-2.5 whitespace-nowrap text-lead font-bold text-[hsl(var(--brand-navy))]"
                  >
                    <span className="grid size-[34px] shrink-0 place-items-center rounded-full border-2 border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-gold))] text-body font-extrabold">
                      {index + 1}
                    </span>
                    {step}
                  </li>
                ),
              )}
            </ol>
            {joinUrl && inviteMessage && (
              <div className="flex w-full flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  data-testid="waiting-room-share-invite"
                  onClick={() => void handleShareInvite()}
                  className={cn(
                    "inline-flex min-h-11 items-center gap-1.5 rounded-full bg-white px-4 text-small font-extrabold text-[hsl(var(--brand-navy))] transition-transform hover:-translate-y-0.5",
                    STICKER.small,
                  )}
                >
                  <Share2 className="size-4" aria-hidden />
                  شارك رابط الغرفة
                </button>
                <a
                  href={buildWhatsAppUrl(`${inviteMessage}\n${joinUrl}`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="waiting-room-whatsapp-invite"
                  className={cn(
                    "inline-flex min-h-11 items-center gap-1.5 rounded-full bg-white px-4 text-small font-extrabold text-[hsl(var(--brand-navy))] no-underline transition-transform hover:-translate-y-0.5",
                    STICKER.small,
                  )}
                >
                  <MessageCircle className="size-4" aria-hidden />
                  واتساب
                </a>
                <button
                  type="button"
                  data-testid="waiting-room-copy-invite"
                  onClick={() => void handleCopyInvite()}
                  className={cn(
                    "inline-flex min-h-11 items-center gap-1.5 rounded-full bg-white px-4 text-small font-extrabold text-[hsl(var(--brand-navy))] transition-transform hover:-translate-y-0.5",
                    STICKER.small,
                  )}
                >
                  {copiedInvite ? (
                    <Check className="size-4" aria-hidden />
                  ) : (
                    <Copy className="size-4" aria-hidden />
                  )}
                  {copiedInvite ? "تم النسخ" : "انسخ الرابط"}
                </button>
              </div>
            )}
          </div>
          <span className="mt-auto text-body font-semibold text-brand-slate">
            مسحة وحدة تكفي لكل المباراة — وتقدرون تلعبون عن بُعد بمشاركة الشاشة
            وإرسال الرابط.
          </span>
        </section>

        <div className="flex min-w-0 flex-1 flex-col gap-5 lg:min-h-0">
          <div className="flex flex-1 flex-col gap-5 lg:min-h-0 lg:overflow-y-auto">
            {teams.map((team) => {
              const side = sideOf(team.id);
              const captainId = captainOf(team.id);
              return (
                <section
                  key={team.id}
                  data-testid={`waiting-room-side-${team.id}`}
                  className={cn(
                    "flex flex-1 flex-col gap-4 rounded-3xl bg-brand-paper px-5 py-5 sm:px-[26px]",
                    STICKER.base,
                  )}
                >
                  <div className="flex items-center justify-between gap-4">
                    {/* The side's colour is a dot beside its name and nothing
                      else: never a band, a wash or a border. */}
                    <h2 className="inline-flex min-w-0 items-center gap-3 font-display text-h2 font-extrabold text-[hsl(var(--brand-navy))]">
                      <span
                        aria-hidden
                        className={cn(
                          "size-[18px] shrink-0 rounded-full border-2 border-[hsl(var(--brand-navy))]",
                          team.identity.dot,
                        )}
                      />
                      <TeamNameEditor
                        teamId={team.id}
                        name={team.name}
                        disabled={busy}
                        onRename={(name) => {
                          setFailure(undefined);
                          rename.mutate({ teamId: team.id, name });
                        }}
                      />
                    </h2>
                    {side.length > 0 && (
                      <span className="text-lead font-bold text-brand-slate">
                        {countLabel(side.length)}
                      </span>
                    )}
                  </div>

                  {side.length === 0 ? (
                    <p
                      data-testid="waiting-room-empty-side"
                      className="grid min-h-[60px] place-items-center rounded-2xl border-2 border-dashed border-brand-dash text-lead font-semibold text-brand-plum"
                    >
                      ننتظر اللاعبين…
                    </p>
                  ) : (
                    <ul className="m-0 flex list-none flex-wrap gap-3.5 p-0">
                      {side.map((person) => (
                        <li
                          key={person.id}
                          data-testid="waiting-room-player"
                          className={cn(
                            "inline-flex min-h-[60px] items-center gap-2 rounded-full bg-white py-1 pe-2 ps-2 text-h3 font-bold text-[hsl(var(--brand-navy))]",
                            STICKER.small,
                            !person.connected && "opacity-60",
                          )}
                        >
                          <span className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-full border-2 border-[hsl(var(--brand-navy))] bg-brand-lavender">
                            <PlayerCharacterIcon
                              characterKey={person.avatarKey}
                              size={34}
                            />
                          </span>
                          <span className="max-w-[10rem] truncate">
                            {person.displayName}
                          </span>
                          {person.id === captainId && (
                            <span
                              role="img"
                              aria-label="القائد"
                              data-testid="waiting-room-captain-badge"
                              className="inline-flex"
                            >
                              <Crown
                                className="size-5 fill-[hsl(var(--brand-gold))] text-[hsl(var(--brand-navy))]"
                                aria-hidden
                              />
                            </span>
                          )}
                          {!person.connected && (
                            <span className="rounded-full bg-brand-wash px-2 py-0.5 text-small font-bold text-brand-plum">
                              خرج
                            </span>
                          )}
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            disabled={busy}
                            className="size-9 rounded-full"
                            aria-label={`انقل ${person.displayName} للفريق الثاني`}
                            onClick={() =>
                              move.mutate({
                                participantId: person.id,
                                teamId: otherSide(team.id),
                              })
                            }
                          >
                            <ArrowLeftRight className="size-4" aria-hidden />
                          </Button>
                          <ConfirmationDialog
                            trigger={
                              <Button
                                type="button"
                                size="icon"
                                variant="ghost"
                                className="size-9 rounded-full"
                                aria-label={`اطرد ${person.displayName}`}
                              >
                                <UserMinus className="size-4" aria-hidden />
                              </Button>
                            }
                            title={`تطرد ${person.displayName}؟`}
                            description="جواله يطلع من الجلسة على طول، ويقدر يرجع يصوّر الكود من جديد."
                            confirmLabel="اطرده"
                            destructive
                            onConfirm={() => remove.mutate(person.id)}
                          />
                        </li>
                      ))}
                    </ul>
                  )}

                  {/* Optional. With a captain, that phone carries every turn the
                    side has to take with one hand; without one the turns go
                    round the whole side. The host can change it during the
                    Match too. */}
                  <div className="mt-auto flex flex-wrap items-center gap-x-3.5 gap-y-2 border-t-2 border-brand-mist pt-3.5">
                    <Crown
                      className="size-[22px] shrink-0 fill-[hsl(var(--brand-gold))] text-[hsl(var(--brand-navy))]"
                      aria-hidden
                    />
                    <label
                      htmlFor={`captain-${team.id}`}
                      className="whitespace-nowrap text-lead font-bold text-[hsl(var(--brand-navy))]"
                    >
                      قائد الفريق
                    </label>
                    <select
                      id={`captain-${team.id}`}
                      data-testid={`waiting-room-captain-${team.id}`}
                      value={captainId ?? ""}
                      disabled={busy || side.length === 0}
                      aria-describedby={`captain-hint-${team.id}`}
                      onChange={(event) => {
                        setFailure(undefined);
                        captain.mutate({
                          teamId: team.id,
                          participantId: event.target.value || null,
                        });
                      }}
                      className="min-h-[52px] min-w-[9rem] flex-1 rounded-[14px] border-[3px] border-[hsl(var(--brand-navy))] bg-white px-4 text-lead font-semibold text-[hsl(var(--brand-navy))] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[hsl(var(--brand-purple))] disabled:opacity-50"
                    >
                      <option value="">بدون قائد</option>
                      {side.map((person) => (
                        <option key={person.id} value={person.id}>
                          {person.displayName}
                        </option>
                      ))}
                    </select>
                    <span
                      id={`captain-hint-${team.id}`}
                      className="text-small text-brand-slate"
                    >
                      بدون قائد = تناوب تلقائي
                    </span>
                  </div>
                </section>
              );
            })}

            {unplaced.length > 0 && (
              <div
                data-testid="waiting-room-unplaced"
                className="rounded-3xl border-2 border-dashed border-brand-dash bg-white p-4"
              >
                <p className="mb-3 font-bold text-[hsl(var(--brand-navy))]">
                  لسا ما اختاروا فريق
                </p>
                <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
                  {unplaced.map((person) => (
                    <li
                      key={person.id}
                      className="flex items-center gap-2 rounded-full bg-brand-lavender py-1 pe-1 ps-3"
                    >
                      <PlayerCharacterIcon
                        characterKey={person.avatarKey}
                        size={28}
                      />
                      <span className="font-bold">{person.displayName}</span>
                      {teams.map((team) => (
                        <Button
                          key={team.id}
                          type="button"
                          size="sm"
                          variant="ghost"
                          disabled={busy}
                          className="font-black"
                          aria-label={`حط ${person.displayName} في ${team.name}`}
                          onClick={() =>
                            move.mutate({
                              participantId: person.id,
                              teamId: team.id,
                            })
                          }
                        >
                          {team.name}
                        </Button>
                      ))}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {failure && (
              <p
                role="alert"
                data-testid="waiting-room-failure"
                className="rounded-2xl bg-brand-lavender px-4 py-3 text-body font-bold text-[hsl(var(--brand-navy))]"
              >
                {failure}
              </p>
            )}
          </div>

          <footer className="flex shrink-0 flex-wrap items-center justify-between gap-5">
            <button
              type="button"
              data-testid="waiting-room-split"
              disabled={busy || players.length < 2}
              onClick={() => void splitThem()}
              className="inline-flex min-h-16 items-center justify-center gap-2.5 rounded-full border-[3px] border-[hsl(var(--brand-navy))] bg-white px-7 text-h3 font-bold text-[hsl(var(--brand-navy))] shadow-[4px_5px_0_hsl(var(--brand-navy))] disabled:pointer-events-none disabled:opacity-40"
            >
              <Shuffle className="size-5" aria-hidden />
              قسّمنا عشوائي
            </button>
            <GoldPill
              data-testid="waiting-room-start"
              disabled={busy || !startAction}
              onClick={() => startAction && command(startAction, {})}
              className="px-8 sm:min-h-[76px] sm:px-11"
            >
              {everySideHasPlayer
                ? "ابدأ المباراة"
                : "نبدأ واللي يتأخر يلحقنا"}
            </GoldPill>
          </footer>
        </div>
      </div>
    </section>
  );
}
