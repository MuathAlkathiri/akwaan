"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { LookStage } from "@/components/look/look-stage";
import { runtimeScopeName } from "../match/components/scope-tab";
import {
  useMobileParticipantId,
  useMobileSurface,
} from "../match/components/mobile-gameplay-shell";
import { useCountdownSurface } from "../match/components/countdown-presentation";
import {
  useStageGlow,
  useStageRayColor,
} from "../match/components/stage/stage-context";
import {
  challengeCountWindow,
  countStartOnDevice,
} from "../match/components/stage/challenge-count";
import {
  ChallengePhoneCount,
  ChallengeTvCount,
} from "../match/components/stage/challenge-count-screens";
import { TeamMascot } from "../match/components/stage/team-mascot";
import { teamIdentityOf } from "@/lib/team-identity";
import { getMediaUrl } from "@/lib/api/media-url";
import { useLiveSession } from "../hooks/live-session-context";
import { useLiveSessionClock } from "../hooks/live-session-clock-context";
import { usePhonesOnly } from "../hooks/use-phones-only";
import { useShowsQuestion } from "../far/far-view";
import { useInteractionDeadline } from "../hooks/use-interaction-deadline";
import type { GameplayRuntimeSnapshot } from "../model";
import { Top5TvScreen, type Top5TvTeam } from "./top5-tv-screen";
import {
  Top5PhoneDecide,
  Top5PhoneDone,
  Top5PhonePlacing,
  Top5PhoneWait,
} from "./top5-phone-screen";
import { Top5TrapsPanel } from "./top5-traps-panel";
import { usePhoneSounds } from "../match/components/stage/phone-sound";
import { useTop5TvSounds } from "./use-top5-tv-sounds";
import {
  TOP5_COPY,
  TOP5_SLIP_MS,
  TOP5_TURN_SECONDS,
  readTop5Play,
  top5Alone,
  top5Clock,
  top5SlipMoment,
} from "./top5-view-model";

/** How recently a card must have been dealt for its arrival to sound. */
const CARD_FRESH_MS = 2_500;

/**
 * أفضل 5: «ازرعوا الفخ», and, for a match that was in the middle of the earlier
 * rules when they changed, the screens it began with.
 */
export function Top5Panel({ runtime }: { runtime: GameplayRuntimeSnapshot }) {
  return runtime.mode.version >= 2 ? (
    <Top5TrapsPanel runtime={runtime} />
  ) : (
    <Top5KeepOrGivePanel runtime={runtime} />
  );
}

/**
 * The earlier rules while they are being played out.
 *
 * The server names the one participant who may decide; this screen only
 * renders what it was told. The buttons appear because the runtime published
 * `mode:decide-card` for *this* actor — never because the component compared
 * a team id. The room's screen is display only. Ranks and figures are not in
 * the payload at all, so nothing here can leak the answer; who holds which
 * card (and that it was slipped to them) is public on purpose.
 */
