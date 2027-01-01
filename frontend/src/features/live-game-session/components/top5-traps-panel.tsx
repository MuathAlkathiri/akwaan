"use client";

import { useEffect, useMemo, useState } from "react";
import { teamIdentityOf } from "@/lib/team-identity";
import { useShowsQuestion } from "../far/far-view";
import { useLiveSession } from "../hooks/live-session-context";
import { useLiveSessionClock } from "../hooks/live-session-clock-context";
import { useInteractionDeadline } from "../hooks/use-interaction-deadline";
import { usePhonesOnly } from "../hooks/use-phones-only";
import { useTeamActionHold } from "../hooks/use-team-action-hold";
import { useCountdownSurface } from "../match/components/countdown-presentation";
import {
  useMobileParticipantId,
  useMobileSurface,
} from "../match/components/mobile-gameplay-shell";
import { runtimeScopeName } from "../match/components/scope-tab";
import {
  challengeCountWindow,
  countStartOnDevice,
} from "../match/components/stage/challenge-count";
import {
  ChallengePhoneCount,
  ChallengeTvCount,
} from "../match/components/stage/challenge-count-screens";
import { usePhoneSounds } from "../match/components/stage/phone-sound";
import { useStageRayColor } from "../match/components/stage/stage-context";
import type { GameplayRuntimeSnapshot } from "../model";
import {
  Top5PhoneEnd,
  Top5PhoneMoment,
  Top5PhonePlant,
  Top5PhonePlanted,
  Top5PhoneTurn,
  type Top5PhoneSides,
} from "./top5-traps-phone-screen";
import { Top5TrapsTvScreen, type Top5TrapsTeam } from "./top5-traps-tv-screen";
import {
  TOP5_TRAPS_COPY,
  TOP5_TRAPS_EACH,
  readTop5Traps,
  top5ChoosesLine,
  top5TrapsClock,
} from "./top5-traps-view-model";
import { useTop5TrapsSounds } from "./use-top5-traps-sounds";

/** A send with no answer must not leave the phone dead. */
const RESEND_AFTER_MS = 5_000;
/** How long the traps being chosen wait for the last send to come back. */
const TRAPS_RESEND_MS = 1_500;

const keyOf = (ids: readonly string[]) => [...ids].sort().join(",");

/**
 * أفضل 5, «ازرعوا الفخ», while it is played. The server says whose press it is
 * and what may be known; this only draws it, and sends a trap or a name.
 */
