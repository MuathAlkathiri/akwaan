"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { WorldRays } from "@/components/akwaan/world-rays";
import {
  MarhalaPhoneAnswer,
  MarhalaPhoneLevel,
  MarhalaPhoneThrow,
} from "@/features/live-game-session/components/marhala-phone-screen";
import { marhalaDiceLine } from "@/features/live-game-session/components/marhala-screen";
import { usePrefersReducedMotion } from "@/features/live-game-session/hooks/use-marhala-turn-replay";
import {
  MarhalaBoard,
  type MarhalaTokenMotion,
} from "@/features/live-game-session/match/components/marhala-board";
import { DieFace } from "@/features/live-game-session/match/components/stage/drawn-phone";
import {
  MARHALA_DICE_MS,
  MARHALA_DIFFICULTY_LABEL,
  MARHALA_LADDER_MS,
  MARHALA_SLIDE_MS,
  MARHALA_STEP_MS,
  marhalaPossibleLandings,
  marhalaTileKind,
} from "@/features/live-game-session/match/marhala.presentation";
import {
  TRIAL_LEVELS,
  type RaceBoard,
  type TrialChallengeOf,
  type TrialLevel,
  type TrialQuestion,
} from "../pack";
import { opponentPath, raceMove, raceResult, type Side } from "../rules";
import { TrialMedia } from "../trial-media";
import { useTrialClock } from "../use-trial-clock";
import {
  RevealLine,
  TrialButton,
  TrialHeader,
  TrialReveal,
  useOnce,
  useScreen,
  type ChallengeProps,
} from "./shared";

const LEVEL_MS = 10_000;
const ANSWER_MS = 15_000;
/** Long enough to read one line about a move. */
const READ_MS = 1_500;

const TEAMS = [
  { id: "player", slot: "1" as const },
  { id: "opponent", slot: "2" as const },
];

const LEVEL_COPY = {
  standing: (position: number) => `أنت على ${position}`,
  question: "وش تختار؟",
  hint: "الأرقام هي المحطات اللي ممكن توصلها",
};

const THROW_COPY = {
  stamp: "صح عليك!",
  rolled: (value: number) => `طلع لك ${value}`,
  range: (min: number, max: number) => `يطلع لك من ${min} إلى ${max}`,
  throw: "ارم النرد",
};

const COUNTED: Record<number, string> = {
  3: " الثلاثة",
  4: " الأربعة",
  5: " الخمسة",
  6: " الستة",
};

/** What the board says before a turn: how the race ends, then what is left. */
function boardCopy(turnIndex: number, turnCount: number, remaining: number) {
  if (turnIndex === 0)
    return {
      title: `${turnCount} أدوار، والأبعد يفوز`,
      line: "وإذا وصلت النهاية تفوز على طول",
    };
  return turnIndex + 1 === turnCount
    ? {
        title: "آخر دور!",
        line: `باقي لك ${remaining} للنهاية، وبعده الأبعد يفوز`,
      }
    : { title: "دورك الحين", line: `باقي لك ${remaining} للنهاية` };
}

/** Why the race stopped, and whose it is. */
function endCopy(
  race: TrialChallengeOf<"race">,
  player: number,
  opponent: number,
  opponentName: string,
) {
  if (player >= race.board.length)
    return {
      title: "وصلت النهاية!",
      line: `وصلت قبل ${opponentName}، فالمرحلة لك.`,
    };
  const title = `خلصت الأدوار${COUNTED[race.turns.length] ?? ""}!`;
  if (player === opponent)
    return { title, line: "أنتم على نفس المحطة، فالمرحلة تعادل." };
  const stand = `أنت على ${player} و${opponentName} على ${opponent}.`;
  return {
    title,
    line:
      player > opponent
        ? `${stand} أنت أبعد، فالمرحلة لك.`
        : `${stand} ${opponentName} أبعد، فالمرحلة له.`,
  };
}

/** One moment of a move on the board. */
interface Beat {
  ms: number;
  /** Where the mover stands. */
  at: number;
  title: string;
  die?: number;
  motion?: MarhalaTokenMotion;
  trail?: number[];
  route?: { from: number; to: number };
}

