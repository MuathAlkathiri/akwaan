"use client";

import { ArrowRight, Play } from "lucide-react";
import { useContext, useRef, useState } from "react";
import { ScannableQr } from "@/components/akwaan/scannable-qr";
import look from "@/components/look/look.module.css";
import { LookCharacter } from "@/components/look/look-character";
import { getMediaUrl } from "@/lib/api/media-url";
import { cn } from "@/lib/utils";
import { LiveSessionContext } from "../../hooks/live-session-context";
import {
  CHALLENGE_CARD_CAPTIONS,
  CHALLENGE_CARD_TILES,
  challengeCardCopy,
} from "../challenge-card.presentation";
import type { PreflightTeam, UnifiedPreflight } from "../types";
import { challengeMotion, useChallengeMotion } from "./challenge-card-motion";
import {
  CaptainControlContext,
  CaptainPicker,
  useChooseCaptain,
} from "./captain-control";
import { CaptainCrown } from "./captain-crown";
import { KeyWordTitle } from "./key-word-title";
import {
  PreflightTeamPanel,
  resolvePreflightTeamPlayers,
} from "./preflight-team-panel";
import { personPhrase } from "../person-phrases";
import { TeamMascot } from "./stage/team-mascot";

const DARK_PILL =
  "inline-flex max-w-full items-center gap-2 rounded-full bg-[color-mix(in_srgb,var(--look-page)_72%,transparent)] px-4 text-[18px] font-bold leading-[36px] text-white";
const TEAM_FILL = [
  "bg-team-1-fill text-team-1-fill-foreground",
  "bg-team-2-fill text-team-2-fill-foreground",
] as const;

/**
 * The host's challenge lobby: the pre-challenge screen for the challenges
 * listed in `lobby-challenges.ts` on a screen 1024px wide or more. Every other
 * challenge, and every phone, keeps `ChallengePreflight`.
 *
 * The two teams stand at the sides with their players, whole and named; in the
 * middle the challenge's name, how it is played, the join QR and code, and the
 * way to start it through the same `onLaunch`. It has two states, read from the
 * server's `readyToLaunch`: a player is missing, or everyone is ready. Both
 * states' words are always laid out, one of them hidden, and the teams' room is
 * fixed however many join, so nothing moves or changes the stage's size (and
 * FitStage keeps its zoom).
 *
 * Sizes are the reference's at 1440×703; FitStage zooms the whole stage to the
 * screen.
 */
