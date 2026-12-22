"use client";

import { useState } from "react";
import { BidiText } from "@/components/akwaan/bidi-text";
import { cn } from "@/lib/utils";
import { ryoSteps, TrialBrief } from "../brief";
import type { RyoTurn, TrialChallengeOf, TrialQuestion } from "../pack";
import { ryoResult, scoreRyoTurn } from "../rules";
import { useTrialClock } from "../use-trial-clock";
import {
  RevealLine,
  TrialHeader,
  TrialReveal,
  useOnce,
  useScreen,
  type ChallengeProps,
} from "./shared";
import { TrialRyoAnswer, TrialRyoRead } from "./ryo-phone";
import { RyoWhy } from "./ryo-why";

const ANSWER_MS = 20_000;
const URGENT_SECONDS = 5;
/** From here a question takes three lines on a narrow phone. */
const LONG_PROMPT = 50;

const labelOf = (question: TrialQuestion, optionId: string) =>
  question.options.find((option) => option.id === optionId)?.label ?? "";

/**
 * «اقرأ خصمك» for one person: the player answers while the opponent reads,
 * then the other way round. The opponent's side comes from the pack, and shows
 * only once the player has committed.
 */
export function RyoChallenge({
  challenge,
  opponentName,
  onFinish,
}: ChallengeProps<TrialChallengeOf<"ryo">>) {
  const { turns } = challenge;
  const [index, setIndex] = useState(0);
  /** An option id or a read; `null` when the time ran out. */
  const [choices, setChoices] = useState<(string | null)[]>([]);
  const finish = useOnce(onFinish);
  const turn = turns[index]!;
  // The page explained the first turn. The other kind is explained here, just
  // before its own first turn, and no clock runs until «يلا».
  const [explained, setExplained] = useState<readonly RyoTurn["by"][]>([
    turns[0]!.by,
  ]);
  const explaining = !explained.includes(turn.by);
  useScreen(`${index}-${choices.length > index}-${explaining}`);
  const scores = choices.map((choice, at) => scoreRyoTurn(turns[at]!, choice));
  const total = (side: "player" | "opponent") =>
    scores.reduce((sum, score) => sum + score[side], 0);

  return (
    <>
      <TrialHeader
        opponentName={opponentName}
        score={{ player: total("player"), opponent: total("opponent") }}
        tag={
          explaining
            ? undefined
            : `${turn.by === "player" ? "سؤالك" : `سؤال ${opponentName}`} · ${turn.question.game}`
        }
      />
      {explaining ? (
        <TrialBrief
          title={turn.by === "player" ? "دورك" : `دور ${opponentName}`}
          opponentName={opponentName}
          steps={ryoSteps(turn.by, opponentName)}
          onPlay={() => setExplained([...explained, turn.by])}
        />
      ) : choices.length > index ? (
        <RyoReveal
          turn={turn}
          choice={choices[index] ?? null}
          opponentName={opponentName}
          onNext={() =>
            index + 1 < turns.length
              ? setIndex(index + 1)
              : finish(ryoResult(turns, choices))
          }
        />
      ) : (
        <RyoRound
          key={turn.question.id}
          turn={turn}
          opponentName={opponentName}
          onChoose={(choice) =>
            setChoices((now) => (now.length === index ? [...now, choice] : now))
          }
        />
      )}
    </>
  );
}

function RyoRound({
  turn,
  opponentName,
  onChoose,
}: {
  turn: RyoTurn;
  opponentName: string;
  onChoose: (choice: string | null) => void;
}) {
  const clock = useTrialClock({
    durationMs: ANSWER_MS,
    running: true,
    onExpire: () => onChoose(null),
  });

  const ring = { ...clock, urgentFrom: URGENT_SECONDS };

  if (turn.by === "player") {
    return (
      <TrialRyoAnswer question={turn.question} clock={ring} onPick={onChoose} />
    );
  }
  const compact = turn.question.prompt.length > LONG_PROMPT;
  return (
    <TrialRyoRead
      compact={compact}
      question={turn.question}
      clock={ring}
      opponentName={opponentName}
      onDecide={onChoose}
      options={
        <ul className="m-0 flex list-none flex-wrap justify-center gap-1.5 p-0">
          {turn.question.options.map((option) => (
            <li
              key={option.id}
              className={cn(
                "rounded-xl border-2 border-brand-navy bg-white px-2.5 font-question text-[16px] font-bold leading-[30px]",
                compact &&
                  "[@media(max-height:720px)]:text-[15px] [@media(max-height:720px)]:leading-6",
              )}
            >
              <BidiText>{option.label}</BidiText>
            </li>
          ))}
        </ul>
      }
      line={
        <p className="m-0 rounded-2xl border-[2.5px] border-brand-navy bg-brand-lavender px-4 py-1 text-center text-[19px] font-medium leading-8">
          «<BidiText>{turn.opponentLine}</BidiText>»
        </p>
      }
    />
  );
}

function RyoReveal({
  turn,
  choice,
  opponentName,
  onNext,
}: {
  turn: RyoTurn;
  choice: string | null;
  opponentName: string;
  onNext: () => void;
}) {
  const { question } = turn;
  const score = scoreRyoTurn(turn, choice);
  const timedOut = choice === null;
  const opponentRight =
    turn.by === "opponent" &&
    turn.opponentOptionId === question.correctOptionId;
  const stamp = timedOut
    ? "خلص الوقت!"
    : turn.by === "player"
      ? score.right
        ? "صح عليك!"
        : "غلط!"
      : score.right
        ? "توقعتها!"
        : "راحت عليك هالمرة!";

  return (
    <TrialReveal
      stamp={stamp}
      tone={score.right ? "green" : "coral"}
      onNext={onNext}
    >
      <div className="flex w-full flex-col gap-[1.4dvh]">
        {turn.by === "player" && !score.right && choice !== null && (
          <RevealLine
            label="جوابك"
            value={labelOf(question, choice)}
            mark="wrong"
          />
        )}
        {turn.by === "opponent" && (
          <RevealLine
            testId="trial-opponent-answer"
            label={`${opponentName} جاوب`}
            value={labelOf(question, turn.opponentOptionId)}
            mark={opponentRight ? "right" : "wrong"}
          />
        )}
        {!opponentRight && (
          <RevealLine
            testId="trial-right-answer"
            label="الجواب الصح"
            value={labelOf(question, question.correctOptionId)}
            mark="right"
          />
        )}
      </div>
      <RyoWhy turn={turn} choice={choice} opponentName={opponentName} />
    </TrialReveal>
  );
}
