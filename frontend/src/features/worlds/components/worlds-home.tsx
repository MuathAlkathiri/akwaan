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
  HelpCircle,
  Play,
  Trash2,
  Trophy,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { LobbyMonster } from "@/features/live-game-session/match/components/lobby-team-characters";
import {
  OCCURRENCE_COUNT,
  SCOPES_PER_OCCURRENCE,
  createDraft,
  type DraftOccurrence,
  type MatchSetupDraft,
} from "@/features/match-setup/state/match-setup-draft";
import { trackEvent } from "@/lib/analytics";
import { useMatchSetup } from "@/features/match-setup/state/use-match-setup";
import { extractJoinCode } from "@/lib/share";
import { SOCIAL_LINKS } from "@/lib/social";
import { cn } from "@/lib/utils";
import { JourneyShell } from "./journey-shell";
import { JourneyError } from "./journey-error";
import { PlayNowLayer } from "./play-now-layer";
import { ScopeOrbit, ScopeTray } from "./scope-orbit";
import { useMatchPick } from "../hooks/use-match-pick";
import { usePlayNow } from "../hooks/use-play-now";
import { usePlayableScopes, usePlayableWorlds } from "../hooks/use-player-catalog";
import { worldSignatureFromScopes } from "../utils/world-signature";
import { playableWorlds, upcomingWorlds } from "../utils/featured-worlds";
import { motionAllowed } from "../utils/motion";
import { isSelectableScope } from "../utils/scopes";
import type { PlayableWorld } from "../types";
import { ChallengePill, STICKER } from "@/components/akwaan/sticker";
import { WorldDisc, discTint } from "./world-disc";
import { getMediaUrl } from "@/lib/api/media-url";
import { useFitText } from "./scope-capsule";
import { useAuth } from "@/components/auth/auth-provider";
import { useWorldRemaining } from "../api/world-remaining";
import { SocialIcon } from "@/components/akwaan/social-icon";
import { GoldPill, Spark } from "@/components/akwaan/sticker";
import { SectionTag } from "@/components/akwaan/sticker";
import { PAGE_RAYS } from "@/components/akwaan/page-banner";