function Top5KeepOrGivePanel({
  runtime,
}: {
  runtime: GameplayRuntimeSnapshot;
}) {
  const { snapshot, gameplayCommand, connection, snapshotReceivedAtMs } =
    useLiveSession();
  const phone = useMobileSurface();
  const phonesOnly = usePhonesOnly();
  // A far player's own phone shows the card too, in the words of a team.
  const farShows = useShowsQuestion();
  const participantId = useMobileParticipantId();
  const rayColor = useStageRayColor();
  const glow = useStageGlow(rayColor);
  const countdownSurface = useCountdownSurface();
  const nowMs = useLiveSessionClock();
  // Presentational only: closes the window in which a decider could tap
  // احتفظ and then دسّها and emit two commands for one card.
  const [deciding, setDeciding] = useState<"keep" | "give" | undefined>();
  const round = runtime.activeRound;
  const play = useMemo(
    () =>
      readTop5Play(
        (runtime.modeState ?? {}) as Record<string, unknown>,
        (round?.modeState ?? {}) as Record<string, unknown>,
      ),
    [runtime.modeState, round?.modeState],
  );
  const completed = play.phase === "completed";
  const placing = play.phase === "placing";
  const canDecide =
    !placing && runtime.availableActions.includes("mode:decide-card");

  const serverAnchorMs = snapshot ? Date.parse(snapshot.serverTimestamp) : NaN;
  const serverNowMs = Number.isFinite(serverAnchorMs)
    ? serverAnchorMs + Math.max(0, nowMs - (snapshotReceivedAtMs ?? nowMs))
    : undefined;
  // «3، 2، 1، يلا!» before the first card only; the card and its clock
  // open at the server's `visibleFrom`.
  const countWindow =
    play.cardNumber === 1 && !completed && serverNowMs !== undefined
      ? challengeCountWindow({ visibleFrom: play.visibleFrom, serverNowMs })
      : undefined;
  // The count was seen here, so the first card comes in after it.
  const sawCount = useRef(false);
  if (countWindow) sawCount.current = true;
  // One team is full: «امتلأت أماكن …» until the server's `placingFrom`, then
  // the names left, one at a time, to the other team.
  const placingFromMs = play.placingFrom
    ? Date.parse(play.placingFrom)
    : undefined;
  const fullNotice =
    placing &&
    placingFromMs !== undefined &&
    serverNowMs !== undefined &&
    serverNowMs < placingFromMs;
  const remainingMs = useInteractionDeadline(play.deadlineAt, completed);
  const clock = play.deadlineAt ? top5Clock(remainingMs) : undefined;
  const slip = top5SlipMoment(play, serverNowMs);
  const dealtAtMs = placing
    ? placingFromMs
    : play.deadlineAt
      ? Date.parse(play.deadlineAt) - TOP5_TURN_SECONDS * 1000
      : undefined;
  const cardFresh =
    dealtAtMs === undefined ||
    serverNowMs === undefined ||
    serverNowMs - dealtAtMs < TOP5_SLIP_MS + CARD_FRESH_MS;

  const phoneSounds = usePhoneSounds();
  const sounds = useTop5TvSounds({
    enabled: (countdownSurface === "stage" && !phone) || phoneSounds,
    cardKey:
      !completed && !slip && !countWindow && !fullNotice && play.card
        ? `${runtime.runtimeId}:${round?.id}:${play.cardNumber}`
        : undefined,
    cardFresh,
    decided: play.ownership.length,
    seconds: clock?.seconds,
    ticking:
      !completed &&
      !slip &&
      !countWindow &&
      Boolean(clock) &&
      // Only the phone that decides shows this clock.
      (!phoneSounds || canDecide),
  });

  // A new card — or the server taking the decision away — releases the guard.
  // The turn moving on is the authoritative acknowledgement that this decision
  // landed; nothing local decides that it did.
  useEffect(() => {
    setDeciding(undefined);
  }, [runtime.runtimeId, round?.id, play.cardNumber, canDecide]);

  // A send that never came back must not leave the page dead.
  useEffect(() => {
    if (!deciding) return;
    const timer = setTimeout(() => setDeciding(undefined), 5_000);
    return () => clearTimeout(timer);
  }, [deciding]);

  const decide = (action: "keep" | "give") => {
    if (deciding) return;
    setDeciding(action);
    gameplayCommand("gameplay-command", {
      roundId: round?.id,
      commandType: "decide-card",
      payload: {
        action,
        ...(play.assignmentSequence !== undefined
          ? { assignmentSequence: play.assignmentSequence }
          : {}),
      },
    });
  };

  const allTeams = snapshot?.teams ?? [];
  const personOf = (id: string | undefined) =>
    id
      ? snapshot?.participants.find((person) => person.id === id)
      : undefined;
  const decider = personOf(play.activeParticipantId);
  const cardsOf = (teamId: string) =>
    play.ownership
      .filter((record) => record.ownerTeamId === teamId)
      .map((record) => ({
        id: record.entryId,
        label: record.label,
        slipped: record.action === "give",
      }));

  // ── The count before the first card ───────────────────────────────────────
  if (countWindow) {
    const startAt = countStartOnDevice(
      countWindow,
      serverAnchorMs,
      snapshotReceivedAtMs,
    );
    const countTeams = allTeams.slice(0, 2).map((team) => ({
      id: team.id,
      slot: teamIdentityOf(team.id, allTeams).slot,
    }));
    return phone ? (
      <ChallengePhoneCount
        title={TOP5_COPY.name}
        startAt={startAt}
        testId="top5-phone-count"
        onStep={sounds.onCountStep}
      />
    ) : (
      <ChallengeTvCount
        title={TOP5_COPY.name}
        testId="top5-tv-count"
        teams={countTeams}
        startAt={startAt}
        rayColor={rayColor}
        onStep={sounds.onCountStep}
      />
    );
  }

  // ── The phone ────────────────────────────────────────────────────────────
  if (phone) {
    const own = personOf(participantId);
    // No TV: one player a side, spoken to alone and shown what the room saw.
    const alone = phonesOnly?.opponent
      ? top5Alone(phonesOnly.opponent.displayName)
      : undefined;
    const done = (
      <Top5PhoneDone {...(phonesOnly ? { line: TOP5_COPY.doneTv } : {})} />
    );
    if (completed) return done;
    const decidingTeam = allTeams.find((team) => team.id === play.activeTeamId);
    const ownTeamId = own?.teamId;
    const places = play.teamPlaces;
    if (placing && play.placingTeamId) {
      return (
        <Top5PhonePlacing
          ownFull={Boolean(ownTeamId) && ownTeamId !== play.placingTeamId}
          takingSlot={teamIdentityOf(play.placingTeamId, allTeams).slot}
          cards={ownTeamId ? cardsOf(ownTeamId) : []}
          {...(alone ? { alone } : {})}
          {...(places ? { places } : {})}
        />
      );
    }
    if (!canDecide && ownTeamId && ownTeamId !== play.activeTeamId) {
      return (
        <Top5PhoneWait
          decidingTeam={{
            name: decidingTeam?.name ?? "الفريق",
            slot: teamIdentityOf(play.activeTeamId, allTeams).slot,
          }}
          cards={cardsOf(ownTeamId)}
          {...(alone ? { alone } : {})}
          {...((phonesOnly || farShows) && play.card
            ? { deciding: { title: play.title, label: play.card.label } }
            : {})}
          {...(clock ? { clock } : {})}
          {...(places ? { places } : {})}
        />
      );
    }
    if (!play.card) return done;
    const held = cardsOf(play.activeTeamId).length;
    return (
      <Top5PhoneDecide
        title={play.title}
        label={play.card.label}
        cardNumber={play.cardNumber}
        cardCount={play.cardCount}
        {...(clock ? { clock } : {})}
        canDecide={canDecide}
        deciding={deciding}
        disabled={connection !== "connected"}
        onDecide={decide}
        {...(alone ? { alone, copy: alone } : {})}
        {...(places
          ? {
              placesLeft: {
                total: places,
                own: places - held,
                other: places - (play.ownership.length - held),
              },
              sides: {
                own: {
                  name: alone?.own ?? decidingTeam?.name ?? "",
                  slot: teamIdentityOf(play.activeTeamId, allTeams).slot,
                },
                other: (() => {
                  const team = allTeams.find(
                    (one) => one.active && one.id !== play.activeTeamId,
                  );
                  return {
                    name: team?.name ?? "",
                    slot: teamIdentityOf(team?.id ?? "", allTeams).slot,
                  };
                })(),
              },
            }
          : {})}
        {...(!canDecide && decider
          ? {
              decider: {
                name: decider.displayName,
                avatarKey: decider.avatarKey,
                slot: teamIdentityOf(play.activeTeamId, allTeams).slot,
              },
            }
          : {})}
      />
    );
  }

  // ── The room's screen ────────────────────────────────────────────────────
  const stageTeams = allTeams.filter((team) => team.active).slice(0, 2);
  if (stageTeams.length !== 2) return null;
  if (completed) {
    return (
      <LookStage
        glow={glow}
        data-testid="top5-panel"
        className="relative isolate flex min-h-[635px] flex-1 flex-col items-center justify-center gap-10 overflow-hidden rounded-[28px] font-play"
      >
        <p
          data-testid="top5-awaiting-result"
          className="m-0 px-8 text-center text-[44px] font-normal leading-[62px] text-[color:var(--look-on)] [font-family:var(--look-title-font)]"
        >
          {TOP5_COPY.doneTv}
        </p>
        <span aria-hidden className="flex gap-16">
          {stageTeams.map((team) => (
            <TeamMascot
              key={team.id}
              slot={teamIdentityOf(team.id, allTeams).slot}
              className="size-[190px]"
            />
          ))}
        </span>
      </LookStage>
    );
  }
  const teams = stageTeams.map(
    (team): Top5TvTeam => ({
      id: team.id,
      name: team.name,
      slot: teamIdentityOf(team.id, allTeams).slot,
      cards: cardsOf(team.id),
      ...(team.id === play.activeTeamId && decider
        ? {
            decider: {
              name: decider.displayName,
              avatarKey: decider.avatarKey,
            },
          }
        : {}),
    }),
  ) as [Top5TvTeam, Top5TvTeam];
  const scopeName = runtimeScopeName(runtime);
  const media = play.card?.media?.url;

  return (
    <Top5TvScreen
      {...(scopeName ? { scope: scopeName } : {})}
      title={play.title}
      card={
        play.card
          ? {
              label: play.card.label,
              ...(media
                ? {
                    picture: (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={getMediaUrl(media)}
                        alt={play.card.media?.altText || play.card.label}
                        className="h-28 max-w-full rounded-[18px] object-contain"
                      />
                    ),
                  }
                : {}),
            }
          : null
      }
      cardNumber={play.cardNumber}
      cardCount={play.cardCount}
      {...(clock ? { clock } : {})}
      teams={teams}
      activeTeamId={play.activeTeamId}
      {...(play.teamPlaces ? { places: play.teamPlaces } : {})}
      {...(placing && play.placingTeamId
        ? { placing: { teamId: play.placingTeamId, notice: fullNotice } }
        : {})}
      {...(slip
        ? {
            slip: {
              fromTeamId: slip.actingTeamId,
              entryId: slip.entryId,
              label: slip.label,
              cardNumber: slip.turn + 1,
            },
          }
        : {})}
      rayColor={rayColor}
      arrives={sawCount.current}
    />
  );
}
