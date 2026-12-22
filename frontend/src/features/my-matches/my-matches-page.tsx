"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { RequireAuth } from "@/components/auth/require-auth";
import { Skeleton } from "@/components/ui/skeleton";
import { PAGE_PILL, PageBanner } from "@/components/akwaan/page-banner";
import {
  MATCH_SETUP_ROUTE,
  MatchSetupFailure,
  matchBoardRoute,
  writeStoredDraft,
} from "@/features/match-setup";
import { usePlayableWorlds } from "@/features/worlds/hooks/use-player-catalog";
import type { PlayableWorld } from "@/features/worlds/types";
import { discTint } from "@/features/worlds/components/world-disc";
import { HolderAvatar } from "@/features/live-game-session/match/components/match-end-pieces";
import { TeamMascot } from "@/features/live-game-session/match/components/stage/team-mascot";
import { getMediaUrl } from "@/lib/api/media-url";
import { trackEvent } from "@/lib/analytics";
import { cn } from "@/lib/utils";
import { createReplayDraft } from "./replay";
import { replaySameQuestions } from "./replay-same-questions";
import { matchNumberOf, matchProblemMailto } from "./report";
import type { MyMatchSummary } from "./types";
import { useMyMatches } from "./use-my-matches";

export function MyMatchesPage() {
  return (
    <RequireAuth>
      <MyMatchesContent />
    </RequireAuth>
  );
}

function MyMatchesContent() {
  const [page, setPage] = useState(1);
  const query = useMyMatches(page);
  const worlds = usePlayableWorlds(true);
  const worldsById = useMemo(
    () => new Map((worlds.data ?? []).map((world) => [world.id, world])),
    [worlds.data],
  );

  const nothingYet =
    query.data !== undefined &&
    query.data.active.length === 0 &&
    query.data.completed.length === 0 &&
    page === 1;

  return (
    <div dir="rtl" className="flex flex-1 flex-col font-body text-[#1B173B]">
      <PageBanner
        title="مبارياتي"
        lead="كل مبارياتكم هنا، واللي ما كملت كمّلوها"
      />

      {query.isLoading ? (
        <Container>
          <MyMatchesSkeleton />
        </Container>
      ) : query.isError ? (
        <Container>
          <div className="mx-auto grid max-w-md justify-items-center gap-4 py-10 text-center">
            <p className="font-bold">تعذر تحميل مبارياتك.</p>
            <button
              type="button"
              onClick={() => void query.refetch()}
              className={cn(PAGE_PILL, "h-[52px] bg-white text-lg")}
            >
              حاول مرة ثانية
            </button>
          </div>
        </Container>
      ) : nothingYet ? (
        <div
          data-testid="my-matches-empty"
          className="box-border flex flex-1 flex-col items-center justify-center gap-2.5 px-6 pb-16 pt-10 text-center"
        >
          <span aria-hidden className="mb-3.5 flex gap-[22px]">
            <TeamMascot slot="1" className="block h-28 w-[104px]" />
            <TeamMascot slot="2" className="block h-28 w-[104px]" />
          </span>
          <h2 className="m-0 font-display text-[30px] font-extrabold leading-[1.6]">
            ما لعبتوا للحين
          </h2>
          <p className="mb-[18px] mt-0 text-lg text-[#4A5468]">
            اختاروا 3 عوالم، ونادوا الشلة
          </p>
          <Link
            href="/#worlds"
            className={cn(
              PAGE_PILL,
              "h-16 w-[280px] max-w-full bg-[#D9B168] text-[21px]",
            )}
          >
            ابدأ أول مباراة
          </Link>
        </div>
      ) : (
        <Container>
          {/* One grid, unfinished first: 3 to a row, then 2, then 1. */}
          <div
            data-testid="my-matches-grid"
            className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,300px),1fr))] gap-x-6 gap-y-[26px]"
          >
            {query.data?.active.map((match) => (
              <MatchCard
                key={match.matchId}
                match={match}
                worldsById={worldsById}
              />
            ))}
            {query.data?.completed.map((match) => (
              <MatchCard
                key={match.matchId}
                match={match}
                worldsById={worldsById}
                completed
              />
            ))}
          </div>

          {(page > 1 || query.data?.pagination.hasMore) && (
            <nav
              aria-label="صفحات المباريات السابقة"
              className="mt-[34px] flex flex-wrap items-center justify-center gap-4"
            >
              {page > 1 && (
                <button
                  type="button"
                  onClick={() => setPage((value) => value - 1)}
                  className={cn(PAGE_PILL, "h-[52px] min-w-[180px] bg-white text-lg")}
                >
                  الأحدث
                </button>
              )}
              {query.data?.pagination.hasMore && (
                <button
                  type="button"
                  onClick={() => setPage((value) => value + 1)}
                  className={cn(PAGE_PILL, "h-[52px] min-w-[180px] bg-white text-lg")}
                >
                  الأقدم
                </button>
              )}
            </nav>
          )}
        </Container>
      )}
    </div>
  );
}

