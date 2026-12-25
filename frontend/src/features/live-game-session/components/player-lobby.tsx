"use client";

import { StandaloneHomeLink } from "@/components/install/standalone-home";
import { LookButton } from "@/components/look/look-button";
import { LookStage } from "@/components/look/look-stage";
import { useLiveSession } from "../hooks/live-session-context";
import { SessionConnectionStatus } from "./session-connection-status";
import { KeyWordTitle } from "../match/components/key-word-title";
import { ParticipantMatchView } from "../match/views";

/**
 * A player's phone between joining and the Match opening.
 *
 * Once a Match exists this hands over and never draws again, so what is left
 * is the short wait before it: the team they were put in, and the one control
 * they own — saying they are ready, which is what lets the host start.
 *
 * It used to carry a whole second game as well: a standalone Bomb run with its
 * own countdown, its own result screen and its own English copy. Sessions are
 * created with one mode now and always carry a Match, so none of that was
 * reachable from the app; it is gone, and the readiness control stayed.
 */
export function PlayerLobby({ participantId }: { participantId: string }) {
  const { snapshot, command, error } = useLiveSession();
  const participant = snapshot?.participants.find(
    (item) => item.id === participantId,
  );
  if (!snapshot) return null;
  if (!participant) {
    return (
      <LookStage className="grid min-h-dvh place-items-center px-6">
        <div
          role="alert"
          className="flex max-w-lg flex-col items-center gap-4 text-center text-lead font-bold"
        >
          ما عدت في هذي الجلسة. اطلب من المضيف يضيفك من جديد.
          <StandaloneHomeLink />
        </div>
      </LookStage>
    );
  }
  if (snapshot.match) {
    return <ParticipantMatchView participantId={participantId} />;
  }
  const team = snapshot.teams.find((item) => item.id === participant.teamId);
  return (
    <LookStage className="min-h-dvh">
      <main
        dir="rtl"
        className="mx-auto flex min-h-dvh max-w-lg flex-col items-center justify-center gap-5 px-6 py-10 text-center"
      >
        {/* The badge writes in ink, so it stands on cream. */}
        <div className="flex rounded-full bg-[var(--look-cream)] p-1">
          <SessionConnectionStatus />
        </div>
        <KeyWordTitle
          text={participant.ready ? "جاهز — ننتظر الباقين" : "بانتظار المضيف"}
          className="text-[32px]"
        />
        <div className="flex flex-wrap justify-center gap-2">
          {[
            team?.name ?? "لسا ما انحطيت في فريق",
            participant.ready ? "جاهز" : "مو جاهز",
          ].map((line) => (
            <span
              key={line}
              className="rounded-full bg-[var(--look-surface-3)] px-4 py-1 text-body font-bold"
            >
              {line}
            </span>
          ))}
        </div>
        <LookButton
          className="min-h-16 w-full text-[26px]"
          onClick={() =>
            command(
              participant.ready ? "participant-not-ready" : "participant-ready",
            )
          }
          disabled={!participant.teamId}
        >
          {participant.ready ? "رجعني مو جاهز" : "أنا جاهز"}
        </LookButton>
        {!participant.teamId && (
          <p className="m-0 text-body font-bold text-[color:var(--look-on-soft)]">
            المضيف لازم يحطك في فريق قبل ما تقدر تجهز.
          </p>
        )}
        {error && (
          <p
            role="alert"
            className="m-0 text-body font-bold text-[color:var(--look-gold)]"
          >
            {error.message}
          </p>
        )}
      </main>
    </LookStage>
  );
}
