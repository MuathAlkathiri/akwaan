"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useBombVoiceInput } from "@/features/live-game-session/hooks/use-bomb-voice-input";
import {
  QuestionButton,
  QuestionLine,
  QuestionPrompt,
  QuestionSheet,
  QuestionStage,
  QuestionTitle,
  QuestionTray,
  SeamRing,
} from "@/features/live-game-session/match/components/stage/question-frame";
import { micIsOpen } from "@/features/live-game-session/match/components/stage/phone-sound";
import { isAnswer, seconds, sumNumber } from "./results";

const LIMIT_SECONDS = 15;
/** The phone is given this long to let the answer's microphone go. */
const LET_GO_MS = 3_000;

export interface QuestionReport {
  ok: boolean;
  note: string;
}

/** One question with the bomb's own listening, and nothing else of the bomb. */
export function QuestionTest({
  number,
  title,
  onDone,
}: {
  number: number;
  title: string;
  onDone: (report: QuestionReport) => void;
}) {
  const sum = sumNumber(number);
  const [left, setLeft] = useState(LIMIT_SECONDS);
  const [right, setRight] = useState(false);
  const [over, setOver] = useState(false);
  const startedAt = useRef(Date.now());
  const heardAt = useRef<number>();
  const report = useRef<QuestionReport>();
  const done = useRef(onDone);
  done.current = onDone;

  const hear = (heard: string) => {
    heardAt.current ??= Date.now();
    if (isAnswer(heard, sum)) setRight(true);
  };
  const voice = useBombVoiceInput({
    enabled: !over,
    connection: "connected",
    lifecycleKey: `voice-test-${number}`,
    onAnswer: (answer, others) => [answer, ...others].forEach(hear),
    onSkip: hear,
    onReading: hear,
  });
  const { micStatus } = voice;

  const finish = useCallback(
    (answered: boolean) => {
      if (report.current) return;
      const { state, engines, errors } = micStatus();
      const heard = heardAt.current;
      report.current = {
        ok: heard !== undefined,
        note: [
          heard === undefined
            ? "ما سمع شي"
            : `سمع بعد ${seconds(heard - startedAt.current)}`,
          heard !== undefined && (answered ? "الجواب صح" : "ما طلع الجواب"),
          `مرات التشغيل ${engines}`,
          `${state}`,
          errors.length > 0 && errors.join(" / "),
        ]
          .filter(Boolean)
          .join("، "),
      };
      setOver(true);
    },
    [micStatus],
  );

  useEffect(() => {
    if (right) finish(true);
  }, [finish, right]);
  useEffect(() => {
    if (left <= 0) {
      finish(false);
      return;
    }
    const timer = window.setTimeout(() => setLeft(left - 1), 1_000);
    return () => window.clearTimeout(timer);
  }, [finish, left]);

  // The hook closes its own microphone, as it does when a turn ends; only then
  // may the call have it.
  useEffect(() => {
    if (!over) return;
    const since = Date.now();
    const timer = window.setInterval(() => {
      if (micIsOpen() && Date.now() - since < LET_GO_MS) return;
      window.clearInterval(timer);
      done.current(report.current!);
    }, 50);
    return () => window.clearInterval(timer);
  }, [over]);

  return (
    <>
      <QuestionStage>
        <QuestionLine>{title}</QuestionLine>
        <QuestionPrompt>{sum.text}</QuestionPrompt>
      </QuestionStage>
      <QuestionSheet
        timer={<SeamRing seconds={left} fraction={left / LIMIT_SECONDS} />}
        tray={
          <QuestionTray>
            <QuestionButton
              tone="ghost"
              disabled={over}
              onClick={() => finish(false)}
            >
              خلاص
            </QuestionButton>
          </QuestionTray>
        }
      >
        <QuestionTitle>
          {right
            ? "صح"
            : voice.transcript ||
              (voice.state === "permission-denied"
                ? "المايك مقفول"
                : voice.state === "unsupported"
                  ? "المتصفح ما يدعمه"
                  : "قل الجواب")}
        </QuestionTitle>
      </QuestionSheet>
    </>
  );
}
