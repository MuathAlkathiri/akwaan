"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Crown, Loader2 } from "lucide-react";
import { LookCharacter } from "@/components/look/look-character";
import { LookStage } from "@/components/look/look-stage";
import { teamIdentities, type TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { useLiveSession } from "../hooks/live-session-context";
import { useMobileParticipantId } from "../match/components/mobile-gameplay-shell";
import type { GameplayRuntimeSnapshot } from "../model";
import { STALE_REVISION_CODES } from "../realtime/live-session-socket";
import { HowToPlayButton } from "../match/components/how-to-play-button";
import { UnderlinedTitle } from "../match/components/underlined-title";
import sideways from "../match/components/phone-sideways.module.css";
import { BombMark } from "../match/components/stage/bomb-dial";
import { PhoneFrameBody } from "../match/components/stage/phone-frame";
import { useStageGlow } from "../match/components/stage/stage-context";
import styles from "../match/components/stage/stage.module.css";
import own from "./bomb-look.module.css";
import { PHONE_GOLD_BUTTON } from "./bomb-phone-screen";
import { BOMB_COPY } from "./bomb-view-model";
import { PHONE_SOFT, PHONE_TITLE } from "./phone-look";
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
  const glow = useStageGlow();
  const setup = readBombHolderSetup(runtime.modeState) ?? [];
  // No TV and one player a side: said to two people, not to two teams.
  const alone = snapshot?.screens === "phones";
  const ready = alone ? "جاهزين" : "الفريقين جاهزين";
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
  // The latest of each, for a Start that is still being followed.
  const latest = useRef({ allReady, gameplayCommand });
  latest.current = { allReady, gameplayCommand };
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const startHere = runtime.availableActions.includes(START_BOMB_ACTION);
  const sendStart = () => {
    try {
      latest.current.gameplayCommand(
        "gameplay-command",
        {
          roundId: runtime.activeRound?.id,
          commandType: START_BOMB_COMMAND,
          payload: {},
        },
        {
          canResend: ({ gameplay }) =>
            gameplay?.runtimeId === runtime.runtimeId &&
            bombHolderSetupPending(gameplay.modeState),
          onOutcome: (outcome) => {
            if (outcome.status === "accepted" || !mounted.current) return;
            // Refused only because the room moved while it travelled, and the
            // setup is still open: the press stands, so it goes again.
            if (
              outcome.status === "rejected" &&
              STALE_REVISION_CODES.includes(outcome.code) &&
              latest.current.allReady
            ) {
              sendStart();
              return;
            }
            setStarting(false);
          },
        },
      );
    } catch {
      setStarting(false);
    }
  };
  const start = () => {
    if (!allReady || starting) return;
    setStarting(true);
    sendStart();
  };
  // The picker's phone, once the server gives it the Start: the reference's
  // gold «ابدأ التحدي», off (with why) until both teams have a holder.
  const phoneStart = startHere ? (
    <div className="flex w-full flex-none flex-col items-center gap-2">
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
        <p className={cn("m-0 text-center text-[18px] font-medium leading-7", PHONE_SOFT)}>
          {alone ? "لحظة…" : "الوقت واقف لين يجهز الفريقين."}
        </p>
      )}
      {alone && <HowToPlayButton challengeKey="bomb" />}
    </div>
  ) : null;
  const starter = runtime.navigator
    ? // Contract v5: the phone that starts it, by name.
      `${ready}، و${personPhrase("start", nameOf(runtime.navigator.participantId))}`
    : null;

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
        <PhoneFrameBody>
          <main
            data-testid="bomb-holder-picker"
            className={cn(PHONE_PAGE, "gap-[clamp(10px,2dvh,18px)]", sideways.page)}
          >
            <header className="flex flex-none flex-col items-center text-center">
              <BombMark className="size-[clamp(56px,11dvh,92px)]" />
              <h1 className={cn(PHONE_TITLE, "mt-2 text-[28px] leading-[38px]")}>
                القنبلة عند مين؟
              </h1>
              <p className={cn("m-0 text-[17px] leading-[26px]", PHONE_SOFT)}>
                اللي تختارونه عليه الجواب لحاله، وساعتكم تمشي.
              </p>
              <p className={cn("m-0 text-[17px] leading-[26px]", PHONE_SOFT)}>
                وعادي تكون عندك أنت. الوقت واقف لين يجهز الفريقين.
              </p>
            </header>
            <div
              className={cn(
                "mt-auto flex min-h-0 w-full flex-col gap-[clamp(8px,1.6dvh,14px)]",
                sideways.press,
                own.names,
              )}
            >
              <ul className="m-0 flex min-h-0 list-none flex-col gap-2 overflow-y-auto p-0">
                {connectedOn(mine.teamId).map((person) => {
                  const selected = person.id === mine.holderParticipantId;
                  return (
                    <li key={person.id}>
                      <button
                        type="button"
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
                        className={cn(
                          "box-border flex h-[clamp(56px,8.4dvh,70px)] w-full items-center gap-3 rounded-[20px] px-3.5 text-start text-[22px] font-normal text-[color:var(--look-ink)] transition-[transform,background-color] [font-family:var(--look-title-font)] active:scale-[0.98] disabled:opacity-60 motion-reduce:transition-none",
                          selected ? "bg-[var(--look-lavender)]" : "bg-white",
                        )}
                      >
                        <span className="block size-[clamp(46px,7dvh,58px)] flex-none">
                          <LookCharacter
                            characterKey={person.avatarKey ?? ""}
                            pose={selected ? "cheer" : "stand"}
                            className="size-full"
                          />
                        </span>
                        <bdi className="min-w-0 truncate">
                          {person.displayName}
                        </bdi>
                        {person.id === me && (
                          <span className="flex-none text-[17px]">أنا</span>
                        )}
                        {selected && (
                          <Check
                            className="ms-auto size-7 flex-none"
                            strokeWidth={3.5}
                            aria-hidden
                          />
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
              {allReady && phoneStart}
            </div>
          </main>
        </PhoneFrameBody>
      );
    }
    // With one player a side each phone holds its own bomb, and saying so on
    // both reads as two holders: only who starts is said.
    const holder = alone
      ? undefined
      : mine.holderParticipantId
        ? personPhrase("bomb", nameOf(mine.holderParticipantId))
        : personPhrase("choice", nameOf(chooserOf(mine) ?? null));
    if (phoneStart) {
      return (
        <PhoneFrameBody>
          <main
            data-testid="bomb-holder-phone-ready"
            className={cn(PHONE_PAGE, "text-center", sideways.page)}
          >
            <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-[clamp(8px,2dvh,18px)]">
              <BombMark className="size-[clamp(90px,20dvh,160px)]" />
              <h1 className={cn(PHONE_TITLE, "text-[28px] leading-[40px]")}>
                {holder ?? (allReady ? (starter ?? ready) : null)}
              </h1>
            </div>
            <div className={cn("flex-none", sideways.press)}>{phoneStart}</div>
          </main>
        </PhoneFrameBody>
      );
    }
    return (
      <Waiting
        testId="bomb-holder-waiting"
        title={holder}
        body={
          allReady
            ? (starter ??
              (alone ? ready : "الفريقين جاهزين، والبداية من الشاشة"))
            : alone
              ? "لحظة…"
              : "الوقت واقف لين يجهز الفريقين."
        }
        howTo={alone}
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

  const roomOf = (team: BombHolderSetupTeam) => {
    const here = connectedOn(team.teamId);
    // A holder who has just dropped is still the holder.
    const away = people.find(
      (person) =>
        person.id === team.holderParticipantId && !here.includes(person),
    );
    return away ? [...here, away] : here;
  };

  // The room's screen (and the host): both teams, their holder, ready or not.
  return (
    <LookStage
      glow={glow}
      data-testid="bomb-holder-setup"
      data-ready={String(allReady)}
      className="relative isolate flex min-h-[635px] flex-1 flex-col items-center justify-evenly gap-5 overflow-hidden rounded-[28px] px-8 py-6 font-play"
    >
      <h2 className="m-0 text-center text-[46px] font-normal leading-[62px] [font-family:var(--look-title-font)]">
        <UnderlinedTitle text="القنبلة عند مين في كل فريق؟" />
      </h2>
      {deciders.map((decider) => (
        <DeciderHighlight key={decider.slot} {...decider} />
      ))}
      <div className="grid w-full max-w-[1240px] grid-cols-2 gap-8">
        {setup.map((team) => {
          const identity = teams.find((entry) => entry.id === team.teamId);
          const slot: TeamSlot = identity?.identity.slot ?? "1";
          const ready = Boolean(team.holderParticipantId);
          const room = roomOf(team);
          const size =
            room.length <= 3
              ? "size-[132px]"
              : room.length <= 5
                ? "size-[96px]"
                : "size-[74px]";
          return (
            <article
              key={team.teamId}
              data-testid={`bomb-holder-team-${team.teamId}`}
              data-ready={ready}
              className="flex min-w-0 flex-col items-center gap-3 text-center"
            >
              <strong
                className={cn(
                  "max-w-full truncate rounded-full px-6 pb-0.5 text-[28px] font-normal leading-[46px] [font-family:var(--look-title-font)]",
                  slot === "1"
                    ? "bg-team-1-fill text-team-1-fill-foreground"
                    : "bg-team-2-fill text-team-2-fill-foreground",
                )}
              >
                <bdi>{identity?.name ?? "الفريق"}</bdi>
              </strong>
              <ul className="m-0 mt-3 flex min-h-[164px] list-none flex-wrap items-end justify-center gap-x-3 gap-y-2 p-0">
                {room.map((person) => {
                  const holds = person.id === team.holderParticipantId;
                  return (
                    <li
                      key={person.id}
                      data-holds={holds ? "true" : "false"}
                      className={cn(
                        "relative flex flex-col items-center transition-opacity duration-300",
                        ready && !holds && "opacity-40",
                      )}
                    >
                      {holds && (
                        <span
                          className={cn(
                            "absolute -top-5 z-[1] block size-[54px] ltr:-left-3 rtl:-right-3",
                            styles.inn,
                          )}
                        >
                          <BombMark className="size-full" />
                        </span>
                      )}
                      <span className={cn("block", size)}>
                        <LookCharacter
                          characterKey={person.avatarKey ?? ""}
                          pose={holds ? "cheer" : "stand"}
                          className="size-full"
                        />
                      </span>
                      <bdi className="max-w-[140px] truncate text-[20px] font-bold leading-[30px]">
                        {person.displayName}
                      </bdi>
                    </li>
                  );
                })}
              </ul>
              {/* Readiness in words, not by icon alone. */}
              <span
                data-testid={`bomb-holder-readiness-${team.teamId}`}
                className={cn(
                  "rounded-full px-5 text-[20px] font-bold leading-[38px] text-white",
                  ready
                    ? "bg-[var(--look-right)]"
                    : "bg-[var(--look-surface-3)]",
                )}
              >
                {ready ? "جاهزين" : "ما بعد اختاروا"}
              </span>
              <p
                className="m-0 flex max-w-full items-center justify-center gap-2 text-[26px] font-normal leading-[36px] [font-family:var(--look-title-font)]"
                role="status"
              >
                {ready ? (
                  <span className="min-w-0 truncate">
                    {PERSON_PHRASES.bomb}{" "}
                    <bdi>{nameOf(team.holderParticipantId)}</bdi>
                  </span>
                ) : (
                  <>
                    <Loader2
                      className="size-6 animate-spin motion-reduce:animate-none"
                      aria-hidden
                    />
                    ننتظر اختيارهم
                  </>
                )}
              </p>
              {(team.captainParticipantId || team.autoAssigned) && (
                <p
                  className={cn(
                    "m-0 flex max-w-full items-center gap-1.5 text-[18px] font-medium leading-[27px]",
                    PHONE_SOFT,
                  )}
                >
                  {team.captainParticipantId && (
                    <>
                      <Crown className="size-5 flex-none" aria-hidden />
                      <span className="min-w-0 truncate">
                        القائد: <bdi>{nameOf(team.captainParticipantId)}</bdi>
                      </span>
                    </>
                  )}
                  {team.autoAssigned && "بدون قائد — اختيار تلقائي بالتناوب"}
                </p>
              )}
            </article>
          );
        })}
      </div>
      {/* The host's Start Challenge. Enabled only once both teams are READY;
          the server refuses an early or second start regardless. */}
      <div className="flex flex-col items-center gap-3">
        <button
          type="button"
          disabled={!allReady || starting || connection !== "connected"}
          data-testid="bomb-holder-start"
          data-ready={allReady}
          onClick={start}
          className={cn(
            "box-border flex h-[72px] min-w-[290px] items-center justify-center gap-3 rounded-full px-8 text-[30px] font-normal transition-transform [font-family:var(--look-title-font)] enabled:hover:-translate-y-0.5 motion-reduce:transition-none",
            allReady
              ? "bg-[var(--look-gold)] text-[color:var(--look-ink)] disabled:opacity-60"
              : "bg-[var(--look-surface-3)] text-white",
          )}
        >
          {starting && (
            <Loader2
              className="size-6 animate-spin motion-reduce:animate-none"
              aria-hidden
            />
          )}
          {allReady ? "ابدأ التحدي" : "ننتظر الفريقين"}
        </button>
        <span className={cn("text-[20px] font-medium leading-[30px]", PHONE_SOFT)}>
          {BOMB_COPY.rule}
        </span>
      </div>
    </LookStage>
  );
}

/** The setup's phone page: cream, under the phone's own frame. */
const PHONE_PAGE =
  "box-border flex min-h-0 flex-1 flex-col overflow-hidden px-[18px] pb-[clamp(12px,2.8dvh,22px)] pt-2";

function Waiting({
  title,
  body,
  testId = "bomb-holder-waiting",
  howTo = false,
}: {
  title?: string;
  body: string;
  testId?: string;
  howTo?: boolean;
}) {
  return (
    <PhoneFrameBody>
      <div
        role="status"
        data-testid={testId}
        className={cn(
          PHONE_PAGE,
          "items-center justify-center gap-[clamp(6px,1.6dvh,14px)] text-center",
        )}
      >
        <BombMark className="size-[clamp(90px,20dvh,160px)]" />
        {title && (
          <h1 className={cn(PHONE_TITLE, "text-[28px] leading-[40px]")}>
            {title}
          </h1>
        )}
        <p className={cn("m-0 text-[19px] font-medium leading-[30px]", PHONE_SOFT)}>
          {body}
        </p>
        {howTo && <HowToPlayButton challengeKey="bomb" className="mt-2" />}
      </div>
    </PhoneFrameBody>
  );
}