function Container({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto box-border w-full max-w-[1240px] px-[18px] pb-10 pt-[26px] sm:px-6 sm:pb-14 sm:pt-[38px]">
      {children}
    </div>
  );
}

/** The initial-query placeholder, in the final card geometry. */
function MyMatchesSkeleton() {
  return (
    <div
      className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,300px),1fr))] gap-x-6 gap-y-[26px]"
      data-testid="my-matches-skeleton"
      aria-hidden
    >
      {[0, 1, 2].map((card) => (
        <Skeleton key={card} className="h-[420px] w-full rounded-[28px]" />
      ))}
    </div>
  );
}

/** «باقي تحديين»: what is left of an unfinished Match, as people say it. */
export function remainingChallengesLabel(left: number): string {
  if (left === 1) return "باقي تحدي واحد";
  if (left === 2) return "باقي تحديين";
  if (left >= 3 && left <= 10) return `باقي ${left} تحديات`;
  return `باقي ${left} تحدي`;
}

/** «قبل ساعة»: when an unfinished Match was last played. */
export function sinceLabel(iso: string, now = Date.now()): string {
  const minutes = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60_000));
  if (minutes < 2) return "قبل شوي";
  if (minutes < 60) {
    return minutes <= 10 ? `قبل ${minutes} دقايق` : `قبل ${minutes} دقيقة`;
  }
  const hours = Math.round(minutes / 60);
  if (hours < 24) {
    if (hours === 1) return "قبل ساعة";
    if (hours === 2) return "قبل ساعتين";
    return hours <= 10 ? `قبل ${hours} ساعات` : `قبل ${hours} ساعة`;
  }
  const days = Math.round(hours / 24);
  if (days === 1) return "أمس";
  if (days === 2) return "قبل يومين";
  if (days <= 10) return `قبل ${days} أيام`;
  return dayLabel(iso);
}

/** «الخميس 17 ديسمبر»: Gregorian, Western digits, no comma. */
export function dayLabel(iso: string): string {
  const parts = new Intl.DateTimeFormat("ar-SA-u-ca-gregory-nu-latn", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).formatToParts(new Date(iso));
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((entry) => entry.type === type)?.value ?? "";
  return [part("weekday"), part("day"), part("month")]
    .filter(Boolean)
    .join(" ");
}

