"use client";

import {
  useCallback,
  useEffect,
  useReducer,
  useRef,
  useState,
  type ComponentType,
} from "react";
import Image from "next/image";
import { WorldRays } from "@/components/akwaan/world-rays";
import { Stamp } from "@/features/live-game-session/components/marhala-phone-screen";
import { TeamMascot } from "@/features/live-game-session/match/components/stage/team-mascot";
import { ColourChallenge } from "./challenges/colour-challenge";
import { RaceChallenge } from "./challenges/race-challenge";
import { RyoChallenge } from "./challenges/ryo-challenge";
import {
  TapGuard,
  TrialButton,
  useScreen,
  type ChallengeProps,
} from "./challenges/shared";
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
import { preloadTrialMedia } from "./trial-media";

/** Everything the page needs to know about a kind of challenge. */
const CHALLENGES: {
  [K in TrialChallenge["kind"]]: {
    name: string;
    brief: (opponentName: string) => string;
    play: ComponentType<ChallengeProps<TrialChallengeOf<K>>>;
  };
} = {
  colour: {
    name: "تذكّر اللون",
    brief: () => "شوف اللون 3 ثواني، وبعدها رجّعه من ذاكرتك",
    play: ColourChallenge,
  },
  ryo: {
    name: "اقرأ خصمك",
    brief: (name) => `جاوب صح، ولا جا دور ${name} قول: متأكد ولا شاك؟`,
    play: RyoChallenge,
  },
  race: {
    name: "المرحلة",
    brief: (name) => `كل ما صعّبت السؤال مشيت أكثر، اسبق ${name} في 3 أدوار`,
    play: RaceChallenge,
  },
};

// Below the shortest phone it is drawn for, the page scrolls instead of cutting.
const FRAME =
  "relative isolate mx-auto flex h-[100dvh] min-h-[600px] w-full max-w-[430px] flex-col overflow-hidden bg-white";

/**
 * The solo trial: one person, one phone, no account. Everything happens here in
 * the browser; the server only hears the anonymous counts, and the game plays
 * the same when it does not.
 */
export function TrialPage({ pack }: { pack: TrialPack }) {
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
    setSaved(readTrialSave(pack).progress);
    count("open");
  }, [pack, count]);

  const upcoming =
    state.step === "brief" ? pack.challenges[state.index] : undefined;
  useEffect(() => preloadTrialMedia(upcoming), [upcoming]);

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
    }
    dispatch({ type: "finish", index, result });
  };

  if (state.step === "intro") {
    return (
      <TapGuard className={FRAME}>
        <Intro
          pack={pack}
          onStart={start}
          onResume={
            saved
              ? () => dispatch({ type: "resume", results: saved })
              : undefined
          }
        />
      </TapGuard>
    );
  }

  if (state.step === "result") {
    return (
      <TapGuard className={FRAME}>
        {final && (
          <ResultScreen
            pack={pack}
            result={final.result}
            shared={final.shared}
            onReplay={replay}
            onEvent={count}
          />
        )}
      </TapGuard>
    );
  }

  const { index } = state;
  const challenge = pack.challenges[index];
  const { name, brief, play } = CHALLENGES[challenge.kind];
  // The record above pairs each kind with its own module.
  const Play = play as ComponentType<ChallengeProps<TrialChallenge>>;

  return (
    <TapGuard className={FRAME}>
      {state.step === "brief" ? (
        <Brief
          step={`التحدي ${index + 1} من ${pack.challenges.length}`}
          name={name}
          line={brief(pack.opponent.name)}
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
    </TapGuard>
  );
}

function Intro({
  pack,
  onStart,
  onResume,
}: {
  pack: TrialPack;
  onStart: () => void;
  onResume?: () => void;
}) {
  const { name } = pack.opponent;
  useScreen("intro");
  return (
    <main className="flex min-h-0 flex-1 flex-col px-[18px] pb-[clamp(14px,3dvh,26px)] pt-5 text-center font-play text-brand-navy">
      <WorldRays color="#EAE4FA" centerY="42%" className="-z-10" />
      <Image
        src="/brand/logo-header.svg"
        alt="أكوان"
        width={132}
        height={62}
        priority
        unoptimized
        className="mx-auto h-[clamp(44px,8dvh,62px)] w-auto flex-none"
      />
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-[1.8dvh]">
        <div className="flex items-end justify-center gap-6" aria-hidden>
          <TeamMascot slot="1" className="h-[15dvh] w-auto" />
          <TeamMascot slot="2" className="h-[21dvh] w-auto" />
        </div>
        <h1 className="m-0 text-[42px] font-bold leading-[60px]">
          تقدر على {name}؟
        </h1>
        <p className="m-0 text-[23px] font-bold leading-9">
          {pack.challenges.length} تحديات، بدون تسجيل
        </p>
      </div>
      <div className="flex flex-none flex-col items-center gap-2">
        {onResume ? (
          <>
            <TrialButton onClick={onResume}>كمّل</TrialButton>
            <button
              type="button"
              onClick={onStart}
              className="min-h-[44px] px-3 text-[18px] font-bold text-brand-navy underline decoration-2 underline-offset-[6px]"
            >
              من البداية
            </button>
          </>
        ) : (
          <TrialButton onClick={onStart}>ابدأ</TrialButton>
        )}
        <p className="m-0 mt-1 text-[16px] leading-6 text-brand-slate">
          {name} خصم تجريبي، وحركاته نفسها للكل
        </p>
      </div>
    </main>
  );
}

function Brief({
  step,
  name,
  line,
  onPlay,
}: {
  step: string;
  name: string;
  line: string;
  onPlay: () => void;
}) {
  useScreen(step);
  return (
    <main className="flex min-h-0 flex-1 flex-col px-[18px] pb-[clamp(14px,3dvh,26px)] pt-5 text-center font-play text-brand-navy">
      <WorldRays color="#EAE4FA" centerY="42%" className="-z-10" />
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-[3.4dvh]">
        <p className="m-0 text-[20px] font-medium leading-8 text-brand-slate">
          {step}
        </p>
        <h1 className="m-0">
          <Stamp tone="green" size={44}>
            {name}
          </Stamp>
        </h1>
        <p className="m-0 max-w-[320px] text-[25px] font-bold leading-[42px] [text-wrap:balance]">
          {line}
        </p>
      </div>
      <TrialButton onClick={onPlay}>يلا</TrialButton>
    </main>
  );
}