export function ChallengeLobby({
  preflight,
  worldImageUrl,
  launching,
  cancelling,
  onCancel,
  onLaunch,
  error,
}: {
  preflight: UnifiedPreflight;
  sessionId: string;
  selectingTeamName?: string;
  worldImageUrl?: string;
  launching: boolean;
  cancelling: boolean;
  onCancel: () => void;
  onLaunch: () => void;
  error?: string;
}) {
  const live = useContext(LiveSessionContext);
  const [openTeamId, setOpenTeamId] = useState<string | null>(null);
  const watchOnly = live?.watchOnly === true;
  const ready = preflight.readyToLaunch;

  const startingTeamId =
    preflight.selectingTeamId ?? live?.snapshot?.match?.unified.selectingTeamId;
  const starting = preflight.teams.findIndex(
    (team) => team.teamId === startingTeamId,
  );
  const openTeamIndex = openTeamId
    ? preflight.teams.findIndex((team) => team.teamId === openTeamId)
    : -1;
  const openTeam =
    openTeamIndex >= 0 ? preflight.teams[openTeamIndex] : undefined;

  const joinUrl =
    preflight.join && typeof window !== "undefined"
      ? new URL(preflight.join.joinPath, window.location.origin).href
      : preflight.join?.joinPath;

  const pending = preflight.teams
    .map((team, index) => ({ team, index }))
    .filter(({ team }) => !team.ready);
  const waitingText =
    pending.length === 1
      ? `بانتظار لاعب من ${pending[0]!.team.teamName}`
      : pending.length >= 2
        ? "بانتظار الفريقين"
        : "بانتظار اللاعبين";
  const waitingTeamIndex = pending.length === 1 ? pending[0]!.index : 0;
  const busy = launching || cancelling;

  return (
    <section
      dir="rtl"
      data-testid="challenge-lobby"
      data-state={ready ? "ready" : "wait"}
      // No background of its own: the charcoal and its glow are the whole
      // page's (`ChallengeLobbyBackdrop`, drawn by the Match shell).
      className="relative isolate flex w-full flex-1 flex-col font-play text-white [--look-on-soft:var(--look-lavender-soft)] [--look-on:white]"
    >
      <div className="relative mx-auto grid w-full max-w-[1312px] min-[900px]:min-w-[1100px] flex-1 grid-cols-[236px_minmax(0,1fr)_236px] gap-6 px-6 pb-5 pt-3">
        {[0, 1].map((side) => {
          const team = preflight.teams[side];
          return (
            <div
              key={side}
              // The page reads right to left: the first team, the middle, the
              // second team.
              className={cn(
                "row-start-1 flex min-w-0 flex-col justify-between gap-4",
                side === 0 ? "col-start-1" : "col-start-3",
              )}
            >
              {team ? (
                <LobbyTeam
                  team={team}
                  index={side}
                  onOpen={() => setOpenTeamId(team.teamId)}
                />
              ) : (
                <span />
              )}
              {side === 0 && !watchOnly && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={onCancel}
                  data-testid="preflight-back-to-board"
                  className="inline-flex h-[50px] items-center gap-2.5 self-start rounded-full bg-[var(--look-surface-3)] px-5 text-[18px] font-bold leading-none text-white transition-colors hover:bg-[var(--look-edge)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--look-gold)] disabled:opacity-60"
                >
                  <ArrowRight
                    className="size-[18px]"
                    strokeWidth={2}
                    aria-hidden
                  />
                  {cancelling ? "نرجع للوحة…" : "ارجع للوحة"}
                </button>
              )}
            </div>
          );
        })}

        <div className="col-start-2 row-start-1 flex min-w-0 flex-col items-center justify-between gap-3">
          <LobbyTitle
            preflight={preflight}
            starting={starting >= 0 ? starting : undefined}
            {...(worldImageUrl ? { worldImageUrl } : {})}
          />

          <HowToPlay challengeKey={preflight.challengeKey} />

          {/* The join ticket and the start button. The two start buttons share
              one cell of one fixed width, whatever the waiting line names; a
              long team name takes a second line, not more room. */}
          <section
            aria-labelledby="challenge-lobby-ticket-title"
            data-testid="challenge-lobby-ticket"
            className="relative flex w-full max-w-[700px] items-center gap-6 rounded-[28px] bg-[var(--look-surface)] p-4"
          >
            {error && (
              <p
                role="alert"
                className="absolute inset-x-0 bottom-full z-10 mx-auto mb-3 w-fit max-w-[640px] rounded-2xl bg-[var(--look-wrong)] px-5 py-2 text-center text-[18px] font-bold text-white"
              >
                {error}
              </p>
            )}
            <div className="grid size-[204px] flex-none place-items-center rounded-[20px] bg-white">
              {joinUrl ? (
                <ScannableQr
                  value={joinUrl}
                  size={184}
                  enlargedTitle="باركود الانضمام، اضغط عشان تكبّره"
                  dialogTitle="امسح وادخل"
                  className="rounded-none border-0 p-0"
                />
              ) : null}
            </div>
            <div className="flex min-w-0 flex-1 flex-col items-center gap-2 text-center">
              <h2
                id="challenge-lobby-ticket-title"
                className="m-0 grid min-[1200px]:whitespace-nowrap text-[25px] font-normal leading-[36px] [font-family:var(--look-title-font)]"
              >
                <Stacked
                  show={ready ? "b" : "a"}
                  a="ناقصنا لاعب، امسح وادخل"
                  b="الكل جاهز"
                />
              </h2>
              <strong
                dir="ltr"
                data-testid="challenge-lobby-join-code"
                // One face for letters and digits, as in the room.
                className="font-question min-h-[40px] text-[30px] leading-[40px] tracking-[5px] text-[color:var(--look-gold)]"
              >
                {preflight.join?.joinCode}
              </strong>
              <div className="mt-1 grid w-full grid-cols-[minmax(0,1fr)]">
                <button
                  type="button"
                  disabled
                  aria-hidden={ready || undefined}
                  data-testid="challenge-lobby-waiting"
                  className={cn(
                    "inline-flex h-[72px] w-full min-w-0 items-center justify-center gap-3 rounded-full bg-[var(--look-surface-3)] px-5 text-[19px] font-bold text-white [grid-area:1/1]",
                    ready && "invisible",
                  )}
                >
                  <span
                    aria-hidden
                    className={cn(
                      "size-3.5 flex-none rounded-full motion-safe:animate-lobby-pulse",
                      waitingTeamIndex % 2 === 0
                        ? "bg-team-1-base"
                        : "bg-team-2-base [--lobby-pulse:var(--team-b)]",
                    )}
                  />
                  <span className="line-clamp-2 min-w-0 leading-[26px] [overflow-wrap:anywhere]">
                    {waitingText}
                  </span>
                </button>
                {!watchOnly && (
                  <button
                    type="button"
                    aria-hidden={!ready || undefined}
                    aria-busy={launching}
                    tabIndex={ready ? undefined : -1}
                    disabled={!ready || busy}
                    onClick={onLaunch}
                    data-testid="preflight-start"
                    className={cn(
                      "inline-flex h-[72px] w-full items-center justify-center gap-3 whitespace-nowrap rounded-full bg-[var(--look-gold)] px-6 text-[31px] font-normal leading-none text-[color:var(--look-ink)] [font-family:var(--look-title-font)] [grid-area:1/1] max-[1199px]:px-3 max-[1199px]:text-[25px]",
                      "transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white",
                      !ready && "invisible",
                      busy && "opacity-80",
                    )}
                  >
                    <Play
                      className="size-6 fill-[var(--look-ink)]"
                      strokeWidth={2}
                      aria-hidden
                    />
                    {launching ? "نبدأ الحين…" : "ابدأ التحدي"}
                  </button>
                )}
              </div>
            </div>
          </section>
        </div>
      </div>

      {openTeam && (
        <PreflightTeamPanel
          team={openTeam}
          teamIndex={openTeamIndex}
          onClose={() => setOpenTeamId(null)}
        />
      )}
    </section>
  );
}