/** How long the orbit takes to fall back into its World before the overlay leaves. */
const ORBIT_CLOSE_MS = 320;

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
  // The orbit closes with an animation; the overlay leaves once it has played.
  const [closing, setClosing] = useState(false);
  const closeTimer = useRef<number | undefined>(undefined);
  const returnFocusWorldId = useRef<string | undefined>(undefined);

  const pick = useMatchPick(worlds, isAuthenticated);
  const playNow = usePlayNow({
    catalogue: query.isSuccess
      ? "ready"
      : query.isError
        ? "failed"
        : "loading",
    reloadCatalogue: async () => (await query.refetch()).isSuccess,
    pick,
    launch: setup.launch,
  });
  const covered = Boolean(focusedWorld || playNow.layer);
  // Where the host goes once the «هذي عوالمكم» layer has left: back to the
  // button, or down to the Worlds. Acted on after it closes, because until
  // then the page is inert and can neither take focus nor scroll.
  const afterPlayNow = useRef<"button" | "worlds">("button");
  const playNowOpen = useRef(false);

  // While something is open over it the page is still drawn, out of reach.
  const pageRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const page = pageRef.current;
    if (!page) return;
    if (covered) page.setAttribute("inert", "");
    else page.removeAttribute("inert");
  }, [covered]);
  useEffect(() => {
    if (playNow.layer) {
      playNowOpen.current = true;
      return;
    }
    if (!playNowOpen.current) return;
    playNowOpen.current = false;
    const destination = afterPlayNow.current;
    afterPlayNow.current = "button";
    // The out-of-matches dialog has taken over, focus included.
    if (playNow.outOfMatches) return;
    document
      .getElementById(
        destination === "worlds" ? "worlds-title" : "hero-play-now",
      )
      ?.focus({ preventScroll: true });
    if (destination === "worlds") scrollToWorlds();
  }, [playNow.layer, playNow.outOfMatches]);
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

  const leaveForWorlds = () => {
    afterPlayNow.current = "worlds";
    playNow.close();
  };
  const customiseDrawn = (occurrences: DraftOccurrence[]) => {
    dispatch({ type: "restore", draft: { ...createDraft(), occurrences } });
    leaveForWorlds();
  };

  return (
    // `clip`, not `hidden`: the planets' artwork reaches past the page's edge
    // on a phone, and clipping keeps the selection bar sticky.
    <div
      ref={pageRef}
      aria-hidden={covered ? true : undefined}
      className="overflow-x-clip"
    >
      {/* All of these open on the body, outside this page. */}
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
      {playNow.layer && (
        <PlayNowLayer
          state={playNow.layer}
          worlds={worlds}
          onStart={() => void playNow.start()}
          onCustomise={customiseDrawn}
          onChooseYourself={leaveForWorlds}
          onRetry={() => void playNow.retry()}
          onClose={playNow.close}
        />
      )}
      {playNow.outOfMatches && (
        <OutOfMatchesDialog open onOpenChange={playNow.setOutOfMatches} />
      )}
      {/* Outside the shell, whose padding and width would keep it from
          running edge to edge under the header. */}
      <LaunchAllowance />
      {/* The hero stands on rays turning round the logo, edge to edge, and
          ends on a navy rule that the «اختر عوالمك» tag sits across. */}
      <div
        data-testid="home-hero-band"
        className="relative isolate overflow-hidden border-b-[2.5px] border-[#1B173B] bg-[#F5F2FD] px-4 pt-5 sm:px-6 lg:px-8"
      >
        <div className="mx-auto max-w-[1440px]">
          <AkwaanHero disabled={setup.submitting} onPlayNow={playNow.play} />
          <div className="relative z-10 flex justify-center pb-[52px]">
            <a
              href="#worlds"
              data-testid="hero-customise"
              className="inline-flex min-h-11 items-center gap-2 font-body text-base font-bold text-[#4A5468] underline-offset-4 transition-colors hover:text-brand-navy hover:underline"
            >
              أو اختر عوالمك بنفسك
              <ArrowDown className="size-[1.125rem]" aria-hidden />
            </a>
          </div>
        </div>
      </div>
      <JourneyShell className="max-w-[1280px]">
        <section
          id="worlds"
          aria-labelledby="worlds-title"
          className="relative -mt-[3.3rem] scroll-mt-24 font-body"
        >
          <div className="flex flex-col gap-8">
            <div className="min-w-0" dir="rtl">
              <div className="flex flex-col items-center">
                <SectionTag
                  tone="purple"
                  tilt={-2}
                  className={HOME_TAG}
                >
                  <h2
                    id="worlds-title"
                    tabIndex={-1}
                    className="m-0 font-[inherit] outline-none"
                  >
                    اختر عوالمك
                  </h2>
                </SectionTag>
                <p className="mb-[22px] mt-[18px] text-center text-[17px] text-[#4A5468] sm:text-[19px]">
                  اختر 3 عوالم، وبنلعبها بنفس ترتيبك.
                </p>
              </div>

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
                  <ul className="m-0 grid list-none grid-cols-[repeat(auto-fit,minmax(min(100%,150px),1fr))] gap-x-[18px] gap-y-6 p-0">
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
                        <li key={world.id} className="min-w-0">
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
                </>
              ) : (
                <EmptyWorlds />
              )}
            </div>
            <WorldSelectionSidebar
              draft={draft}
              submitting={setup.submitting}
              onStart={setup.start}
              worlds={worlds}
              selectedCount={selectedCount}
              onEdit={openWorld}
            />
          </div>
        </section>

        <HowToPlaySection />
        {upcoming.length > 0 && <UpcomingWorlds upcoming={upcoming} />}
      </JourneyShell>
    </div>
  );
}

/** The box the hero's two main actions share, so they can never differ in size. */
const HERO_ACTION =
  "min-h-[4.125rem] flex-1 basis-[13rem] gap-3 whitespace-nowrap px-6 sm:min-h-[4.125rem]";

