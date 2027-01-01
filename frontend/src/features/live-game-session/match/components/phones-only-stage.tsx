"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { LookButton } from "@/components/look/look-button";
import { LookStage } from "@/components/look/look-stage";
import { TeamMascot } from "./stage/team-mascot";
import { teamIdentities } from "@/lib/team-identity";
import { useLiveSession } from "../../hooks/live-session-context";
import { useLiveSessionClock } from "../../hooks/live-session-clock-context";
import type { PhonesOnly } from "../../hooks/use-phones-only";
import { localizeMatchError } from "../errors/match-errors";
import { ChallengeResultActionContext } from "./challenge-result-action";
import { KeyWordTitle } from "./key-word-title";
import { useStageElapsed } from "./match-end-pieces";
import { PhoneResultContext } from "./phone-result";
import { PhoneFrameBody } from "./stage/phone-frame";
import { PlayerAvatar } from "./stage/player-badge";
import { ChallengeResultBody } from "./unified-challenge-result-stage";

/** The server pauses a challenge after this long; the same wait shows it. */
const AWAY_MS = 10_000;
/** After this long the player who stayed may end the game. */
const AWAY_END_MS = 2 * 60_000;

/** «العب أكوان مع أصحابك»: from a mini match to the game itself. */
export function PlayAkwaanLink({ className }: { className?: string }) {
  return (
    <LookButton asChild tone="cream" className={className}>
      <Link href="/">العب أكوان مع أصحابك</Link>
    </LookButton>
  );
}

/** Results this page has already shown, so coming back to one is silent. */
const shownResults = new Set<string>();
/** A result first seen later than this was not seen arriving. */
const FRESH_RESULT_MS = 2_500;

/** Whether this page is seeing the result as it arrives. */
function useFreshResult(id: string | undefined): boolean {
  const elapsed = useStageElapsed();
  const seen = useRef<{ id: string; fresh: boolean }>();
  if (id && seen.current?.id !== id) {
    seen.current = {
      id,
      fresh:
        !shownResults.has(id) &&
        elapsed !== undefined &&
        elapsed < FRESH_RESULT_MS,
    };
  }
  useEffect(() => {
    if (id) shownResults.add(id);
  }, [id]);
  return Boolean(id) && seen.current?.fresh === true;
}

/**
 * A challenge's result where there is no TV: the same recap, read on the phone
 * first, then this player's own press to whatever comes next.
 */
export function PhonesOnlyResult({
  player,
  next,
}: {
  player: PhonesOnly;
  /** The pick, or the wait for it. */
  next: ReactNode;
}) {
  const { snapshot, miniMatch, resync } = useLiveSession();
  const [readId, setReadId] = useState<string>();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();
  const match = snapshot?.match;
  const result = match?.challengeResult;
  const fresh = useFreshResult(result?.id);
  if (!result) return next;
  const last = match.status === "completed";
  if (!last && readId === result.id) return next;
  const finish = async () => {
    setPending(true);
    setError(undefined);
    try {
      await miniMatch?.finish();
    } catch (cause) {
      setError(localizeMatchError(cause).message);
      resync?.();
    } finally {
      setPending(false);
    }
  };
  return (
    <PhoneFrameBody>
      <PhoneResultContext.Provider 
        value={{ teamId: player.me.teamId ?? "", fresh }}
      >
        <ChallengeResultActionContext.Provider
          value={{
            label: last ? "النتيجة" : "التحدي اللي بعده",
            disabled: pending,
            onClick: last ? () => void finish() : () => setReadId(result.id),
          }}
        >
          <ChallengeResultBody result={result} />
        </ChallengeResultActionContext.Provider>
      </PhoneResultContext.Provider>
      {error && (
        <p
          role="alert"
          className="m-0 px-[18px] pb-2 text-center text-[16px] font-bold leading-6"
        >
          {error}
        </p>
      )}
    </PhoneFrameBody>
  );
}

