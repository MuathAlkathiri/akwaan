"use client";

import {
  useEffect,
  useMemo,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { toast } from "sonner";
import { BidiText } from "@/components/akwaan/bidi-text";
import { LookButton } from "@/components/look/look-button";
import look from "@/components/look/look.module.css";
import { StandaloneHomeLink } from "@/components/install/standalone-home";
import { shareImageOrDownload } from "@/lib/share";
import { teamIdentityOf, type TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { useLiveSession } from "../../hooks/live-session-context";
import { isOnePlayerASide } from "../../hooks/one-player-a-side";
import { PlayAkwaanLink } from "./phones-only-stage";
import {
  challengesWon,
  holderMatches,
  matchWinnerHeadline,
  outcomeFor,
  resultTimeline,
  titleNowOf,
  titlesTimeline,
  worldTallies,
  type EndOutcome,
  type OwnTitle,
} from "../match-end";
import { prepareResultCard, renderMatchResultCardPng } from "../result-card-image";
import type { MatchTitleHolder } from "../types";
import {
  WorldPlanet,
  CrownedMascot,
  EndDot,
  HolderCharacter,
  TitleDrawing,
  CROWD_AFTER,
  endStyles,
  useEndCues,
  useStageElapsed,
  useWorldLooks,
  type EndCue,
} from "./match-end-pieces";

/**
 * The end of the Match on a player's phone.
 *
 * Until the crown lands on the room's screen the phone only says to look up:
 * nobody learns who won from their hand. Then the result from this phone's
 * side, then — at the moment the room's screen says it — the title this player
 * (or their team) holds. From the crown on, one button shares the result as a
 * picture.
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
  useEffect(() => {
    // Ready before the tap. If it fails, the tap tries again.
    prepareResultCard().catch(() => undefined);
  }, []);
  const match = snapshot?.match;
  usePhoneEndSounds(elapsed, participantId, teamId);
  if (!snapshot || !match?.result) return null;

  const totals = match.standings ?? match.scoring.matchTotals;
  const own = totals.find((entry) => entry.teamId === teamId);
  const other = totals.find((entry) => entry.teamId !== teamId);
  if (!own || !other) return null;
  const slotOf = (id: string) => teamIdentityOf(id, snapshot.teams).slot;
  const nameOf = (id: string) =>
    snapshot.teams.find((team) => team.id === id)?.name ?? "الفريق";
  const ownSlot = slotOf(teamId);
  // No TV: this phone is the whole reveal, and the only way on is from here.
  const noTv = snapshot.screens === "phones";
  const alone = isOnePlayerASide(snapshot);
  const timeline = resultTimeline(match.unified.occurrences.length);
  if (elapsed < timeline.crownAt) {
    return (
      <PhoneWait
        slot={ownSlot}
        rolling={elapsed >= timeline.rollAt}
        noTv={noTv}
      />
    );
  }
  const outcome = outcomeFor(match, teamId);
  // The phone follows the screen's own beats, title by title.
  const title = titleNowOf(
    match.titles,
    participantId,
    teamId,
    elapsed - timeline.titlesAt,
  );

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
    look: looks(tally.worldId, tally.worldName),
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
      ...(title ? { title: cardTitle(title, slotOf) } : {}),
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

  if (title) {
    return (
      <PhoneTitle
        title={title}
        slot={slotOf(holderOf(title).teamId)}
        onShare={share}
        alone={alone}
        noTv={noTv}
      />
    );
  }

  const ownTotal = Number(own.signedTotal ?? own.displayTotal);
  const otherTotal = Number(other.signedTotal ?? other.displayTotal);
  const won = `${challengesWon(match, teamId)} من ${match.unified.board.totalPositionCount}`;
  const copy = alone
    ? outcome === "win"
      ? { title: "كفو! الفوز لك", line: `التحديات اللي لك: ${won}` }
      : outcome === "lose"
        ? { title: "راحت عليك هالمرة!", line: `التحديات اللي لك: ${won}` }
        : { title: "تعادل!", line: `التحديات اللي لك: ${won}` }
    : outcome === "win"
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
  return (
    <PhoneEndFrame
      testId="participant-waiting"
      outcome={outcome}
      onShare={share}
      alone={alone}
      noTv={noTv}
      above={
        <div
          className={cn(
            "flex flex-col items-center",
            elapsed - timeline.crownAt < 1500 && endStyles.stamp,
          )}
        >
          <CrownedMascot
            slot={ownSlot}
            pose={
              outcome === "win" ? "cheer" : outcome === "lose" ? "sad" : "stand"
            }
            crowned={outcome === "win"}
            className={cn(
              endStyles.phoneHero,
              outcome === "win" && "mt-[min(3cqh,26px)]",
            )}
          />
          <PhoneHeadline>{copy.title}</PhoneHeadline>
          <PhoneLine>{copy.line}</PhoneLine>
        </div>
      }
    >
      <div className="flex gap-3" data-testid="match-end-totals">
        {teams.map((team) => (
          <div
            key={team.teamId}
            className={cn(
              "box-border min-w-0 flex-1 rounded-[20px] px-2 pb-[min(1.4cqh,11px)] pt-[min(1cqh,8px)] text-center",
              team.teamId === winnerId ? "bg-[var(--look-gold)]" : "bg-white",
            )}
          >
            <strong className="block text-[min(7.6cqh,54px)] font-extrabold leading-[1.15] [font-family:var(--look-number-font)]">
              {team.total}
            </strong>
            <span className="flex min-w-0 items-center justify-center gap-2 text-[17px] font-bold leading-[25px]">
              <EndDot slot={team.slot} />
              <bdi
                className={cn(
                  "line-clamp-2 min-w-0 break-words",
                  team.name.length > 12 && "text-[14px] leading-[17px]",
                )}
              >
                {team.name}
              </bdi>
            </span>
          </div>
        ))}
      </div>
      <ul aria-label="العوالم" className="m-0 flex list-none gap-2 p-0">
        {tallies.map((tally) => (
          <li
            key={tally.occurrenceIndex}
            className="box-border min-w-0 flex-1 rounded-[18px] bg-[var(--end-world)] px-1 pb-[min(1.2cqh,9px)] pt-[min(1cqh,8px)] text-center text-white"
            style={{ "--end-world": tally.look.color } as CSSProperties}
          >
            <WorldPlanet
              {...(tally.look.planet ? { url: tally.look.planet } : {})}
              className={cn("mx-auto size-[min(6cqh,46px)]", endStyles.planet)}
            />
            <span className="block truncate text-[14px] font-normal leading-[25px] min-[380px]:text-[17px] [font-family:var(--look-title-font)]">
              {tally.worldName}
            </span>
            <strong
              dir="ltr"
              className="inline-flex items-center gap-[6px] text-[18px] font-extrabold leading-6 [font-family:var(--look-number-font)]"
            >
              <EndDot slot="2" size={14} className="ring-[1.5px] ring-white" />
              {tally.bySlot["2"]} : {tally.bySlot["1"]}
              <EndDot slot="1" size={14} className="ring-[1.5px] ring-white" />
            </strong>
          </li>
        ))}
      </ul>
    </PhoneEndFrame>
  );
}

/**
 * With no TV this phone sounds the end it shows: the roll, the crown and the
 * crowd, then its own title. The Worlds are counted on the TV only, so their
 * sounds stay there. A phone in a Match with a TV has no cue here.
 */
function usePhoneEndSounds(
  elapsed: number,
  participantId: string | undefined,
  teamId: string,
) {
  const { snapshot } = useLiveSession();
  const match = snapshot?.screens === "phones" ? snapshot.match : undefined;
  const worldCount = match?.result ? match.unified.occurrences.length : 0;
  const drawn = !match?.result?.winnerTeamId || match.result.tie;
  const titles = match?.titles;
  const cues = useMemo<EndCue[]>(() => {
    if (!worldCount) return [];
    const { rollAt, crownAt, titlesAt } = resultTimeline(worldCount);
    const list: EndCue[] = [
      { id: "roll", at: rollAt, sound: "roll" },
      { id: "crown", at: crownAt, sound: drawn ? "draw" : "fanfare" },
      {
        id: "crowd",
        at: crownAt + CROWD_AFTER,
        sound: drawn ? "clap" : "cheer",
      },
    ];
    if (!titles) return list;
    const beats = titlesTimeline(titles.awarded.length);
    const own = titles.awarded.findIndex((entry) =>
      holderMatches(entry.holder, participantId, teamId),
    );
    if (own >= 0) {
      list.push({
        id: "title",
        at: titlesAt + beats.titleAt(own),
        sound: "title",
        i: own,
      });
    }
    if (titles.mvp && holderMatches(titles.mvp.holder, participantId, teamId)) {
      const at = titlesAt + beats.mvpAt;
      list.push({ id: "mvp", at, sound: "fanfare" });
      list.push({ id: "mvp-crowd", at: at + CROWD_AFTER, sound: "clap" });
    }
    return list;
  }, [worldCount, drawn, titles, participantId, teamId]);
  useEndCues(cues, elapsed);
}

function PhoneHeadline({ children }: { children: ReactNode }) {
  return (
    <h1 className="m-0 mt-[min(1.2cqh,10px)] text-[33px] font-normal leading-[1.4] [font-family:var(--look-title-font)] min-[380px]:text-[36px]">
      {children}
    </h1>
  );
}

function PhoneLine({ children }: { children: ReactNode }) {
  return (
    <p className="m-0 text-[19px] font-medium leading-[29px] text-[color:var(--look-on-soft)]">
      {children}
    </p>
  );
}

/** Before the crown: the same page in both hands. */
function PhoneWait({
  slot,
  rolling,
  noTv,
}: {
  slot: TeamSlot;
  rolling: boolean;
  noTv: boolean;
}) {
  return (
    <section
      dir="rtl"
      data-testid="participant-waiting"
      data-match-complete="true"
      className="flex min-h-0 flex-1 flex-col items-center justify-center bg-[var(--look-cream)] px-[18px] pb-[8vh] text-center font-play text-[color:var(--look-ink)]"
    >
      <CrownedMascot
        slot={slot}
        pose="stand"
        crowned={false}
        className={cn("h-[min(30vh,210px)]", rolling && endStyles.wob)}
      />
      <PhoneHeadline>
        {rolling ? "الحين يطلع الفائز!" : "مين أخذ المباراة؟"}
      </PhoneHeadline>
      {!noTv && <PhoneLine>عيونكم على الشاشة</PhoneLine>}
    </section>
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

/** The phone's end screen: what happened, then «شاركوا النتيجة» and the note. */
function PhoneEndFrame({
  testId,
  outcome,
  title,
  gold = false,
  onShare,
  alone,
  noTv,
  above,
  children,
}: {
  testId: string;
  outcome?: EndOutcome;
  title?: string;
  /** The best player's own page. */
  gold?: boolean;
  onShare: () => Promise<void>;
  /** One player a side: the words speak to one. */
  alone: boolean;
  /** Played on phones only: the way on is the game itself. */
  noTv: boolean;
  above: ReactNode;
  children?: ReactNode;
}) {
  const [sharing, setSharing] = useState(false);
  return (
    <section
      dir="rtl"
      data-testid={testId}
      data-match-complete="true"
      {...(outcome ? { "data-match-outcome": outcome } : {})}
      {...(title ? { "data-title": title } : {})}
      className={cn(
        look.light,
        "box-border min-h-0 flex-1 px-[18px] pb-[min(2.4cqh,18px)] pt-2 text-center font-play text-[color:var(--look-ink)]",
        endStyles.phone,
        gold ? "bg-[var(--look-gold)]" : "bg-[var(--look-cream)]",
      )}
    >
      <div className={endStyles.phoneSide}>{above}</div>
      <div className={cn("mt-2", endStyles.phoneSide)}>
        {children}
        <LookButton
          data-testid="match-share"
          disabled={sharing}
          onClick={() => {
            setSharing(true);
            void onShare().finally(() => setSharing(false));
          }}
          className={cn(
            "h-[clamp(52px,8.6cqh,66px)] w-full flex-none rounded-[20px] text-[25px] [&_svg]:size-[26px]",
            gold &&
              "bg-[var(--look-ink)] text-[color:var(--look-cream)] hover:bg-[var(--look-ink)]",
          )}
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
          {alone ? "شارك النتيجة" : "شاركوا النتيجة"}
        </LookButton>
        {/* Staying on this page is what lets the phone follow the host into
            the next game. */}
        {noTv ? (
          <PlayAkwaanLink className="w-full flex-none bg-white text-[21px]" />
        ) : (
        <p
          data-testid="match-end-stay-for-next"
          className="m-0 flex-none text-[16px] leading-[23px] text-[color:var(--look-on-soft)]"
        >
          خلوا الصفحة مفتوحة، والمباراة الجاية تدخلكم لحالها
        </p>
        )}
        <StandaloneHomeLink className="text-[color:var(--look-ink)]" />
      </div>
    </section>
  );
}

function PhoneTitle({
  title,
  slot,
  onShare,
  alone,
  noTv,
}: {
  title: OwnTitle;
  slot: TeamSlot;
  onShare: () => Promise<void>;
  alone: boolean;
  noTv: boolean;
}) {
  const holder = holderOf(title);
  const mvp = title.kind === "mvp";
  const team = holder.kind === "team" && !alone;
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
      title={mvp ? "mvp" : title.title.key}
      gold={mvp}
      onShare={onShare}
      alone={alone}
      noTv={noTv}
      above={
        <div className="flex max-w-full flex-col items-center">
          <span className="flex max-w-full items-center gap-2 text-[22px] font-normal leading-9 [font-family:var(--look-title-font)]">
            <HolderCharacter
              holder={holder}
              slot={slot}
              pose="cheer"
              className="h-[min(9cqh,64px)]"
            />
            <span className="min-w-0 break-words">
              <bdi>{holder.name}</bdi>، {lead}
            </span>
          </span>
          <TitleDrawing
            mvp={mvp}
            {...(title.kind === "title"
              ? { titleKey: title.title.key, modeKey: title.title.modeKey }
              : {})}
            className={cn("my-[min(2.4cqh,20px)] aspect-square", endStyles.phoneArt)}
          />
          <h1
            className={cn(
              "m-0 font-normal [font-family:var(--look-title-font)]",
              mvp ? "text-[66px] leading-[76px]" : "text-[44px] leading-[62px]",
            )}
          >
            <bdi>{mvp ? "MVP" : title.title.titleAr}</bdi>
          </h1>
          <PhoneLine>
            <BidiText>{mvp ? title.statAr : title.title.statAr}</BidiText>
          </PhoneLine>
        </div>
      }
    />
  );
}