export function Top5TrapsPanel({
  runtime,
}: {
  runtime: GameplayRuntimeSnapshot;
}) {
  const { snapshot, gameplayCommand, connection, snapshotReceivedAtMs } =
    useLiveSession();
  const phone = useMobileSurface();
  const phonesOnly = usePhonesOnly();
  const farShows = useShowsQuestion();
  const participantId = useMobileParticipantId();
  const rayColor = useStageRayColor();
  const countdownSurface = useCountdownSurface();
  const phoneSounds = usePhoneSounds();
  const nowMs = useLiveSessionClock();
  const play = useMemo(
    () => readTop5Traps((runtime.modeState ?? {}) as Record<string, unknown>),
    [runtime.modeState],
  );
  const { phase, topicIndex } = play;

  const allTeams = snapshot?.teams ?? [];
  const personOf = (id: string | undefined) =>
    id ? snapshot?.participants.find((one) => one.id === id) : undefined;
  const ownTeamId = personOf(participantId)?.teamId;

  // ── Clocks ───────────────────────────────────────────────────────────────
  const serverAnchorMs = snapshot ? Date.parse(snapshot.serverTimestamp) : NaN;
  const serverNowMs = Number.isFinite(serverAnchorMs)
    ? serverAnchorMs + Math.max(0, nowMs - (snapshotReceivedAtMs ?? nowMs))
    : undefined;
  const countWindow =
    phase === "planting" && topicIndex === 0 && serverNowMs !== undefined
      ? challengeCountWindow({ visibleFrom: play.visibleFrom, serverNowMs })
      : undefined;
  const remainingMs = useInteractionDeadline(play.deadlineAt);
  const clock = top5TrapsClock(phase, remainingMs);

  // ── Whose press it is ────────────────────────────────────────────────────
  const ownTurn = Boolean(ownTeamId) && ownTeamId === play.turnTeamId;
  const planted = Boolean(ownTeamId && play.plantedTeamIds.includes(ownTeamId));
  const holder = phase === "planting" ? play.planter : play.picker;
  const mayHold =
    phone &&
    (phase === "planting"
      ? Boolean(ownTeamId) && !planted
      : phase === "picking" && ownTurn);
  const held = useTeamActionHold(
    Boolean(participantId) && holder.participantId === participantId,
    holder.standInAt,
  );
  const holds = mayHold && held;
  const live = connection === "connected";

  // ── The traps being chosen ───────────────────────────────────────────────
  // Local until the server has them, so a press answers at once; the server
  // keeps each choice, so what was chosen survives a refresh and the clock.
  const [draft, setDraft] = useState<{ topic: number; ids: string[] }>();
  const [sentTraps, setSentTraps] = useState<{ key: string; at: number }>();
  const [planting, setPlanting] = useState(false);
  const [picked, setPicked] = useState<string>();
  const roundId = runtime.activeRound?.id;
  const chosen =
    holds && phase === "planting" && draft?.topic === topicIndex
      ? draft.ids
      : play.ownTraps;
  const chosenKey = keyOf(chosen);
  const savedKey = keyOf(play.ownTraps);

  const send = (
    commandType: string,
    payload: Record<string, string | number>,
  ) =>
    gameplayCommand("gameplay-command", {
      roundId,
      commandType,
      payload: { topicIndex, ...payload },
    });

  const saving =
    sentTraps !== undefined &&
    sentTraps.key !== savedKey &&
    nowMs - sentTraps.at < TRAPS_RESEND_MS;
  const unsaved =
    holds &&
    live &&
    phase === "planting" &&
    !planting &&
    draft?.topic === topicIndex &&
    chosenKey !== savedKey;
  // One at a time, always the whole choice: two quick presses cannot land in
  // the wrong order.
  useEffect(() => {
    if (!unsaved || saving) return;
    setSentTraps({ key: chosenKey, at: nowMs });
    send("set-top5-traps", { trapIds: chosenKey });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unsaved, saving, chosenKey]);

  // The turn moving on is the answer to a press; so is a while without one.
  useEffect(() => {
    setPicked(undefined);
    setPlanting(false);
  }, [runtime.runtimeId, topicIndex, phase, play.turnTeamId, planted, holds]);
  useEffect(() => {
    if (!picked && !planting) return;
    const timer = setTimeout(() => {
      setPicked(undefined);
      setPlanting(false);
    }, RESEND_AFTER_MS);
    return () => clearTimeout(timer);
  }, [picked, planting]);

  const toggle = (id: string) => {
    const next = chosen.includes(id)
      ? chosen.filter((one) => one !== id)
      : chosen.length < TOP5_TRAPS_EACH
        ? [...chosen, id]
        : chosen;
    setDraft({ topic: topicIndex, ids: [...next] });
  };
  const plant = () => {
    if (planting || chosen.length !== TOP5_TRAPS_EACH) return;
    setPlanting(true);
    send("plant-top5-traps", { trapIds: chosenKey });
  };
  const pick = (id: string) => {
    if (picked) return;
    setPicked(id);
    send("pick-top5-name", { entryId: id });
  };

  // ── Sounds ───────────────────────────────────────────────────────────────
  const sounds = useTop5TrapsSounds({
    enabled: (countdownSurface === "stage" && !phone) || phoneSounds,
    play,
    counting: Boolean(countWindow),
    seconds: clock?.seconds,
    ticking: Boolean(clock) && !countWindow && (!phoneSounds || holds),
  });

  const stageTeams = allTeams
    .filter((team) => team.active)
    .slice(0, 2)
    .map((team): Top5TrapsTeam => ({
      id: team.id,
      name: team.name,
      slot: teamIdentityOf(team.id, allTeams).slot,
    }));

  if (countWindow) {
    const startAt = countStartOnDevice(
      countWindow,
      serverAnchorMs,
      snapshotReceivedAtMs,
    );
    return phone ? (
      <ChallengePhoneCount
        title={TOP5_TRAPS_COPY.name}
        startAt={startAt}
        testId="top5-phone-count"
        onStep={sounds.onCountStep}
      />
    ) : (
      <ChallengeTvCount
        title={TOP5_TRAPS_COPY.name}
        testId="top5-tv-count"
        teams={stageTeams.map(({ id, slot }) => ({ id, slot }))}
        startAt={startAt}
        rayColor={rayColor}
        onStep={sounds.onCountStep}
      />
    );
  }
  if (stageTeams.length !== 2) return null;

  if (!phone) {
    const scope = runtimeScopeName(runtime);
    return (
      <Top5TrapsTvScreen
        {...(scope ? { scope } : {})}
        play={play}
        teams={stageTeams as [Top5TrapsTeam, Top5TrapsTeam]}
        {...(clock ? { clock } : {})}
        rayColor={rayColor}
      />
    );
  }

  const own =
    stageTeams.find((team) => team.id === ownTeamId) ?? stageTeams[0]!;
  const alone = phonesOnly?.onePlayerASide === true;
  const sides: Top5PhoneSides = {
    own,
    rival: stageTeams.find((team) => team !== own)!,
    alone,
    showScores: phonesOnly !== undefined || farShows,
  };
  const holderName = personOf(holder.participantId)?.displayName;
  const who =
    // One player a side: «دورهم» already says who.
    !alone && holderName ? top5ChoosesLine(holderName) : undefined;

  if (play.end) return <Top5PhoneEnd play={play} sides={sides} />;
  if (phase === "suspense" || phase === "reveal") {
    return <Top5PhoneMoment play={play} sides={sides} />;
  }
  if (phase === "planting") {
    return planted ? (
      <Top5PhonePlanted play={play} sides={sides} clock={clock} />
    ) : (
      <Top5PhonePlant
        play={play}
        sides={sides}
        chosen={chosen}
        holds={holds}
        who={who}
        sending={planting}
        disabled={!live}
        clock={clock}
        onToggle={toggle}
        onPlant={plant}
      />
    );
  }
  return (
    <Top5PhoneTurn
      play={play}
      sides={sides}
      ownTurn={ownTurn}
      holds={holds}
      who={who}
      sent={picked}
      disabled={!live}
      clock={clock}
      onPick={pick}
    />
  );
}
