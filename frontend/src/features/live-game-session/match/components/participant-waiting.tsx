"use client";

import { Smartphone, Trophy } from "lucide-react";
import { Spark } from "@/components/akwaan/sticker";
import { teamIdentityOf } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { useLiveSession } from "../../hooks/live-session-context";
import { MicAsk } from "../../components/mic-ask";
import { InviteFriendsButton } from "../../components/invite-friends";
import { teamName } from "../presentation";
import type { MatchChallengeResult } from "../types";
import { CaptainBadge } from "./captain-crown";
import { MatchEndPhone } from "./match-end-phone";

/**
 * What a player's phone shows when it is not needed.
 *
 * A phone's whole lifecycle is waiting → preflight → gameplay → result/waiting,
 * and it never leaves the page it joined on: no redirect, no reload, and never
 * the host's board, which is a different device's screen. The socket stays open
 * underneath, so the next phone-required challenge simply replaces this screen.
 *
 * The result and the wait are deliberately one screen rather than two. A phone
 * has nothing to do between challenges, so a separate "result" page that the
 * player would have to dismiss would only be something else to get stuck on.
 */
export function ParticipantWaiting({
  teamName: joinedTeamName,
  teamId,
  participantId,
  matchComplete = false,
  challengeResult,
}: {
  teamName?: string;
  /** This phone's team, so the end of the Match can be told from its side. */
  teamId?: string;
  /** This phone's player, for the title it holds at the end of the Match. */
  participantId?: string;
  /** The Match is over; nothing further will start. */
  matchComplete?: boolean;
  /** The challenge that just finished, when one has. */
  challengeResult?: MatchChallengeResult;
}) {
  const { snapshot } = useLiveSession();
  const winnerName =
    challengeResult?.winnerTeamId && snapshot
      ? teamName(snapshot, challengeResult.winnerTeamId)
      : undefined;
  const winnerPoints = challengeResult?.matchPoints.find(
    (entry) => entry.teamId === challengeResult.winnerTeamId,
  )?.points;
  const winnerIdentity =
    challengeResult?.winnerTeamId && snapshot
      ? teamIdentityOf(challengeResult.winnerTeamId, snapshot.teams)
      : undefined;

  const match = snapshot?.match;
  const me = snapshot?.participants.find((person) => person.id === participantId);
  const isCaptain = Boolean(
    me &&
      snapshot?.screens !== "phones" &&
      snapshot?.teams.find((team) => team.id === me.teamId)
        ?.captainParticipantId === me.id,
  );
  // Told from this phone's side only when the Match published its result;
  // without one there is nothing to take a side on.
  if (matchComplete && snapshot && match?.result && teamId) {
    const totals = match.standings ?? match.scoring.matchTotals;
    if (totals.some((entry) => entry.teamId === teamId) && totals.length > 1) {
      return (
        <MatchEndPhone
          teamId={teamId}
          {...(participantId ? { participantId } : {})}
        />
      );
    }
  }

  // The state owns the phone rather than floating in it: it fills whatever the
  // shell leaves and centres inside that, so a player looking down sees a
  // composed screen instead of a small card stranded under the header.
  return (
    <section
      dir="rtl"
      data-testid="participant-waiting"
      data-match-complete={matchComplete ? "true" : "false"}
      data-showing-result={challengeResult ? "true" : "false"}
      className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 px-2 text-center"
    >
      {challengeResult && !matchComplete ? (
        <>
          {/* The moment, then the wait — one screen, read top to bottom, as the
              board draws it. Calm on purpose: a player can sit here for minutes
              between challenges, so nothing loops or pulses. */}
          <div className="relative">
            <span
              aria-hidden
              className="grid size-24 place-items-center rounded-full border-0 bg-[var(--look-gold)]"
            >
              <Spark className="size-12" />
            </span>
          </div>
          <h1 className="text-display font-normal text-[color:var(--look-on)] [font-family:var(--look-title-font)]">
            انتهى التحدي
          </h1>
          {winnerName && (
            <p
              data-testid="participant-challenge-winner"
              // Gold: a point moved. Whose it is, is the dot.
              className="inline-flex min-h-[52px] items-center gap-2.5 rounded-full border-0 bg-[var(--look-gold)] px-[22px] text-lead font-normal text-[color:var(--look-ink)] [font-family:var(--look-title-font)]"
            >
              <span
                aria-hidden
                className={cn(
                  "size-4 rounded-full border-2 border-white/70",
                  winnerIdentity?.dot,
                )}
              />
              فوز {winnerName}
              {/* Only what the Match actually awarded. A challenge that granted
                  no point says nothing rather than inventing one. */}
              {winnerPoints ? (
                <span
                  className="akwaan-numeral"
                  data-testid="participant-challenge-points"
                >
                  <bdi dir="ltr">+{winnerPoints}</bdi> نقطة
                </span>
              ) : null}
            </p>
          )}
          {/* The hand-off: the result settles above, and the wait for the next
              challenge sits quietly under it behind a hairline. */}
          <span aria-hidden className="h-0.5 w-[70%] bg-[color-mix(in_srgb,var(--look-on)_16%,transparent)]" />
          <p className="max-w-xs text-body text-[color:var(--look-on-soft)]">
            بانتظار التحدي الجاي… بنفتحه لك هنا، خلّ جوالك معك.
          </p>
        </>
      ) : (
        <>
          {/* Match complete is deliberately a different mark and a different
              weight from a challenge result: the Match ending is the bigger
              moment, and a player must be able to tell them apart at a glance. */}
          <span
            aria-hidden
            className={cn(
              "grid place-items-center rounded-full border-0",
              matchComplete
                ? "size-20 bg-[var(--look-gold)]"
                : "size-16 bg-brand-lavender",
            )}
          >
            {matchComplete ? (
              <Trophy className="size-10 text-brand-navy" />
            ) : (
              <Smartphone className="size-7 text-brand-navy" />
            )}
          </span>
          <h1
            className={cn(
              "font-normal text-[color:var(--look-on)] [font-family:var(--look-title-font)]",
              matchComplete ? "text-h2" : "text-h3",
            )}
          >
            {matchComplete
              ? "انتهت المباراة"
              : "ما فيه تحدي يحتاج الجوال الحين"}
          </h1>
          <p className="max-w-xs text-small leading-ui text-[color:var(--look-on-soft)]">
            {matchComplete
              ? "تمام، ما تحتاجون تخلون الجوال مفتوح."
              : "بنفتح التحدي الجاي هنا. خلّ جوالك معك."}
          </p>
        </>
      )}
      {joinedTeamName && (
        <p className="text-body font-bold text-[color:var(--look-on)]">
          أنت مع {joinedTeamName}
        </p>
      )}
      {isCaptain && !matchComplete && <CaptainBadge />}
      {!matchComplete && <MicAsk />}
      <InviteFriendsButton />
    </section>
  );
}