function MatchCard({
  match,
  worldsById,
  completed = false,
}: {
  match: MyMatchSummary;
  worldsById: Map<string, PlayableWorld>;
  completed?: boolean;
}) {
  const router = useRouter();
  const replay = () => {
    try {
      writeStoredDraft(createReplayDraft(match));
      router.push(MATCH_SETUP_ROUTE);
    } catch {
      toast.error("تعذر تجهيز هذه المباراة للعب مرة ثانية.");
    }
  };
  // «العبوها من جديد»: the same questions again, as a new Match (owner,
  // 2026-12-21). One press at a time, so a double tap opens one room.
  const [replaying, setReplaying] = useState(false);
  const replaySame = async () => {
    if (replaying) return;
    setReplaying(true);
    try {
      const created = await replaySameQuestions(match);
      trackEvent("match_created", { kind: "replay" });
      router.push(matchBoardRoute(created.sessionId));
    } catch (cause) {
      toast.error(
        cause instanceof MatchSetupFailure
          ? cause.detail.message
          : "تعذر تجهيز نفس الأسئلة. جرّب مرة ثانية.",
      );
      setReplaying(false);
    }
  };
  const winner = match.result?.winnerTeamId
    ? match.teams.find((team) => team.id === match.result?.winnerTeamId)
    : undefined;
  const tie = Boolean(match.result?.tie);
  const total = match.progress.totalChallenges;
  const done = match.progress.completedChallenges;
  const [first, second] = match.teams;
  const mvp = completed ? match.mvp : undefined;
  const mvpSlot =
    mvp && match.teams.findIndex((team) => team.id === mvp.holder.teamId) === 1
      ? "2"
      : "1";

  return (
    <article
      data-testid={completed ? "my-match-completed" : "my-match-active"}
      className={cn(
        "box-border flex min-w-0 flex-col gap-4 rounded-[28px] border-[3px] border-[#1B173B] px-5 pb-[22px] pt-[18px] shadow-[5px_6px_0_#1B173B]",
        completed ? "bg-white" : "bg-[#EAE4FA]",
      )}
    >
      <div className="flex min-w-0 items-center justify-between gap-3">
        <span className="shrink-0 whitespace-nowrap text-[15px] text-[#4A5468]">
          {completed
            ? dayLabel(match.completedAt ?? match.createdAt)
            : sinceLabel(match.updatedAt ?? match.createdAt)}
        </span>
        {completed ? (
          <span className="min-w-0 truncate text-[15px] font-bold">
            {tie ? "تعادل" : winner ? `فاز ${winner.name}` : "خلصت"}
          </span>
        ) : total > done ? (
          <span className="shrink-0 whitespace-nowrap rounded-full border-[2.5px] border-[#1B173B] bg-[#D9B168] px-3.5 text-sm font-bold leading-7">
            {remainingChallengesLabel(total - done)}
          </span>
        ) : null}
      </div>

      <div className="flex items-end gap-2">
        {first && (
          <TeamSide
            name={first.name}
            slot="1"
            crowned={completed && !tie && winner?.id === first.id}
          />
        )}
        <strong
          dir="ltr"
          className={cn(
            "flex-none self-center whitespace-nowrap rounded-2xl border-[2.5px] border-[#1B173B] px-[18px] py-1 text-[33px] leading-[46px]",
            completed ? "bg-[#D9B168]" : "bg-white",
          )}
        >
          <span className="akwaan-numeral">{second?.displayScore ?? 0}</span>
          {" : "}
          <span className="akwaan-numeral">{first?.displayScore ?? 0}</span>
        </strong>
        {second && (
          <TeamSide
            name={second.name}
            slot="2"
            crowned={completed && !tie && winner?.id === second.id}
          />
        )}
      </div>

      {!completed && total > 0 && total <= 24 && (
        <span
          role="img"
          aria-label={`${done} من ${total} تحدي`}
          className="flex gap-[5px]"
        >
          {Array.from({ length: total }, (_, index) => (
            <i
              key={index}
              className={cn(
                "h-[11px] min-w-0 flex-1 rounded-[9px] border-2 border-[#1B173B]",
                index < done ? "bg-[#D9B168]" : "bg-white",
              )}
            />
          ))}
        </span>
      )}

      <ul className="m-0 flex list-none gap-2 border-t-2 border-dashed border-[#CFC5EC] p-0 pt-3">
        {match.occurrences.map((occurrence) => (
          <WorldChip
            key={occurrence.occurrenceIndex}
            worldId={occurrence.worldId}
            world={worldsById.get(occurrence.worldId)}
          />
        ))}
      </ul>

      {mvp && (
        <span
          data-testid="my-match-mvp"
          className="flex min-w-0 items-center justify-center gap-2.5 rounded-[14px] border-2 border-[#CFC5EC] px-3 py-1.5 text-base font-bold"
        >
          {/* A player with no character drawn yet wears their team's. */}
          <HolderAvatar
            holder={
              mvp.holder.kind === "player" && !mvp.holder.avatarKey
                ? { kind: "team", teamId: mvp.holder.teamId, name: mvp.holder.name }
                : mvp.holder
            }
            slot={mvpSlot}
            size={38}
          />
          <span className="min-w-0 truncate" title={mvp.holder.name}>
            {mvp.holder.name}
          </span>
          <span dir="ltr" className="text-[#57429F]">
            MVP
          </span>
        </span>
      )}

      <div className="mt-auto">
        {completed ? (
          <div className="flex flex-col items-center gap-1">
            <div className="flex w-full gap-2.5">
              <button
                type="button"
                onClick={replay}
                className={cn(
                  PAGE_PILL,
                  "h-[52px] min-w-0 flex-1 bg-white px-3 text-lg",
                )}
              >
                نبغى ثأر!
              </button>
              <button
                type="button"
                onClick={replaySame}
                disabled={replaying}
                className={cn(
                  PAGE_PILL,
                  "h-[52px] min-w-0 flex-1 bg-white px-3 text-lg disabled:opacity-60",
                )}
              >
                {replaying ? "نجهّزها…" : "العبوها من جديد"}
              </button>
            </div>
            <a
              href={matchProblemMailto(matchNumberOf(match))}
              className="inline-flex h-9 items-center px-3 text-[15px] text-[#4A5468] underline underline-offset-4"
            >
              صار خلل؟
            </a>
          </div>
        ) : match.resumable ? (
          <Link
            href={`/matches/${match.liveSessionId}`}
            className={cn(PAGE_PILL, "h-14 w-full bg-[#D9B168] text-[19px]")}
          >
            كمّلوا المباراة
          </Link>
        ) : (
          <p className="m-0 rounded-full border-[2.5px] border-dashed border-[#9C92C4] bg-white py-3 text-center text-[15px] font-bold text-[#4A5468]">
            {match.resumeState === "session_expired"
              ? "انتهت صلاحية الجلسة"
              : "غير متاحة للمتابعة"}
          </p>
        )}
      </div>
    </article>
  );
}

