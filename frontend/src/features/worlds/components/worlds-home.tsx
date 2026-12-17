"use client";

import { LaunchAllowance } from "@/features/entitlements/components/launch-allowance";
import { OutOfMatchesDialog } from "@/features/entitlements/components/out-of-matches-dialog";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowLeft,
  DoorOpen,
  Play,
  Shuffle,
  Trash2,
  Trophy,
} from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  OCCURRENCE_COUNT,
  SCOPES_PER_OCCURRENCE,
  type MatchSetupDraft,
} from "@/features/match-setup/state/match-setup-draft";
import { useMatchSetup } from "@/features/match-setup/state/use-match-setup";
import { extractJoinCode } from "@/lib/share";
import { PRIMARY_SOCIAL_LINK } from "@/lib/social";
import { cn } from "@/lib/utils";
import { JourneyShell } from "./journey-shell";
import { JourneyError } from "./journey-error";
import { ScopeOrbit, ScopeTray } from "./scope-orbit";
import { useMatchPick } from "../hooks/use-match-pick";
import { usePlayNow } from "../hooks/use-play-now";
import { usePlayableScopes, usePlayableWorlds } from "../hooks/use-player-catalog";
import { worldSignatureFromScopes } from "../utils/world-signature";
import { playableWorlds, upcomingWorlds } from "../utils/featured-worlds";
import { isSelectableScope } from "../utils/scopes";
import type { PlayableWorld } from "../types";
import { ChallengePill, STICKER } from "@/components/akwaan/sticker";
import { WorldDisc } from "./world-disc";
import { useFitText } from "./scope-capsule";
import { useAuth } from "@/components/auth/auth-provider";
import { useWorldRemaining } from "../api/world-remaining";
import { GoldPill, Spark } from "@/components/akwaan/sticker";
import { SectionTag } from "@/components/akwaan/sticker";

/** How long the orbit takes to fall back into its World before the overlay leaves. */
const ORBIT_CLOSE_MS = 320;

/**
 * Whether to animate at all: not under reduced motion, and not where there is
 * no `matchMedia` to ask (tests), so nothing waits on an animation that never
 * plays.
 */
function motionAllowed(): boolean {
  return Boolean(
    typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: no-preference)").matches,
  );
}

function scrollToWorlds() {
  document
    .getElementById("worlds")
    ?.scrollIntoView?.({ behavior: motionAllowed() ? "smooth" : "auto" });
}

