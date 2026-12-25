"use client";

import { ArrowRight, QrCode, Users } from "lucide-react";
import { useContext, useEffect, useState } from "react";
import { ScannableQr } from "@/components/akwaan/scannable-qr";
import { getMediaUrl } from "@/lib/api/media-url";
import { LookButton } from "@/components/look/look-button";
import { LookStage } from "@/components/look/look-stage";
import look from "@/components/look/look.module.css";
import { teamIdentity, TEAM_SLOT_ORDER } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { worldColour } from "@/lib/world-colour";
import { LiveSessionContext } from "../../hooks/live-session-context";
import type { PreflightTeam, UnifiedPreflight } from "../types";
import {
  CaptainControlContext,
  CaptainPicker,
  useChooseCaptain,
} from "./captain-control";
import { ChallengeCard } from "./challenge-card";
import { KeyWordTitle } from "./key-word-title";
import {
  PreflightTeamPanel,
  resolvePreflightTeamPlayers,
} from "./preflight-team-panel";
import { personPhrase } from "../person-phrases";

export function ChallengePreflight({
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
  const snapshot = live?.snapshot;
  const match = snapshot?.match;
  const mayChooseCaptain = useContext(CaptainControlContext);
  const { pending: captainPending, choose: chooseCaptain } = useChooseCaptain();
  // The teams card shows the players; the join QR shows only when the host
  // asks for it, and folds back once everyone is ready.
  const [qrOpen, setQrOpen] = useState(false);
  useEffect(() => {
    if (preflight.readyToLaunch) setQrOpen(false);
  }, [preflight.readyToLaunch]);
  const qr = Boolean(preflight.join) && qrOpen;
  const [openTeamId, setOpenTeamId] = useState<string | null>(null);

  const starting = preflight.teams.findIndex(
    (t) =>
      t.teamId ===
      (preflight.selectingTeamId ?? match?.unified.selectingTeamId),
  );

  const openTeamIndex = openTeamId
    ? preflight.teams.findIndex((team) => team.teamId === openTeamId)
    : -1;
  const openTeam: PreflightTeam | undefined =
    openTeamIndex >= 0 ? preflight.teams[openTeamIndex] : undefined;

  const joinUrl =
    preflight.join && typeof window !== "undefined"
      ? new URL(preflight.join.joinPath, window.location.origin).href
      : preflight.join?.joinPath;

  const resolvePlayers = (team: PreflightTeam) =>
    resolvePreflightTeamPlayers(snapshot, team);

  const bannerUrl = worldImageUrl ? getMediaUrl(worldImageUrl) : undefined;
  // Named on the start button, so the host knows who the room is waiting for.
  const pending = preflight.teams
    .map((team) => ({ team, name: team.teamName }))
    .filter((entry) => !entry.team.ready);
  const waitingFor = preflight.readyToLaunch
    ? undefined
    : pending.length === 1
      ? pending[0]!.name
      : "اللاعبين";

  return (
    <LookStage
      glow={worldColour(preflight.worldName ?? "")}
      // On a laptop or a television the preflight is one fixed slide, about
      // 1080×560, that FitStage zooms whole — down on a short laptop window, up
      // on a television — so it keeps its shape on every screen. It is wide
      // and short on purpose: a screen is landscape, and a tall column on one
      // is drawn small with empty sides. A phone keeps its natural flow.
      className="mx-auto my-auto flex w-full max-w-[1120px] flex-col gap-4 rounded-[28px] p-4 font-play md:gap-4 md:p-5"
      data-testid="challenge-preflight"
    >
      {/* The band: the World's picture on one side, the challenge's name and
          who starts on the other. */}
      <header
        data-testid="preflight-band"
        className="relative min-h-[112px] flex-none overflow-hidden rounded-[22px] bg-[var(--look-surface)] text-white sm:h-[120px] md:h-[118px] md:min-h-0"
      >
        {bannerUrl && (
          // The World's planet, laid into the band's left end so
          // its surface reads as a backdrop, fading into the band before the
          // title. The picture is a transparent square with the planet filling
          // about four fifths of it, so cropping it to the band with `cover`
          // showed a blurry slice and the transparent margin at the edge.
          // Every size is a share of the band's width, so the planet keeps the
          // same place on a phone and on a television.
          <span
            aria-hidden
            data-testid="preflight-band-world"
            className="pointer-events-none absolute inset-y-0 left-0 w-[41%] overflow-hidden max-sm:w-[30%]"
            style={{
              WebkitMaskImage:
                "linear-gradient(to right, #000 0%, #000 42%, transparent 100%)",
              maskImage:
                "linear-gradient(to right, #000 0%, #000 42%, transparent 100%)",
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={bannerUrl}
              alt=""
              // Side ≈ 52% of the band (1.27 × the layer, which is 41%), so
              // the 768px picture is drawn near its own resolution on a laptop
              // and stays sharp; the layer's fade ends at the planet's edge,
              // and there is no blur. Pulled left by 16% of its own side so
              // the planet's surface, not the picture's transparent margin and
              // rim glow, starts at the band's edge; centred vertically on the
              // planet's middle band.
              //
              // On a phone the band is narrow and tall, so a side taken from
              // its width would show the whole planet as a small ball. There
              // the side comes from the band's height instead, and the layer
              // is kept to the band's far end, so the title and pills stay on
              // plain ground.
              className="absolute left-0 top-1/2 aspect-square w-[127%] max-w-none -translate-x-[16%] -translate-y-1/2 opacity-60 max-sm:h-[190%] max-sm:w-auto"
            />
          </span>
        )}
        {/* The title's top is a hamza («اقرأ»), which rises above the line box;
            the band leaves room for it and seats the title a little low. */}
        <div className="relative flex min-h-[112px] flex-col items-start justify-center gap-2.5 px-5 py-4 text-start sm:absolute sm:inset-0 sm:px-8 sm:pb-0 sm:pt-2 md:min-h-0 md:gap-2">
          <KeyWordTitle
            text={preflight.challengeName}
            className="text-display leading-tight"
          />
          <div className="flex flex-wrap gap-2">
            {preflight.worldName && (
              <span className="inline-flex min-h-[30px] items-center whitespace-nowrap rounded-full bg-[var(--look-surface-3)] px-3 text-small font-bold">
                {preflight.worldName}
              </span>
            )}
            {starting >= 0 && (
              <span className="inline-flex min-h-[30px] items-center gap-2 whitespace-nowrap rounded-full bg-[var(--look-surface-3)] px-3 text-small font-bold">
                <i
                  aria-hidden
                  className={cn(
                    "size-2.5 shrink-0 rounded-full",
                    teamIdentity(
                      TEAM_SLOT_ORDER[starting % TEAM_SLOT_ORDER.length],
                    ).dot,
                  )}
                />
                {personPhrase("opening", preflight.teams[starting]!.teamName)}
              </span>
            )}
          </div>
        </div>
      </header>

      {/* How to play beside the teams and the join QR; on a phone the teams
          come first, since the host holds the phone up for the others. */}
      <div className="grid grid-cols-1 gap-4 md:gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <ChallengeCard
          challengeKey={preflight.challengeKey}
          {...(preflight.description
            ? { description: preflight.description }
            : {})}
        />

        <section
          aria-labelledby="preflight-teams-title"
          data-testid="preflight-bottom-bar"
          className={cn(
            "flex flex-col gap-3 rounded-[22px] bg-[var(--look-surface)] px-4 py-4 max-lg:order-first",
          )}
        >
          {/* On a screen the QR opens over the team list, in the same space,
              so opening it never changes the slide's height: FitStage keeps
              its zoom and the card beside it keeps its shape. On a phone it
              takes the list's place in the flow. */}
          <div className="relative flex flex-1 flex-col gap-3 md:min-h-[184px]">
            <h2
              id="preflight-teams-title"
              className={cn(
                "m-0 text-h3 font-normal [font-family:var(--look-title-font)]",
                qr && "md:invisible",
              )}
            >
              الفرق
            </h2>
            {preflight.teams.map((team, i) => {
              const players = resolvePlayers(team);
              const slots = Math.max(
                team.maximum ?? team.minimum,
                players.length,
                1,
              );
              const readyCount = players.filter((player) => player.ready).length;
              const missing = Math.max(
                0,
                Math.max(team.minimum, players.length) - readyCount,
              );
              return (
                <div
                  key={team.teamId}
                  className={cn(
                    "flex min-w-0 flex-col gap-1.5",
                    qr && "max-md:hidden md:invisible",
                  )}
                >
                <button
                  type="button"
                  aria-label={`تفاصيل ${team.teamName}`}
                  aria-expanded={openTeamId === team.teamId}
                  data-testid={`preflight-team-status-${team.teamId}`}
                  onClick={() =>
                    setOpenTeamId((current) =>
                      current === team.teamId ? null : team.teamId,
                    )
                  }
                  className={cn(
                    look.light,
                    "flex min-h-[52px] min-w-0 items-center gap-2.5 rounded-2xl bg-[var(--look-cream)] px-3 py-2 text-[color:var(--look-ink)] transition-transform hover:-translate-y-0.5",
                    qr && "max-md:hidden md:invisible",
                  )}
                >
                  <i
                    aria-hidden
                    className={cn(
                      "size-3.5 shrink-0 rounded-full",
                      teamIdentity(TEAM_SLOT_ORDER[i % TEAM_SLOT_ORDER.length])
                        .dot,
                    )}
                  />
                  <span className="flex min-w-0 flex-1 flex-col items-start">
                    <span className="w-full truncate text-start text-body font-extrabold">
                      {team.teamName}
                    </span>
                  </span>
                  <span className="flex shrink-0 flex-col items-end gap-1">
                    {preflight.requiresPhones && (
                      <bdi
                        dir="ltr"
                        className="akwaan-numeral whitespace-nowrap text-small font-bold"
                      >
                        {team.connectedCount} / {slots}
                      </bdi>
                    )}
                    <span
                      className={cn(
                        "inline-flex min-h-[24px] items-center whitespace-nowrap rounded-full px-2.5 text-small font-bold",
                        team.ready ? "bg-brand-mint" : "bg-[var(--look-gold)]",
                      )}
                    >
                      {team.ready ? (
                        "جاهز"
                      ) : missing === 1 ? (
                        "باقي لاعب"
                      ) : missing === 2 ? (
                        "باقي لاعبين"
                      ) : missing > 2 ? (
                        // One span, so the spaces survive: as loose text in
                        // the flex chip they collapsed into «باقي3لاعبين».
                        <span>
                          باقي{" "}
                          <bdi dir="ltr" className="akwaan-numeral">
                            {missing}
                          </bdi>{" "}
                          لاعبين
                        </span>
                      ) : (
                        "ننتظر اللاعبين"
                      )}
                    </span>
                  </span>
                </button>
                {/* Who decides for the team, and the way to change them. */}
                {players.length > 0 && (
                  <CaptainPicker
                    teamId={team.teamId}
                    teamName={team.teamName}
                    players={players}
                    captainId={players.find((player) => player.isCaptain)?.id}
                    disabled={captainPending}
                    {...(mayChooseCaptain
                      ? {
                          onChoose: (id: string | null) =>
                            void chooseCaptain(team.teamId, id),
                        }
                      : {})}
                    buttonClassName="min-h-[36px] text-small"
                    // Inside the slide on a screen, scrolling if it must: a
                    // list past its edge would make FitStage shrink it all.
                    listClassName={cn(
                      "end-auto start-0 w-full md:max-h-[280px] md:overflow-y-auto",
                      i > 0 && "md:bottom-[calc(100%+8px)] md:top-auto",
                    )}
                  />
                )}
                </div>
              );
            })}

            {qr && preflight.join && joinUrl && (
              <div
                id="preflight-join-drawer"
                className="grid place-items-center bg-[var(--look-surface)] md:absolute md:inset-0"
              >
                <div
                  data-testid="preflight-join-qr"
                  data-join-code={preflight.join.joinCode}
                  className="rounded-2xl bg-white p-2"
                >
                  <ScannableQr value={joinUrl} size={160} />
                </div>
              </div>
            )}
          </div>

          {(preflight.requiresPhones || preflight.join) && (
            <>
              <button
                type="button"
                aria-label={qr ? "اللاعبين" : "انضمام"}
                aria-expanded={qr}
                aria-controls="preflight-join-drawer"
                disabled={!preflight.join}
                data-testid="preflight-join-toggle"
                onClick={() => setQrOpen(!qr)}
                className="mt-auto inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full bg-[var(--look-surface-3)] px-4 text-small font-extrabold text-white transition-colors hover:bg-[var(--look-edge)] disabled:opacity-50"
              >
                {/* The button names where it takes you: to the QR, or back to
                    the players. */}
                {qr ? (
                  <>
                    <Users className="size-5" aria-hidden />
                    اللاعبين
                  </>
                ) : (
                  <>
                    <QrCode className="size-5" aria-hidden />
                    انضمام
                    {preflight.join && (
                      <bdi
                        dir="ltr"
                        data-testid="preflight-join-code"
                        className="akwaan-numeral font-extrabold tracking-[0.12em]"
                      >
                        {preflight.join.joinCode}
                      </bdi>
                    )}
                  </>
                )}
              </button>
            </>
          )}
        </section>
      </div>

      {error && (
        <p
          role="alert"
          className="m-0 rounded-2xl bg-[var(--look-wrong)] px-4 py-3 text-center font-bold text-white"
        >
          {error}
        </p>
      )}

      {/* The last row: the button that starts the challenge in the middle,
          with what it is waiting for above it; back to the board quietly at
          the side. On a phone the start button stays pinned to the bottom. */}
      <div className="grid grid-cols-1 items-end gap-3 pt-1 max-sm:contents sm:grid-cols-[1fr_auto_1fr]">
        <div className="flex items-center gap-2 max-sm:order-last max-sm:justify-center">
          <button
            type="button"
            disabled={launching || cancelling}
            onClick={onCancel}
            data-testid="preflight-back-to-board"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[var(--look-surface-3)] px-4 text-small font-bold text-white transition-colors hover:bg-[var(--look-edge)] disabled:opacity-50"
          >
            <ArrowRight className="size-4" aria-hidden />
            {cancelling ? "نرجع للوحة…" : "ارجع للوحة"}
          </button>
        </div>
        <div className="flex flex-col items-center gap-1.5 max-sm:sticky max-sm:bottom-0 max-sm:z-10 max-sm:bg-[linear-gradient(transparent,var(--look-ground)_24%)] max-sm:pb-3 max-sm:pt-6">
          <span
            data-testid="preflight-start-status"
            className="text-small font-bold text-[color:var(--look-on-soft)]"
          >
            {launching
              ? "نجهّز التحدي…"
              : waitingFor
                ? `بانتظار ${waitingFor}`
                : "الكل جاهز، يلا!"}
          </span>
          <LookButton
            type="button"
            tone="gold"
            aria-busy={launching}
            data-testid="preflight-start"
            className="min-h-[64px] shrink-0 px-10 text-[27px] max-sm:w-full"
            disabled={!preflight.readyToLaunch || launching || cancelling}
            onClick={onLaunch}
          >
            {launching ? "نبدأ الحين…" : "ابدأ التحدي"}
          </LookButton>
        </div>
        <div aria-hidden className="max-sm:hidden" />
      </div>

      {openTeam && (
        <PreflightTeamPanel
          team={openTeam}
          teamIndex={openTeamIndex}
          onClose={() => setOpenTeamId(null)}
        />
      )}
    </LookStage>
  );
}
