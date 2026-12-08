"use client";

import {
  ArrowRight,
  Check,
  ChevronUp,
  Copy,
  Crown,
  QrCode,
  X,
} from "lucide-react";
import { useContext, useEffect, useState } from "react";
import { toast } from "sonner";
import { ScannableQr } from "@/components/akwaan/scannable-qr";
import { getMediaUrl } from "@/lib/api/media-url";
import { STATE_ACTION } from "@/components/akwaan/state-card";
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
  const [qr, setQr] = useState(false);
  const [copied, setCopied] = useState(false);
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
    if (!qr) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setQr(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [qr]);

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

  const copyJoinLink = async () => {
    if (!joinUrl) return;
    try {
      await navigator.clipboard?.writeText(joinUrl);
      setCopied(true);
      toast.success("تم نسخ الرابط");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* The room code stays visible if clipboard access is blocked. */
    }
  };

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
        className="relative min-h-[132px] flex-none overflow-hidden rounded-[22px] border-[3px] border-brand-navy bg-brand-navy text-white shadow-[6px_7px_0_hsl(var(--brand-gold))] sm:h-[150px] md:h-[116px] md:min-h-0"
      >
        {bannerUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={bannerUrl}
            alt=""
            className="absolute inset-y-0 right-0 h-full w-3/5 object-cover"
          />
        )}
        <span
          aria-hidden
          className="absolute inset-0 bg-[linear-gradient(90deg,hsl(var(--brand-navy))_0%,hsl(var(--brand-navy))_42%,hsl(var(--brand-navy)/0.55)_68%,hsl(var(--brand-navy)/0.1)_100%)]"
        />
        <div className="relative flex min-h-[132px] flex-col items-end justify-center gap-2.5 px-5 py-4 text-end sm:absolute sm:inset-0 sm:px-8 sm:py-0 md:min-h-0 md:gap-2">
          <h1 className="font-display text-display font-black leading-tight">
            {preflight.challengeName}
          </h1>
          <div className="flex flex-wrap justify-end gap-2">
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

      <ChallengeCard
        challengeKey={preflight.challengeKey}
        {...(preflight.description
          ? { description: preflight.description }
          : {})}
      />

      {/* The teams, side by side: who has joined and who is still missing. */}
      <div
        data-testid="preflight-bottom-bar"
        className="grid grid-cols-1 gap-3 sm:grid-cols-2"
      >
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
                STICKER.small,
                "flex min-h-[60px] min-w-0 items-center gap-3 rounded-[18px] bg-white px-4 text-brand-navy transition-transform hover:-translate-y-0.5",
              )}
            >
              <i
                aria-hidden
                className={cn(
                  "size-3.5 shrink-0 rounded-full border-2 border-brand-navy",
                  teamIdentity(TEAM_SLOT_ORDER[i % TEAM_SLOT_ORDER.length]).dot,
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
              <span aria-hidden className="inline-flex max-[420px]:hidden">
                {Array.from({ length: slots }).map((_, slot) => (
                  <span
                    key={slot}
                    className={cn(
                      "size-7 shrink-0 rounded-full border-2 border-brand-navy",
                      slot > 0 && "-ms-2",
                      slot < team.connectedCount
                        ? "bg-[#E3DAF6]"
                        : "border-dashed border-brand-dash bg-white",
                    )}
                  />
                ))}
              </span>
              <bdi
                dir="ltr"
                className="akwaan-numeral shrink-0 whitespace-nowrap text-small font-bold"
              >
                {team.connectedCount} / {slots}
              </bdi>
              <span
                className={cn(
                  "inline-flex min-h-[28px] shrink-0 items-center whitespace-nowrap rounded-full border-2 border-brand-navy px-2.5 text-small font-bold",
                  team.ready ? "bg-brand-mint" : "bg-brand-gold",
                )}
              >
                {team.ready ? (
                  "الكل جاهز"
                ) : missing === 1 ? (
                  "باقي لاعب واحد"
                ) : missing === 2 ? (
                  "باقي لاعبين"
                ) : missing > 2 ? (
                  <>
                    باقي{" "}
                    <bdi dir="ltr" className="akwaan-numeral">
                      {missing}
                    </bdi>{" "}
                    لاعبين
                  </>
                ) : (
                  "ننتظر اللاعبين"
                )}
              </span>
              <ChevronUp className="size-4 shrink-0 max-sm:hidden" aria-hidden />
            </button>
          );
        })}
      </div>

      {(preflight.requiresPhones || preflight.join) && (
        <div className="flex justify-center">
          <button
            type="button"
            aria-label="انضمام"
            className="inline-flex min-h-[44px] items-center gap-2.5 rounded-full border-2 border-brand-navy bg-brand-lavender px-4 text-small font-bold text-brand-navy transition-transform hover:-translate-y-0.5 disabled:opacity-50"
            disabled={!preflight.join}
            aria-expanded={qr}
            onClick={() => setQr(!qr)}
          >
            <QrCode className="size-5" aria-hidden />
            انضمام من الجوال
            {preflight.join && (
              <>
                <span aria-hidden>·</span>
                <bdi
                  dir="ltr"
                  className="akwaan-numeral font-mono font-extrabold tracking-[0.12em]"
                >
                  {preflight.join.joinCode}
                </bdi>
              </>
            )}
          </button>
        </div>
      )}

      {error && (
        <p
          role="alert"
          className="rounded-2xl border-2 border-brand-navy bg-brand-coral px-4 py-3 text-center font-bold text-brand-navy"
        >
          {error}
        </p>
      )}

      {/* The last row: the button that starts the challenge in the middle,
          with what it is waiting for above it; back to the board and the
          captain quietly at the side. */}
      <div className="grid grid-cols-1 items-end gap-3 pt-1 sm:grid-cols-[1fr_auto_1fr]">
        <div className="flex items-center gap-2 max-sm:order-2 max-sm:justify-center">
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
        <div className="flex flex-col items-center gap-1.5">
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

      {/* Joining opens over the screen, never inside it: the page beneath
          keeps its size instead of shrinking to make room. */}
      {qr && preflight.join && joinUrl && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-[hsl(var(--brand-navy)/0.45)] p-4"
          onClick={() => setQr(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="انضموا من الجوال"
            dir="rtl"
            data-testid="preflight-join-qr"
            data-join-code={preflight.join.joinCode}
            onClick={(event) => event.stopPropagation()}
            className="flex w-full max-w-[440px] flex-col items-center gap-3.5 rounded-[24px] border-[3px] border-brand-navy bg-brand-paper p-5 text-center text-brand-navy shadow-[6px_7px_0_hsl(var(--brand-gold))] sm:p-6"
          >
            <div className="flex w-full items-center justify-between">
              <h2 className="font-display text-h3 font-extrabold">
                انضموا من الجوال
              </h2>
              <button
                type="button"
                aria-label="إغلاق بطاقة الانضمام"
                onClick={() => setQr(false)}
                className="grid size-10 place-items-center rounded-full border-2 border-brand-navy bg-white"
              >
                <X className="size-4" aria-hidden />
              </button>
            </div>

            <ScannableQr value={joinUrl} size={240} />

            <div className="flex flex-col items-center gap-1">
              <span className="text-small font-bold text-brand-slate">
                أو اكتبوا كود الغرفة
              </span>
              <bdi
                dir="ltr"
                data-testid="preflight-join-code"
                className="akwaan-numeral rounded-xl border-2 border-brand-navy bg-brand-lavender px-5 py-1.5 font-mono text-h2 font-black tracking-[0.2em] text-brand-navy"
              >
                {preflight.join.joinCode}
              </bdi>
            </div>

            <button
              type="button"
              onClick={() => void copyJoinLink()}
              className={cn(
                STATE_ACTION.secondary,
                STICKER.small,
                "w-full gap-2",
              )}
            >
              {copied ? (
                <>
                  <Check className="size-4" aria-hidden />
                  تم نسخ الرابط
                </>
              ) : (
                <>
                  <Copy className="size-4" aria-hidden />
                  نسخ الرابط
                </>
              )}
            </button>
          </div>
        </div>
      )}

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
