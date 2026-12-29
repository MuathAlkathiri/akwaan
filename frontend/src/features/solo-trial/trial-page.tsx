"use client";

import {
  useCallback,
  useEffect,
  useReducer,
  useRef,
  useState,
  type ComponentType,
  type ReactNode,
} from "react";
import Image from "next/image";
import Link from "next/link";
import { Home } from "lucide-react";
import { LookTitle } from "@/components/look/look-title";
import { cn } from "@/lib/utils";
import { TeamMascot } from "@/features/live-game-session/match/components/stage/team-mascot";
import { prepareResultCard } from "@/features/live-game-session/match/result-card-image";
import { briefSteps, TrialBrief } from "./brief";
import { ClosestChallenge } from "./challenges/closest-challenge";
import { ColourChallenge } from "./challenges/colour-challenge";
import { RaceChallenge } from "./challenges/race-challenge";
import { RyoChallenge } from "./challenges/ryo-challenge";
import {
  TRIAL_TEXT_BUTTON,
  TrialButton,
  useScreen,
  type ChallengeProps,
} from "./challenges/shared";
import { Top5Challenge } from "./challenges/top5-challenge";
import type { TrialChallenge, TrialChallengeOf, TrialPack } from "./pack";
import { ResultScreen } from "./result-screen";
import { trialResult, type ChallengeResult, type TrialResult } from "./rules";
import { INTRO, trialReducer } from "./session";
import { readTrialSave, saveFirstResult, saveProgress } from "./storage";
import {
  trackTrial,
  trialSource,
  type TrialEvent,
  type TrialSource,
} from "./track";
import { RESULT_GLOW, TrialFrame } from "./trial-frame";
import { preloadTrialMedia } from "./trial-media";
import { useReplyPost } from "./use-reply-post";

/** Everything the page needs to know about a kind of challenge. */
const CHALLENGES: {
  [K in TrialChallenge["kind"]]: {
    name: string;
    play: ComponentType<ChallengeProps<TrialChallengeOf<K>>>;
  };
} = {
  colour: {
    name: "تذكّر اللون",
    play: ColourChallenge,
  },
  closest: {
    name: "مين أقرب",
    play: ClosestChallenge,
  },
  ryo: {
    name: "اقرأ خصمك",
    play: RyoChallenge,
  },
  race: {
    name: "المرحلة",
    play: RaceChallenge,
  },
  top5: {
    name: "أفضل 5",
    play: Top5Challenge,
  },
};

/**
 * The solo trial: one person, one phone, no account. Everything happens here in
 * the browser; the server only hears the anonymous counts, and the game plays
 * the same when it does not.
 */
export function TrialPage({
  pack,
  startAtOnce = false,
}: {
  pack: TrialPack;
  /** Already chosen on the screen before: only a run to go on with asks. */
  startAtOnce?: boolean;
}) {
  const [state, dispatch] = useReducer(
    trialReducer(pack.challenges.length),
    INTRO,
  );
  const [saved, setSaved] = useState<ChallengeResult[] | null>(null);
  // A new run remounts its challenges, so nothing of the last one is left.
  const [run, setRun] = useState(0);
  const [final, setFinal] = useState<{
    result: TrialResult;
    shared: TrialResult;
  }>();

  const source = useRef<TrialSource>("other");
  const counted = useRef(new Set<TrialEvent>());
  // Where the browser blocks storage, the first result still holds for a visit.
  const first = useRef<TrialResult | null>(null);

  const count = useCallback(
    (event: TrialEvent) => {
      if (counted.current.has(event)) return;
      counted.current.add(event);
      trackTrial(pack, source.current, event);
    },
    [pack],
  );

  useEffect(() => {
    source.current = trialSource(window.location.search);
    const { progress } = readTrialSave(pack);
    setSaved(progress);
    count("open");
    if (!startAtOnce || progress) return;
    count("start");
    dispatch({ type: "start" });
  }, [pack, count, startAtOnce]);

  // Asked after the first challenge, so it is here before the result is.
  const replyTo = useReplyPost(pack.id, state.results.length > 0);

  const upcoming =
    state.step === "brief" ? pack.challenges[state.index] : undefined;
  useEffect(() => preloadTrialMedia(upcoming), [upcoming]);
  useEffect(() => {
    // Ready before the result, so «انشر نتيجتك» waits for nothing. If it
    // fails, the picture asks for it again.
    if (upcoming) prepareResultCard().catch(() => undefined);
  }, [upcoming]);

  const start = () => {
    saveProgress(pack, null);
    count("start");
    dispatch({ type: "start" });
  };

  const replay = () => {
    counted.current = new Set<TrialEvent>(["open"]);
    count("start");
    setRun((value) => value + 1);
    dispatch({ type: "replay" });
  };

  const finish = (index: number, result: ChallengeResult) => {
    if (state.step !== "playing" || state.index !== index) return;
    const results = [...state.results, result];
    count(`finish-${index + 1}` as TrialEvent);
    if (results.length < pack.challenges.length) {
      saveProgress(pack, results);
    } else {
      const total = trialResult(results);
      saveProgress(pack, null);
      first.current ??= saveFirstResult(pack, total);
      setFinal({ result: total, shared: first.current });
      count("complete");
      count(total.winner ? `${total.winner}-won` : "draw");
    }
    dispatch({ type: "finish", index, result });
  };

  if (state.step === "intro") {
    return (
      <TrialFrame>
        <Intro pack={pack}>
          {saved ? (
            <>
              <TrialButton
                onClick={() => dispatch({ type: "resume", results: saved })}
              >
                كمّل
              </TrialButton>
              <button
                type="button"
                onClick={start}
                className={TRIAL_TEXT_BUTTON}
              >
                من البداية
              </button>
            </>
          ) : (
            <TrialButton onClick={start}>ابدأ</TrialButton>
          )}
        </Intro>
      </TrialFrame>
    );
  }

  if (state.step === "result") {
    const winner = final?.result.winner;
    return (
      <TrialFrame {...(winner ? { glow: RESULT_GLOW[winner] } : {})}>
        {final && (
          <ResultScreen
            pack={pack}
            result={final.result}
            shared={final.shared}
            replyTo={replyTo}
            rounds={state.results.map(({ winner }, at) => ({
              name: CHALLENGES[pack.challenges[at]!.kind].name,
              winner,
            }))}
            onReplay={replay}
            onEvent={count}
          />
        )}
      </TrialFrame>
    );
  }

  const { index } = state;
  const challenge = pack.challenges[index];
  const { name, play } = CHALLENGES[challenge.kind];
  // The record above pairs each kind with its own module.
  const Play = play as ComponentType<ChallengeProps<TrialChallenge>>;

  return (
    <TrialFrame>
      {state.step === "brief" ? (
        <TrialBrief
          tag={`التحدي ${index + 1} من ${pack.challenges.length}`}
          title={name}
          standing={index > 0 ? trialResult(state.results).wins : undefined}
          opponentName={pack.opponent.name}
          steps={briefSteps(challenge, pack.opponent.name)}
          onPlay={() => dispatch({ type: "play" })}
        />
      ) : (
        <Play
          key={`${run}-${index}`}
          challenge={challenge}
          opponentName={pack.opponent.name}
          onFinish={(result) => finish(index, result)}
        />
      )}
    </TrialFrame>
  );
}