function AkwaanHero({
  disabled,
  onPlayNow,
}: {
  disabled: boolean;
  onPlayNow: () => void;
}) {
  const router = useRouter();
  const [joinOpen, setJoinOpen] = useState(false);
  const [rawCode, setRawCode] = useState("");
  const [codeError, setCodeError] = useState<string>();

  // «ادخل بالكود بدون حساب» on the login page lands here with `?join=1`: the
  // code box opens at once, and the flag leaves the address so a refresh or a
  // shared link does not open it again.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("join") !== "1") return;
    setJoinOpen(true);
    params.delete("join");
    const rest = params.toString();
    window.history.replaceState(
      window.history.state,
      "",
      `${window.location.pathname}${rest ? `?${rest}` : ""}${window.location.hash}`,
    );
  }, []);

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
    // One block in the middle, not two columns pushed to opposite edges. The
    // text comes first in the markup and the wrap is reversed, so on a phone
    // the logo stands above the headline. The shell already pads the top by
    // 1.25rem, which is taken off here.
    <section className="relative z-10 mx-auto flex w-full max-w-[75rem] flex-wrap-reverse items-center justify-center gap-[clamp(1.25rem,5vw,4.5rem)] px-2 pb-[clamp(1.5rem,3vw,2.5rem)] pt-[calc(clamp(1.25rem,5vw,4.5rem)_-_1.25rem)] sm:px-0">
      <div className="flex min-w-0 max-w-[35rem] flex-1 basis-[21.25rem] flex-col gap-[clamp(1rem,2vw,1.5rem)]">
        <h1 className="akwaan-logo-title text-[clamp(2.75rem,4.7vw,4.125rem)] leading-[1.4]">
          3 عوالم مختلفة
          <br />
          {/* The palette's light purple: the brand's own is too heavy inside
              the navy outline. */}
          <span className="text-[hsl(var(--lobby-line))]">منافسة واحدة</span>
        </h1>

        {/* The name opens the lead on purpose: it is what ties «أكوان» to
            playakwaan.com in a search result, rather than the bare domain. */}
        <p className="text-[clamp(1.0625rem,1.5vw,1.25rem)] leading-[1.75] text-brand-slate">
          <b className="font-bold text-brand-navy">أكوان</b> لعبة تحديات جماعية
          للمّة، وكل عالم له تحديه الخاص.{" "}
          <b className="font-bold text-brand-navy md:block">
            شاشة وحدة للكل، جوال لكل لاعب، وفريق ضد فريق.
          </b>
        </p>

        {/* Two equal actions, side by side where both fit and a full row each
            on a phone. The end padding is the width of their hard shadow. */}
        <div className="mt-2 flex flex-wrap gap-5 pe-1.5">
          <GoldPill
            id="hero-play-now"
            data-testid="hero-play-now"
            className={cn(HERO_ACTION, "text-[1.375rem]")}
            disabled={disabled}
            onClick={onPlayNow}
          >
            <Play className="size-5 fill-current" aria-hidden />
            العب الحين
          </GoldPill>
          <button
            type="button"
            data-testid="hero-join-code-trigger"
            className={cn(
              "inline-flex items-center justify-center rounded-full bg-white font-display text-[1.25rem] font-extrabold text-brand-navy transition-transform duration-150 hover:-translate-y-0.5",
              HERO_ACTION,
              STICKER.base,
            )}
            onClick={() => {
              setCodeError(undefined);
              setJoinOpen(true);
            }}
          >
            <DoorOpen className="size-[1.375rem]" aria-hidden />
            ادخل للغرفة
          </button>
        </div>
        {/* The free trial: one player against «مقمق», no account. Smaller than
            the two actions above, which start the real game. */}
        <Link
          href="/try"
          data-testid="hero-solo-trial"
          onClick={() => trackEvent("demo_cta_click")}
          // A middle click opens a new tab without firing `click`.
          onAuxClick={(event) => {
            if (event.button === 1) trackEvent("demo_cta_click");
          }}
          className="me-1.5 flex min-h-[3.375rem] items-center justify-center gap-3 rounded-full border-[2.5px] border-brand-navy bg-white px-6 py-2 text-brand-navy shadow-[4px_5px_0_hsl(var(--brand-navy))] transition-transform duration-150 hover:-translate-y-0.5"
        >
          <LobbyMonster className="h-11 w-auto shrink-0" />
          <span className="flex min-w-0 flex-col text-start">
            <b className="text-[1.125rem] leading-7">العب ضد مقمق</b>
            <span className="text-small leading-5 text-brand-slate">
              تجربة لحالك، بدون تسجيل
            </span>
          </span>
        </Link>
        <Link
          href="/how-to-play"
          data-testid="hero-how-to-play"
          className="me-1.5 mt-1 flex min-h-[3.375rem] items-center justify-center gap-2.5 rounded-full border-[2.5px] border-brand-navy bg-[#F4F1FD] px-6 py-2 text-body text-brand-navy shadow-[4px_5px_0_hsl(var(--brand-navy))] transition-transform duration-150 hover:-translate-y-0.5"
        >
          <HelpCircle
            className="size-[1.375rem] shrink-0 text-brand-purple"
            aria-hidden
          />
          <span>
            أول مرة تلعب؟ <b className="text-lobby-card-2">شوف كيف تلعب</b>
          </span>
        </Link>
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
                className="h-12 rounded-2xl border-[3px] border-[hsl(var(--brand-navy))] text-center text-lg font-black tracking-[0.18em] uppercase"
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
          On a phone the logo stands alone: at that size they would cover it.
          Hidden from assistive technology as a group — the wordmark is already
          announced in the header, and a second "أكوان" here is noise. */}
      <div className="relative flex min-w-0 max-w-[14.375rem] flex-1 basis-[18.75rem] items-center justify-center md:max-w-[33.75rem]">
        {/* The rays turn round the logo, far past the band, which clips them. */}
        <span
          aria-hidden="true"
          data-testid="hero-rays"
          className="pointer-events-none absolute left-1/2 top-1/2 -z-10 size-[4400px] -translate-x-1/2 -translate-y-1/2"
          style={{ backgroundImage: PAGE_RAYS("50% 50%") }}
        />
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
          className="absolute bottom-0 right-[2%] max-md:hidden"
        />
        <FacePlanet tone="gold" className="absolute left-[4%] top-0 max-md:hidden" />
        <Spark
          className="absolute right-[8%] top-5 size-[1.875rem] max-md:hidden"
          fill="hsl(var(--brand-gold))"
        />
        <Spark
          className="absolute bottom-6 left-[20%] size-5 max-md:hidden"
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