/** A die's walk, told as the Match tells it: step by step, then the tile. */
function moveBeats(
  board: RaceBoard,
  from: number,
  die: number,
  title: string,
): Beat[] {
  const { landing, final } = raceMove(board, from, die);
  const beats: Beat[] = [];
  const trail = [from];
  for (let at = from + 1; at <= landing; at += 1) {
    trail.push(at);
    beats.push({
      ms: MARHALA_STEP_MS,
      at,
      title,
      die,
      motion: "hop",
      trail: [...trail],
    });
  }
  if (final !== landing) {
    const up = final > landing;
    beats.push({
      ms: up ? MARHALA_LADDER_MS : MARHALA_SLIDE_MS,
      at: final,
      title: up ? "قفزة!" : "زحلقة!",
      motion: up ? "ladder" : "slide",
      route: { from: landing, to: final },
    });
  }
  return beats;
}

type Stage =
  | { step: "board" }
  | { step: "level" }
  | { step: "question"; level: TrialLevel }
  | { step: "wrong"; question: TrialQuestion; optionId: string | null }
  | { step: "throw"; level: TrialLevel; rolled: boolean }
  | { step: "moving"; side: Side; beats: Beat[] }
  | { step: "over" };

/**
 * «المرحلة» on a short board, for one person: choose a level, answer, throw,
 * move, then watch the opponent's move from the pack. Every number that comes
 * up is the pack's, so everyone plays the same race.
 */
export function RaceChallenge({
  challenge,
  opponentName,
  onFinish,
}: ChallengeProps<TrialChallengeOf<"race">>) {
  const { board, bands, turns } = challenge;
  const reducedMotion = usePrefersReducedMotion();
  const finish = useOnce(onFinish);
  const [turnIndex, setTurnIndex] = useState(0);
  const [player, setPlayer] = useState(1);
  const [opponent, setOpponent] = useState(1);
  const [stage, setStage] = useState<Stage>({ step: "board" });
  const turn = turns[turnIndex]!;
  useScreen(`${turnIndex}-${stage.step}`);

  const opponentMoves = () => {
    const { level, correct } = turn.opponent;
    const chosen = `${opponentName} اختار ${MARHALA_DIFFICULTY_LABEL[level]}`;
    const beats: Beat[] = [{ ms: READ_MS, at: opponent, title: chosen }];
    if (correct) {
      const die = turn.dice[level];
      beats.push(
        { ms: READ_MS, at: opponent, title: `${opponentName} جاوب صح!`, die },
        ...moveBeats(board, opponent, die, `طلع له ${die}`),
      );
    } else {
      beats.push({
        ms: READ_MS,
        at: opponent,
        title: `${opponentName} غلط! باقي على ${opponent}`,
      });
    }
    setStage({ step: "moving", side: "opponent", beats });
  };

  const settle = (side: Side) => {
    if (side === "player") {
      const { final } = raceMove(
        board,
        player,
        stage.step === "moving" ? stage.beats[0]!.die! : 0,
      );
      setPlayer(final);
      if (final >= board.length) setStage({ step: "over" });
      else opponentMoves();
      return;
    }
    setOpponent(opponentPath(challenge)[turnIndex]!);
    if (turnIndex + 1 < turns.length) {
      setTurnIndex(turnIndex + 1);
      setStage({ step: "board" });
    } else setStage({ step: "over" });
  };

  const header = (
    <TrialHeader
      opponentName={opponentName}
      score={{ player, opponent }}
      {...(stage.step === "question"
        ? {}
        : { tag: `الدور ${turnIndex + 1} من ${turns.length}` })}
    />
  );
  const boardProps = {
    board,
    opponentName,
    positions: { player, opponent },
    reducedMotion,
  };

  switch (stage.step) {
    case "board":
      return (
        <>
          {header}
          <RaceStage
            {...boardProps}
            {...boardCopy(turnIndex, turns.length, board.length - player)}
            activeId="player"
            action={
              <TrialButton onClick={() => setStage({ step: "level" })}>
                {turnIndex === 0 ? "اختر المستوى" : "دورك"}
              </TrialButton>
            }
          />
        </>
      );
    case "level":
      return (
        <>
          {header}
          <LevelScreen
            board={board}
            bands={bands}
            position={player}
            onChoose={(level) =>
              setStage((now) =>
                now.step === "level" ? { step: "question", level } : now,
              )
            }
          />
        </>
      );
    case "question":
      return (
        <>
          {header}
          <QuestionScreen
            question={turn.questions[stage.level]}
            level={stage.level}
            onAnswer={(question, optionId) =>
              setStage((now) =>
                now.step !== "question"
                  ? now
                  : optionId === question.correctOptionId
                    ? { step: "throw", level: now.level, rolled: false }
                    : { step: "wrong", question, optionId },
              )
            }
          />
        </>
      );
    case "wrong": {
      const { question, optionId } = stage;
      const labelOf = (id: string) =>
        question.options.find((option) => option.id === id)?.label ?? "";
      return (
        <>
          {header}
          <TrialReveal
            stamp={optionId === null ? "خلص الوقت!" : "غلط!"}
            tone="coral"
            onNext={opponentMoves}
          >
            <div className="flex w-full flex-col gap-[1.4dvh]">
              {optionId !== null && (
                <RevealLine
                  label="جوابك"
                  value={labelOf(optionId)}
                  mark="wrong"
                />
              )}
              <RevealLine
                testId="trial-right-answer"
                label="الجواب الصح"
                value={labelOf(question.correctOptionId)}
                mark="right"
              />
            </div>
            <p className="m-0 text-[21px] font-bold leading-8">
              باقي مكانك على {player}
            </p>
          </TrialReveal>
        </>
      );
    }
    case "throw": {
      const die = turn.dice[stage.level];
      return (
        <>
          {header}
          <ThrowScreen
            range={bands[stage.level]}
            rolled={stage.rolled ? die : undefined}
            reducedMotion={reducedMotion}
            onThrow={() => setStage({ ...stage, rolled: true })}
            onSeen={() =>
              setStage({
                step: "moving",
                side: "player",
                beats: moveBeats(board, player, die, `طلع لك ${die}`),
              })
            }
          />
        </>
      );
    }
    case "moving":
      return (
        <>
          {header}
          <MovingScreen
            key={`${turnIndex}-${stage.side}`}
            {...boardProps}
            side={stage.side}
            beats={stage.beats}
            onSettled={() => settle(stage.side)}
          />
        </>
      );
    case "over": {
      const result = raceResult(board, player, opponent);
      return (
        <>
          {header}
          <RaceStage
            {...boardProps}
            {...endCopy(challenge, player, opponent, opponentName)}
            {...(result.winner ? { activeId: result.winner } : {})}
            action={
              <TrialButton onClick={() => finish(result)}>
                شوف النتيجة
              </TrialButton>
            }
          />
        </>
      );
    }
  }
}