/** The dare, above whatever the player may press. */
export function Intro({
  pack,
  compact = false,
  children,
}: {
  pack: TrialPack;
  /** Smaller characters, where the choices below need the room. */
  compact?: boolean;
  children: ReactNode;
}) {
  const { name } = pack.opponent;
  useScreen("intro");
  return (
    <main
      data-trial-page="dark"
      className="flex min-h-0 flex-1 flex-col px-[18px] pb-[clamp(14px,3dvh,26px)] pt-5 text-center font-play"
    >
      <div className="relative flex flex-none justify-center">
        <Link href="/" aria-label="أكوان، الصفحة الرئيسية">
          <Image
            src="/brand/logo-header-dark.svg"
            alt="أكوان"
            width={132}
            height={62}
            priority
            unoptimized
            className="h-[clamp(44px,8dvh,62px)] w-auto"
          />
        </Link>
        {/* Two short lines, so it stays clear of the logo on a narrow phone. */}
        <Link
          href="/"
          className="absolute start-0 top-1/2 flex h-[46px] -translate-y-1/2 items-center gap-1.5 rounded-[16px] bg-[var(--look-surface-3)] px-2.5 text-start text-[14px] font-bold leading-[17px] text-white hover:bg-[var(--look-edge)]"
        >
          <Home aria-hidden className="h-5 w-5 flex-none" strokeWidth={2.5} />
          <span>
            الصفحة <br />
            الرئيسية
          </span>
        </Link>
      </div>
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-[1.8dvh]">
        <div className="flex items-end justify-center gap-6" aria-hidden>
          <TeamMascot
            slot="1"
            className={cn(
              "w-auto",
              compact ? "h-[clamp(48px,calc(18.6dvh-73px),15dvh)]" : "h-[17dvh]",
            )}
          />
          <TeamMascot
            slot="2"
            pose="cheer"
            className={cn(
              "w-auto",
              compact ? "h-[clamp(62px,calc(26dvh-102px),21dvh)]" : "h-[23dvh]",
            )}
          />
        </div>
        <LookTitle
          mark={<>{name}؟</>}
          className="text-[clamp(40px,11.8vw,48px)]"
        >
          تقدر على{" "}
        </LookTitle>
        <p className="m-0 max-w-[330px] text-[21px] font-bold leading-[34px] [text-wrap:balance]">
          أنت ضده في {pack.challenges.length} تحديات قصيرة، واللي يفوز بتحديات
          أكثر يكسب.
        </p>
        <p className="m-0 rounded-full bg-[var(--look-surface-3)] px-5 text-[18px] font-bold leading-[36px] text-white">
          بدون تسجيل
        </p>
      </div>
      <div className="flex flex-none flex-col items-center gap-2">
        {children}
        <p className="m-0 mt-1 text-[16px] leading-6 text-[color:var(--look-on-soft)]">
          {name} خصم تجريبي، وحركاته نفسها للكل
        </p>
      </div>
    </main>
  );
}
