"use client";

import { LaunchAllowance } from "@/features/entitlements/components/launch-allowance";
import { OutOfMatchesDialog } from "@/features/entitlements/components/out-of-matches-dialog";
import { getMiniMatchStatus } from "@/features/mini-match/mini-match.api";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { LookStage } from "@/components/look/look-stage";
import {
  SCOPES_PER_OCCURRENCE,
  createDraft,
  type DraftOccurrence,
} from "@/features/match-setup/state/match-setup-draft";
import {
  useMatchSetup,
  type MatchSetupController,
} from "@/features/match-setup/state/use-match-setup";
import { HomeAllChallenges } from "./home/home-all-challenges";
import { challengesOnTheWay, homeChallenges } from "./home/home-challenges";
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
import { useMatchPick } from "../hooks/use-match-pick";
import { usePlayNow } from "../hooks/use-play-now";
import { usePlayableWorlds } from "../hooks/use-player-catalog";
import { playableWorlds, upcomingWorlds } from "../utils/featured-worlds";
import { motionAllowed } from "../utils/motion";
import type { PlayableWorld } from "../types";
import { useWorldRemaining } from "../api/world-remaining";

function scrollToWorlds() {
  document
    .getElementById("worlds")
    ?.scrollIntoView?.({ behavior: motionAllowed() ? "smooth" : "auto" });
}

export function WorldsHome({
  firstWorlds,
  miniOpen = false,
}: {
  /** The catalogue as the server read it, so the HTML names the Worlds. */
  firstWorlds?: PlayableWorld[];
  /** The mini game was open when the server made this page. */
  miniOpen?: boolean;
}) {
  // The page can be some minutes old, so the switch is read again. It can only
  // take the button away; one that arrived later would move the hero.
  const mini = useQuery({
    queryKey: ["mini-match"],
    queryFn: getMiniMatchStatus,
    enabled: miniOpen,
    retry: 1,
  });
  const query = usePlayableWorlds(true, firstWorlds);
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
  const [joinOpen, setJoinOpen] = useOpenFromJoinLink();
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
  const covered = Boolean(playNow.layer);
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
  useDrawnScopes(setup, worlds, query.isSuccess, pick);

  // A World goes straight into its place; its Scopes are drawn for it, and
  // changed in the room (owner, 2026-12-25).
  const pickWorld = (world: PlayableWorld) => {
    const place = draft.occurrences.find((item) => !item.worldId);
    if (!place || draft.occurrences.some((item) => item.worldId === world.id))
      return;
    dispatch({
      type: "choose-world",
      occurrenceIndex: place.occurrenceIndex,
      worldId: world.id,
    });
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
          miniOpen={miniOpen && mini.data?.enabled !== false}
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
              onPick={pickWorld}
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
 * Draws the four Scopes of every World in the draft that has none: the one just
 * picked, or one a refresh caught in the middle of its draw.
 */
function useDrawnScopes(
  { draft, act, restored }: MatchSetupController,
  worlds: readonly PlayableWorld[],
  ready: boolean,
  pick: ReturnType<typeof useMatchPick>,
) {
  const drawing = useRef(new Set<string>());
  const { issue, occurrences } = draft;
  const nameOf = (worldId: string | null) =>
    worlds.find((world) => world.id === worldId)?.name ?? "هالعالم";

  useEffect(() => {
    // The server refused some Scopes at creation. Nobody chose them here, so
    // nobody is asked to swap them: the World gets another four.
    if (issue?.occurrenceIndex === undefined || !issue.code?.includes("SCOPE"))
      return;
    const { occurrenceIndex } = issue;
    act({
      type: "redraw-scopes",
      occurrenceIndex,
      message: `بدّلنا نطاقات ${nameOf(occurrences[occurrenceIndex]?.worldId ?? null)}، جرّبوا مرة ثانية.`,
    });
  });

  useEffect(() => {
    if (!restored || !ready) return;
    for (const { worldId, selectedScopeIds } of occurrences) {
      if (
        !worldId ||
        selectedScopeIds.length === SCOPES_PER_OCCURRENCE ||
        drawing.current.has(worldId)
      )
        continue;
      drawing.current.add(worldId);
      const drop = (message: string) =>
        act({ type: "drop-world", worldId, message });
      pick(worldId)
        .then(
          (drawn) =>
            drawn
              ? act({
                  type: "fill-scopes",
                  worldId,
                  scopeIds: drawn[0].selectedScopeIds,
                })
              : drop(
                  `${nameOf(worldId)} ما بقى فيه 4 نطاقات جديدة لكم. اختاروا عالم ثاني.`,
                ),
          () =>
            drop(
              `ما قدرنا نجهّز ${nameOf(worldId)}. تأكد من اتصالك وجرّب مرة ثانية.`,
            ),
        )
        .finally(() => drawing.current.delete(worldId));
    }
  });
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