export function WorldsHome() {
  const query = usePlayableWorlds();
  // One catalog response, partitioned. The page holds no opinion about which
  // Worlds are open — that was the bug: الأغاني shipped and the hardcoded
  // roadmap below kept calling it «قريبًا» on the same screen.
  const worlds = query.isSuccess ? playableWorlds(query.data) : [];
  const upcoming = query.isSuccess ? upcomingWorlds(query.data) : [];
  // The same setup controller the wizard route uses: one reducer, one storage
  // module, one function that talks to the server. This page builds the whole
  // plan — three Worlds and their twelve Scopes — so it finishes the job here
  // too. Sending a complete plan to a second page to be confirmed again was a
  // review step with nothing left to review.
  const setup = useMatchSetup();
  const { draft, act: dispatch } = setup;
  // One request for the whole row rather than one per card. A signed-out
  // visitor has no progress to read, so the hook stays idle and the cards
  // simply carry no count — which is the truth, not a zero.
  const { isAuthenticated } = useAuth();
  const remaining = useWorldRemaining(
    worlds.map((world) => world.id),
    isAuthenticated,
  );
  const [focusedWorld, setFocusedWorld] = useState<{
    world: PlayableWorld;
    occurrenceIndex: number;
  }>();
  const [pendingScopeIds, setPendingScopeIds] = useState<string[]>([]);
  const [randomizing, setRandomizing] = useState(false);
  // The orbit closes with an animation; the overlay leaves once it has played.
  const [closing, setClosing] = useState(false);
  const closeTimer = useRef<number | undefined>(undefined);
  const returnFocusWorldId = useRef<string | undefined>(undefined);
  // While a World is open the page behind it is still drawn, out of reach.
  const pageRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const page = pageRef.current;
    if (!page) return;
    if (focusedWorld) page.setAttribute("inert", "");
    else page.removeAttribute("inert");
  }, [focusedWorld]);
  useEffect(() => () => window.clearTimeout(closeTimer.current), []);

  useEffect(() => {
    if (focusedWorld || !returnFocusWorldId.current) return;
    const worldId = returnFocusWorldId.current;
    const frame = requestAnimationFrame(() => {
      const trigger = Array.from(
        document.querySelectorAll<HTMLButtonElement>("[data-world-id]"),
      ).find((element) => element.dataset.worldId === worldId);
      trigger?.focus();
      returnFocusWorldId.current = undefined;
    });
    return () => cancelAnimationFrame(frame);
  }, [focusedWorld]);

  const openWorld = (world: PlayableWorld, occurrenceIndex?: number) => {
    const existing =
      occurrenceIndex === undefined
        ? draft.occurrences.find((item) => item.worldId === world.id)
        : draft.occurrences[occurrenceIndex];
    const target = existing ?? draft.occurrences.find((item) => !item.worldId);
    if (!target) return;
    returnFocusWorldId.current = world.id;
    window.clearTimeout(closeTimer.current);
    setClosing(false);
    setPendingScopeIds(
      target.worldId === world.id ? target.selectedScopeIds : [],
    );
    setFocusedWorld({ world, occurrenceIndex: target.occurrenceIndex });
  };

  const closeWorld = () => {
    if (!focusedWorld || closing) return;
    if (!motionAllowed()) {
      setFocusedWorld(undefined);
      return;
    }
    setClosing(true);
    closeTimer.current = window.setTimeout(() => {
      setFocusedWorld(undefined);
      setClosing(false);
    }, ORBIT_CLOSE_MS);
  };

  const confirmScopes = () => {
    if (!focusedWorld || pendingScopeIds.length !== SCOPES_PER_OCCURRENCE)
      return;
    const current = draft.occurrences[focusedWorld.occurrenceIndex];
    dispatch({
      type: "choose-world",
      occurrenceIndex: focusedWorld.occurrenceIndex,
      worldId: focusedWorld.world.id,
    });
    const previous =
      current.worldId === focusedWorld.world.id ? current.selectedScopeIds : [];
    previous
      .filter((id) => !pendingScopeIds.includes(id))
      .forEach((scopeId) =>
        dispatch({
          type: "toggle-scope",
          occurrenceIndex: focusedWorld.occurrenceIndex,
          scopeId,
        }),
      );
    pendingScopeIds
      .filter((id) => !previous.includes(id))
      .forEach((scopeId) =>
        dispatch({
          type: "toggle-scope",
          occurrenceIndex: focusedWorld.occurrenceIndex,
          scopeId,
        }),
      );
    dispatch({ type: "confirm-scopes" });
    closeWorld();
  };

  const selected = draft.occurrences.flatMap((occurrence) => {
    const world = worlds.find((entry) => entry.id === occurrence.worldId);
    return world ? [{ occurrence, world }] : [];
  });
  const selectedCount = selected.length;

  const pick = useMatchPick(worlds, isAuthenticated);
  const playNow = usePlayNow({
    catalogue: query.isSuccess
      ? "ready"
      : query.isError
        ? "failed"
        : "loading",
    pick,
    launch: setup.launch,
    onNothingPlayable: scrollToWorlds,
  });

  const pickRandomMatch = async () => {
    if (randomizing || worlds.length < OCCURRENCE_COUNT) return;
    setRandomizing(true);
    try {
      const occurrences = await pick();
      if (!occurrences) {
        toast.error("ما لقينا 3 عوالم مكتملة للاختيار العشوائي الآن.");
        return;
      }

      dispatch({
        type: "restore",
        draft: {
          occurrences,
          activeOccurrenceIndex: OCCURRENCE_COUNT - 1,
          activeStep: "scopes",
        },
      });
      toast.success(
        "اخترنا لكم 3 عوالم جاهزة! اضغط ابدأ المباراة أو عدّل أي عالم.",
      );
    } catch {
      toast.error("تعذر الاختيار العشوائي الآن. جرّب تختار العوالم يدويًا.");
    } finally {
      setRandomizing(false);
    }
  };

  return (
    <JourneyShell className="max-w-[1440px]">
      {focusedWorld && (
        <WorldScopeOverlay
          state={focusedWorld}
          selectedScopeIds={pendingScopeIds}
          onSelectedScopeIdsChange={setPendingScopeIds}
          onBack={closeWorld}
          onConfirm={confirmScopes}
          closing={closing}
        />
      )}
      {playNow.outOfMatches && (
        <OutOfMatchesDialog open onOpenChange={playNow.setOutOfMatches} />
      )}
      <div
        ref={pageRef}
        aria-hidden={focusedWorld ? true : undefined}
        className="relative space-y-10 lg:space-y-12"
      >
        <AkwaanHero
          preparing={playNow.preparing}
          disabled={randomizing || setup.submitting}
          onPlayNow={playNow.play}
        />
        <LaunchAllowance className="mx-auto max-w-3xl" />

        <section
          id="worlds"
          aria-labelledby="worlds-title"
          className="relative scroll-mt-24"
        >
          <div className="flex flex-col gap-8">
            <div className="min-w-0" dir="rtl">
              <div className="flex flex-col items-center gap-4">
                <SectionTag tone="purple" tilt={-2}>
                  <h2 id="worlds-title" className="m-0 font-[inherit]">
                    اختر عوالمك
                  </h2>
                </SectionTag>
                <p className="text-center text-lead text-brand-slate">
                  اختر 3 عوالم، والترتيب اللي تختاره هو ترتيب اللعب.
                </p>
                {worlds.length >= OCCURRENCE_COUNT && (
                  <button
                    type="button"
                    data-testid="worlds-home-random-pick"
                    disabled={
                      randomizing || setup.submitting || playNow.preparing
                    }
                    onClick={() => void pickRandomMatch()}
                    className={cn(
                      "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-white px-6 text-body font-extrabold text-[hsl(var(--brand-navy))] transition-transform duration-150 hover:-translate-y-0.5 disabled:pointer-events-none disabled:opacity-50",
                      STICKER.small,
                    )}
                  >
                    <Shuffle className="size-4" aria-hidden />
                    {randomizing
                      ? "نختار لكم عوالم…"
                      : selectedCount === OCCURRENCE_COUNT
                        ? "بدّل الاختيار عشوائيًا"
                        : "اختر لنا عشوائي"}
                  </button>
                )}
              </div>
              {/* Room for the count stickers, which stand above the planets. */}
              <div className="h-10" />

              {query.isLoading ? (
                <CardSkeletons count={4} />
              ) : query.isError ? (
                <JourneyError
                  title="تعذر تحميل العوالم"
                  description="تأكد من اتصالك وجرّب مرة ثانية."
                  onRetry={() => void query.refetch()}
                  retrying={query.isFetching}
                />
              ) : worlds.length ? (
                <>
                  {/* Active Worlds as circular portals — all of them, still exactly-3 to select. */}
                  {/* A wrap that centres, not a fixed four-column grid. Five Worlds in four
                      columns left the fifth alone at the row's start with three columns of
                      white beside it, and the same happened again below. The basis is
                      small enough that six Worlds share one row on a desktop: at 17.5%
                      the sixth wrapped alone and left a row of white under the first. */}
                  {/* The column gap is the orbits' clearance: each ring reaches about
                      13px past its card on both sides, so anything much under 40px
                      lets two neighbours' rings touch and the row reads as a chain. */}
                  <ul className="flex list-none flex-wrap justify-center gap-x-10 gap-y-12 [&>li]:basis-[clamp(9rem,15%,12.5rem)]">
                    {worlds.map((world) => {
                      const occurrence = draft.occurrences.find(
                        (item) => item.worldId === world.id,
                      );
                      const order = occurrence
                        ? draft.occurrences.findIndex(
                            (item) => item.worldId === world.id,
                          ) + 1
                        : undefined;
                      return (
                        <li key={world.id} className="w-full">
                          <WorldSelectCard
                            world={world}
                            selected={Boolean(occurrence)}
                            order={order}
                            remaining={remaining.data?.get(world.id)}
                            disabled={
                              selectedCount >= OCCURRENCE_COUNT && !occurrence
                            }
                            onSelect={() =>
                              openWorld(world, occurrence?.occurrenceIndex)
                            }
                            onRemove={
                              occurrence
                                ? () =>
                                    dispatch({
                                      type: "clear-occurrence",
                                      occurrenceIndex:
                                        occurrence.occurrenceIndex,
                                    })
                                : undefined
                            }
                          />
                        </li>
                      );
                    })}
                  </ul>

                  {/* Not open yet — same portal language, plainly muted and
                      unselectable. Nothing renders when the catalog announces
                      nothing, rather than an empty heading over an empty grid. */}
                  {upcoming.length > 0 && (
                    <>
                      <div className="mb-6 mt-12 flex justify-center">
                        <SectionTag
                          tone="white"
                          tilt={-1.5}
                          className="min-h-14 px-6 text-h3"
                        >
                          <h3 className="m-0 font-[inherit]">العوالم القادمة</h3>
                        </SectionTag>
                      </div>
                      <ul
                        className="flex list-none flex-wrap justify-center gap-5 p-0 [&>li]:max-w-[25rem] [&>li]:flex-1 [&>li]:basis-[18.75rem]"
                        data-testid="upcoming-worlds"
                      >
                        {upcoming.map((world, index) => (
                          <li key={world.id} className="w-full">
                            <ComingSoonCard world={world} index={index} />
                          </li>
                        ))}
                      </ul>
                      {PRIMARY_SOCIAL_LINK && (
                        <div
                          data-testid="suggest-world"
                          className={cn(
                            "mx-auto mt-8 flex max-w-[40rem] flex-wrap items-center justify-center gap-x-5 gap-y-3",
                            "rounded-[22px] bg-brand-lavender px-6 py-4 text-center",
                            STICKER.base,
                          )}
                        >
                          <p className="m-0 font-display text-lead font-extrabold text-[hsl(var(--brand-navy))]">
                            في بالك عالم تبي نضيفه بعده؟
                          </p>
                          <a
                            href={PRIMARY_SOCIAL_LINK.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={cn(
                              "inline-flex min-h-11 items-center gap-2 rounded-full bg-[hsl(var(--brand-gold))] px-5",
                              "text-body font-extrabold text-[hsl(var(--brand-navy))]",
                              "transition-transform duration-200 hover:-translate-y-0.5 motion-reduce:transform-none",
                              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--brand-navy))] focus-visible:ring-offset-2",
                              STICKER.small,
                            )}
                          >
                            <Spark className="size-3 shrink-0" />
                            اقترحه علينا في {PRIMARY_SOCIAL_LINK.label}
                            <span dir="ltr">{PRIMARY_SOCIAL_LINK.handle}</span>
                          </a>
                        </div>
                      )}
                    </>
                  )}
                </>
              ) : (
                <EmptyWorlds />
              )}
            </div>
            <WorldSelectionSidebar
              draft={draft}
              submitting={setup.submitting || playNow.preparing}
              onStart={setup.start}
              worlds={worlds}
              selectedCount={selectedCount}
              onEdit={openWorld}
            />
          </div>
        </section>

        <HowToPlaySection />
      </div>
    </JourneyShell>
  );
}

