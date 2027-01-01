"use client";

import { BidiText } from "@/components/akwaan/bidi-text";
import styles from "./question-answers.module.css";

const LETTERS = ["أ", "ب", "ج", "د", "هـ", "و"];
/** A longer answer needs the whole width, so the four become a list. */
const HALF_WIDTH = 22;

export interface QuestionAnswer {
  id: string;
  label: string;
}

/**
 * The answers to choose from, lettered. With nothing chosen they are all
 * alike; the chosen one takes this side's colour and the rest become outlines
 * that can still be read, and still be pressed.
 */
export function QuestionAnswers({
  answers,
  picked,
  disabled = false,
  onPick,
  testId,
  answerTestId,
}: {
  answers: readonly QuestionAnswer[];
  picked?: string | undefined;
  disabled?: boolean;
  /** Absent on a phone that only watches. */
  onPick?: (id: string) => void;
  testId?: string;
  /** Names each button, `<answerTestId>-<id>`. */
  answerTestId?: string;
}) {
  const list = answers.some((answer) => answer.label.length > HALF_WIDTH);
  const face = (answer: QuestionAnswer, index: number) => (
    <>
      {/* «أ» over «أ» would say it twice. */}
      {answer.label.trim() !== LETTERS[index] && (
        <i aria-hidden>{LETTERS[index] ?? index + 1}</i>
      )}
      <span>
        <BidiText>{answer.label}</BidiText>
      </span>
    </>
  );
  return (
    <div
      {...(testId ? { "data-testid": testId } : {})}
      data-columns={list ? 1 : 2}
      data-picked={picked ? "true" : "false"}
      className={styles.answers}
    >
      {answers.map((answer, index) =>
        onPick ? (
          <button
            key={answer.id}
            type="button"
            {...(answerTestId
              ? { "data-testid": `${answerTestId}-${answer.id}` }
              : {})}
            aria-pressed={picked === answer.id}
            disabled={disabled}
            onClick={() => onPick(answer.id)}
            className={styles.answer}
          >
            {face(answer, index)}
          </button>
        ) : (
          <div key={answer.id} aria-disabled className={styles.answer}>
            {face(answer, index)}
          </div>
        ),
      )}
    </div>
  );
}

/** The same answers on the stage, for whoever is only reading the other. */
export function QuestionOptions({
  answers,
}: {
  answers: readonly QuestionAnswer[];
}) {
  const list = answers.some((answer) => answer.label.length > HALF_WIDTH);
  return (
    <ul data-columns={list ? 1 : 2} className={styles.options}>
      {answers.map((answer) => (
        <li key={answer.id}>
          <BidiText>{answer.label}</BidiText>
        </li>
      ))}
    </ul>
  );
}