/** The section tags of the home page, at the design's size. */
const HOME_TAG =
  "min-h-0 rounded-[14px] border-[2.5px] px-7 pb-[7px] pt-[5px] text-[23px] leading-[40px] sm:text-[27px] sm:leading-[46px]";

/**
 * The three steps, as three purple cards that darken step by step, each
 * leaning a little its own way.
 */
const HOW_TO_PLAY = [
  {
    title: (
      <>
        اختاروا <span className="font-body text-[0.9em] font-bold">3</span> عوالم
      </>
    ),
    key: "pick",
    body: "والأحلى على شاشة كبيرة يشوفها الكل.",
    fill: "#6A4FC9",
    tilt: 1,
  },
  {
    title: "الكل يدخل من جواله",
    key: "join",
    body: "امسحوا الكود وانقسموا فريقين.",
    fill: "#57429F",
    tilt: -0.7,
  },
  {
    title: "العبوا وشوفوا مين يفوز",
    key: "play",
    body: "كل عالم فيه تحدي غير، والمعرفة لحالها ما تكفي.",
    fill: "#3F3177",
    tilt: -1.2,
  },
];

function HowToPlaySection() {
  return (
    <section
      id="how"
      className="relative z-10 mt-[60px] flex flex-col items-center font-body"
    >
      <SectionTag tone="gold" tilt={-2} className={HOME_TAG}>
        <h2 className="m-0 font-[inherit]">كيف تلعب</h2>
      </SectionTag>

      <ol className="m-0 mt-[34px] grid w-full list-none grid-cols-[repeat(auto-fit,minmax(min(100%,320px),1fr))] gap-[22px] p-0">
        {HOW_TO_PLAY.map((step, index) => (
          <li
            key={step.key}
            style={{ background: step.fill, transform: `rotate(${step.tilt}deg)` }}
            className="box-border flex min-w-0 items-center gap-[18px] rounded-[22px] border-[3px] border-[#CFC5F0] px-6 pb-6 pt-5 text-white outline outline-[2.5px] outline-[#1B173B]"
          >
            <span className="box-border size-[60px] flex-none rounded-full border-[3px] border-[#1B173B] bg-[#D9B168] text-center font-body text-[29px] font-bold leading-[54px] text-[#1B173B]">
              {index + 1}
            </span>
            <span className="min-w-0">
              <strong className="block font-display text-[22px] font-extrabold leading-[38px]">
                {step.title}
              </strong>
              <span className="text-[17px] leading-[27px]">{step.body}</span>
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
    <div
      data-testid="world-card"
      className="relative mx-auto flex w-full max-w-[12.5rem] flex-col items-center gap-1"
    >
      <div className="relative w-full">
      <button
        type="button"
        data-world-id={world.id}
        aria-label={world.name}
        aria-pressed={selected}
        disabled={disabled}
        onClick={onSelect}
        style={{ viewTransitionName: `akwaan-world-${world.id}` }}
        className={cn(
          "group flex w-full flex-col items-center rounded-3xl outline-none",
          "transition-transform duration-200 motion-reduce:transform-none motion-reduce:transition-none",
          "focus-visible:ring-2 focus-visible:ring-[hsl(var(--brand-navy))] focus-visible:ring-offset-4 focus-visible:ring-offset-white",
          "disabled:cursor-not-allowed disabled:opacity-55 disabled:saturate-[.45]",
          selected ? "-translate-y-1" : "hover:-translate-y-1",
        )}
      >
        {/* The bottom padding is the room the picture's own ground shadow
            takes below the planet, so the name never sits on it. */}
        <span className="relative block w-full">
          <WorldDisc
            world={world}
            className="aspect-square size-auto w-full"
          />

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
                "absolute left-[52%] top-[2%] z-10 inline-flex items-baseline gap-1",
                "whitespace-nowrap rounded-[10px] border-[2.5px] border-[#1B173B] bg-white px-3 py-0.5 font-body text-[15px] font-bold leading-[26px]",
                "text-[#1B173B] shadow-[3px_4px_0_#1B173B]",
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
                  <span className="akwaan-numeral">{remaining}</span>
                  سؤال
                </>
              )}
            </span>
          )}

          {/* Selection order, on the opposite corner from the count. */}
          {/* The play order, on the planet itself. */}
          {selected && order && (
            <span className="absolute left-1/2 top-1/2 z-10 box-border size-[62px] -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-[#1B173B] bg-[#D9B168] text-center font-body text-[30px] font-bold leading-[56px] text-[#1B173B] shadow-[4px_5px_0_#1B173B]">
              {order}
            </span>
          )}
        </span>
      </button>
      {selected && onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`إزالة ${world.name}`}
          /* On the planet's lower corner: the top one belongs to the count. */
          className="absolute bottom-[6%] right-[4%] z-10 grid size-9 place-items-center rounded-full border-[3px] border-[hsl(var(--brand-navy))] bg-white text-[hsl(var(--brand-navy))] transition-colors duration-200 hover:bg-[hsl(var(--brand-navy)/.06)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--brand-navy))] focus-visible:ring-offset-2"
        >
          <Trash2 className="size-4" />
        </button>
      )}
      </div>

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
          className="flex h-8 w-full items-end justify-center font-display text-lg font-extrabold leading-8 text-[#1B173B]"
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

    </div>
  );
}