function TeamSide({
  name,
  slot,
  crowned,
}: {
  name: string;
  slot: "1" | "2";
  crowned: boolean;
}) {
  return (
    <div className="flex min-w-0 flex-1 flex-col items-center">
      <span className="flex h-8 items-end">
        {crowned && (
          <svg
            width="44"
            height="32"
            viewBox="0 0 92 66"
            aria-label="الفائز"
            role="img"
            className="block"
          >
            <path
              d="M8 58L4 16l22 17L46 5l20 28 22-17-4 42z"
              fill="#D9B168"
              stroke="#1B173B"
              strokeWidth="5"
              strokeLinejoin="round"
            />
            <circle
              cx="46"
              cy="44"
              r="5"
              fill="#E00B6E"
              stroke="#1B173B"
              strokeWidth="3"
            />
          </svg>
        )}
      </span>
      <TeamMascot slot={slot} className="block h-[63px] w-[58px]" />
      <span
        title={name}
        className="mt-1 block max-w-full truncate text-[15px] font-bold leading-6"
      >
        {name}
      </span>
    </div>
  );
}

function WorldChip({
  worldId,
  world,
}: {
  worldId: string;
  world?: PlayableWorld;
}) {
  const art = world
    ? getMediaUrl(world.icon?.url) || getMediaUrl(world.banner?.url) || ""
    : "";
  return (
    <li className="min-w-0 flex-1 text-center text-sm font-bold leading-[22px]">
      {art ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={art}
          alt=""
          className="mx-auto mb-0.5 block size-[66px] object-contain"
        />
      ) : (
        <span
          aria-hidden
          className="mx-auto mb-0.5 flex size-[66px] items-center justify-center"
        >
          <span
            className="block size-[52px] rounded-full"
            style={{ background: discTint(worldId) }}
          />
        </span>
      )}
      <span className="block truncate">{world?.name ?? "عالم"}</span>
    </li>
  );
}
