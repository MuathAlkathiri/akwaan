"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Check,
  CheckCircle2,
  Download,
  MessageCircle,
  Share2,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { GoldPill, STICKER } from "@/components/akwaan/sticker";
import { occurrenceLabel } from "@/features/match-setup";
import {
  buildWhatsAppUrl,
  shareImageOrDownload,
  shareOrCopy,
} from "@/lib/share";
import { SocialIcon } from "@/components/akwaan/social-icon";
import { PRIMARY_SOCIAL_LINK, SOCIAL_LINKS } from "@/lib/social";
import { teamIdentityOf } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { useLiveSession } from "../../hooks/live-session-context";
import { teamName } from "../presentation";
import { renderMatchResultCardPng } from "../result-card-image";
import { winnerOf } from "./world-orbit";
import type { MatchActor, MatchTeamStanding } from "../types";

/**
 * The end of a preconfigured Match.
 *
 * Every score here is the Match's own authoritative total — nothing is recomputed
 * on the client. The twelve positions are shown as they finished, grouped by
 * occurrence, so a repeated World reads as two separate stretches of the Match.
 */
export function UnifiedMatchComplete({ actor }: { actor: MatchActor }) {
  const { snapshot } = useLiveSession();
  const [sharedRecently, setSharedRecently] = useState(false);
  const [savingCard, setSavingCard] = useState(false);
  const match = snapshot?.match;
  const unified = match?.unified;
  if (!snapshot || !match || !unified) return null;

  const standings: MatchTeamStanding[] =
    match.standings ??
    match.scoring.matchTotals.map((score) => ({
      ...score,
      name: teamName(snapshot, score.teamId),
    }));
  const result = match.result;
  const winner = result?.winnerTeamId
    ? standings.find((team) => team.teamId === result.winnerTeamId)
    : undefined;

  const winnerIdentity = winner
    ? teamIdentityOf(
        winner.teamId,
        standings.map((team) => ({ id: team.teamId })),
      )
    : undefined;

  const everyTeam = standings.map((team) => ({ id: team.teamId }));
  const tie = Boolean(result?.tie) || !winner;

  const playedWorldNames = unified.occurrences
    .map((occurrence) => occurrence.worldName)
    .filter((name): name is string => Boolean(name));

  const siteUrl =
    typeof window !== "undefined"
      ? window.location.origin
      : "https://playakwaan.com";
  const siteLabel = siteUrl.replace(/^https?:\/\//, "");

  const scoreLine = standings
    .map((team) => `${team.name}: ${team.displayTotal}`)
    .join(" | ");
  const shareHeadline = tie
    ? "خلصت مباراتنا في أكوان بالتعادل!"
    : `خلصت مباراتنا في أكوان — الفائز: ${winner!.name}!`;
  const worldsLine = playedWorldNames.length
    ? `العوالم: ${playedWorldNames.join(" • ")}`
    : undefined;
  const shareText = [
    shareHeadline,
    scoreLine,
    worldsLine,
    "تقدرون تهزمون شلتكم؟ جرّبوا أكوان الحين:",
  ]
    .filter(Boolean)
    .join("\n");
  const whatsAppHref = buildWhatsAppUrl(`${shareText}\n${siteUrl}`);

  const handleShareText = async () => {
    const outcome = await shareOrCopy({
      title: "نتيجة مباراتنا في أكوان",
      text: shareText,
      url: siteUrl,
    });
    if (outcome === "copied") {
      setSharedRecently(true);
      toast.success("نسخنا لك قالب النتيجة — الصقه في قروبكم!");
      window.setTimeout(() => setSharedRecently(false), 2500);
    } else if (outcome === "shared") {
      setSharedRecently(true);
      window.setTimeout(() => setSharedRecently(false), 2500);
    } else if (outcome === "failed") {
      toast.error("ما قدرنا ننسخ النتيجة تلقائيًا.");
    }
  };

  const handleSaveCard = async () => {
    if (savingCard) return;
    setSavingCard(true);
    try {
      const blob = await renderMatchResultCardPng({
        tie,
        winnerName: winner?.name,
        teams: standings.map((team) => ({
          name: team.name,
          score: team.displayTotal,
          isWinner: tie || team.teamId === winner?.teamId,
        })),
        worlds: playedWorldNames,
        siteLabel,
        socialHandle: PRIMARY_SOCIAL_LINK?.handle,
        socialPlatforms: SOCIAL_LINKS.map((link) => link.id),
      });
      if (!blob) {
        toast.error("ما قدرنا نجهّز بطاقة النتيجة على هذا المتصفح.");
        return;
      }
      const outcome = await shareImageOrDownload({
        blob,
        filename: "akwaan-result.png",
        title: "بطاقة نتيجتنا في أكوان",
        text: shareText,
      });
      if (outcome === "downloaded") {
        toast.success("حفظنا لك بطاقة النتيجة كصورة — جاهزة للستوري والواتساب!");
      } else if (outcome === "failed") {
        toast.error("تعذر حفظ بطاقة النتيجة الآن.");
      }
    } finally {
      setSavingCard(false);
    }
  };

  return (
    <div
      className="mx-auto w-full max-w-6xl space-y-6"
      data-testid="unified-match-complete"
    >
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <header className="akwaan-rise flex flex-col items-center gap-5 rounded-[28px] border-[3px] border-[hsl(var(--brand-navy))] bg-brand-lavender px-5 py-8 text-center shadow-[6px_7px_0_hsl(var(--brand-navy))] sm:px-8 sm:py-10">
          <p className="font-display inline-flex min-h-14 -rotate-2 items-center rounded-2xl border-[3px] border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-gold))] px-6 text-h2 font-extrabold text-[hsl(var(--brand-navy))] shadow-[5px_6px_0_hsl(var(--brand-navy))]">
            {tie ? "تعادل!" : "أبطال الأكوان"}
          </p>
          <h1 className="sr-only">انتهت المباراة</h1>
          {/* The winner comes from the Match's own result; nothing is derived
              by comparing the two totals on this screen. */}
          <p className="font-display inline-flex items-center gap-3 text-h2 font-black text-[hsl(var(--brand-navy))] sm:text-display">
            {winner && !tie && (
              <span
                aria-hidden
                className={cn(
                  "size-5 shrink-0 rounded-full border-[3px] border-[hsl(var(--brand-navy))] sm:size-6",
                  winnerIdentity?.dot,
                )}
              />
            )}
            {tie
              ? result?.tie
                ? "تعادل"
                : "النتيجة النهائية"
              : `الفائز: ${winner!.name}`}
          </p>
          {tie && result?.tie && (
            <p className="text-lead font-bold text-brand-slate">
              ما أحد غلب أحد. الحسم في المباراة الجاية.
            </p>
          )}
          <ul className="m-0 flex list-none flex-wrap items-stretch justify-center gap-4 p-0">
            {standings.map((team) => {
              const leads = tie || team.teamId === winner?.teamId;
              return (
                <li
                  key={team.teamId}
                  className="flex min-w-[10rem] flex-col items-center gap-1 rounded-[20px] border-[3px] border-[hsl(var(--brand-navy))] bg-white px-6 py-4"
                >
                  <span className="inline-flex items-center gap-2 text-lead font-bold text-[hsl(var(--brand-navy))]">
                    <span
                      aria-hidden
                      className={cn(
                        "size-3.5 rounded-full border-2 border-[hsl(var(--brand-navy))]",
                        teamIdentityOf(team.teamId, everyTeam).dot,
                      )}
                    />
                    {team.name}
                  </span>
                  {/* Gold on the number that won; both, when nobody did. */}
                  <span
                    className={cn(
                      "akwaan-numeral text-display font-bold leading-none",
                      leads
                        ? "text-[#B8892F]"
                        : "text-[hsl(var(--brand-navy))]",
                    )}
                  >
                    {team.displayTotal}
                  </span>
                </li>
              );
            })}
          </ul>
          <p className="text-small font-bold text-brand-slate">
            <span className="akwaan-numeral">
              {unified.board.completedPositionCount}/
              {unified.board.totalPositionCount}
            </span>{" "}
            تحديًا مكتمل
          </p>
          {/* Said once, where the final number is largest: it counts
              challenges, not the points any one of them was decided by. */}
          <p
            data-testid="match-complete-score-meaning"
            className="text-small font-bold text-brand-slate"
          >
            كل تحدٍّ مكتمل يساوي نقطة واحدة للمباراة
          </p>
          {actor !== "shared-screen" && (
            <div
              data-testid="match-complete-actions"
              className="flex flex-col items-center gap-3.5 pt-2"
            >
              {actor === "controller" ? (
                <div className="flex flex-wrap items-center justify-center gap-3.5">
                  <Link
                    href="/#worlds"
                    data-testid="match-complete-new-match"
                    className="font-display inline-flex min-h-[3.5rem] items-center rounded-full border-[3px] border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-gold))] px-8 text-h3 font-extrabold text-[hsl(var(--brand-navy))] no-underline shadow-[5px_6px_0_hsl(var(--brand-navy))] transition-transform hover:-translate-y-0.5"
                  >
                    مباراة جديدة
                  </Link>
                  <Link
                    href="/"
                    className="inline-flex min-h-[3.5rem] items-center rounded-full border-[3px] border-[hsl(var(--brand-navy))] bg-white px-7 text-lead font-bold text-[hsl(var(--brand-navy))] no-underline shadow-[4px_5px_0_hsl(var(--brand-navy))] transition-transform hover:-translate-y-0.5"
                  >
                    الرئيسية
                  </Link>
                  <p
                    data-testid="match-complete-players-follow"
                    className="basis-full text-small font-bold text-brand-slate"
                  >
                    ابدأ مباراة جديدة، واللاعبين ينتقلون لها من جوالاتهم بدون باركود
                  </p>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <GoldPill
                    data-testid="match-complete-share"
                    className="min-h-[3.5rem] gap-2 px-8 sm:min-h-[3.75rem]"
                    onClick={() => void handleShareText()}
                  >
                    {sharedRecently ? (
                      <Check className="size-5" aria-hidden />
                    ) : (
                      <Share2 className="size-5" aria-hidden />
                    )}
                    {sharedRecently ? "تمت المشاركة" : "شارك النتيجة"}
                  </GoldPill>
                  <Link
                    href="/#worlds"
                    data-testid="match-complete-host-own"
                    className={cn(
                      "inline-flex min-h-[3.5rem] items-center gap-2 rounded-full bg-white px-6 text-body font-extrabold text-[hsl(var(--brand-navy))] no-underline transition-transform hover:-translate-y-0.5",
                      STICKER.small,
                    )}
                  >
                    <Sparkles className="size-4" aria-hidden />
                    افتح مباراتك الجاية مع أخوياك
                  </Link>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-center gap-2.5">
                {actor === "controller" && (
                  <button
                    type="button"
                    data-testid="match-complete-share"
                    onClick={() => void handleShareText()}
                    className={cn(
                      "inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-5 text-small font-extrabold text-[hsl(var(--brand-navy))] transition-transform hover:-translate-y-0.5",
                      STICKER.small,
                    )}
                  >
                    {sharedRecently ? (
                      <Check className="size-4" aria-hidden />
                    ) : (
                      <Share2 className="size-4" aria-hidden />
                    )}
                    {sharedRecently ? "تمت المشاركة" : "شارك النتيجة"}
                  </button>
                )}
                <a
                  href={whatsAppHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="match-complete-whatsapp"
                  className={cn(
                    "inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-5 text-small font-extrabold text-[hsl(var(--brand-navy))] no-underline transition-transform hover:-translate-y-0.5",
                    STICKER.small,
                  )}
                >
                  <MessageCircle className="size-4" aria-hidden />
                  أرسل للواتساب
                </a>
                <button
                  type="button"
                  data-testid="match-complete-save-card"
                  disabled={savingCard}
                  onClick={() => void handleSaveCard()}
                  className={cn(
                    "inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-5 text-small font-extrabold text-[hsl(var(--brand-navy))] transition-transform hover:-translate-y-0.5 disabled:opacity-50",
                    STICKER.small,
                  )}
                >
                  <Download className="size-4" aria-hidden />
                  {savingCard ? "نجهّز البطاقة…" : "بطاقة النتيجة (صورة)"}
                </button>
              </div>
            </div>
          )}
        </header>

        {/* How the Match went, World by World: who took it, counted the only
            way a World can be counted — by the challenges each side won in it. */}
        <section className="space-y-4" aria-labelledby="match-story-title">
          <h2
            id="match-story-title"
            className="font-display text-h3 font-extrabold text-[hsl(var(--brand-navy))]"
          >
            كيف مشت المباراة
          </h2>
          {unified.occurrences.map((occurrence) => {
            const positions = unified.board.positions.filter(
              (position) =>
                position.occurrenceIndex === occurrence.occurrenceIndex,
            );
            const wins = standings.map((team) => ({
              team,
              won: positions.filter(
                (position) =>
                  position.status === "completed" &&
                  winnerOf(position) === team.teamId,
              ).length,
            }));
            const best = Math.max(...wins.map((entry) => entry.won), 0);
            const leaders = wins.filter((entry) => entry.won === best);
            const worldWinner =
              best > 0 && leaders.length === 1 ? leaders[0].team : undefined;
            return (
              <section
                key={occurrence.occurrenceIndex}
                aria-label={occurrenceLabel(occurrence.occurrenceIndex)}
                data-testid={`complete-occurrence-${occurrence.occurrenceIndex}`}
                className="surface-card space-y-3 p-4 sm:p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="font-display text-h3 font-extrabold text-[hsl(var(--brand-navy))]">
                    {occurrence.worldName ?? "عالم"}
                  </h3>
                  <span
                    data-testid={`complete-world-score-${occurrence.occurrenceIndex}`}
                    className="akwaan-numeral inline-flex min-h-8 items-center rounded-full border-2 border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-gold))] px-3 text-body font-extrabold text-[hsl(var(--brand-navy))]"
                    dir="ltr"
                  >
                    {wins.map((entry) => entry.won).join(" - ")}
                  </span>
                </div>
                <p className="inline-flex items-center gap-2 text-body font-bold text-brand-slate">
                  {worldWinner ? (
                    <>
                      <span
                        aria-hidden
                        className={cn(
                          "size-3 rounded-full border-2 border-[hsl(var(--brand-navy))]",
                          teamIdentityOf(worldWinner.teamId, everyTeam).dot,
                        )}
                      />
                      {worldWinner.name} أخذ هالعالم
                    </>
                  ) : (
                    "تعادل في هالعالم"
                  )}
                </p>
                <ul className="m-0 grid list-none gap-2 p-0 sm:grid-cols-2">
                  {positions.map((position) => (
                    <li
                      key={position.positionKey}
                      data-testid={`complete-position-${position.positionKey}`}
                      className="flex items-center gap-2 rounded-xl border-2 border-brand-mist bg-white px-3 py-2"
                    >
                      {position.status === "completed" && (
                        <CheckCircle2
                          className="size-4 shrink-0 text-[hsl(var(--brand-navy))]"
                          aria-label="مكتمل"
                        />
                      )}
                      <span className="min-w-0 flex-1 truncate text-small font-bold text-[hsl(var(--brand-navy))]">
                        {position.challengeName}
                      </span>
                      {position.scoreSummary && (
                        <Badge variant="outline" className="akwaan-numeral">
                          {position.scoreSummary
                            .map((score) => score.displayTotal)
                            .join("-")}
                        </Badge>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </section>
      </div>

      <footer className="flex flex-col items-center gap-2 pb-2 text-center text-small font-bold text-brand-slate">
        {actor === "controller" && (
          <p>
            المباراة محفوظة في{" "}
            <Link
              href="/matches"
              className="text-[hsl(var(--brand-navy))] underline decoration-[hsl(var(--brand-gold))] decoration-2 underline-offset-4 hover:text-[hsl(var(--brand-purple))]"
            >
              سجل مبارياتي
            </Link>{" "}
            تقدر تعيد نفس العوالم بأي وقت.
          </p>
        )}
        {SOCIAL_LINKS.length > 0 && (
          <p className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
            <span>تابع تحديات أكوان والعوالم الجديدة على</span>
            {SOCIAL_LINKS.map((link) => (
              <a
                key={link.id}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`تابع أكوان على ${link.label} ${link.handle}`}
                className="inline-flex items-center gap-1 text-[hsl(var(--brand-navy))] underline decoration-[hsl(var(--brand-gold))] decoration-2 underline-offset-4 hover:text-[hsl(var(--brand-purple))]"
              >
                <SocialIcon platform={link.id} />
                {link.label}
              </a>
            ))}
            <span dir="ltr">{PRIMARY_SOCIAL_LINK.handle}</span>
          </p>
        )}
      </footer>
    </div>
  );
}
