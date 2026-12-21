"use client";

import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { BidiText } from "@/components/akwaan/bidi-text";
import { StandaloneHomeLink } from "@/components/install/standalone-home";
import { shareImageOrDownload } from "@/lib/share";
import { teamIdentityOf, type TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { useLiveSession } from "../../hooks/live-session-context";
import {
  challengesWon,
  hasTitles,
  matchWinnerHeadline,
  outcomeFor,
  ownTitleOf,
  resultTimeline,
  worldTallies,
  type EndOutcome,
  type OwnTitle,
} from "../match-end";
import { renderMatchResultCardPng } from "../result-card-image";
import type { MatchTitleHolder } from "../types";
import {
  WorldPlanet,
  CrownedMascot,
  EndDot,
  HolderAvatar,
  TitleBadge,
  endStyles,
  useStageElapsed,
  useWorldLooks,
} from "./match-end-pieces";

/**
 * The end of the Match on a player's phone (batch 7, «EndPhoneWin»,
 * «EndPhoneLose», «EndPhoneTie», «EndPhoneTitle», «EndPhoneMvp»).
 *
 * The result from this phone's side, then — when the room's screen moves on
 * to the titles — the title this player (or their team) holds. One button on
 * every screen shares the result as a picture.
 */
export function MatchEndPhone({
  participantId,
  teamId,
}: {
  participantId?: string;
  teamId: string;
}) {
  const { snapshot } = useLiveSession();
  const elapsed = useStageElapsed() ?? Number.POSITIVE_INFINITY;
  const looks = useWorldLooks(false);
  const match = snapshot?.match;
  if (!snapshot || !match?.result) return null;

  const totals = match.standings ?? match.scoring.matchTotals;
  const own = totals.find((entry) => entry.teamId === teamId);
  const other = totals.find((entry) => entry.teamId !== teamId);
  if (!own || !other) return null;
  const slotOf = (id: string) => teamIdentityOf(id, snapshot.teams).slot;
  const nameOf = (id: string) =>
    snapshot.teams.find((team) => team.id === id)?.name ?? "الفريق";
  const outcome = outcomeFor(match, teamId);
  const ownSlot = slotOf(teamId);
  const titles = match.titles ?? null;
  const title = ownTitleOf(titles, participantId, teamId);
  // The phone follows the screen's own beat: the titles come with it.
  const showTitle =
    title !== undefined &&
    hasTitles(titles) &&
    elapsed >= resultTimeline(match.unified.occurrences.length).titlesAt;

  // The two teams, the first on the right.
  const teams = [own, other]
    .map((entry) => ({
      teamId: entry.teamId,
      name: nameOf(entry.teamId),
      total: entry.displayTotal,
      slot: slotOf(entry.teamId),
    }))
    .sort((a, b) => a.slot.localeCompare(b.slot));
  const winnerId =
    match.result.tie || !match.result.winnerTeamId
      ? undefined
      : match.result.winnerTeamId;
  const tallies = worldTallies(
    match,
    teams.map((team) => team.teamId),
  ).map((tally) => ({
    ...tally,
    look: looks(tally.worldId),
    bySlot: Object.fromEntries(
      teams.map((team) => [team.slot, tally.wins[team.teamId] ?? 0]),
    ) as Record<TeamSlot, number>,
  }));

  const share = async () => {
    const winner = teams.find((team) => team.teamId === winnerId);
    const blob = await renderMatchResultCardPng({
      tie: !winner,
      headline: winner ? matchWinnerHeadline(winner.name) : "تعادل!",
      teams: teams.map((team) => ({
        name: team.name,
        score: team.total,
        slot: team.slot,
        isWinner: team.teamId === winnerId,
      })),
      worlds: tallies.map((tally) => ({
        name: tally.worldName,
        color: tally.look.color,
        ...(tally.look.planet ? { planetUrl: tally.look.planet } : {}),
        wins: tally.bySlot,
      })),
      ...(showTitle && title ? { title: cardTitle(title, slotOf) } : {}),
      siteLabel: "playakwaan.com",
    });
    if (!blob) {
      toast.error("ما قدرنا نجهّز صورة النتيجة على هذا المتصفح.");
      return;
    }
    const result = await shareImageOrDownload({
      blob,
      filename: "akwaan-result.png",
      title: "نتيجتنا في أكوان",
      text: winner
        ? `${matchWinnerHeadline(winner.name)} تقدرون علينا؟ playakwaan.com`
        : "تعادل! تقدرون علينا؟ playakwaan.com",
    });
    if (result === "downloaded") toast.success("حفظنا لك صورة النتيجة");
    else if (result === "failed") toast.error("ما قدرنا نشارك الصورة الحين.");
  };

  if (showTitle && title) {
    return (
      <PhoneTitle
        title={title}
        slot={slotOf(holderOf(title).teamId)}
        onShare={share}
      />
    );
  }

  const ownTotal = Number(own.signedTotal ?? own.displayTotal);
  const otherTotal = Number(other.signedTotal ?? other.displayTotal);
  const copy =
    outcome === "win"
      ? {
          title: "كفو! المباراة لكم",
          line: `أخذتوا ${challengesWon(match, teamId)} تحديات من ${match.unified.board.totalPositionCount}`,
        }
      : outcome === "lose"
        ? {
            title:
              otherTotal - ownTotal === 1
                ? "راحت عليكم بنقطة!"
                : "راحت عليكم هالمرة",
            line: "ردوها لهم المباراة الجاية",
          }
        : { title: "تعادل!", line: "الحسم المباراة الجاية" };
  const dark = outcome === "win";

  return (
    <PhoneEndFrame
      testId="participant-waiting"
      outcome={outcome}
      tone={dark ? "rays" : "lavender"}
      onShare={share}
    >
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center">
        <CrownedMascot
          slot={ownSlot}
          crowned={outcome === "win"}
          className={cn(
            "h-[clamp(67px,calc(142px-(724px-100cqh)*0.5),142px)] w-[clamp(62px,calc(132px-(724px-100cqh)*0.46),132px)]",
            outcome === "win" && "mt-[min(3.848cqh,30px)]",
          )}
        />
        <h1 className="akwaan-logo-title m-0 mt-[min(1.028cqh,8px)] text-[40px] leading-[56px]">
          {copy.title}
        </h1>
        <p
          className={cn(
            "m-0 text-[19px] leading-[29px]",
            dark ? "text-[#D9D3F2]" : "text-[#4A5468]",
          )}
        >
          {copy.line}
        </p>
      </div>
      <div className="flex gap-3" data-testid="match-end-totals">
        {teams.map((team) => (
          <div
            key={team.teamId}
            className={cn(
              "box-border min-w-0 flex-1 rounded-[22px] border-[3px] border-[hsl(var(--brand-navy))] px-1.5 pb-[min(1.54cqh,12px)] pt-[min(1.028cqh,8px)] text-center text-[hsl(var(--brand-navy))]",
              !winnerId || team.teamId === winnerId
                ? "bg-[hsl(var(--brand-gold))]"
                : "bg-white",
            )}
          >
            <strong className="akwaan-numeral block text-[64px] leading-[clamp(60px,10cqh,78px)]">
              {team.total}
            </strong>
            <span className="flex min-w-0 items-center justify-center gap-2 text-[18px] font-bold leading-[27px]">
              <EndDot slot={team.slot} />
              <bdi className="min-w-0 truncate">{team.name}</bdi>
            </span>
          </div>
        ))}
      </div>
      <ul aria-label="العوالم" className="m-0 flex list-none gap-2.5 p-0">
        {tallies.map((tally) => (
          <li
            key={tally.occurrenceIndex}
            className="box-border min-w-0 flex-1 rounded-[18px] border-[2.5px] border-[hsl(var(--brand-navy))] px-1 pb-[min(1.284cqh,10px)] pt-[min(1.028cqh,8px)] text-center text-[hsl(var(--brand-navy))]"
            style={{ background: tally.look.color }}
          >
            <WorldPlanet url={tally.look.planet} className="mx-auto block size-[min(5.899cqh,46px)] object-contain" />
            <span className="block truncate text-[17px] font-medium leading-[25px]">
              {tally.worldName}
            </span>
            <strong
              dir="ltr"
              className="inline-flex items-center gap-[7px] text-[20px] leading-7"
            >
              <EndDot slot="2" size={13} />
              {tally.bySlot["2"]} : {tally.bySlot["1"]}
              <EndDot slot="1" size={13} />
            </strong>
          </li>
        ))}
      </ul>
    </PhoneEndFrame>
  );
}

function holderOf(title: OwnTitle): MatchTitleHolder {
  return title.kind === "mvp" ? title.holder : title.title.holder;
}

function cardTitle(title: OwnTitle, slotOf: (teamId: string) => TeamSlot) {
  const holder = holderOf(title);
  return {
    mvp: title.kind === "mvp",
    ...(title.kind === "title"
      ? { titleKey: title.title.key, modeKey: title.title.modeKey }
      : {}),
    titleAr: title.kind === "mvp" ? "MVP" : title.title.titleAr,
    statAr: title.kind === "mvp" ? title.statAr : title.title.statAr,
    holderName: holder.name,
    holderSlot: slotOf(holder.teamId),
    holderAvatarKey: holder.kind === "player" ? holder.avatarKey : null,
    holderIsTeam: holder.kind === "team",
  };
}

/** The phone's end screen: its body, then «شاركوا النتيجة» and the note. */
function PhoneEndFrame({
  testId,
  outcome,
  tone,
  title,
  onShare,
  children,
}: {
  testId: string;
  outcome?: EndOutcome;
  tone: "rays" | "rays-title" | "lavender";
  title?: string;
  onShare: () => Promise<void>;
  children: ReactNode;
}) {
  const [sharing, setSharing] = useState(false);
  const dark = tone !== "lavender";
  return (
    <section
      dir="rtl"
      data-testid={testId}
      data-match-complete="true"
      {...(outcome ? { "data-match-outcome": outcome } : {})}
      {...(title ? { "data-title": title } : {})}
      className={cn(
        "box-border flex min-h-0 flex-1 flex-col gap-[min(2.053cqh,16px)] px-[18px] pb-[min(3.079cqh,24px)] pt-[min(1.797cqh,14px)] text-center font-play [container-type:size]",
        tone === "rays"
          ? cn(endStyles.raysPhone, "text-white")
          : tone === "rays-title"
            ? cn(endStyles.raysPhoneTitle, "text-white")
            : "bg-[#F5F2FD] text-[hsl(var(--brand-navy))]",
      )}
    >
      {children}
      <button
        type="button"
        data-testid="match-share"
        disabled={sharing}
        onClick={() => {
          setSharing(true);
          void onShare().finally(() => setSharing(false));
        }}
        className="box-border flex h-[clamp(48px,8.976cqh,70px)] w-full flex-none items-center justify-center gap-2.5 rounded-[22px] border-[3px] border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-gold))] font-play text-[25px] font-bold text-[hsl(var(--brand-navy))] shadow-[0_0_0_4px_rgba(255,255,255,.16)] disabled:opacity-70"
      >
        <svg
          width="26"
          height="26"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <path d="M12 15V3M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" />
        </svg>
        شاركوا النتيجة
      </button>
      {/* Staying on this page is what lets the phone follow the host into
          the next game. */}
      <p
        data-testid="match-end-stay-for-next"
        className={cn(
          "m-0 flex-none text-[17px] leading-[25px]",
          dark ? "text-[#D9D3F2]" : "text-[#4A5468]",
        )}
      >
        خلوا الصفحة مفتوحة، والمباراة الجاية تدخلكم لحالها
      </p>
      <StandaloneHomeLink
        className={dark ? "text-white" : "text-[hsl(var(--brand-navy))]"}
      />
    </section>
  );
}

function PhoneTitle({
  title,
  slot,
  onShare,
}: {
  title: OwnTitle;
  slot: TeamSlot;
  onShare: () => Promise<void>;
}) {
  const holder = holderOf(title);
  const mvp = title.kind === "mvp";
  const team = holder.kind === "team";
  const lead = mvp
    ? team
      ? "هالمباراة لكم"
      : "هالمباراة لك"
    : team
      ? "لقبكم في هالمباراة"
      : "لقبك في هالمباراة";
  return (
    <PhoneEndFrame
      testId="match-end-phone-title"
      tone="rays-title"
      title={mvp ? "mvp" : title.title.key}
      onShare={onShare}
    >
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center">
        <span className="flex max-w-full items-center gap-3 text-[24px] font-medium leading-9">
          <HolderAvatar
            holder={holder}
            slot={slot}
            className="size-[min(7.694cqh,60px)] p-1"
          />
          <span className="min-w-0">
            <bdi>{holder.name}</bdi>، {lead}
          </span>
        </span>
        <span className="mb-[min(2.053cqh,16px)] mt-[min(2.31cqh,18px)] block">
          <TitleBadge
            mvp={mvp}
            {...(title.kind === "title"
              ? { titleKey: title.title.key, modeKey: title.title.modeKey }
              : {})}
            className="size-[min(29.489cqh,230px)] px-[30px] py-[min(3.848cqh,30px)]"
          />
        </span>
        <h1
          className={cn(
            "m-0 font-bold",
            mvp ? "text-[64px] leading-[86px]" : "text-[46px] leading-[66px]",
          )}
        >
          <bdi>{mvp ? "MVP" : title.title.titleAr}</bdi>
        </h1>
        <p className="m-0 mt-1 text-[21px] leading-8 text-[#D9D3F2]">
          <BidiText>{mvp ? title.statAr : title.title.statAr}</BidiText>
        </p>
      </div>
    </PhoneEndFrame>
  );
}