function AkwaanHero({
  preparing,
  disabled,
  onPlayNow,
}: {
  /** «العب الحين» was pressed and its room is being made. */
  preparing: boolean;
  disabled: boolean;
  onPlayNow: () => void;
}) {
  const router = useRouter();
  const [joinOpen, setJoinOpen] = useState(false);
  const [rawCode, setRawCode] = useState("");
  const [codeError, setCodeError] = useState<string>();

  const submitJoinCode = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const code = extractJoinCode(rawCode);
    if (code.length < 4) {
      setCodeError("اكتب كود الغرفة الصحيح (أو الصق رابط الدعوة).");
      return;
    }
    setCodeError(undefined);
    setJoinOpen(false);
    router.push(`/join/live-session/${encodeURIComponent(code)}`);
  };

  return (
    // One block in the middle, not two columns pushed to opposite edges: with
    // `justify-between` on a 1440px container the headline and the logo sat
    // ~400px apart, and once the type scale shrank the headline the gap read
    // as a hole in the page.
    <section className="relative z-10 mx-auto flex w-full max-w-[68rem] flex-wrap items-center justify-center gap-x-16 gap-y-6 px-4 pt-2 sm:px-8">
      {/* Right column. Its inline padding lines the headline up with the header
          logo's edge above it, which is the one alignment the eye checks on a
          page this sparse. It takes the larger share of the spare width so the
          three actions stay on one line at desktop. */}
      <div className="flex max-w-[37.5rem] flex-[2] basis-[28.75rem] flex-col items-start ps-2.5">
        <h1 className="font-display text-display font-black text-[hsl(var(--brand-navy))]">
          {/* The numeral is set in the body face on purpose: the display face
              draws Arabic beautifully and Western digits stiffly, and this
              digit is the first thing on the page. */}
          <span className="font-body font-bold">3</span> عوالم مختلفة
          <br />
          <span className="text-[hsl(var(--brand-purple))]">
            منافسة واحدة
          </span>
        </h1>

        {/* The name opens the lead on purpose. Before this it appeared in the
            server-rendered page only once, in the footer's ©, so Google had
            nothing on the home page to tie «أكوان» to playakwaan.com and showed
            the bare domain in results instead of the name. */}
        <p className="mt-5 max-w-[35rem] text-lead text-brand-slate">
          <b className="font-bold text-[hsl(var(--brand-navy))]">أكوان</b> لعبة
          تحديات جماعية للمّة، مو مجرد أسئلة: كل عالم له تحديه الخاص.{" "}
          <b className="font-bold text-[hsl(var(--brand-navy))]">
            شاشة وحدة للكل
          </b>
          ،{" "}
          <b className="font-bold text-[hsl(var(--brand-navy))]">
            جوال لكل لاعب
          </b>
          ،{" "}
          {/* The waw is inside the bold, not beside it. In Arabic it attaches
              to the word it joins — split out, it renders at the paragraph's
              weight and detaches from «فريق», which reads as a typo. */}
          <b className="font-bold text-[hsl(var(--brand-navy))]">
            وفريق ضد فريق
          </b>
          .
        </p>

        <div className="mt-7 flex flex-wrap items-center gap-3.5">
          <GoldPill
            data-testid="hero-play-now"
            className="gap-2.5 px-8"
            disabled={preparing || disabled}
            aria-busy={preparing}
            onClick={onPlayNow}
          >
            <Play className="size-5 fill-current" aria-hidden />
            {preparing ? "نجهّز لكم…" : "العب الحين"}
          </GoldPill>
          <button
            type="button"
            data-testid="hero-join-code-trigger"
            className={cn(
              "inline-flex min-h-[3.5rem] items-center justify-center gap-2 rounded-full bg-white px-6 font-display text-lead font-extrabold text-[hsl(var(--brand-navy))] transition-transform duration-150 hover:-translate-y-0.5",
              STICKER.base,
            )}
            onClick={() => {
              setCodeError(undefined);
              setJoinOpen(true);
            }}
          >
            <DoorOpen className="size-5" aria-hidden />
            ادخل للغرفة
          </button>
          <Link
            href="/how-to-play"
            className="inline-flex min-h-11 items-center text-body font-bold text-[hsl(var(--brand-navy))] underline decoration-2 underline-offset-4"
          >
            كيف تلعب؟
          </Link>
        </div>
        <a
          href="#worlds"
          data-testid="hero-customise"
          className="mt-3 inline-flex min-h-11 items-center gap-1.5 text-body font-bold text-brand-slate underline decoration-2 underline-offset-4"
        >
          أو اختر عوالمك بنفسك
          <ArrowDown className="size-4" aria-hidden />
        </a>
      </div>

      <Dialog open={joinOpen} onOpenChange={setJoinOpen}>
        <DialogContent dir="rtl" className="max-h-[calc(100dvh/var(--host-zoom,1)_-_2rem)] overflow-y-auto sm:max-w-md">
          <DialogHeader className="text-right sm:text-right">
            <DialogTitle className="font-display text-h3 font-extrabold text-[hsl(var(--brand-navy))]">
              ادخل غرفة المباراة
            </DialogTitle>
            <DialogDescription className="text-body leading-6 text-brand-slate">
              اكتب الكود الظاهر على الشاشة المشتركة، أو الصق رابط الدعوة اللي
              أرسله لك المضيف.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={submitJoinCode} className="mt-2 space-y-4">
            <div className="space-y-2">
              <Input
                dir="ltr"
                autoFocus
                autoComplete="off"
                placeholder="YQ6WBTN"
                aria-label="كود الغرفة"
                data-testid="hero-join-code-input"
                value={rawCode}
                onChange={(event) => {
                  setRawCode(event.target.value);
                  if (codeError) setCodeError(undefined);
                }}
                className="h-12 rounded-2xl border-[3px] border-[hsl(var(--brand-navy))] text-center font-mono text-lg font-black tracking-[0.18em] uppercase"
              />
              {codeError && (
                <p role="alert" className="text-small font-bold text-destructive">
                  {codeError}
                </p>
              )}
            </div>
            <GoldPill
              type="submit"
              data-testid="hero-join-code-submit"
              className="min-h-12 w-full sm:min-h-14"
            >
              ادخل الغرفة
            </GoldPill>
          </form>
        </DialogContent>
      </Dialog>

      {/* Left column: the logo, tilted, orbited by two faces and two sparks.
          Hidden from assistive technology as a group — the wordmark is already
          announced in the header, and a second "أكوان" here is noise. */}
      <div className="relative flex min-h-[20rem] max-w-[28.75rem] flex-1 basis-[22.5rem] items-center justify-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/brand/logo-full.svg"
          alt=""
          aria-hidden="true"
          className="block w-full -rotate-[5deg] select-none"
          draggable={false}
        />
        <FacePlanet
          tone="purple"
          orbited
          className="absolute bottom-0 right-[2%]"
        />
        <FacePlanet tone="gold" className="absolute left-[4%] top-0" />
        <Spark
          className="absolute right-[8%] top-5 size-[1.875rem]"
          fill="hsl(var(--brand-gold))"
        />
        <Spark
          className="absolute bottom-6 left-[20%] size-5"
          fill="hsl(var(--brand-gold))"
        />
      </div>
    </section>
  );
}