function RaceStage({
  board,
  positions,
  reducedMotion,
  title,
  line,
  die,
  activeId,
  beat,
  movingId,
  action,
}: {
  board: RaceBoard;
  opponentName: string;
  positions: Record<Side, number>;
  reducedMotion: boolean;
  title: string;
  line?: string;
  die?: number;
  activeId?: Side;
  beat?: Beat;
  movingId?: Side;
  action?: ReactNode;
}) {
  return (
    <main className="relative isolate flex min-h-0 flex-1 flex-col overflow-hidden px-[18px] pb-[clamp(14px,3dvh,26px)] text-center font-play text-brand-navy">
      <WorldRays color="#EAE4FA" centerY="50%" className="-z-10" />
      <div className="flex min-h-[120px] flex-1 flex-col items-center justify-center gap-1">
        <h1 className="m-0 text-[30px] font-bold leading-[44px] [text-wrap:balance]">
          <bdi>{title}</bdi>
        </h1>
        {line && (
          <p className="m-0 text-[19px] leading-[30px] text-brand-slate [text-wrap:balance]">
            <bdi>{line}</bdi>
          </p>
        )}
        {die !== undefined && <DieFace value={die} size={56} />}
      </div>
      <div
        className="relative -mx-[14px] flex-none"
        style={{ aspectRatio: "750 / 412" }}
      >
        <MarhalaBoard
          spec={board}
          // A token hopping on the top row leaves the drawing for a moment.
          className="overflow-visible"
          teams={TEAMS}
          positions={
            beat && movingId ? { ...positions, [movingId]: beat.at } : positions
          }
          {...(activeId ? { activeTeamId: activeId } : {})}
          {...(movingId ? { movingTeamId: movingId } : {})}
          {...(beat?.motion ? { motion: beat.motion } : {})}
          {...(beat?.trail ? { trail: beat.trail } : {})}
          {...(beat?.route ? { route: beat.route } : {})}
          reducedMotion={reducedMotion}
        />
      </div>
      <div className="flex min-h-[90px] flex-1 flex-col justify-end">
        {action}
      </div>
    </main>
  );
}