/**
 * The other side is gone, or their challenge is being picked up again. Drawn
 * over the board, the pick and a result; a running challenge is the server's
 * to stop, which brings every phone here.
 */
export function usePhonesOnlyAway(player: PhonesOnly | undefined) {
  const { snapshot, snapshotReceivedAtMs, miniMatch, resync } =
    useLiveSession();
  const now = useLiveSessionClock();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();
  const opponents = player?.opponents ?? [];
  const connected = opponents.some((one) => one.connected);
  useEffect(() => setError(undefined), [connected]);
  const stage = snapshot?.match?.stage.key;
  if (
    !snapshot ||
    !player ||
    !opponents.length ||
    snapshot.status === "waiting" ||
    snapshot.status === "ready" ||
    stage === "challenge" ||
    stage === "match_complete"
  ) {
    return null;
  }
  const serverNow =
    Date.parse(snapshot.serverTimestamp) +
    Math.max(0, now - (snapshotReceivedAtMs ?? now));
  // A side is gone when the last of it is: while one is here the game goes on.
  const awayFor = connected
    ? 0
    : serverNow -
      Math.max(...opponents.map((one) => Date.parse(one.lastSeenAt)));
  const paused = Boolean(
    snapshot.match?.unified.board.positions.some((one) => one.pausedAt),
  );
  if (!paused && awayFor < AWAY_MS) return null;
  const leave = async () => {
    setPending(true);
    setError(undefined);
    try {
      await miniMatch?.end();
    } catch (cause) {
      setError(localizeMatchError(cause).message);
      resync?.();
    } finally {
      setPending(false);
    }
  };
  const { opponent } = player;
  const side = teamIdentities(snapshot.teams).find(
    (team) => team.id === opponents[0].teamId,
  );
  const slot = side?.identity.slot ?? "1";
  return (
    <PhoneFrameBody tone="lavender">
      <LookStage
        data-testid="mini-away"
        className="box-border flex min-h-0 flex-1 flex-col items-center justify-center gap-3 overflow-hidden px-[18px] pb-[clamp(16px,4.4dvh,34px)] pt-2 text-center font-play"
      >
        {opponent ? (
          <PlayerAvatar
            avatarKey={opponent.avatarKey}
            slot={slot}
            size={170}
            ring={8}
            className="!size-[clamp(110px,21.8dvh,170px)] [&>svg]:!size-[82%]"
          />
        ) : (
          <TeamMascot
            slot={slot}
            pose="sad"
            className="block h-[clamp(110px,21.8dvh,170px)] w-auto"
          />
        )}
        <KeyWordTitle
          text={
            connected
              ? "لحظة…"
              : `ننتظر ${opponent?.displayName ?? side?.name ?? ""}`
          }
          className="max-w-full text-[32px] leading-[47px] [overflow-wrap:anywhere]"
        />
        <p className="m-0 text-[19px] leading-[29px] text-[color:var(--look-on-soft)]">
          وقفنا اللعب، ونكمّل من نفس المكان
        </p>
        {awayFor >= AWAY_END_MS && (
          <LookButton
            data-testid="mini-away-end"
            disabled={pending}
            onClick={() => void leave()}
            className="mt-2 w-full max-w-[420px]"
          >
            إنهاء المباراة
          </LookButton>
        )}
        {error && (
          <p role="alert" className="m-0 text-[16px] font-bold leading-6">
            {error}
          </p>
        )}
      </LookStage>
    </PhoneFrameBody>
  );
}

/** Somebody ended it: nothing left to wait for here. */
export function PhonesOnlyEnded() {
  return (
    <PhoneFrameBody>
      <LookStage
        data-testid="mini-ended"
        className="box-border flex min-h-0 flex-1 flex-col items-center justify-center gap-5 px-[18px] text-center font-play"
      >
        <KeyWordTitle
          text="انتهت المباراة"
          className="text-[36px] leading-[52px]"
        />
        <PlayAkwaanLink className="w-full max-w-[420px]" />
      </LookStage>
    </PhoneFrameBody>
  );
}
