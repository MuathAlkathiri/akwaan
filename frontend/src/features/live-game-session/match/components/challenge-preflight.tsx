"use client";

import { ArrowRight, Crown, QrCode, Users, X } from "lucide-react";
import { useContext, useEffect, useState } from "react";
import { toast } from "sonner";
import { ScannableQr } from "@/components/akwaan/scannable-qr";
import { getMediaUrl } from "@/lib/api/media-url";
import { STICKER } from "@/components/akwaan/sticker";
import { teamIdentity, TEAM_SLOT_ORDER } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { LiveSessionContext } from "../../hooks/live-session-context";
import type { PreflightTeam, UnifiedPreflight } from "../types";
import { CaptainControlContext } from "./captain-control";
import { setTeamCaptain } from "../../api/live-session-api";
import { ChallengeCard } from "./challenge-card";

interface TeamPanelPlayer {
  id: string;
  displayName: string;
  connected: boolean;
  ready: boolean;
  isCaptain: boolean;
}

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
  const canChangeCaptain = useContext(CaptainControlContext);
  const [captainPending, setCaptainPending] = useState(false);
  const match = snapshot?.match;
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

  useEffect(() => {
    if (!openTeamId) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenTeamId(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [openTeamId]);

  const joinUrl =
    preflight.join && typeof window !== "undefined"
      ? new URL(preflight.join.joinPath, window.location.origin).href
      : preflight.join?.joinPath;

  const chooseCaptain = async (teamId: string, participantId: string | null) => {
    if (!snapshot || captainPending) return;
    setCaptainPending(true);
    try {
      await setTeamCaptain(
        snapshot.sessionId,
        teamId,
        participantId,
        snapshot.revision,
      );
      live?.resync?.();
    } catch {
      toast.error("تعذر تغيير القائد. حدّث الصفحة وحاول مرة ثانية.");
    } finally {
      setCaptainPending(false);
    }
  };

  const resolvePlayers = (team: PreflightTeam): TeamPanelPlayer[] => {
    const captainId = snapshot?.teams.find(
      (entry) => entry.id === team.teamId,
    )?.captainParticipantId;
    const byId = new Map<string, TeamPanelPlayer>();

    for (const participant of snapshot?.participants ?? []) {
      if (
        participant.teamId !== team.teamId ||
        participant.role !== "team-player" ||
        participant.presence === "removed"
      ) {
        continue;
      }
      const connected =
        participant.connected && participant.presence === "connected";
      byId.set(participant.id, {
        id: participant.id,
        displayName: participant.displayName,
        connected,
        ready: connected && participant.ready,
        isCaptain: Boolean(captainId && captainId === participant.id),
      });
    }

    for (const participant of team.participants) {
      const existing = byId.get(participant.participantId);
      if (existing) {
        existing.connected = existing.connected && participant.connected;
        existing.ready = existing.ready && participant.connected;
        continue;
      }
      byId.set(participant.participantId, {
        id: participant.participantId,
        displayName: participant.displayName,
        connected: participant.connected,
        ready: participant.connected,
        isCaptain: Boolean(
          captainId && captainId === participant.participantId,
        ),
      });
    }

    return Array.from(byId.values());
  };

  const openPlayers = openTeam ? resolvePlayers(openTeam) : [];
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
    <section
      dir="rtl"
      // On a laptop or a television the preflight is one fixed slide, about
      // 1080×560, that FitStage zooms whole — down on a short laptop window, up
      // on a television — so it keeps its shape on every screen. It is wide
      // and short on purpose: a screen is landscape, and a tall column on one
      // is drawn small with empty sides. A phone keeps its natural flow.
      className="mx-auto my-auto flex w-full max-w-[1080px] flex-col gap-4 py-2 text-brand-navy md:gap-3 md:py-1"
      data-testid="challenge-preflight"
    >
      {/* The band: the World's picture on one side, the challenge's name and
          who starts on the other. */}
      <header
        data-testid="preflight-band"
        className="relative min-h-[112px] flex-none overflow-hidden rounded-[22px] border-[3px] border-brand-navy bg-brand-navy text-white shadow-[6px_7px_0_hsl(var(--brand-gold))] sm:h-[120px] md:h-[118px] md:min-h-0"
      >
        {bannerUrl && (
          // The World's planet, laid into the band's left end so
          // its surface reads as a backdrop, fading into the navy before the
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
              // plain navy.
              className="absolute left-0 top-1/2 aspect-square w-[127%] max-w-none -translate-x-[16%] -translate-y-1/2 opacity-60 max-sm:h-[190%] max-sm:w-auto"
            />
          </span>
        )}
        {/* The title's top is a hamza («اقرأ»), which rises above the line box;
            the band leaves room for it and seats the title a little low. */}
        <div className="relative flex min-h-[112px] flex-col items-start justify-center gap-2.5 px-5 py-4 text-start sm:absolute sm:inset-0 sm:px-8 sm:pb-0 sm:pt-2 md:min-h-0 md:gap-2">
          <h1 className="font-display text-display font-black leading-tight">
            {preflight.challengeName}
          </h1>
          <div className="flex flex-wrap gap-2">
            {preflight.worldName && (
              <span className="inline-flex min-h-[30px] items-center whitespace-nowrap rounded-full border border-white/30 bg-white/10 px-3 text-small font-bold">
                {preflight.worldName}
              </span>
            )}
            {starting >= 0 && (
              <span className="inline-flex min-h-[30px] items-center gap-2 whitespace-nowrap rounded-full bg-white px-3 text-small font-bold text-brand-navy">
                <i
                  aria-hidden
                  className={cn(
                    "size-2.5 shrink-0 rounded-full border-2 border-brand-navy",
                    teamIdentity(
                      TEAM_SLOT_ORDER[starting % TEAM_SLOT_ORDER.length],
                    ).dot,
                  )}
                />
                {preflight.teams[starting]!.teamName} يبدأ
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
            STICKER.base,
            "flex flex-col gap-3 rounded-[22px] bg-brand-paper px-4 py-4 text-brand-navy max-lg:order-first",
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
                "font-display text-body font-extrabold",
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
              const captain = players.find((player) => player.isCaptain);
              const missing = Math.max(
                0,
                Math.max(team.minimum, players.length) - readyCount,
              );
              return (
                <button
                  type="button"
                  key={team.teamId}
                  aria-label={`تفاصيل ${team.teamName}`}
                  aria-expanded={openTeamId === team.teamId}
                  data-testid={`preflight-team-status-${team.teamId}`}
                  onClick={() =>
                    setOpenTeamId((current) =>
                      current === team.teamId ? null : team.teamId,
                    )
                  }
                  className={cn(
                    "flex min-h-[58px] min-w-0 items-center gap-2.5 rounded-2xl border-[2.5px] border-brand-navy px-3 py-2 text-brand-navy transition-transform hover:-translate-y-0.5",
                    qr && "max-md:hidden md:invisible",
                    i % 2 === 0
                      ? "bg-[hsl(var(--team-1-base)/0.08)] shadow-[3px_4px_0_hsl(var(--team-1-base))]"
                      : "bg-[hsl(var(--team-2-base)/0.08)] shadow-[3px_4px_0_hsl(var(--team-2-base))]",
                  )}
                >
                  <i
                    aria-hidden
                    className={cn(
                      "size-3.5 shrink-0 rounded-full border-2 border-brand-navy",
                      teamIdentity(TEAM_SLOT_ORDER[i % TEAM_SLOT_ORDER.length])
                        .dot,
                    )}
                  />
                  <span className="flex min-w-0 flex-1 flex-col items-start">
                    <span className="w-full truncate text-start font-display text-body font-extrabold">
                      {team.teamName}
                    </span>
                    {/* Who decides for the team. Changed from the team's panel. */}
                    <span
                      data-testid={`preflight-team-captain-${team.teamId}`}
                      className="inline-flex max-w-full items-center gap-1 text-small font-bold text-brand-slate"
                    >
                      <Crown
                        className="size-3.5 shrink-0 fill-brand-gold text-brand-navy"
                        aria-hidden
                      />
                      <span className="truncate">
                        {captain ? <bdi>{captain.displayName}</bdi> : "بالتناوب"}
                      </span>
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
                        "inline-flex min-h-[24px] items-center whitespace-nowrap rounded-full border-2 border-brand-navy px-2 text-small font-bold",
                        team.ready ? "bg-brand-mint" : "bg-brand-gold",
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
              );
            })}

            {qr && preflight.join && joinUrl && (
              <div
                id="preflight-join-drawer"
                className="grid place-items-center bg-brand-paper md:absolute md:inset-0"
              >
                <div
                  data-testid="preflight-join-qr"
                  data-join-code={preflight.join.joinCode}
                  className="rounded-2xl border-[2.5px] border-brand-navy bg-white p-2"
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
                className="mt-auto inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full border-[2.5px] border-brand-navy bg-brand-lavender px-4 font-display text-small font-extrabold text-brand-navy shadow-[3px_4px_0_hsl(var(--brand-navy))] transition-transform hover:-translate-y-0.5 disabled:opacity-50"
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
                        className="akwaan-numeral font-mono font-extrabold tracking-[0.12em]"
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
          className="rounded-2xl border-2 border-brand-navy bg-brand-coral px-4 py-3 text-center font-bold text-brand-navy"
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
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full border-2 border-brand-navy bg-white px-4 text-small font-bold text-brand-navy disabled:opacity-50"
          >
            <ArrowRight className="size-4" aria-hidden />
            {cancelling ? "نرجع للوحة…" : "ارجع للوحة"}
          </button>
        </div>
        <div className="flex flex-col items-center gap-1.5 max-sm:sticky max-sm:bottom-0 max-sm:z-10 max-sm:bg-[linear-gradient(transparent,white_24%)] max-sm:pb-3 max-sm:pt-6">
          <span
            data-testid="preflight-start-status"
            className="text-small font-bold text-brand-slate"
          >
            {launching
              ? "نجهّز التحدي…"
              : waitingFor
                ? `بانتظار ${waitingFor}`
                : "الكل جاهز، يلا!"}
          </span>
          <button
            type="button"
            aria-busy={launching}
            data-testid="preflight-start"
            className={cn(
              "inline-flex min-h-[64px] shrink-0 items-center justify-center rounded-full border-[3px] px-10 max-sm:w-full",
              preflight.readyToLaunch && !launching && !cancelling
                ? "border-brand-navy bg-brand-gold text-brand-navy shadow-[5px_6px_0_hsl(var(--brand-navy))] transition-transform hover:-translate-y-0.5"
                : "border-brand-dash bg-brand-mist text-brand-plum",
            )}
            disabled={!preflight.readyToLaunch || launching || cancelling}
            onClick={onLaunch}
          >
            <span className="font-display text-h3 font-extrabold">
              {launching ? "نبدأ الحين…" : "ابدأ التحدي"}
            </span>
          </button>
        </div>
        <div aria-hidden className="max-sm:hidden" />
      </div>

      {openTeam && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[hsl(var(--brand-navy)/0.35)]"
          onClick={() => setOpenTeamId(null)}
        >
          <aside
            role="dialog"
            aria-modal="true"
            aria-label={`لاعبو ${openTeam.teamName}`}
            data-testid="preflight-team-panel"
            dir="rtl"
            className="flex h-full w-full max-w-sm flex-col gap-4 border-s-[3px] border-brand-navy bg-brand-paper p-5 text-brand-navy shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b-2 border-brand-navy/15 pb-3">
              <div className="flex items-center gap-2">
                <i
                  aria-hidden
                  className={`size-3.5 rounded-full border border-brand-navy ${teamIdentity(TEAM_SLOT_ORDER[openTeamIndex % TEAM_SLOT_ORDER.length]).dot}`}
                />
                <h2 className="font-display text-h3 font-extrabold">
                  {openTeam.teamName}
                </h2>
                <span className="rounded-full border-2 border-brand-navy bg-white px-2.5 py-0.5 text-small font-bold">
                  <bdi dir="ltr" className="akwaan-numeral">
                    {openTeam.connectedCount}/
                    {openTeam.maximum ?? openTeam.minimum}
                  </bdi>
                </span>
              </div>
              <button
                type="button"
                aria-label="إغلاق"
                onClick={() => setOpenTeamId(null)}
                className="grid size-9 place-items-center rounded-full border-2 border-brand-navy bg-white"
              >
                <X className="size-4" aria-hidden />
              </button>
            </div>

            {openPlayers.length === 0 ? (
              <p className="rounded-2xl border-2 border-dashed border-brand-dash bg-white p-4 text-center text-small font-bold text-brand-slate">
                ما انضم أحد لهالفريق للحين.
              </p>
            ) : (
              <ul className="flex flex-col gap-2.5 overflow-y-auto">
                {openPlayers.map((player) => (
                  <li
                    key={player.id}
                    data-testid={`preflight-player-${player.id}`}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-brand-navy bg-white px-3.5 py-3"
                  >
                    <div className="flex min-w-0 flex-wrap items-center gap-2">
                      <span className="truncate font-bold">
                        <bdi>{player.displayName}</bdi>
                      </span>
                      {player.isCaptain && (
                        <span className="inline-flex items-center gap-1 rounded-full border-2 border-brand-navy bg-brand-gold px-2.5 py-0.5 text-small font-extrabold text-brand-navy">
                          <Crown className="size-3.5" aria-hidden />
                          قائد الفريق
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      {canChangeCaptain && !player.isCaptain && (
                        <button
                          type="button"
                          disabled={captainPending}
                          data-testid={`preflight-make-captain-${player.id}`}
                          onClick={() =>
                            void chooseCaptain(openTeam.teamId, player.id)
                          }
                          className="inline-flex items-center gap-1 rounded-full border-2 border-brand-navy bg-white px-2.5 py-0.5 text-small font-bold text-brand-navy disabled:opacity-50"
                        >
                          <Crown className="size-3.5" aria-hidden />
                          خلّه القائد
                        </button>
                      )}
                      <span
                        className={cn(
                          "rounded-full border-2 border-brand-navy px-2.5 py-0.5 text-small font-extrabold text-brand-navy",
                          player.ready ? "bg-brand-mint" : "bg-brand-coral",
                        )}
                      >
                        {player.ready
                          ? "جاهز"
                          : !player.connected
                            ? "غير متصل"
                            : "مو جاهز"}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            {canChangeCaptain &&
              openPlayers.some((player) => player.isCaptain) && (
                <button
                  type="button"
                  disabled={captainPending}
                  data-testid="preflight-captain-rotate"
                  onClick={() => void chooseCaptain(openTeam.teamId, null)}
                  className="self-start text-small font-bold text-brand-slate underline underline-offset-4 disabled:opacity-50"
                >
                  بدون قائد، خلّها بالتناوب
                </button>
              )}

            <p className="mt-auto rounded-2xl border-2 border-brand-navy bg-brand-lavender p-3.5 text-small font-bold leading-prose text-brand-navy">
              التحدي يبدأ بالضغط على «ابدأ التحدي» من الشاشة الرئيسية، مو من
              الجوال.
            </p>
          </aside>
        </div>
      )}
    </section>
  );
}