/** Two texts in one grid cell, one shown: the cell keeps the larger's size. */
function Stacked({ show, a, b }: { show: "a" | "b"; a: string; b: string }) {
  return (
    <>
      <span
        aria-hidden={show !== "a" || undefined}
        className={cn("[grid-area:1/1]", show !== "a" && "invisible")}
      >
        {a}
      </span>
      <span
        aria-hidden={show !== "b" || undefined}
        className={cn("[grid-area:1/1]", show !== "b" && "invisible")}
      >
        {b}
      </span>
    </>
  );
}

function LobbyTitle({
  preflight,
  starting,
  worldImageUrl,
}: {
  preflight: UnifiedPreflight;
  starting?: number;
  worldImageUrl?: string;
}) {
  const startingTeam =
    starting !== undefined ? preflight.teams[starting] : undefined;
  return (
    <div className="flex w-full flex-col items-center gap-2.5 text-center">
      <KeyWordTitle
        text={preflight.challengeName}
        className="text-[62px] leading-[76px]"
      />
      <div className="flex max-w-full flex-wrap justify-center gap-3">
        {preflight.worldName && (
          <span data-testid="challenge-lobby-world" className={DARK_PILL}>
            {worldImageUrl && (
              // The World's planet, small, beside its name.
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={getMediaUrl(worldImageUrl)}
                alt=""
                className="-ms-1.5 size-[30px] flex-none object-contain"
              />
            )}
            {preflight.worldName}
          </span>
        )}
        {startingTeam && (
          <span data-testid="challenge-lobby-starting" className={DARK_PILL}>
            <span
              aria-hidden
              className={cn(
                "size-3 flex-none rounded-full",
                starting! % 2 === 0 ? "bg-team-1-base" : "bg-team-2-base",
              )}
            />
            <span className="truncate">
              {personPhrase("opening", startingTeam.teamName)}
            </span>
          </span>
        )}
      </div>
    </div>
  );
}

