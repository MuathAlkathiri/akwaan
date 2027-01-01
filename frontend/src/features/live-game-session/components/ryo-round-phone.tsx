"use client";

import type { ReactNode } from "react";
import type { TeamSlot } from "@/lib/team-identity";
import { authoredText } from "../authored-text";
import {
  RYO_DECISION_PRESENTATION,
  type RyoDecision,
} from "../match/ryo-decision.presentation";
import {
  QuestionAnswers,
  QuestionOptions,
} from "../match/components/stage/question-answers";
import {
  QuestionButton,
  QuestionCharacter,
  QuestionFrame,
  QuestionLine,
  QuestionPair,
  QuestionPrompt,
  QuestionSheet,
  QuestionStage,
  QuestionTitle,
  QuestionTray,
  QuestionWaiting,
  SeamRing,
} from "../match/components/stage/question-frame";
import { personPhrase } from "../match/person-phrases";
import own from "./ryo-round-phone.module.css";
import { otherRyoRead, RYO_SECRETS, type RyoSecret } from "./ryo-round-copy";
import {
  ryoChangeLine,
  ryoReadLine,
  useButtonLines,
} from "./button-lines";
import type { RyoItem } from "./ryo-view-model";

const answersOf = (item: RyoItem) =>
  (item.options ?? []).map((option) => ({
    id: option.id,
    label: authoredText(option.label),
  }));

const ring = (
  seconds: number | undefined,
  fraction: number,
  urgentFrom?: number,
) =>
  seconds === undefined
    ? {}
    : {
        timer: (
          <SeamRing
            seconds={seconds}
            fraction={fraction}
            {...(urgentFrom === undefined ? {} : { urgentFrom })}
          />
        ),
      };

/** «الدور على …», for the teammates of whoever plays this side. */
function TurnLine({ name }: { name: string }) {
  return (
    <QuestionLine testId="ryo-phone-turn-line">
      <bdi>{personPhrase("turn", name)}</bdi>
    </QuestionLine>
  );
}

/** The rival's character beside what is asked about them. */
function Reading({ slot, children }: { slot: TeamSlot; children: ReactNode }) {
  return (
    <div className={own.reading}>
      <QuestionCharacter slot={slot} pose="stand" />
      {children}
    </div>
  );
}

/**
 * The answerer: the question on the stage, its lettered answers in the cream,
 * and the secret in the tray. The secret's press is also the send, and it opens
 * only once an answer is picked.
 */
export function RyoAnswerPhone({
  item,
  seconds,
  fraction,
  canAct,
  holderName,
  picked,
  sending,
  onPick,
  onSend,
  replay,
  picture,
}: {
  item: RyoItem;
  seconds?: number;
  fraction: number;
  /** This phone plays: a teammate sees the same page with nothing to press. */
  canAct: boolean;
  holderName?: string;
  picked: string | undefined;
  sending: boolean;
  onPick: (optionId: string) => void;
  onSend: (secret: RyoSecret) => void;
  replay?: ReactNode;
  /** The question's picture, when there is no TV to show it. */
  picture?: ReactNode;
}) {
  const lines = useButtonLines();
  return (
    <QuestionFrame testId="ryo-phone-choose">
      <QuestionStage {...(picture ? { picture } : {})}>
        <QuestionPrompt>{authoredText(item.prompt)}</QuestionPrompt>
      </QuestionStage>
      <QuestionSheet
        {...ring(seconds, fraction)}
        {...(canAct
          ? {
              tray: (
                <QuestionTray
                  hint={
                    <span role="status" data-testid="ryo-phone-secret-hint">
                      {sending
                        ? "جارٍ تثبيت اختيارك…"
                        : picked
                          ? "سرك ما ينكشف إلا في النهاية"
                          : "اختار جوابك أول"}
                    </span>
                  }
                >
                  <QuestionPair>
                    {RYO_SECRETS.map(({ secret, label }) => (
                      <QuestionButton
                        key={secret}
                        tone={secret === "know" ? "gold" : "purple"}
                        data-secret={secret}
                        disabled={!picked || sending}
                        onClick={() => onSend(secret)}
                        note={secret === "know" ? lines.ryoKnow : lines.ryoGuess}
                      >
                        {label}
                      </QuestionButton>
                    ))}
                  </QuestionPair>
                </QuestionTray>
              ),
            }
          : {})}
      >
        <QuestionAnswers
          testId={
            canAct ? "ryo-phone-answer-controls" : "ryo-phone-answer-preview"
          }
          answers={answersOf(item)}
          {...(canAct ? { picked, disabled: sending, onPick } : {})}
        />
        {!canAct && holderName && <TurnLine name={holderName} />}
        {replay}
      </QuestionSheet>
    </QuestionFrame>
  );
}

/**
 * The answerer once the answer is in: a face to keep and what to hide, over the
 * reader's colour while they decide.
 */
export function RyoActPhone({
  slot,
  readerName,
  readerSlot,
  secret,
  mine,
  noTv = false,
  seconds,
  fraction = 1,
}: {
  slot: TeamSlot;
  readerName: string;
  readerSlot: TeamSlot;
  /** Only on the phone that sent it. */
  secret: RyoSecret | undefined;
  mine: boolean;
  /** There is no screen to look at. */
  noTv?: boolean;
  seconds?: number;
  fraction?: number;
}) {
  const line = RYO_SECRETS.find((entry) => entry.secret === secret)?.act;
  return (
    <QuestionFrame testId="ryo-phone-act">
      <QuestionStage>
        <QuestionCharacter slot={slot} size="lg" pose="stand" />
        <QuestionTitle main>
          {mine ? (
            <>
              مثّل على <bdi>{readerName}</bdi>!
            </>
          ) : noTv ? (
            "لحظة…"
          ) : (
            "عيونكم على الشاشة"
          )}
        </QuestionTitle>
        {mine && line && (
          <QuestionLine testId="ryo-phone-act-line">{line}</QuestionLine>
        )}
      </QuestionStage>
      <QuestionSheet
        tone="theirs"
        slot={readerSlot}
        {...ring(seconds, fraction)}
      >
        <QuestionWaiting
          slot={readerSlot}
          title={personPhrase("decision", readerName)}
        />
      </QuestionSheet>
    </QuestionFrame>
  );
}