/**
 * A little planet with a face, from the identity's cast.
 *
 * Two circles offset by a few pixels give the hard-edged depth the rest of the
 * identity gets from its shadows — the back circle is the shadow.
 */
function FacePlanet({
  tone,
  orbited = false,
  className,
}: {
  tone: "purple" | "gold";
  /** Draw a tilted ring around this one. Reserved for the hero. */
  orbited?: boolean;
  className?: string;
}) {
  const face = tone === "purple" ? "#F7F4ED" : "#1B173B";
  return (
    <span aria-hidden="true" className={cn("relative block", className)}>
      {/* The ring is drawn behind the planet and wider than it, so the planet
          sits ON the orbit rather than inside a circle. Only one face carries
          it: two rings in one hero turn a detail into a pattern, and the eye
          stops reading it as a planet and starts reading it as decoration. */}
      {orbited && (
        <svg
          viewBox="0 0 200 110"
          className="absolute left-1/2 top-1/2 w-[11rem] -translate-x-1/2 -translate-y-1/2"
        >
          <ellipse
            cx="100"
            cy="55"
            rx="94"
            ry="34"
            fill="none"
            stroke="hsl(var(--brand-gold))"
            strokeWidth="2.5"
            transform="rotate(-18 100 55)"
          />
          <circle
            cx="12"
            cy="40"
            r="5"
            fill="hsl(var(--brand-gold))"
            stroke="hsl(var(--brand-navy))"
            strokeWidth="2"
          />
        </svg>
      )}
      <svg
        viewBox="0 0 40 40"
        className={cn(
          "block",
          tone === "purple" ? "size-[5.25rem] -rotate-[10deg]" : "size-16 rotate-12",
        )}
      >
        <circle
          cx="21.5"
          cy="22"
          r="14"
          fill="hsl(var(--brand-navy))"
          stroke="hsl(var(--brand-navy))"
          strokeWidth="4"
        />
        <circle
          cx="19"
          cy="19"
          r="14"
          fill={
            tone === "purple"
              ? "hsl(var(--brand-purple))"
              : "hsl(var(--brand-gold))"
          }
          stroke="hsl(var(--brand-navy))"
          strokeWidth="4"
        />
        <ellipse cx="14.5" cy="18" rx="2.3" ry="3.4" fill={face} />
        <ellipse cx="23.5" cy="18" rx="2.3" ry="3.4" fill={face} />
        <path
          d="M15.5 24.5 Q19 27.5 22.5 24.5"
          fill="none"
          stroke={face}
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}

/**
 * The three steps, as sticker cards.
 *
 * It replaces the small illustration that used to sit in the hero's corner.
 * The drawing said "one screen, many phones" in a picture a visitor had to
 * decode; these say it in three sentences they can read at a glance, which is
 * what the approved design asks for.
 */
const HOW_TO_PLAY = [
  {
    tone: "gold" as const,
    title: "اختاروا 3 عوالم",
    body: "والأحلى على شاشة كبيرة يشوفها الكل.",
  },
  {
    tone: "purple" as const,
    title: "الكل يدخل من جواله",
    body: "امسحوا الكود وانقسموا فريقين.",
  },
  {
    tone: "gold" as const,
    title: "العبوا وشوفوا مين يفوز",
    body: "كل عالم فيه تحدي غير، والمعرفة لحالها ما تكفي.",
  },
];

function HowToPlaySection() {
  return (
    <section className="relative z-10 flex flex-col gap-6 px-4 sm:px-8">
      <div className="flex justify-center">
        <SectionTag tone="gold" tilt={1.5}>
          كيف تلعب
        </SectionTag>
      </div>

      <ol className="flex list-none flex-wrap gap-7 p-0">
        {HOW_TO_PLAY.map((step, index) => (
          <li
            key={step.title}
            className={cn(
              "flex flex-1 basis-[17.5rem] flex-col gap-2.5 rounded-[20px] bg-brand-paper p-6",
              STICKER.raised,
            )}
          >
            <span
              className={cn(
                "inline-grid size-13 place-items-center rounded-full border-[3px] border-[hsl(var(--brand-navy))] text-h3 font-extrabold",
                step.tone === "gold"
                  ? "bg-[hsl(var(--brand-gold))] text-[hsl(var(--brand-navy))]"
                  : "bg-[hsl(var(--brand-purple))] text-brand-paper",
              )}
            >
              {index + 1}
            </span>
            <span className="font-display text-h3 font-extrabold text-[hsl(var(--brand-navy))]">
              {step.title}
            </span>
            <span className="text-body text-[#3D3A5C]">
              {step.body}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

function WorldSelectCard({
  world,
  selected,
  order,
  disabled,
  remaining,
  onSelect,
  onRemove,
}: {
  world: PlayableWorld;
  selected: boolean;
  order?: number;
  disabled: boolean;
  /** Questions this World still owes the player, when we know it. */
  remaining?: number;
  onSelect: () => void;
  onRemove?: () => void;
}) {
  const signature = worldSignatureFromScopes(usePlayableScopes(world.id).data);
  // «ختمته! (كأس) عالم جديد بانتظارك» (owner, 2026-12-11): every question in
  // this World has been played on this account. Said as an achievement, with
  // a nudge to another World — questions are never repeated to refill it.
  const finished = remaining === 0;
  const nameRef = useRef<HTMLSpanElement>(null);
  useFitText(nameRef, world.name);
  return (
    <div className="relative mx-auto flex w-full max-w-[14rem] flex-col items-center gap-2.5">
      <button
        type="button"
        data-world-id={world.id}
        aria-label={world.name}
        aria-pressed={selected}
        disabled={disabled}
        onClick={onSelect}
        style={{ viewTransitionName: `akwaan-world-${world.id}` }}
        className={cn(
          "group flex flex-col items-center gap-2.5 rounded-3xl outline-none",
          "transition-transform duration-200 motion-reduce:transform-none motion-reduce:transition-none",
          "focus-visible:ring-2 focus-visible:ring-[hsl(var(--brand-navy))] focus-visible:ring-offset-4 focus-visible:ring-offset-white",
          "disabled:cursor-not-allowed disabled:opacity-55 disabled:saturate-[.45]",
          selected ? "-translate-y-1" : "hover:-translate-y-1",
        )}
      >
        {/* The bottom padding is the room the picture's own ground shadow
            takes below the planet, so the name never sits on it. */}
        <span className="relative block pb-3">
          <WorldDisc world={world} />

          {/* The count sits on the card's top corner at a tilt, the way a price
              sticker sits on a jar — off the planet, so it hides no landmark,
              and in the same place on every card. Hidden rather than zeroed
              when unknown: a card that says "0 سؤال" to a signed-out visitor
              is a lie about an empty World. */}
          {remaining !== undefined && (
            <span
              data-testid="world-remaining"
              style={{ transform: "rotate(12deg)" }}
              className={cn(
                "absolute -right-5 -top-7 z-10 inline-flex min-h-9 items-baseline gap-1.5",
                "whitespace-nowrap rounded-xl bg-white px-3.5 pt-1 text-small font-bold",
                "text-[hsl(var(--brand-navy))]",
                STICKER.small,
              )}
            >
              {finished ? (
                <span
                  data-testid="world-finished"
                  className="inline-flex items-center gap-1"
                >
                  ختمته!
                  {/* An icon, not the emoji: the interface carries no pictographs. */}
                  <Trophy
                    className="size-4 text-[hsl(var(--brand-gold))]"
                    strokeWidth={2.75}
                    aria-label="كأس"
                  />
                </span>
              ) : (
                <>
                  <span className="text-lead font-extrabold akwaan-numeral">
                    {remaining}
                  </span>
                  سؤال
                </>
              )}
            </span>
          )}

          {/* Selection order, on the opposite corner from the count. */}
          {selected && order && (
            <span className="absolute -top-1 left-2 z-10 grid size-9 place-items-center rounded-full border-[3px] border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-gold))] font-display text-body font-extrabold text-[hsl(var(--brand-navy))]">
              {order}
            </span>
          )}
        </span>
      </button>

      {/* Every caption is the same two rows, so no card in the row is taller
          than another: the name on one line, then the challenge pill's row
          (kept while it loads). The picked Scopes live in the selection bar. */}
      <div
        data-testid="world-caption"
        className="flex w-full flex-col items-center gap-1.5 text-center"
      >
        {/* One line, always whole, at the full size when it fits and stepped
            down only as far as a long name needs («عالم الالعاب الالكترونية»).
            The row keeps the full size's height and seats the name on its
            floor, so every name in the row shares one baseline. */}
        <span
          data-testid="world-name"
          className="flex h-[1lh] w-full items-end justify-center font-display text-h3 font-extrabold text-[hsl(var(--brand-navy))]"
        >
          <span
            ref={nameRef}
            className="block w-full overflow-hidden whitespace-nowrap px-1 text-center"
          >
            {world.name}
          </span>
        </span>
        <span
          data-testid="world-signature"
          className="flex min-h-[1.625rem] items-center justify-center"
        >
          {finished ? (
            <span
              data-testid="world-finished-nudge"
              className="text-small font-bold text-[hsl(var(--brand-navy))]"
            >
              عالم جديد بانتظارك
            </span>
          ) : (
            signature && <ChallengePill>{signature}</ChallengePill>
          )}
        </span>
      </div>

      {selected && onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`إزالة ${world.name}`}
          /* On the planet's lower corner: the top one belongs to the count. */
          className="absolute right-1 top-[9.75rem] z-10 grid size-9 place-items-center rounded-full border-[3px] border-[hsl(var(--brand-navy))] bg-white text-[hsl(var(--brand-navy))] transition-colors duration-200 hover:bg-[hsl(var(--brand-navy)/.06)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--brand-navy))] focus-visible:ring-offset-2"
        >
          <Trash2 className="size-4" />
        </button>
      )}
    </div>
  );
}

function ComingSoonCard({
  world,
}: {
  world: PlayableWorld;
  index: number;
}) {
  // One plate for every World that is not open yet, whatever artwork the
  // admin has already uploaded for it. A World's own picture is its arrival:
  // showing it here made one upcoming card look finished beside the others.
  return (
    <div
      aria-disabled
      data-testid={`upcoming-world-${world.slug}`}
      /* Dashed where a live World is solid: the outline itself says "not yet",
         before the badge is read. No vote button — voting has no backend, and
         a button that does nothing is worse than no button. */
      className="flex w-full items-center gap-4 rounded-[20px] border-2 border-dashed border-brand-dash bg-white px-5 py-[18px]"
    >
      <span
        data-testid="upcoming-world-plate"
        className="relative grid size-[5.25rem] shrink-0 place-items-center overflow-hidden rounded-full border-2 border-dashed border-brand-dash bg-brand-wash"
      >
        <Spark className="size-6 opacity-35" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col items-start gap-2">
        <span className="font-display text-h3 font-extrabold text-[hsl(var(--brand-navy))]">
          {world.name}
        </span>
        <span className="inline-flex min-h-6 items-center rounded-full bg-brand-wash px-2.5 text-small font-bold text-brand-plum">
          قريبًا
        </span>
      </span>
    </div>
  );
}

/**
 * The confirmed World order and the way into setup, always visible beside the
 * World grid rather than repeated below it.
 *
 * It reads the reducer's occurrences directly: entering Focus Mode cannot create
 * a row, while confirming Scopes fills the matching slot. Continuing remains
 * blocked until all three occurrences are confirmed.
 */
function WorldSelectionSidebar({
  draft,
  worlds,
  selectedCount,
  onEdit,
  onStart,
  submitting,
}: {
  draft: MatchSetupDraft;
  worlds: PlayableWorld[];
  selectedCount: number;
  onEdit: (world: PlayableWorld, occurrenceIndex?: number) => void;
  /** Creates the Match and opens its room. */
  onStart: () => void;
  submitting: boolean;
}) {
  const ready = selectedCount === OCCURRENCE_COUNT;
  const left = OCCURRENCE_COUNT - selectedCount;

  return (
    <aside
      /* Under the row rather than beside it, which is where the approved
         design puts it — and where it belongs: the slots fill left to right in
         play order, and a vertical list could not show an order a player is
         meant to read as a sequence.

         Sticky only once a World has been chosen. Before that there is
         nothing in it to follow the player with, and a bar pinned to the foot
         of the screen from the first pixel sat on top of the hero and the
         Worlds themselves. From the first pick on it follows, so a player
         choosing their third World does not have to scroll back to find out
         that they have finished. */
      data-pinned={selectedCount > 0 ? "true" : "false"}
      className={cn(
        selectedCount > 0 && "sticky bottom-4 z-20",
        // One row from a laptop up: count, the three pills, the button at the
        // far (left) end. Only a phone may wrap, and the pills shrink first.
        "flex flex-wrap items-center justify-between gap-x-6 gap-y-3 lg:flex-nowrap",
        "rounded-[22px] bg-brand-lavender px-5 py-3",
        STICKER.base,
      )}
      data-testid="world-selection-sidebar"
      dir="rtl"
      aria-label="العوالم المختارة"
    >
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-[18px] gap-y-2.5 lg:flex-nowrap">
        <span className="inline-flex shrink-0 items-baseline gap-2 font-display text-h3 font-extrabold text-[hsl(var(--brand-navy))]">
          عوالمك{" "}
          {/* Written tight, as «0/3». The mockup spaces the slash out, but a
              test has long pinned this counter as one string, and the spacing
              is not something the identity rests on — the guard is worth more
              than two spaces. */}
          <span
            dir="ltr"
            className="font-body text-body font-bold akwaan-numeral text-brand-slate"
          >
            {selectedCount}/{OCCURRENCE_COUNT}
          </span>
        </span>

        <ol className="m-0 flex min-w-0 flex-1 list-none flex-wrap items-center gap-2.5 p-0 lg:flex-nowrap">
          {draft.occurrences.map((occurrence, index) => {
            const world = worlds.find(
              (entry) => entry.id === occurrence.worldId,
            );
            return (
              <li
                key={occurrence.occurrenceIndex}
                className="min-w-0 max-w-full lg:max-w-[17rem] lg:flex-1"
              >
                {world ? (
                  <span className="flex min-h-14 w-full items-center gap-2.5 rounded-2xl border-[3px] border-[hsl(var(--brand-navy))] bg-white py-0 pe-4 ps-2.5">
                    <span className="grid size-[1.625rem] shrink-0 place-items-center rounded-full bg-[hsl(var(--brand-navy))] text-small font-extrabold text-white">
                      {index + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => onEdit(world, occurrence.occurrenceIndex)}
                      aria-label={`تعديل ${world.name}`}
                      className="flex min-w-0 flex-1 flex-col items-start py-1 text-start focus-visible:outline-none focus-visible:underline"
                    >
                      <span className="max-w-full truncate text-body font-bold leading-snug text-[hsl(var(--brand-navy))]">
                        {world.name}
                      </span>
                      <SelectedScopeNames
                        worldId={world.id}
                        selectedScopeIds={occurrence.selectedScopeIds}
                      />
                    </button>
                  </span>
                ) : (
                  /* The empty slot is dashed and carries its number, so three
                     slots read as three places rather than as one control
                     that has not been used yet. */
                  <span className="flex min-h-14 w-full items-center gap-2.5 rounded-2xl border-[3px] border-dashed border-brand-dash px-4 text-brand-plum">
                    <span className="grid size-[1.625rem] shrink-0 place-items-center rounded-full bg-brand-dash text-small font-extrabold text-[hsl(var(--brand-navy))]">
                      {index + 1}
                    </span>
                    <span className="truncate text-body font-semibold">
                      {index === selectedCount ? "اختر العالم الجاي" : "فاضي"}
                    </span>
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      </div>

      <div className="flex shrink-0 flex-col items-stretch gap-2">
        <GoldPill
          data-testid="worlds-home-start"
          disabled={!ready || submitting}
          onClick={onStart}
          className="min-h-[3.375rem] px-7 text-body sm:min-h-[3.375rem]"
        >
          {/* The disabled label counts down rather than scolding. "باقي عالم
              واحد" tells the player what to do next; "اختر 3 عوالم" repeats
              a rule they are already obeying. */}
          {submitting
            ? "نجهّز الغرفة…"
            : ready
              ? "كمّل لغرفة الانتظار"
              : left === 1
                ? "باقي عالم واحد"
                : left === 2
                  ? "باقي عالمين"
                  : `باقي ${left} عوالم`}
        </GoldPill>
        {draft.issue && (
          <p
            role="alert"
            data-testid="worlds-home-start-error"
            className="max-w-[18rem] text-small font-bold text-foreground"
          >
            {draft.issue.message}
          </p>
        )}
      </div>
    </aside>
  );
}

/**
 * The Scopes picked for a World, as one quiet line under its name in the
 * selection bar: «تركيب وتدوير · اكتشف الخطأ · …». Plain text, no chips —
 * the bar is a summary, not a second picker. Always one line, so the bar
 * keeps its height: it ends in «…» when it runs out of pill, and the full
 * list is the line's title.
 */
function SelectedScopeNames({
  worldId,
  selectedScopeIds,
}: {
  worldId: string;
  selectedScopeIds: string[];
}) {
  const scopes = usePlayableScopes(worldId).data ?? [];
  const names = selectedScopeIds.flatMap((id) => {
    const name = scopes.find((scope) => scope.id === id)?.name;
    return name ? [name] : [];
  });
  if (names.length === 0) return null;
  const line = names.join(" · ");
  return (
    <span
      data-testid="selected-scope-names"
      title={line}
      className="block w-full truncate text-small font-semibold leading-snug text-brand-slate"
    >
      {line}
    </span>
  );
}

/**
 * A World opened over the home page: the page stays where it is, dimmed and
 * out of reach behind, and the World's orbit takes the middle of the screen.
 *
 * It closes the way it opened, the capsules falling back into the World, from
 * the back button, Escape, or a press anywhere that is not a Scope or one of
 * the controls.
 */
function WorldScopeOverlay({
  state,
  selectedScopeIds,
  onSelectedScopeIdsChange,
  onBack,
  onConfirm,
  closing,
}: {
  state: { world: PlayableWorld; occurrenceIndex: number };
  selectedScopeIds: string[];
  onSelectedScopeIdsChange: (ids: string[]) => void;
  onBack: () => void;
  onConfirm: () => void;
  closing: boolean;
}) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const query = usePlayableScopes(state.world.id);
  const scopes = useMemo(
    () =>
      (query.data ?? [])
        .filter(isSelectableScope)
        .slice()
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [query.data],
  );
  const toggle = (scopeId: string) =>
    onSelectedScopeIdsChange(
      selectedScopeIds.includes(scopeId)
        ? selectedScopeIds.filter((id) => id !== scopeId)
        : selectedScopeIds.length < SCOPES_PER_OCCURRENCE
          ? [...selectedScopeIds, scopeId]
          : selectedScopeIds,
    );
  const complete = selectedScopeIds.length === SCOPES_PER_OCCURRENCE;
  const signature = worldSignatureFromScopes(
    usePlayableScopes(state.world.id).data,
  );

  useEffect(() => {
    headingRef.current?.focus();
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
    };
  }, []);

  // On the body, so nothing on the page (the site header included) can sit
  // above it or clip it.
  return createPortal(
    <section
      role="dialog"
      aria-modal="true"
      aria-labelledby="scope-focus-title"
      data-testid="scope-focus-mode"
      className="fixed inset-0 z-[100] flex flex-col"
      onKeyDown={(event) => {
        if (event.key === "Escape") onBack();
      }}
      onClick={(event) => {
        // Anywhere that is not a Scope or a control takes you back.
        const target = event.target as Element;
        if (target.closest("button, a, input, [data-orbit-keep]")) return;
        onBack();
      }}
    >
      <div
        aria-hidden="true"
        className={cn(
          "absolute inset-0 bg-[hsl(var(--brand-navy)/.62)] backdrop-blur-[4px]",
          closing ? "akwaan-orbit-fade-out" : "akwaan-orbit-fade-in",
        )}
      />

      <header
        className={cn(
          "relative mx-auto flex w-full max-w-[1440px] flex-wrap items-start justify-between gap-4 px-5 pt-5 sm:px-8",
          closing ? "akwaan-orbit-fade-out" : "akwaan-orbit-fade-in",
        )}
      >
        <div className="flex min-w-0 flex-col gap-1.5">
          <h1
            ref={headingRef}
            id="scope-focus-title"
            tabIndex={-1}
            className="font-display text-h2 font-black text-white outline-none"
          >
            اختر نطاقات{" "}
            <span className="text-[hsl(var(--brand-gold))]">
              {state.world.name}
            </span>
          </h1>
          <p className="text-body text-white/80">
            حدد النطاقات اللي تبغون تدخل في المباراة.
          </p>
          {signature && (
            <span data-orbit-keep className="self-start">
              <ChallengePill>{signature}</ChallengePill>
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onBack}
          className={cn(
            "inline-flex min-h-11 items-center gap-2 rounded-[14px] bg-white px-4 text-body font-bold text-[hsl(var(--brand-navy))] transition-transform duration-150 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[hsl(var(--brand-gold))]",
            STICKER.small,
          )}
        >
          <ArrowLeft className="size-[18px] rotate-180" aria-hidden />
          رجوع للعوالم
        </button>
      </header>

      <div className="relative min-h-0 flex-1 px-3 py-2">
        {query.isLoading ? (
          <p className="grid h-full place-items-center text-body font-bold text-white">
            نجهز النطاقات...
          </p>
        ) : query.isError ? (
          <div data-orbit-keep className="mx-auto mt-10 max-w-md">
            <JourneyError
              title="تعذر تحميل النطاقات"
              description="تأكد من اتصالك وجرّب مرة ثانية."
              onRetry={() => void query.refetch()}
              retrying={query.isFetching}
            />
          </div>
        ) : scopes.length ? (
          <ScopeOrbit
            world={state.world}
            scopes={scopes}
            selectedScopeIds={selectedScopeIds}
            complete={complete}
            onToggle={toggle}
            closing={closing}
            fit="box"
            tone="dark"
          />
        ) : (
          <p
            data-orbit-keep
            className="mx-auto mt-10 max-w-md rounded-[22px] border-2 border-dashed border-brand-dash bg-white p-10 text-center text-small text-brand-slate"
          >
            ما فيه نطاقات جاهزة في هالعالم للحين.
          </p>
        )}
      </div>

      <div
        className={cn(
          "relative mx-auto w-full max-w-5xl px-4 pb-5",
          closing ? "akwaan-orbit-fade-out" : "akwaan-orbit-fade-in",
        )}
      >
        <ScopeTray
          scopes={scopes}
          selectedScopeIds={selectedScopeIds}
          onToggle={toggle}
          status={
            <span
              data-testid="scope-count"
              className="text-body font-bold text-[hsl(var(--brand-navy))]"
            >
              <span className="akwaan-numeral text-h3 font-extrabold">
                {selectedScopeIds.length}
              </span>{" "}
              من {SCOPES_PER_OCCURRENCE} مختارة
            </span>
          }
          action={
            <GoldPill
              disabled={!complete}
              onClick={onConfirm}
              className="min-h-12 px-6 text-body shadow-[4px_5px_0_hsl(var(--brand-navy))] sm:min-h-12"
            >
              تأكيد النطاقات
            </GoldPill>
          }
        />
      </div>
    </section>,
    document.body,
  );
}

export function CardSkeletons({
  count,
}: {
  count: number;
  className?: string;
  columns?: "featured" | "grid";
}) {
  return (
    <div className="grid grid-cols-2 gap-5 sm:grid-cols-4">
      {Array.from({ length: count }, (_, index) => (
        <div
          key={index}
          className="aspect-square animate-pulse rounded-full border bg-card"
        />
      ))}
    </div>
  );
}

export function EmptyWorlds({
  isAuthenticated: _isAuthenticated,
}: {
  isAuthenticated?: boolean;
}) {
  return (
    <div className="rounded-3xl border bg-card p-10 text-center">
      <p className="text-lead font-black">لا توجد عوالم متاحة بعد</p>
      <p className="mt-2 text-small text-muted-foreground">
        سيظهر هنا كل عالم فور تفعيله.
      </p>
    </div>
  );
}
