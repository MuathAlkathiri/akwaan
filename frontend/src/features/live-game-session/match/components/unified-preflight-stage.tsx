"use client";

import { useCallback, useRef, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { LookStage } from "@/components/look/look-stage";
import { teamIdentityOf, type TeamIdentity } from "@/lib/team-identity";
import { worldColour } from "@/lib/world-colour";
import {
  cancelUnifiedPreflight,
  launchUnifiedChallenge,
} from "@/features/match-setup";
import { usePlayableWorlds } from "@/features/worlds/hooks/use-player-catalog";
import { useLiveSession } from "../../hooks/live-session-context";
import { CaptainBadge } from "./captain-crown";
import { ChallengePreflight } from "./challenge-preflight";
import { ChallengeLobby } from "./challenge-lobby";
import { HowToPlayButton } from "./how-to-play-button";
import { KeyWordTitle } from "./key-word-title";
import sideways from "./phone-sideways.module.css";
import { TeamMascot } from "./stage/team-mascot";
import { useChallengeLobby } from "../lobby-challenges";
import { NextPickerHighlight } from "./next-picker-highlight";
import { MATCH_DOUBLE_VISIBLE } from "../double-visibility";
import { localizeMatchError } from "../errors/match-errors";
import { teamName } from "../presentation";
import type { MatchActor, UnifiedPreflight } from "../types";

/**
 * The preflight stage of a preconfigured Match.
 *
 * Rendered entirely from `snapshot.match.unified.preflight`, which the server keeps,
 * so a refresh lands back here rather than losing the prepared position. Only the
 * controller can start or abandon it; everyone else sees what is being waited on.
 */
export function UnifiedPreflightStage({
  actor,
  participantId,
}: {
  actor: MatchActor;
  /** Present on a phone: whose phone this is, so it can say so. */
  participantId?: string;
}) {
  const { snapshot, resync, setMatchDouble } = useLiveSession();
  // A phone renders this stage too, and it has no user session: fetching the
  // catalog from a participant surface 401s and bounces the player to /login.
  const worlds = usePlayableWorlds(actor === "controller");
  const showsLobby = useChallengeLobby(actor);
  const [launching, setLaunching] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [error, setError] = useState<string>();
  // One id per attempt, so a retry is a replay rather than a second launch.
  const commandId = useRef<string>();

  const match = snapshot?.match;
  const preflight = match?.unified?.preflight;

  const launch = useCallback(async () => {
    if (!snapshot || !match || !preflight || launching) return;
    setLaunching(true);
    setError(undefined);
    commandId.current ??= crypto.randomUUID();
    try {
      await launchUnifiedChallenge({
        sessionId: snapshot.sessionId,
        expectedMatchRevision: match.revision,
        occurrenceIndex: preflight.occurrenceIndex,
        slotKey: preflight.slotKey,
        ...(match.unified?.selectingTeamId
          ? { selectingTeamId: match.unified.selectingTeamId }
          : {}),
        commandId: commandId.current,
      });
      commandId.current = undefined;
      resync?.();
    } catch (cause) {
      // The server re-checks readiness, so this is where a player who left the
      // room between rendering and clicking is reported.
      setError(localizeMatchError(cause).message);
    } finally {
      setLaunching(false);
    }
  }, [launching, match, preflight, resync, snapshot]);

  const cancel = useCallback(async () => {
    if (!snapshot || !match || cancelling) return;
    setCancelling(true);
    setError(undefined);
    try {
      await cancelUnifiedPreflight({
        sessionId: snapshot.sessionId,
        expectedMatchRevision: match.revision,
      });
      commandId.current = undefined;
      resync?.();
    } catch (cause) {
      setError(localizeMatchError(cause).message);
    } finally {
      setCancelling(false);
    }
  }, [cancelling, match, resync, snapshot]);

  if (!snapshot || !match || !preflight) return null;
  const worldImageUrl = worlds.data?.find(
    (world) => world.id === preflight.worldId,
  )?.banner?.url;
  const selectingTeamId =
    preflight.selectingTeamId ?? match.unified?.selectingTeamId;

  if (actor === "participant") {
    // A phone is not a small shared screen. Readiness counters are the host's
    // problem; the player needs to know they are in, which team they are on, and
    // what is about to start.
    const me = snapshot.participants.find(
      (person) => person.id === participantId,
    );
    const myTeam = snapshot.teams.find((team) => team.id === me?.teamId);
    return (
      <ParticipantPreflight
        challengeName={preflight.challengeName}
        challengeKey={preflight.challengeKey}
        glow={worldColour(preflight.worldName ?? "")}
        readyToLaunch={preflight.readyToLaunch}
        doubleControl={preflight.doubleControl}
        onDoubleChange={setMatchDouble}
        {...(me?.displayName ? { playerName: me.displayName } : {})}
        isCaptain={
          snapshot.screens !== "phones" &&
          Boolean(me && myTeam?.captainParticipantId === me.id)
        }
        alone={snapshot.screens === "phones"}
        {...(myTeam
          ? {
              teamName: myTeam.name,
              identity: teamIdentityOf(myTeam.id, snapshot.teams),
            }
          : {})}
      />
    );
  }

  if (actor !== "controller") {
    return <PreflightWaiting preflight={preflight} />;
  }

  // The challenge lobby, an experiment on the challenges in its list, on a
  // screen wide enough for it. Everything else keeps the old preflight. The
  // shell reads the same hook to paint the page behind it.
  const Preflight = showsLobby ? ChallengeLobby : ChallengePreflight;

  return (
    <>
      {/* Everyone is in: what is left is one player's «ابدأ التحدي». */}
      {preflight.readyToLaunch && (
        <NextPickerHighlight snapshot={snapshot} kind="start" />
      )}
    <Preflight
      preflight={preflight}
      sessionId={snapshot.sessionId}
      {...(selectingTeamId
        ? { selectingTeamName: teamName(snapshot, selectingTeamId) }
        : {})}
      {...(worldImageUrl ? { worldImageUrl } : {})}
      launching={launching}
      cancelling={cancelling}
      {...(error ? { error } : {})}
      onCancel={() => void cancel()}
      onLaunch={() => void launch()}
    />
    </>
  );
}

/**
 * What a shared screen shows while the host gathers phones: the challenge and how
 * far the room is from ready, and no controls.
 */
function PreflightWaiting({
  preflight,
}: {
  preflight: NonNullable<
    NonNullable<
      NonNullable<ReturnType<typeof useLiveSession>["snapshot"]>["match"]
    >["unified"]
  >["preflight"];
}) {
  if (!preflight) return null;
  return (
    <LookStage
      glow={worldColour(preflight.worldName ?? "")}
      data-testid="preflight-waiting"
      className="flex flex-1 flex-col items-center justify-center gap-4 rounded-[28px] p-6 text-center font-play"
    >
      <KeyWordTitle text={preflight.challengeName} />
      {preflight.requiresPhones && (
        <p className="m-0 text-body font-bold text-[color:var(--look-gold)]">
          هذا التحدي يحتاج جوالات اللاعبين
        </p>
      )}
      <ul className="m-0 flex list-none flex-wrap justify-center gap-3 p-0">
        {preflight.teams.map((team) => (
          <li
            key={team.teamId}
            className="rounded-full bg-[var(--look-surface-3)] px-4 py-1.5 text-body font-bold"
          >
            {team.teamName}:{" "}
            <span className="akwaan-numeral">
              {team.connectedCount}/{team.maximum ?? team.minimum}
            </span>{" "}
            متصل
          </li>
        ))}
      </ul>
      <p className="m-0 text-body text-[color:var(--look-on-soft)]">
        {preflight.readyToLaunch
          ? "جاهزين، والبداية من الشاشة."
          : "ننتظر اللاعبين ينضمون."}
      </p>
    </LookStage>
  );
}

/**
 * What a paired phone shows while the host gathers the room.
 *
 * Its whole job is reassurance: your name, your team's colour, and the challenge
 * you are about to play. A player holding this cannot launch anything and cannot
 * fix a missing teammate, so counting connections at them only invites them to
 * worry about something they have no control over.
 */
function ParticipantPreflight({
  challengeName,
  challengeKey,
  glow,
  playerName,
  teamName,
  identity,
  isCaptain,
  alone,
  readyToLaunch,
  doubleControl,
  onDoubleChange,
}: {
  challengeName: string;
  challengeKey: string;
  /** The World's colour, so the phone and the screen are lit alike. */
  glow: string;
  playerName?: string;
  teamName?: string;
  identity?: TeamIdentity;
  isCaptain: boolean;
  /** One player a side: the name already said is the side's. */
  alone: boolean;
  readyToLaunch: boolean;
  doubleControl?: UnifiedPreflight["doubleControl"];
  onDoubleChange?: (
    armed: boolean,
    assignmentSequence: number,
  ) => Promise<void>;
}) {
  const [changingDouble, setChangingDouble] = useState(false);
  return (
    <LookStage
      glow={glow}
      data-testid="participant-preflight"
      data-ready={readyToLaunch ? "true" : "false"}
      className={cn(
        "flex min-h-0 flex-1 flex-col items-center justify-center gap-[clamp(8px,2.4dvh,20px)] rounded-[24px] px-[18px] py-2.5 text-center font-play",
        sideways.lobby,
      )}
    >
      {identity && (
        <TeamMascot
          slot={identity.slot}
          pose={readyToLaunch ? "cheer" : "stand"}
          className={cn(
            "block w-auto flex-none",
            isCaptain
              ? "h-[clamp(56px,18dvh,170px)]"
              : "h-[clamp(72px,26dvh,220px)]",
          )}
        />
      )}
      <div className="w-full">
        <p className="m-0 inline-flex items-center gap-1.5 text-body font-bold text-[color:var(--look-gold)]">
          <CheckCircle2 className="size-4" aria-hidden />
          أنت في المباراة
        </p>
        {playerName && (
          <p className="m-0 truncate text-[32px] leading-[46px] [font-family:var(--look-title-font)]">
            {playerName}
          </p>
        )}
      </div>

      {teamName && identity && !alone && (
        <p
          data-testid="participant-team-badge"
          className={cn(
            "m-0 inline-flex max-w-full items-center gap-2 rounded-full px-5 py-1.5 text-body font-bold",
            identity.solid,
          )}
        >
          <span
            aria-hidden
            className="size-2.5 flex-none rounded-full bg-current"
          />
          <span className="truncate">{teamName}</span>
        </p>
      )}
      {isCaptain && <CaptainBadge />}

      <div className="w-full">
        <p className="m-0 text-body font-bold text-[color:var(--look-on-soft)]">
          التحدي القادم
        </p>
        <KeyWordTitle
          as="h2"
          text={challengeName}
          className="text-[34px] leading-[48px]"
        />
      </div>

      {MATCH_DOUBLE_VISIBLE && doubleControl && (
        <button
          type="button"
          disabled={changingDouble}
          aria-pressed={doubleControl.status === "armed"}
          onClick={() => {
            setChangingDouble(true);
            void onDoubleChange?.(
              doubleControl.status !== "armed",
              doubleControl.assignmentSequence,
            ).finally(() => setChangingDouble(false));
          }}
          className={cn(
            "w-full rounded-full border-0 px-4 py-3 text-body font-black transition",
            doubleControl.status === "armed"
              ? "bg-[var(--look-gold)] text-[color:var(--look-ink)]"
              : "bg-[var(--look-surface-3)] text-white hover:bg-[var(--look-edge)]",
          )}
        >
          {doubleControl.status === "armed"
            ? "تم تفعيل الدبل ×2"
            : "استخدم الدبل ×2"}
        </button>
      )}

      <p className="m-0 text-body font-bold text-[color:var(--look-on-soft)]">
        {readyToLaunch
          ? "جاهزين — التحدي بيبدأ الحين."
          : alone
            ? "ننتظر خويك"
            : "ننتظر بقية اللاعبين. خلّ جوالك مفتوح."}
      </p>
      {/* No TV beside this phone to show the card. */}
      {alone && <HowToPlayButton challengeKey={challengeKey} />}
    </LookStage>
  );
}