/**
 * «عوالم جاية»: the Worlds the catalogue announces but has not opened, as
 * dashed names, and the invitation to suggest the next one. A World's own
 * picture is its arrival, so none is shown here.
 */
function UpcomingWorlds({ upcoming }: { upcoming: PlayableWorld[] }) {
  return (
    <section
      aria-labelledby="upcoming-title"
      className="relative z-10 mt-16 flex flex-col items-center gap-5 text-center font-body"
    >
      <h2
        id="upcoming-title"
        className="m-0 font-display text-[22px] font-extrabold leading-10 text-[#1B173B]"
      >
        عوالم جاية
      </h2>
      <ul
        data-testid="upcoming-worlds"
        className="m-0 flex list-none flex-wrap justify-center gap-3 p-0"
      >
        {upcoming.map((world) => (
          <li
            key={world.id}
            data-testid={`upcoming-world-${world.slug}`}
            className="whitespace-nowrap rounded-full border-2 border-dashed border-[#A99FE0] bg-[#F4F1FD] px-[18px] font-display text-base font-extrabold leading-10 text-[#1B173B]"
          >
            {world.name}
          </li>
        ))}
      </ul>
      {SOCIAL_LINKS.length > 0 && (
        <div
          data-testid="suggest-world"
          className="flex flex-wrap items-center justify-center gap-x-3.5 gap-y-3"
        >
          <strong className="text-[17px] text-[#1B173B]">
            في بالك عالم تبينا نضيفه؟ قول لنا
          </strong>
          {SOCIAL_LINKS.map((link, index) => (
            <a
              key={link.id}
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`اقترحه علينا في ${link.label} ${link.handle}`}
              className={cn(
                "box-border inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-full border-[2.5px] border-[#1B173B] px-[18px] text-base font-bold text-[#1B173B] no-underline shadow-[3px_4px_0_#1B173B]",
                index === 0 ? "bg-[#D9B168]" : "bg-white",
                "transition-transform duration-200 hover:-translate-y-0.5 motion-reduce:transform-none",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--brand-navy))] focus-visible:ring-offset-2",
              )}
            >
              <SocialIcon platform={link.id} />
              {link.label}
            </a>
          ))}
        </div>
      )}
    </section>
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
      /* Under the row, slots filling in play order. Sticky only once a World
         has been chosen, so it follows a player picking their third World.
         On a phone it becomes three circles and the button, and while picking
         it stands across the foot of the screen. */
      data-pinned={selectedCount > 0 ? "true" : "false"}
      className={cn(
        selectedCount > 0 && "sticky bottom-0 z-20 sm:bottom-4",
        "mt-[30px] box-border flex flex-wrap items-center justify-between gap-x-2.5 gap-y-3 max-sm:flex-nowrap sm:gap-x-3.5 lg:flex-nowrap",
        "rounded-[20px] border-[2.5px] border-[#1B173B] bg-[#EAE4FA] px-3.5 py-3.5 min-[380px]:px-[18px] shadow-[6px_7px_0_#1B173B] sm:px-5 sm:py-3",
        selectedCount > 0 &&
          "max-sm:-mx-4 max-sm:rounded-b-none max-sm:border-b-0 max-sm:pb-6 max-sm:shadow-none",
      )}
      data-testid="world-selection-sidebar"
      dir="rtl"
      aria-label="العوالم المختارة"
    >
      {/* Phone: three circles, a World's planet once it is picked. */}
      <span aria-hidden="true" className="flex gap-2 sm:hidden">
        {draft.occurrences.map((occurrence, index) => {
          const world = worlds.find((entry) => entry.id === occurrence.worldId);
          const art = world
            ? getMediaUrl(world.icon?.url) || getMediaUrl(world.banner?.url)
            : "";
          return (
            <span
              key={occurrence.occurrenceIndex}
              className={cn(
                "box-border flex size-[44px] flex-none items-center justify-center overflow-hidden rounded-full min-[380px]:size-[50px] border-[2.5px] border-[#1B173B] font-body text-lg font-bold",
                world ? "bg-white" : "border-dashed bg-transparent",
              )}
            >
              {world ? (
                art ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={art} alt="" className="size-[86%] object-contain" />
                ) : (
                  <span
                    className="block size-[38px] rounded-full"
                    style={{ background: discTint(world.id) }}
                  />
                )
              ) : (
                index + 1
              )}
            </span>
          );
        })}
      </span>

      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3.5 gap-y-2.5 max-sm:hidden lg:flex-nowrap">
        <span className="inline-flex shrink-0 items-baseline gap-2 whitespace-nowrap font-display text-xl font-extrabold leading-10 text-[#1B173B]">
          عوالمك{" "}
          <span dir="ltr" className="text-[17px] font-bold akwaan-numeral">
            {selectedCount}/{OCCURRENCE_COUNT}
          </span>
        </span>

        <ol className="m-0 flex min-w-0 flex-1 list-none flex-wrap items-center gap-3.5 p-0 lg:flex-nowrap">
          {draft.occurrences.map((occurrence, index) => {
            const world = worlds.find(
              (entry) => entry.id === occurrence.worldId,
            );
            return (
              <li
                key={occurrence.occurrenceIndex}
                className="min-w-0 flex-[1_1_170px]"
              >
                {world ? (
                  <span className="box-border flex h-[50px] w-full items-center gap-2.5 rounded-xl border-2 border-[#1B173B] bg-white px-3">
                    <SlotNumber>{index + 1}</SlotNumber>
                    <button
                      type="button"
                      onClick={() => onEdit(world, occurrence.occurrenceIndex)}
                      aria-label={`تعديل ${world.name}`}
                      className="flex min-w-0 flex-1 flex-col items-start text-start focus-visible:underline focus-visible:outline-none"
                    >
                      <span className="max-w-full truncate text-base font-medium leading-snug text-[#1B173B]">
                        {world.name}
                      </span>
                      <SelectedScopeNames
                        worldId={world.id}
                        selectedScopeIds={occurrence.selectedScopeIds}
                      />
                    </button>
                  </span>
                ) : index === selectedCount ? (
                  // The slot the next pick lands in says so outright.
                  <span
                    data-testid="world-slot-next"
                    className="box-border flex h-[50px] w-full items-center gap-2.5 rounded-xl border-2 border-dashed border-[#1B173B] bg-white/70 px-3 text-[#1B173B]"
                  >
                    <SlotNumber>{index + 1}</SlotNumber>
                    <span className="truncate text-base font-bold">
                      اختر العالم {SLOT_ORDINALS[index] ?? index + 1}
                    </span>
                  </span>
                ) : (
                  // Later slots name their place, quietly, rather than «فاضي».
                  <span
                    data-testid="world-slot-later"
                    className="box-border flex h-[50px] w-full items-center gap-2.5 rounded-xl border-2 border-dashed border-[#1B173B]/40 px-3 text-[#1B173B]/60"
                  >
                    <SlotNumber muted>{index + 1}</SlotNumber>
                    <span className="truncate text-base font-medium">
                      العالم {SLOT_ORDINALS[index] ?? index + 1}
                    </span>
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      </div>

      <div className="flex shrink-0 flex-col items-stretch gap-2">
        <button
          type="button"
          data-testid="worlds-home-start"
          disabled={!ready || submitting}
          onClick={onStart}
          className={cn(
            "box-border h-[52px] whitespace-nowrap rounded-full border-[2.5px] border-[#1B173B] px-4 font-display text-base min-[380px]:px-5 min-[380px]:text-[17px] font-extrabold leading-none text-[#1B173B] sm:min-w-[170px] sm:px-6 sm:text-lg",
            ready
              ? "bg-[#D9B168] shadow-[4px_5px_0_#1B173B] transition-transform duration-150 hover:-translate-y-0.5"
              : "bg-white",
            "disabled:cursor-not-allowed",
          )}
        >
          {/* The disabled label counts down rather than scolding. */}
          {submitting
            ? "نجهّز الغرفة…"
            : ready
              ? "كمّل لغرفة الانتظار"
              : left === 1
                ? "باقي عالم"
                : left === 2
                  ? "باقي عالمين"
                  : `باقي ${left} عوالم`}
        </button>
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

/** «اختر العالم الثاني», «العالم الثالث»: a slot's place in play order. */
const SLOT_ORDINALS = ["الأول", "الثاني", "الثالث"];

function SlotNumber({
  children,
  muted = false,
}: {
  children: React.ReactNode;
  muted?: boolean;
}) {
  return (
    <span
      className={cn(
        "size-[26px] flex-none rounded-full text-center font-body text-[15px] font-bold leading-[26px]",
        muted
          ? "bg-[#D9B168]/45 text-[#1B173B]/70"
          : "bg-[#D9B168] text-[#1B173B]",
      )}
    >
      {children}
    </span>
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
