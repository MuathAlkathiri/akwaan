"use client";

import { ArrowRight, Play } from "lucide-react";
import { useContext, useRef, useState } from "react";
import { lalezar } from "@/app/fonts/lalezar";
import { ScannableQr } from "@/components/akwaan/scannable-qr";
import { getMediaUrl } from "@/lib/api/media-url";
import { cn } from "@/lib/utils";
import { LiveSessionContext } from "../../hooks/live-session-context";
import {
  CHALLENGE_CARD_CAPTIONS,
  CHALLENGE_CARD_TILES,
  challengeCardCopy,
  type ChallengeCardTileKey,
} from "../challenge-card.presentation";
import type { PreflightTeam, UnifiedPreflight } from "../types";
import { challengeMotion, useChallengeMotion } from "./challenge-card-motion";
import { LOBBY_TEAM_CHARACTERS } from "./lobby-team-characters";
import { PreflightTeamPanel } from "./preflight-team-panel";

/**
 * The host's challenge lobby: the pre-challenge screen in the navy, retro look,
 * for the challenges listed in `lobby-challenges.ts` on a screen 1024px wide or
 * more. Every other challenge, and every phone, keeps `ChallengePreflight`.
 *
 * It shows what the old screen shows — how the challenge is played, the join
 * QR and code, and how many phones each team has connected — and starts the
 * challenge through the same `onLaunch`. It has two states, read from the
 * server's `readyToLaunch`: a player is missing, or everyone is ready. Both
 * states' words are always laid out, one of them hidden, so switching never
 * moves anything or changes the stage's size (and FitStage keeps its zoom).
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
  const planetUrl = worldImageUrl ? getMediaUrl(worldImageUrl) : "";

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
      className={cn(
        lalezar.variable,
        // Not clipped: FitStage measures the lobby's overflow to pick its zoom,
        // so only the background layer below clips what it draws.
        "relative isolate flex w-full flex-1 flex-col rounded-[28px] bg-lobby-bg font-body text-lobby-bg",
      )}
    >
      <div
        aria-hidden
        className={cn(
          "pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-[28px]",
          // The rays: two navies turning around a point behind the ticket.
          "bg-[repeating-conic-gradient(from_3deg_at_59%_62%,hsl(var(--lobby-bg))_0deg_7.5deg,hsl(var(--lobby-ray))_7.5deg_15deg)]",
        )}
      >
        {planetUrl && (
          // The current World's planet behind the cards, under a light dot
          // screen. No rings: the planet alone.
          <div
            aria-hidden
            data-testid="challenge-lobby-planet"
            className="absolute left-1/2 top-[82px] -ml-[230px] size-[700px]"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={planetUrl}
              alt=""
              className="w-full opacity-85 contrast-[1.1] saturate-[1.15]"
            />
            <span className="absolute inset-[10%] rounded-full bg-[radial-gradient(hsl(var(--lobby-bg)/0.5)_1.5px,transparent_2px)] bg-[length:7px_7px]" />
          </div>
        )}
        <Sparkles />
      </div>

      <div className="relative mx-auto flex w-full max-w-[1280px] flex-1 flex-col justify-between gap-3 px-8 pb-[22px] pt-4">
        <LobbyTitle
          preflight={preflight}
          starting={starting >= 0 ? starting : undefined}
        />

        <div className="flex items-center justify-center gap-[52px]">
          <HowToPlay challengeKey={preflight.challengeKey} />

          <section
            aria-labelledby="challenge-lobby-ticket-title"
            data-testid="challenge-lobby-ticket"
            className={cn(
              "me-3.5 flex w-[330px] flex-none flex-col items-center rounded-[22px] border-8 border-lobby-gold bg-white px-[18px] pb-[11px]",
              "shadow-[7px_8px_0_hsl(var(--lobby-shadow-1)),14px_16px_0_hsl(var(--lobby-shadow-2))]",
              !ready && "motion-safe:animate-lobby-glow",
            )}
          >
            <h2
              id="challenge-lobby-ticket-title"
              className="-mx-[19px] -mt-px mb-3 grid self-stretch rounded-t-[14px] bg-lobby-gold px-3 pb-[7px] text-center font-lalezar text-[25px] leading-[38px]"
            >
              <Stacked
                show={ready ? "b" : "a"}
                a="ناقصنا لاعب، امسح وادخل"
                b="الكل جاهز"
              />
            </h2>

            <div className="grid size-[184px] place-items-center">
              {joinUrl ? (
                <ScannableQr
                  value={joinUrl}
                  size={184}
                  enlargedTitle="باركود الانضمام، اضغط عشان تكبّره"
                  className="rounded-none border-0 p-0"
                />
              ) : null}
            </div>
            <strong
              dir="ltr"
              data-testid="challenge-lobby-join-code"
              className="akwaan-numeral mt-1 min-h-[30px] text-[24px] font-bold leading-[30px] tracking-[5px]"
            >
              {preflight.join?.joinCode}
            </strong>

            <Perforation />

            <div className="grid w-full grid-cols-2 gap-1.5">
              {preflight.teams.slice(0, 2).map((team, index) => (
                <LobbyTeam
                  key={team.teamId}
                  team={team}
                  index={index}
                  onOpen={() => setOpenTeamId(team.teamId)}
                />
              ))}
            </div>
          </section>
        </div>

        {/* Back to the board at the side, the start button in the middle. The
            two start buttons share one cell of one fixed width, whatever the
            waiting line names; a long team name is cut, not widened. */}
        <div className="relative grid grid-cols-[1fr_auto_1fr] items-center gap-5">
          {error && (
            <p
              role="alert"
              className="absolute inset-x-0 bottom-full mx-auto mb-3 w-fit max-w-[640px] rounded-2xl border-2 border-lobby-bg bg-brand-coral px-4 py-2 text-center font-bold text-lobby-bg"
            >
              {error}
            </p>
          )}
          <div>
            <button
              type="button"
              disabled={busy}
              onClick={onCancel}
              data-testid="preflight-back-to-board"
              className="inline-flex h-[50px] items-center gap-2.5 rounded-[14px] border-[3px] border-white bg-lobby-bg px-5 font-lalezar text-[21px] leading-none text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-lobby-shadow-1 disabled:opacity-60"
            >
              <ArrowRight className="size-[18px]" strokeWidth={2} aria-hidden />
              {cancelling ? "نرجع للوحة…" : "ارجع للوحة"}
            </button>
          </div>

          <div className="grid">
            <button
              type="button"
              disabled
              aria-hidden={ready || undefined}
              data-testid="challenge-lobby-waiting"
              className={cn(
                "inline-flex h-[66px] w-[420px] min-w-0 items-center justify-center gap-3 rounded-[18px] border-[3px] border-dashed border-lobby-line bg-lobby-ray px-[30px] font-lalezar text-[25px] leading-none text-white [grid-area:1/1]",
                ready && "invisible",
              )}
            >
              <span
                aria-hidden
                className={cn(
                  "size-3.5 flex-none rounded-full border-2 border-white motion-safe:animate-lobby-pulse",
                  waitingTeamIndex % 2 === 0
                    ? "bg-team-a"
                    : "bg-team-b [--lobby-pulse:var(--team-b)]",
                )}
              />
              <span className="truncate">{waitingText}</span>
            </button>
            <button
              type="button"
              aria-hidden={!ready || undefined}
              aria-busy={launching}
              tabIndex={ready ? undefined : -1}
              disabled={!ready || busy}
              onClick={onLaunch}
              data-testid="preflight-start"
              className={cn(
                "inline-flex h-[66px] w-[420px] items-center justify-center gap-3 whitespace-nowrap rounded-[18px] border-[3px] border-lobby-bg bg-lobby-gold px-[30px] font-lalezar text-[29px] leading-none text-lobby-bg [grid-area:1/1]",
                "shadow-[4px_5px_0_hsl(var(--lobby-shadow-1)),8px_10px_0_hsl(var(--lobby-shadow-2))] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white",
                !ready && "invisible",
                busy && "opacity-80",
              )}
            >
              <Play
                className="size-5 fill-lobby-bg"
                strokeWidth={2}
                aria-hidden
              />
              {launching ? "نبدأ الحين…" : "ابدأ التحدي"}
            </button>
          </div>
          <div aria-hidden />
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
}: {
  preflight: UnifiedPreflight;
  starting?: number;
}) {
  const startingTeam =
    starting !== undefined ? preflight.teams[starting] : undefined;
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-1.5 text-white">
      <h1 className="font-lalezar text-[70px] font-normal leading-[80px] [text-shadow:3px_3px_0_hsl(var(--lobby-shadow-1)),6px_6px_0_hsl(var(--lobby-shadow-2))]">
        {preflight.challengeName}
      </h1>
      {preflight.worldName && (
        <span className="text-[18px] font-medium">{preflight.worldName}</span>
      )}
      {startingTeam && (
        <span
          data-testid="challenge-lobby-starting"
          className="flex items-center gap-2 rounded-[10px] border-2 border-white bg-lobby-bg px-4 py-[5px] text-[16px] font-bold"
        >
          <span
            aria-hidden
            className={cn(
              "size-3 rounded-full border-2 border-white",
              starting! % 2 === 0 ? "bg-team-a" : "bg-team-b",
            )}
          />
          {startingTeam.teamName} يبدأ
        </span>
      )}
    </div>
  );
}