/** The reader: the rival's face, one question about them, «إيه» or «لا». */
export function RyoReadPhone({
  answererName,
  answererSlot,
  seconds,
  fraction,
  canAct,
  holderName,
  picked,
  onChoose,
  replay,
  question,
}: {
  answererName: string;
  answererSlot: TeamSlot;
  seconds?: number;
  fraction: number;
  canAct: boolean;
  holderName?: string;
  picked: RyoDecision | undefined;
  onChoose: (read: RyoDecision) => void;
  replay?: ReactNode;
  /** The question the other player is answering, when there is no TV. */
  question?: { item: RyoItem; picture?: ReactNode };
}) {
  const lines = useButtonLines();
  return (
    <QuestionFrame testId="ryo-phone-read">
      <QuestionStage
        {...(question?.picture ? { picture: question.picture } : {})}
      >
        {question ? (
          <div data-testid="ryo-phone-read-question" className="contents">
            <QuestionPrompt>
              {authoredText(question.item.prompt)}
            </QuestionPrompt>
            <QuestionOptions answers={answersOf(question.item)} />
          </div>
        ) : (
          <QuestionTitle>عيونكم على الشاشة</QuestionTitle>
        )}
      </QuestionStage>
      <QuestionSheet
        {...ring(seconds, fraction)}
        {...(canAct
          ? {
              tray: (
                <QuestionTray
                  {...(picked
                    ? {
                        hint: (
                          <span data-testid="ryo-phone-read-line">
                            تقدر تغيّر لين ينتهي الوقت
                          </span>
                        ),
                      }
                    : {})}
                >
                  <QuestionPair data-testid="ryo-phone-decision-controls">
                    {(["steal", "trust"] as const).map((read) => (
                      <QuestionButton
                        key={read}
                        size="yesno"
                        data-decision={read}
                        aria-pressed={picked === read}
                        data-rest={
                          picked && picked !== read ? "true" : undefined
                        }
                        onClick={() => onChoose(read)}
                        note={ryoReadLine(lines, read)}
                      >
                        {RYO_DECISION_PRESENTATION[read].title}
                      </QuestionButton>
                    ))}
                  </QuestionPair>
                </QuestionTray>
              ),
            }
          : {})}
      >
        <Reading slot={answererSlot}>
          <QuestionTitle main={!question}>
            جواب <bdi>{answererName}</bdi>
            <br />
            بيطلع صح؟
          </QuestionTitle>
        </Reading>
        {!canAct && holderName && <TurnLine name={holderName} />}
        {replay}
      </QuestionSheet>
    </QuestionFrame>
  );
}

/** The confrontation on the reader's phone: stand by it, or turn it over. */
export function RyoConfrontPhone({
  answererName,
  answererSlot,
  read,
  seconds,
  fraction,
  canAct,
  holderName,
  busy,
  onLock,
  onChange,
}: {
  answererName: string;
  answererSlot: TeamSlot;
  /** The word as the server has it now. */
  read: RyoDecision;
  seconds: number;
  fraction: number;
  canAct: boolean;
  holderName?: string;
  busy: boolean;
  onLock: () => void;
  onChange: () => void;
}) {
  const lines = useButtonLines();
  return (
    <QuestionFrame testId="ryo-phone-confront">
      <QuestionStage>
        <QuestionCharacter slot={answererSlot} size="lg" pose="stand" />
        <QuestionLine>
          جواب <bdi>{answererName}</bdi>؟ قلت
        </QuestionLine>
        <QuestionTitle main key={read} testId="ryo-phone-confront-read">
          {RYO_DECISION_PRESENTATION[read].revealLabel}
        </QuestionTitle>
      </QuestionStage>
      <QuestionSheet
        {...ring(seconds, fraction, 3)}
        {...(canAct
          ? {
              tray: (
                <QuestionTray>
                  <QuestionPair data-testid="ryo-phone-confront-controls">
                    <QuestionButton
                      size="tall"
                      disabled={busy}
                      onClick={onLock}
                      data-testid="ryo-phone-lock"
                      note={lines.ryoLock}
                    >
                      ثابت
                    </QuestionButton>
                    <QuestionButton
                      size="tall"
                      tone="ghost"
                      disabled={busy}
                      onClick={onChange}
                      data-testid="ryo-phone-change"
                      note={
                        <span data-free="">
                          {ryoChangeLine(
                            RYO_DECISION_PRESENTATION[otherRyoRead(read)].title,
                          )}
                        </span>
                      }
                    >
                      غيّرت رأيي
                    </QuestionButton>
                  </QuestionPair>
                </QuestionTray>
              ),
            }
          : {})}
      >
        {!canAct && holderName ? <TurnLine name={holderName} /> : undefined}
      </QuestionSheet>
    </QuestionFrame>
  );
}

/** While the screen tells the story, the phones do not spoil it. */
export function RyoRevealWaitPhone({ slot }: { slot: TeamSlot }) {
  return (
    <QuestionFrame testId="ryo-phone-reveal-wait">
      <QuestionStage>
        <QuestionCharacter slot={slot} size="lg" pose="stand" />
        <QuestionTitle main>لحظة الكشف...</QuestionTitle>
      </QuestionStage>
    </QuestionFrame>
  );
}
