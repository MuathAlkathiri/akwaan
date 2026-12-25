"use client";

import { LaunchAllowance } from "@/features/entitlements/components/launch-allowance";
import { OutOfMatchesDialog } from "@/features/entitlements/components/out-of-matches-dialog";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { LookButton } from "@/components/look/look-button";
import { LookStage } from "@/components/look/look-stage";
import {
  SCOPES_PER_OCCURRENCE,
  createDraft,
  type DraftOccurrence,
} from "@/features/match-setup/state/match-setup-draft";
import { useMatchSetup } from "@/features/match-setup/state/use-match-setup";
import { cn } from "@/lib/utils";
import { HomeAllChallenges } from "./home/home-all-challenges";
import {
  challengesOnTheWay,
  homeChallenges,
  signatureOf,
} from "./home/home-challenges";
import { HomeComing } from "./home/home-coming";
import { HomeHero } from "./home/home-hero";
import { HomeHow } from "./home/home-how";
import {
  HomeWorlds,
  HomeWorldsHeading,
  WorldsLoading,
  useSignatures,
} from "./home/home-worlds";
import { JOIN_BY_CODE_EVENT } from "./home/join-by-code-link";
import { JoinRoomDialog } from "./home/join-room-dialog";
import styles from "./home/worlds-home.module.css";
import { JourneyError } from "./journey-error";
import { PlayNowLayer } from "./play-now-layer";
import { ScopeOrbit, ScopeTray } from "./scope-orbit";
import { useMatchPick } from "../hooks/use-match-pick";
import { usePlayNow } from "../hooks/use-play-now";
import { usePlayableScopes, usePlayableWorlds } from "../hooks/use-player-catalog";
import { playableWorlds, upcomingWorlds } from "../utils/featured-worlds";
import { motionAllowed } from "../utils/motion";
import { isSelectableScope } from "../utils/scopes";
import type { PlayableWorld } from "../types";
import { useWorldRemaining } from "../api/world-remaining";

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
  const [signatures, onSignature] = useSignatures();
  const challenges = homeChallenges(worlds, signatures);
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
  const [joinOpen, setJoinOpen] = useOpenFromJoinLink();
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

  const leaveForWorlds = () => {
    afterPlayNow.current = "worlds";
    playNow.close();
  };
  const customiseDrawn = (occurrences: DraftOccurrence[]) => {
    dispatch({ type: "restore", draft: { ...createDraft(), occurrences } });
    leaveForWorlds();
  };

  return (
    <div
      ref={pageRef}
      aria-hidden={covered ? true : undefined}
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
      <JoinRoomDialog open={joinOpen} onOpenChange={setJoinOpen} />
      <LookStage glow="transparent" className={styles.page}>
        <LaunchAllowance className="mb-0 bg-transparent sm:mb-0" />
        <HomeHero
          challenges={challenges}
          disabled={setup.submitting}
          onPlayNow={playNow.play}
          joinHere={isAuthenticated}
          onJoin={() => setJoinOpen(true)}
        />
        <HomeHow />
        <section
          id="worlds"
          aria-labelledby="worlds-title"
          className={styles.worlds}
        >
          <HomeWorldsHeading />
          {query.isLoading ? (
            <WorldsLoading />
          ) : query.isError ? (
            <div className={styles.notice}>
              <JourneyError
                title="تعذر تحميل العوالم"
                description="تأكد من اتصالك وجرّب مرة ثانية."
                onRetry={() => void query.refetch()}
                retrying={query.isFetching}
              />
            </div>
          ) : worlds.length ? (
            <HomeWorlds
              worlds={worlds}
              signatures={signatures}
              remaining={remaining.data}
              onSignature={onSignature}
              draft={draft}
              restored={setup.restored}
              covered={covered}
              submitting={setup.submitting}
              onOpen={openWorld}
              onRemove={(occurrenceIndex) =>
                dispatch({ type: "clear-occurrence", occurrenceIndex })
              }
              onStart={setup.start}
            />
          ) : (
            <div className={styles.notice}>
              <EmptyWorlds />
            </div>
          )}
        </section>
        <HomeAllChallenges
          challenges={[...challenges, ...challengesOnTheWay(upcoming)]}
        />
        {upcoming.length > 0 && <HomeComing upcoming={upcoming} />}
      </LookStage>
    </div>
  );
}

/**
 * «ادخل بالكود بدون حساب» on the login page and «ادخل بكود» in the header land
 * here with `?join=1`: the code box opens at once, and the flag leaves the
 * address so a refresh or a shared link does not open it again.
 */
function useOpenFromJoinLink() {
  const state = useState(false);
  const [, setOpen] = state;
  useEffect(() => {
    const open = () => setOpen(true);
    window.addEventListener(JOIN_BY_CODE_EVENT, open);
    return () => window.removeEventListener(JOIN_BY_CODE_EVENT, open);
  }, [setOpen]);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("join") !== "1") return;
    setOpen(true);
    params.delete("join");
    const rest = params.toString();
    window.history.replaceState(
      window.history.state,
      "",
      `${window.location.pathname}${rest ? `?${rest}` : ""}${window.location.hash}`,
    );
  }, [setOpen]);
  return state;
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
  const signature = signatureOf(query.data);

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
          "absolute inset-0 bg-[#1e1e22]/[0.97]",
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
            className="text-display font-normal text-white outline-none [font-family:var(--look-title-font)]"
          >
            اختر نطاقات{" "}
            <span className="text-[color:var(--look-gold)]">
              {state.world.name}
            </span>
          </h1>
          <p className="text-body text-white/80">
            حدد النطاقات اللي تبغون تدخل في المباراة.
          </p>
          {signature && (
            <span data-orbit-keep className="self-start">
              <span className="rounded-full bg-[var(--look-gold)] px-3.5 pb-1.5 pt-0.5 text-body font-extrabold text-[color:var(--look-ink)]">
                {signature.name}
              </span>
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-11 items-center gap-2 rounded-[14px] bg-[var(--look-cream)] px-4 text-body font-bold text-[color:var(--look-ink)] transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--look-gold)]"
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
            className="mx-auto mt-10 max-w-md rounded-[22px] bg-[var(--look-cream)] p-10 text-center text-body text-[#4a4668]"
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
            <LookButton disabled={!complete} onClick={onConfirm}>
              تأكيد النطاقات
            </LookButton>
          }
        />
      </div>
    </section>,
    document.body,
  );
}

export function EmptyWorlds() {
  return (
    <div className="rounded-3xl bg-[var(--look-surface-3)] p-10 text-center">
      <p className="text-lead font-black">لا توجد عوالم متاحة بعد</p>
      <p className="mt-2 text-small text-[color:var(--look-on-soft)]">
        سيظهر هنا كل عالم فور تفعيله.
      </p>
    </div>
  );
}