const CARD_LOOK: Record<ChallengeCardTileKey, { card: string; label: string }> =
  {
    play: {
      card: "bg-lobby-card-1 translate-y-1 rotate-2",
      label: "text-white",
    },
    answer: {
      card: "bg-lobby-card-2 -translate-y-[3px] -rotate-1",
      label: "text-lobby-panel",
    },
    win: {
      card: "bg-lobby-card-3 translate-y-[5px] -rotate-[2.5deg]",
      label: "text-lobby-panel",
    },
  };

/**
 * «كيف تنلعب»: the challenge's own three pictures and captions, on three
 * purple cards shaded light to dark. Cards to read, not buttons: no shadow,
 * hover or focus.
 */
function HowToPlay({ challengeKey }: { challengeKey: string }) {
  const scope = useRef<HTMLOListElement>(null);
  const copy = challengeCardCopy(challengeKey);
  const captions = CHALLENGE_CARD_CAPTIONS[challengeKey];
  const motion = captions ? challengeMotion(challengeKey) : undefined;
  // Plays the pictures' loop (and stands still under reduced motion). The
  // lobby lifts no card, so which one is playing is not used.
  useChallengeMotion(motion, scope);

  return (
    <section
      aria-labelledby="challenge-lobby-how"
      className="flex min-w-0 flex-1 flex-col gap-4"
    >
      <h2
        id="challenge-lobby-how"
        className="self-start rounded-[10px] border-2 border-lobby-shadow-1 bg-lobby-bg px-[18px] pb-[5px] pt-[3px] font-lalezar text-[23px] leading-[30px] text-white"
      >
        كيف تنلعب
      </h2>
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
        className="m-0 grid list-none grid-cols-3 gap-4 px-1.5"
      >
        {CHALLENGE_CARD_TILES.map(({ key, label }) => (
          <li
            key={key}
            data-testid="challenge-lobby-card"
            data-tile={key}
            className={cn(
              "flex h-[336px] min-w-0 flex-col rounded-[20px] border-[3px] border-lobby-line p-2.5 text-center text-white",
              CARD_LOOK[key].card,
            )}
          >
            <div className="grid flex-1 place-items-center overflow-hidden rounded-xl border-2 border-lobby-bg bg-lobby-panel bg-[radial-gradient(hsl(var(--lobby-line))_1.5px,transparent_1.7px)] bg-[length:9px_9px]">
              <div className="aspect-[200/120] w-full">
                {motion?.stages[key]}
              </div>
            </div>
            <p
              className={cn(
                "mt-2 text-[15px] font-medium leading-[22px]",
                CARD_LOOK[key].label,
              )}
            >
              {label}
            </p>
            <p className="line-clamp-2 h-16 text-balance font-lalezar text-[24px] leading-8">
              {captions?.[key] ?? copy?.[key]}
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** The ticket's tear line: two notches and a dotted gold rule. */
function Perforation() {
  return (
    <div aria-hidden className="-mx-[18px] flex h-7 items-center self-stretch">
      <span className="-ms-2 h-7 w-5 rounded-e-[14px] bg-lobby-bg" />
      <span className="mx-2 flex-1 border-t-4 border-dotted border-lobby-gold" />
      <span className="-me-2 h-7 w-5 rounded-s-[14px] bg-lobby-bg" />
    </div>
  );
}

/**
 * One team on the ticket: its character (a «؟» while it is short of players),
 * its name, and how many of its phones are connected. A button, so the host
 * can open the team's players — the captain is changed there.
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
  const Character =
    LOBBY_TEAM_CHARACTERS[index % LOBBY_TEAM_CHARACTERS.length]!;
  const first = index % 2 === 0;
  return (
    <button
      type="button"
      aria-label={`تفاصيل ${team.teamName}`}
      data-testid={`challenge-lobby-team-${team.teamId}`}
      data-ready={team.ready ? "true" : "false"}
      onClick={onOpen}
      className="flex min-w-0 flex-col items-center gap-[3px] rounded-xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-lobby-shadow-1"
    >
      {team.ready ? (
        <span
          className={cn(
            "size-14 rounded-full border-[3px] border-lobby-bg p-1.5",
            first
              ? "bg-[hsl(var(--team-a)/0.16)]"
              : "bg-[hsl(var(--team-b)/0.16)]",
          )}
        >
          <Character className="size-full" />
        </span>
      ) : (
        <span
          aria-hidden
          className={cn(
            "grid size-14 place-items-center rounded-full border-[3px] border-lobby-bg font-lalezar text-[34px] leading-none text-white motion-safe:animate-lobby-pulse",
            first ? "bg-team-a" : "bg-team-b [--lobby-pulse:var(--team-b)]",
          )}
        >
          ؟
        </span>
      )}
      <span
        title={team.teamName}
        className="max-w-full truncate font-lalezar text-[21px] leading-6"
      >
        {team.teamName}
      </span>
      <span
        role="img"
        aria-label={`عدد المتصلين في ${team.teamName}: ${team.connectedCount}`}
        data-testid={`challenge-lobby-count-${team.teamId}`}
        className={cn(
          "relative h-[30px] min-w-[38px] rounded-md bg-lobby-bg px-[9px] text-center text-[20px] font-bold leading-[30px]",
          "before:absolute before:inset-x-0 before:top-[48%] before:h-[4%] before:bg-black/50 before:content-['']",
          team.ready ? "text-white" : "text-lobby-gold",
        )}
      >
        <span className="akwaan-numeral relative">{team.connectedCount}</span>
      </span>
    </button>
  );
}

/** A few stars on the navy. */
function Sparkles() {
  const stars = [
    { className: "left-[66px] top-11 size-[26px] fill-lobby-gold" },
    { className: "left-[560px] top-[60px] size-[15px] fill-white" },
    { className: "bottom-12 left-[46px] size-[17px] fill-white" },
    { className: "right-[54px] top-10 size-[22px] fill-lobby-gold" },
  ];
  return (
    <>
      {stars.map((star, index) => (
        <svg
          key={index}
          viewBox="0 0 24 24"
          aria-hidden
          className={cn("absolute", star.className)}
        >
          <path d="M12 0l3 9 9 3-9 3-3 9-3-9-9-3 9-3z" />
        </svg>
      ))}
    </>
  );
}
