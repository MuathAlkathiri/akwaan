"use client";

import { useEffect, useState } from "react";
import { Bomb, Check, Crown, Loader2, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { teamIdentities } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { useLiveSession } from "../hooks/live-session-context";
import { useMobileParticipantId } from "../match/components/mobile-gameplay-shell";
import type { GameplayRuntimeSnapshot } from "../model";
import { PHONE_GOLD_BUTTON } from "./bomb-phone-screen";
import { PERSON_PHRASES, personPhrase } from "../match/person-phrases";
import {
  DeciderHighlight,
  type Decider,
} from "../match/components/stage/decider-highlight";

/**
 * Before القنبلة starts, each team's captain chooses who holds its bomb first.
 *
 * The server holds the challenge — and both clocks — until both teams are
 * READY *and* the host presses Start Challenge, and it authorises every
 * choice and the start. This view only shows the setup: the room's screen
 * shows both teams, their holder and readiness, and the Start button, enabled
 * only once both are ready; a phone shows its team's chooser the teammates and
 * everyone else whose choice it is. A team with no captain was assigned
 * automatically.
 */
export interface BombHolderSetupTeam {
  teamId: string;
  captainParticipantId: string | null;
  holderParticipantId: string | null;
  autoAssigned: boolean;
}

export const CHOOSE_BOMB_HOLDER_COMMAND = "choose-bomb-holder";
export const START_BOMB_COMMAND = "start-bomb-challenge";
/** The server's grant of the Start to this device (the picker's phone). */
export const START_BOMB_ACTION = `mode:${START_BOMB_COMMAND}`;

function readSetup(
  modeState: unknown,
): { teams: BombHolderSetupTeam[]; startedAt?: string } | undefined {
  const raw = (modeState as { holderSetupJson?: unknown } | undefined)
    ?.holderSetupJson;
  if (typeof raw !== "string" || !raw) return undefined;
  try {
    const parsed = JSON.parse(raw) as {
      teams?: BombHolderSetupTeam[];
      startedAt?: string;
    };
    return Array.isArray(parsed.teams)
      ? {
          teams: parsed.teams,
          ...(parsed.startedAt ? { startedAt: parsed.startedAt } : {}),
        }
      : undefined;
  } catch {
    return undefined;
  }
}

export function readBombHolderSetup(
  modeState: unknown,
): BombHolderSetupTeam[] | undefined {
  return readSetup(modeState)?.teams;
}

/** The setup is on screen until the host has pressed Start. */
export function bombHolderSetupPending(modeState: unknown): boolean {
  const setup = readSetup(modeState);
  return Boolean(setup && !setup.startedAt);
}

export function BombHolderSetup({
  runtime,
  actor,
}: {
  runtime: GameplayRuntimeSnapshot;
  actor: "controller" | "shared-screen" | "participant";
}) {
  const { snapshot, gameplayCommand, connection } = useLiveSession();
  const me = useMobileParticipantId();
  const setup = readBombHolderSetup(runtime.modeState) ?? [];
  const people = snapshot?.participants ?? [];
  const nameOf = (id: string | null) =>
    people.find((person) => person.id === id)?.displayName ?? "—";
  const teams = teamIdentities(snapshot?.teams ?? []);
  const connectedOn = (teamId: string) =>
    people.filter(
      (person) =>
        person.teamId === teamId &&
        person.role === "team-player" &&
        person.connected &&
        !(person as { removedAt?: string }).removedAt,
    );
  // The server's rule, mirrored for presentation: the captain while
  // connected, otherwise the first connected teammate. The server decides.
  const chooserOf = (team: BombHolderSetupTeam) => {
    const here = connectedOn(team.teamId);
    if (
      team.captainParticipantId &&
      here.some((person) => person.id === team.captainParticipantId)
    ) {
      return team.captainParticipantId;
    }
    return here[0]?.id;
  };
  const allReady =
    setup.length > 0 && setup.every((team) => team.holderParticipantId);
  // Local only: closes the double-tap window. The server refuses a duplicate
  // Start anyway, and the next snapshot replaces this view.
  const [starting, setStarting] = useState(false);
  useEffect(() => {
    if (!allReady) setStarting(false);
  }, [allReady]);

  const startHere = runtime.availableActions.includes(START_BOMB_ACTION);
  const start = () => {
    if (!allReady || starting) return;
    setStarting(true);
    gameplayCommand("gameplay-command", {
      roundId: runtime.activeRound?.id,
      commandType: START_BOMB_COMMAND,
      payload: {},
    });
  };
  // The picker's phone, once the server gives it the Start: the reference's
  // gold «ابدأ التحدي», off (with why) until both teams have a holder.
  const phoneStart = startHere ? (
    <div className="mt-2 flex flex-col items-center gap-2">
      <button
        type="button"
        data-testid="bomb-holder-phone-start"
        disabled={!allReady || starting || connection !== "connected"}
        aria-busy={starting || undefined}
        onClick={start}
        className={PHONE_GOLD_BUTTON}
      >
        {starting && (
          <Loader2
            className="size-6 animate-spin motion-reduce:animate-none"
            aria-hidden
          />
        )}
        ابدأ التحدي
      </button>
      {!allReady && (
        <p className="m-0 text-center font-play text-[18px] font-medium leading-7 text-brand-slate">
          الوقت واقف لين يجهز الفريقين.
        </p>
      )}
    </div>
  ) : null;

  if (actor === "participant") {
    const mine = setup.find((team) =>
      people.some(
        (person) => person.id === me && person.teamId === team.teamId,
      ),
    );
    if (!mine) return <Waiting body="الفريقين يختارون حامل القنبلة…" />;
    const choosing = !mine.autoAssigned && chooserOf(mine) === me;
    if (choosing) {
      return (
        <section
          dir="rtl"
          data-testid="bomb-holder-picker"
          className="flex flex-col gap-3"
        >
          <header className="text-center">
            <p className="flex items-center justify-center gap-1.5 text-lead font-black">
              <Bomb className="size-5" aria-hidden />
              القنبلة عند مين؟
            </p>
            <p className="text-small font-bold text-muted-foreground">
              اللي تختارونه عليه الجواب لحاله، وساعتكم تمشي.
            </p>
            <p className="text-small font-bold text-muted-foreground">
              وعادي تكون عندك أنت. الوقت واقف لين يجهز الفريقين.
            </p>
          </header>
          <ul className="flex flex-col gap-2">
            {connectedOn(mine.teamId).map((person) => {
              const selected = person.id === mine.holderParticipantId;
              return (
                <li key={person.id}>
                  <Button
                    type="button"
                    variant={selected ? "default" : "outline"}
                    size="lg"
                    aria-pressed={selected}
                    data-testid={`bomb-holder-option-${person.id}`}
                    disabled={connection !== "connected"}
                    onClick={() =>
                      gameplayCommand("gameplay-command", {
                        roundId: runtime.activeRound?.id,
                        commandType: CHOOSE_BOMB_HOLDER_COMMAND,
                        payload: { participantId: person.id },
                      })
                    }
                    className="h-14 w-full justify-between text-body font-black"
                  >
                    <bdi>{person.displayName}</bdi>
                    {person.id === me && (
                      <span className="text-small font-bold opacity-80">أنا</span>
                    )}
                    {selected && <Check className="size-5" aria-hidden />}
                  </Button>
                </li>
              );
            })}
          </ul>
          {allReady && phoneStart}
        </section>
      );
    }
    if (phoneStart) {
      return (
        <section
          dir="rtl"
          data-testid="bomb-holder-phone-ready"
          className="flex flex-col gap-3 text-center"
        >
          <p className="m-0 font-play text-[24px] font-bold leading-9">
            {mine.holderParticipantId
              ? personPhrase("bomb", nameOf(mine.holderParticipantId))
              : personPhrase("choice", nameOf(chooserOf(mine) ?? null))}
          </p>
          {phoneStart}
        </section>
      );
    }
    return (
      <Waiting
        testId="bomb-holder-waiting"
        title={
          mine.holderParticipantId
            ? personPhrase("bomb", nameOf(mine.holderParticipantId))
            : personPhrase("choice", nameOf(chooserOf(mine) ?? null))
        }
        body={
          allReady
            ? runtime.navigator
              ? // Contract v5: the phone that starts it, by name.
                `الفريقين جاهزين، و${personPhrase("start", nameOf(runtime.navigator.participantId))}`
              : "الفريقين جاهزين، والبداية من الشاشة"
            : "الوقت واقف لين يجهز الفريقين."
        }
      />
    );
  }

  // Who the room waits on: each team's chooser until their team has a holder,
  // then the player whose phone starts it.
  const decider = (kind: Decider["kind"], id: string | undefined): Decider[] => {
    const person = people.find((entry) => entry.id === id);
    const identity = teams.find((entry) => entry.id === person?.teamId)?.identity;
    return person && identity
      ? [
          {
            kind,
            name: person.displayName,
            slot: identity.slot,
            avatarKey: person.avatarKey,
          },
        ]
      : [];
  };
  const deciders = allReady
    ? decider("start", runtime.navigator?.participantId)
    : setup
        .filter((team) => !team.holderParticipantId)
        .flatMap((team) => decider("choice", chooserOf(team)));

  // The room's screen (and the host): both teams, their holder, ready or not.
  return (
    <section
      dir="rtl"
      data-testid="bomb-holder-setup"
      data-ready={allReady}
      // Read from across a room: centred, and larger on a room-sized screen.
      className="mx-auto flex min-h-[calc(60vh/var(--host-zoom,1))] w-full max-w-3xl flex-col justify-center gap-4 py-6 lg:max-w-5xl lg:gap-6"
    >
      <h2 className="flex items-center justify-center gap-2 text-center text-h3 font-black md:text-h2">
        <Bomb className="size-7 lg:size-9" aria-hidden />
        القنبلة عند مين في كل فريق؟
      </h2>
      {deciders.map((decider) => (
        <DeciderHighlight key={decider.slot} {...decider} />
      ))}
      <div className="grid gap-3 sm:grid-cols-2 lg:gap-5">
        {setup.map((team) => {
          const identity = teams.find((entry) => entry.id === team.teamId);
          const ready = Boolean(team.holderParticipantId);
          return (
            <article
              key={team.teamId}
              data-testid={`bomb-holder-team-${team.teamId}`}
              data-ready={ready}
              className="surface-card overflow-hidden"
            >
              <div className={cn("h-2.5", identity?.identity.dot)} />
              <div className="space-y-2 p-4 lg:space-y-3 lg:p-6">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-h3 font-black lg:text-h2">
                    {identity?.name ?? "الفريق"}
                  </p>
                  {/* Readiness in words, not by icon alone. */}
                  <span
                    data-testid={`bomb-holder-readiness-${team.teamId}`}
                    className={cn(
                      "shrink-0 rounded-full border px-2.5 py-1 text-small font-black",
                      ready
                        ? "border-brand-navy bg-success-subtle text-foreground"
                        : "border-border bg-muted text-muted-foreground",
                    )}
                  >
                    {ready ? "جاهزين" : "ما بعد اختاروا"}
                  </span>
                </div>
                {team.captainParticipantId && (
                  <p className="flex items-center gap-1.5 text-small font-bold text-muted-foreground lg:text-lead">
                    <Crown className="size-4 lg:size-5" aria-hidden />
                    القائد: <bdi>{nameOf(team.captainParticipantId)}</bdi>
                  </p>
                )}
                <p
                  className="flex items-center gap-2 text-lead font-black lg:text-h3"
                  role="status"
                >
                  {ready ? (
                    <>
                      <Check className="size-5 shrink-0" aria-hidden />
                      <span className="min-w-0">
                        {PERSON_PHRASES.bomb}{" "}
                        <bdi>{nameOf(team.holderParticipantId)}</bdi>
                      </span>
                    </>
                  ) : (
                    <>
                      <Loader2
                        className="size-5 animate-spin motion-reduce:animate-none"
                        aria-hidden
                      />
                      ننتظر اختيارهم
                    </>
                  )}
                </p>
                {team.autoAssigned && (
                  <p className="text-small font-bold text-muted-foreground lg:text-body">
                    بدون قائد — اختيار تلقائي بالتناوب
                  </p>
                )}
              </div>
            </article>
          );
        })}
      </div>
      {/* The host's Start Challenge. Enabled only once both teams are READY;
          the server refuses an early or second start regardless. */}
      <Button
        type="button"
        size="lg"
        disabled={!allReady || starting || connection !== "connected"}
        data-testid="bomb-holder-start"
        data-ready={allReady}
        onClick={start}
        className="mx-auto h-12 min-w-56 gap-2 text-body font-black lg:h-16 lg:min-w-72 lg:text-h3"
      >
        {starting ? (
          <Loader2
            className="size-5 animate-spin motion-reduce:animate-none"
            aria-hidden
          />
        ) : (
          <Play className="size-5" aria-hidden />
        )}
        {allReady ? "ابدأ التحدي" : "ننتظر الفريقين"}
      </Button>
    </section>
  );
}

function Waiting({
  title,
  body,
  testId = "bomb-holder-waiting",
}: {
  title?: string;
  body: string;
  testId?: string;
}) {
  return (
    <div
      dir="rtl"
      role="status"
      data-testid={testId}
      className="surface-card space-y-1 p-5 text-center"
    >
      {title && <p className="text-lead font-black">{title}</p>}
      <p className="text-small font-bold text-muted-foreground">{body}</p>
    </div>
  );
}