/**
 * «كيف تنلعب»: the challenge's own three pictures and captions. Cards to read,
 * not buttons: a gold ring walks over them with the picture that is playing.
 */
function HowToPlay({ challengeKey }: { challengeKey: string }) {
  const scope = useRef<HTMLOListElement>(null);
  const copy = challengeCardCopy(challengeKey);
  const captions = CHALLENGE_CARD_CAPTIONS[challengeKey];
  const motion = captions ? challengeMotion(challengeKey) : undefined;
  // Plays the pictures' loop (and stands still under reduced motion).
  const active = useChallengeMotion(motion, scope);

  return (
    <section
      aria-labelledby="challenge-lobby-how"
      className="flex w-full min-w-0 flex-col items-center gap-3"
    >
      <div id="challenge-lobby-how" className="-mb-0.5">
        <KeyWordTitle
          as="h2"
          text="كيف تنلعب"
          className="text-[25px] leading-[32px]"
        />
      </div>
      {copy && (
        <p className="sr-only" data-testid="challenge-lobby-rules">
          {[copy.play, copy.answer, copy.win, copy.heads]
            .filter(Boolean)
            .join(". ")}
        </p>
      )}
      <ol
        ref={scope}
        aria-hidden
        className="m-0 grid w-full list-none grid-cols-3 gap-5 p-0"
      >
        {CHALLENGE_CARD_TILES.map(({ key, label }, index) => (
          <li
            key={key}
            data-testid="challenge-lobby-card"
            data-tile={key}
            className="flex min-w-0 flex-col items-center text-center"
          >
            <div
              className={cn(
                look.light,
                "grid w-full place-items-center overflow-hidden rounded-[22px] bg-[var(--look-cream)] p-2 outline outline-4 transition-[outline-color] duration-300 motion-reduce:transition-none",
                active === index
                  ? "outline-[color:var(--look-gold)]"
                  : "outline-transparent",
              )}
            >
              <div className="aspect-[200/120] w-full">
                {motion?.stages[key]}
              </div>
            </div>
            <p className="m-0 mt-2 text-[16px] font-bold leading-[24px] text-[color:var(--look-lavender)]">
              {label}
            </p>
            <p className="m-0 line-clamp-2 h-[60px] text-balance text-[22px] leading-[30px] [font-family:var(--look-title-font)]">
              {captions?.[key] ?? copy?.[key]}
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** How big each player is drawn: one fills the side, six still fit it. */
const PLAYER_SIZE = (count: number) =>
  count === 1
    ? "h-[250px]"
    : count === 2
      ? "h-[150px]"
      : count <= 4
        ? "h-[140px]"
        : count <= 6
          ? "h-[96px]"
          : "h-[78px]";

/**
 * One team at its side of the lobby: its name, who its captain is (and the way
 * to change them), its players whole and named (a «؟» while it is short of
 * players), and how many of its phones are connected. The players are a button,
 * so the host can open the team's details.
 */
function LobbyTeam({
  team,
  index,
  onOpen,
}: {
  team: PreflightTeam;
  index: number;
  onOpen: () => void;
}) {
  const snapshot = useContext(LiveSessionContext)?.snapshot;
  const slot = index % 2 === 0 ? "1" : "2";
  const players = resolvePreflightTeamPlayers(snapshot, team).slice(0, 6);
  const mayChoose = useContext(CaptainControlContext);
  const { pending, choose } = useChooseCaptain();
  const avatarOf = (id: string) =>
    snapshot?.participants.find((person) => person.id === id)?.avatarKey;
  return (
    <div className="flex min-w-0 flex-col items-center gap-3 pt-2">
      <span
        title={team.teamName}
        className={cn(
          "max-w-full truncate rounded-full px-6 leading-[48px] [font-family:var(--look-title-font)]",
          team.teamName.length > 14 ? "text-[21px]" : "text-[27px]",
          TEAM_FILL[index % 2],
        )}
      >
        {team.teamName}
      </span>
      {/* Its place is kept while the team is empty, so nothing moves. */}
      <div className="flex h-[42px] w-full justify-center">
        {players.length > 0 &&
          (mayChoose || players.some((player) => player.isCaptain)) && (
            <CaptainPicker
              teamId={team.teamId}
              teamName={team.teamName}
              players={players}
              captainId={players.find((player) => player.isCaptain)?.id}
              disabled={pending}
              {...(mayChoose
                ? {
                    onChoose: (id: string | null) =>
                      void choose(team.teamId, id),
                  }
                : {})}
              className="w-full justify-center"
              listClassName="end-auto start-0 w-full"
            />
          )}
      </div>
      <button
        type="button"
        aria-label={`تفاصيل ${team.teamName}`}
        data-testid={`challenge-lobby-team-${team.teamId}`}
        data-ready={team.ready ? "true" : "false"}
        onClick={onOpen}
        className="flex w-full min-w-0 flex-col items-center gap-3 rounded-[24px] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--look-gold)]"
      >
        {/* One height whatever the team's size, so a player who joins moves
          nothing on the page. */}
        <span className="flex h-[400px] w-full flex-col items-center justify-center gap-1">
          {players.length > 0 ? (
            <span
              className={cn(
                "grid w-full gap-x-2 gap-y-2.5",
                players.length > 1 && "grid-cols-2",
              )}
            >
              {players.map((player) => {
                const avatarKey = avatarOf(player.id);
                const size = PLAYER_SIZE(
                  // The «؟» of a short team needs a row of its own.
                  players.length > 4 && !team.ready ? 7 : players.length,
                );
                return (
                  <span
                    key={player.id}
                    data-testid="challenge-lobby-player"
                    className={cn(
                      "flex min-w-0 flex-col items-center",
                      // An odd last player stands in the middle.
                      "last:odd:col-span-full",
                      !player.connected && "opacity-40",
                    )}
                  >
                    <span className="relative block max-w-full flex-none">
                      {avatarKey ? (
                        <LookCharacter
                          characterKey={avatarKey}
                          pose={team.ready ? "cheer" : "stand"}
                          className={cn("block w-auto", size)}
                        />
                      ) : (
                        <TeamMascot
                          slot={slot}
                          className={cn("block w-auto", size)}
                        />
                      )}
                      {player.isCaptain && (
                        <CaptainCrown wearer={avatarKey ?? slot} />
                      )}
                    </span>
                    <span className="max-w-full truncate px-1 text-[18px] font-bold leading-[27px]">
                      <bdi>{player.displayName}</bdi>
                    </span>
                  </span>
                );
              })}
            </span>
          ) : (
            team.ready && (
              <TeamMascot slot={slot} className="block h-[250px] w-auto" />
            )
          )}
          {!team.ready && (
            <span
              aria-hidden
              className={cn(
                "grid flex-none place-items-center rounded-full leading-none text-white [font-family:var(--look-title-font)] motion-safe:animate-lobby-pulse",
                players.length > 0
                  ? "size-12 text-[30px]"
                  : "size-[150px] text-[92px]",
                slot === "1"
                  ? "bg-team-1-base"
                  : "bg-team-2-base [--lobby-pulse:var(--team-b)]",
              )}
            >
              ؟
            </span>
          )}
        </span>
        <span
          role="img"
          aria-label={`عدد المتصلين في ${team.teamName}: ${team.connectedCount}`}
          data-testid={`challenge-lobby-count-${team.teamId}`}
          className={cn(
            "min-w-[56px] rounded-full bg-[color-mix(in_srgb,var(--look-page)_72%,transparent)] px-4 text-center text-[26px] font-extrabold leading-[42px] [font-family:var(--look-number-font)]",
            team.ready ? "text-white" : "text-[color:var(--look-gold)]",
          )}
        >
          <span className="akwaan-numeral">{team.connectedCount}</span>
        </span>
      </button>
    </div>
  );
}