/** Plays a move's beats in order, then says it settled, once. */
function MovingScreen({
  beats,
  side,
  onSettled,
  ...board
}: {
  board: RaceBoard;
  opponentName: string;
  positions: Record<Side, number>;
  reducedMotion: boolean;
  beats: Beat[];
  side: Side;
  onSettled: () => void;
}) {
  const [at, setAt] = useState(0);
  const settled = useRef(onSettled);
  useEffect(() => {
    settled.current = onSettled;
  });
  useEffect(() => {
    const last = at + 1 >= beats.length;
    const timer = window.setTimeout(
      () => (last ? settled.current() : setAt(at + 1)),
      // The last beat stays a moment, so the room sees where it stopped.
      beats[at]!.ms + (last ? READ_MS : 0),
    );
    return () => window.clearTimeout(timer);
  }, [at, beats]);
  const beat = beats[at]!;
  return (
    <RaceStage
      {...board}
      title={beat.title}
      {...(beat.die !== undefined ? { die: beat.die } : {})}
      beat={beat}
      movingId={side}
    />
  );
}

function LevelScreen({
  board,
  bands,
  position,
  onChoose,
}: {
  board: RaceBoard;
  bands: TrialChallengeOf<"race">["bands"];
  position: number;
  onChoose: (level: TrialLevel) => void;
}) {
  const clock = useTrialClock({
    durationMs: LEVEL_MS,
    running: true,
    onExpire: () => onChoose("medium"),
  });
  return (
    <MarhalaPhoneLevel
      timer={clock}
      position={position}
      remaining={board.length - position}
      copy={LEVEL_COPY}
      disabled={false}
      onChoose={(level) => onChoose(level as TrialLevel)}
      levels={TRIAL_LEVELS.map((level) => ({
        difficulty: level,
        label: MARHALA_DIFFICULTY_LABEL[level],
        dice: marhalaDiceLine(bands[level]),
        available: true,
        stations: marhalaPossibleLandings(
          position,
          bands[level],
          board.length,
        ).map((station) => {
          const kind = marhalaTileKind(station, board);
          return {
            position: station,
            kind: kind === "boost" ? "up" : kind === "trap" ? "down" : "plain",
          } as const;
        }),
      }))}
    />
  );
}

function QuestionScreen({
  question,
  level,
  onAnswer,
}: {
  question: TrialQuestion;
  level: TrialLevel;
  onAnswer: (question: TrialQuestion, optionId: string | null) => void;
}) {
  const [gaveUp, setGaveUp] = useState(false);
  const asked = (gaveUp && question.alternate) || question;
  const { media } = asked;
  const [mediaReady, setMediaReady] = useState(false);
  const ready = !media || mediaReady;
  const clock = useTrialClock({
    durationMs: ANSWER_MS,
    running: ready,
    onExpire: () => onAnswer(asked, null),
  });
  return (
    <MarhalaPhoneAnswer
      timer={clock}
      levelLabel={MARHALA_DIFFICULTY_LABEL[level]}
      line={<bdi>{asked.game}</bdi>}
      prompt={asked.prompt}
      options={asked.options}
      onPick={(optionId) => onAnswer(asked, optionId)}
      disabled={!ready}
      {...(media
        ? {
            compact: true,
            media: (
              <TrialMedia
                media={media}
                onReady={() => setMediaReady(true)}
                onGiveUp={() => setGaveUp(true)}
              />
            ),
          }
        : {})}
    />
  );
}

function ThrowScreen({
  range,
  rolled,
  reducedMotion,
  onThrow,
  onSeen,
}: {
  range: { min: number; max: number };
  rolled: number | undefined;
  reducedMotion: boolean;
  onThrow: () => void;
  onSeen: () => void;
}) {
  const seen = useRef(onSeen);
  useEffect(() => {
    seen.current = onSeen;
  });
  const thrown = rolled !== undefined;
  useEffect(() => {
    if (!thrown) return;
    const timer = window.setTimeout(() => seen.current(), MARHALA_DICE_MS);
    return () => window.clearTimeout(timer);
  }, [thrown]);
  return (
    <MarhalaPhoneThrow
      range={range}
      {...(thrown ? { rolled } : {})}
      onThrow={onThrow}
      sending={false}
      disabled={false}
      reducedMotion={reducedMotion}
      copy={THROW_COPY}
    />
  );
}
