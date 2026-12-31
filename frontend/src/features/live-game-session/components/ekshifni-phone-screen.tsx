"use client";

import type { ReactNode } from "react";
import { EkshifniBoard } from "@/components/akwaan/ekshifni-board";
import type { EkshifniRegionView } from "../match/ekshifni.presentation";
import {
  QuestionButton,
  QuestionFrame,
  QuestionLine,
  QuestionMedia,
  QuestionSheet,
  QuestionStage,
  QuestionTitle,
  QuestionTray,
} from "../match/components/stage/question-frame";
import styles from "./ekshifni-phone.module.css";

/**
 * «اكشفني» on a phone that has the picture itself: one large picture, its shut
 * regions pressed where they are, and the answer under it.
 *
 * It draws only what it is given. A phone in the room is given no picture and
 * keeps its own numbers.
 */
export function EkshifniPhoneScreen({
  url,
  regions,
  newestRegionId,
  numbers,
  step,
  value,
  choice,
  onPick,
  busy,
  answer,
  children,
}: {
  url: string;
  regions: EkshifniRegionView[];
  newestRegionId?: string;
  /** The same regions as numbers, for a picture that did not load. */
  numbers: ReactNode;
  step: string;
  /** What the picture is worth now. */
  value: number;
  /** Whose choice the next region is, and what it costs. */
  choice: { title: ReactNode; line?: ReactNode };
  /** Present only where this phone may open a region. */
  onPick?: (regionId: string) => void;
  busy: boolean;
  /** Present only where this phone may answer. */
  answer?: {
    value: string;
    onChange: (value: string) => void;
    onSubmit: () => void;
    sending: boolean;
  };
  /** Why there is no answer field. */
  children?: ReactNode;
}) {
  const ready = Boolean(answer?.value.trim()) && !busy;
  return (
    <QuestionFrame
      testId="ekshifni-phone"
      {...(styles.frame ? { className: styles.frame } : {})}
    >
      <QuestionStage
        {...(styles.middle ? { className: styles.middle } : {})}
        picture={
          <QuestionMedia>
            <div className={styles.board}>
              <EkshifniBoard
                key={url}
                fit
                url={url}
                altText="الصورة المغطاة"
                regions={regions}
                disabled={busy}
                whenBroken={numbers}
                {...(newestRegionId ? { newestRegionId } : {})}
                {...(onPick ? { onPick } : {})}
              />
            </div>
          </QuestionMedia>
        }
      >
        <div className={styles.foot}>
          <div>
            <QuestionTitle main testId="ekshifni-phone-choice">
              {choice.title}
            </QuestionTitle>
            {choice.line && <QuestionLine>{choice.line}</QuestionLine>}
          </div>
          <div className={styles.facts}>
            <span>{step}</span>
            <span className={styles.value} data-testid="ekshifni-value">
              قيمة الصورة الحين <b>{value}</b>
            </span>
          </div>
        </div>
      </QuestionStage>
      <QuestionSheet
        {...(answer && styles.answer ? { className: styles.answer } : {})}
        {...(answer
          ? {
              tray: (
                <QuestionTray>
                  <QuestionButton
                    data-testid="ekshifni-answer-submit"
                    disabled={!ready}
                    onClick={answer.onSubmit}
                  >
                    {answer.sending ? "نرسلها…" : "إرسال الإجابة"}
                  </QuestionButton>
                </QuestionTray>
              ),
            }
          : {})}
      >
        {answer ? (
          <input
            type="text"
            aria-label="إجابتك"
            autoComplete="off"
            enterKeyHint="send"
            placeholder="مين هذا؟"
            value={answer.value}
            data-testid="ekshifni-answer-input"
            className={styles.field}
            onChange={(event) => answer.onChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && ready) answer.onSubmit();
            }}
          />
        ) : (
          children
        )}
      </QuestionSheet>
    </QuestionFrame>
  );
}
