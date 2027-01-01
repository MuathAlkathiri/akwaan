"use client";

import type { ReactNode } from "react";
import { BidiText } from "@/components/akwaan/bidi-text";
import { getMediaUrl } from "@/lib/api/media-url";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { PlayerAvatar } from "../match/components/stage/player-badge";
import {
  QuestionButton,
  QuestionField,
  QuestionFrame,
  QuestionLine,
  QuestionPicture,
  QuestionPrompt,
  QuestionSheet,
  QuestionStage,
  QuestionStamp,
  QuestionTitle,
  QuestionTray,
  QuestionWaiting,
  SeamRing,
} from "../match/components/stage/question-frame";
import type { LaqathaClueView } from "../match/laqatha.presentation";
import { useButtonLines } from "./button-lines";
import { useLaqathaCopy, useLaqathaNoTv } from "./laqatha-copy";
import styles from "./laqatha-phone.module.css";
import cinema from "./laqatha-stage.module.css";
import { LaqathaCoin } from "./laqatha-tv-screen";

/**
 * «القطها» on a player's phone, in the shared question frame. The room's screen
 * holds the clues; in a game with no TV each screen here is given them.
 */

const QUESTION = "وش اسم الفيلم؟";

export interface LaqathaClock {
  seconds: number;
  fraction: number;
}
const ring = (clock: LaqathaClock | undefined, urgentFrom: number) =>
  clock ? { timer: <SeamRing {...clock} urgentFrom={urgentFrom} /> } : {};

/** The clues that passed, small: what each was worth and what it said. */
function PassedClues({ clues }: { clues: readonly LaqathaClueView[] }) {
  if (!clues.length) return null;
  return (
    <ol aria-label="الأدلة اللي راحت" className={styles.passed}>
      {clues.map((clue) => (
        <li key={clue.order} data-testid={`laqatha-phone-clue-${clue.order}`}>
          <b>{clue.value}</b>
          {clue.modality === "image" && clue.media?.assets[0] && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={getMediaUrl(clue.media.assets[0].url)}
              alt={`الدليل ${clue.order}`}
            />
          )}
          {clue.text?.ar && (
            <span>
              <BidiText>{clue.text.ar}</BidiText>
            </span>
          )}
        </li>
      ))}
    </ol>
  );
}

/** The stage of a race with no TV: the clues so far, the newest large. */
function ClueStage({
  clues,
  line,
}: {
  clues: readonly LaqathaClueView[];
  /** What just happened to the other side. */
  line?: string | undefined;
}) {
  const newest = clues.at(-1);
  const picture =
    newest?.modality === "image" ? newest.media?.assets[0]?.url : undefined;
  return (
    <QuestionStage
      {...(picture
        ? {
            picture: (
              <QuestionPicture
                key={picture}
                url={getMediaUrl(picture)}
                alt={`الدليل ${newest!.order}`}
                testId="laqatha-phone-picture"
              />
            ),
          }
        : {})}
    >
      <QuestionLine testId="laqatha-phone-question">
        {line ? <BidiText>{line}</BidiText> : QUESTION}
      </QuestionLine>
      <PassedClues clues={clues.slice(0, -1)} />
      {newest?.text?.ar && (
        <div key={newest.order} className={cinema.clueIn}>
          <QuestionPrompt testId="laqatha-phone-clue">
            {newest.text.ar}
          </QuestionPrompt>
        </div>
      )}
    </QuestionStage>
  );
}

function Price({ reward }: { reward: number }) {
  return (
    <div className={styles.price}>
      <LaqathaCoin
        key={reward}
        value={reward}
        testId="laqatha-phone-reward"
        className={cn(styles.coin, cinema.flip)}
      />
      <span>
        نقاط الحين
        <small>تنقص مع كل دليل</small>
      </span>
    </div>
  );
}

/**
 * The race: what a grab is worth now (it falls with every clue) and one big
 * «القطها!».
 */
export function LaqathaPhoneGrab({
  reward,
  onGrab,
  disabled,
  sending,
  last,
  clues,
  clock,
  rivalMissed,
}: {
  reward: number;
  onGrab: () => void;
  disabled: boolean;
  sending: boolean;
  /** The other side is out of this film already. */
  last: boolean;
  /** No TV: the clues shown so far, and when the next one comes. */
  clues?: readonly LaqathaClueView[] | undefined;
  clock?: LaqathaClock | undefined;
  rivalMissed?: string | undefined;
}) {
  const copy = useLaqathaCopy();
  const lines = useButtonLines();
  return (
    <QuestionFrame testId="laqatha-claim-cta">
      {clues ? (
        <ClueStage clues={clues} line={rivalMissed} />
      ) : (
        <QuestionStage>
          <QuestionTitle main>{copy.hint}</QuestionTitle>
          <Price reward={reward} />
        </QuestionStage>
      )}
      <QuestionSheet
        {...ring(clock, 3)}
        tray={
          <QuestionTray>
            <QuestionButton
              data-testid="laqatha-claim"
              disabled={disabled}
              onClick={onGrab}
              note={last ? lines.filmGrabLast : lines.filmGrab}
              className={styles.grab ?? ""}
            >
              {sending ? "لحظة…" : "القطها!"}
            </QuestionButton>
          </QuestionTray>
        }
      >
        {clues ? (
          <div className="flex justify-center">
            <Price reward={reward} />
          </div>
        ) : undefined}
      </QuestionSheet>
    </QuestionFrame>
  );
}

/**
 * The grabber's own phone: their clock, what a right answer is worth, and the
 * one field for the film's name. Nobody else on the team gets it.
 */
export function LaqathaPhoneType({
  clock,
  reward,
  answer,
  onAnswer,
  onSubmit,
  disabled,
  sending,
}: {
  clock?: LaqathaClock | undefined;
  reward: number;
  answer: string;
  onAnswer: (value: string) => void;
  onSubmit: () => void;
  disabled: boolean;
  sending: boolean;
}) {
  const lines = useButtonLines();
  return (
    <QuestionFrame testId="laqatha-answer">
      <QuestionStage>
        <QuestionStamp>لقطتها!</QuestionStamp>
        <div className={styles.asked}>
          <QuestionTitle main>{QUESTION}</QuestionTitle>
        </div>
        <QuestionLine>
          لك <bdi dir="ltr">+{reward}</bdi> لو صح
        </QuestionLine>
      </QuestionStage>
      <form
        className="contents"
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit();
        }}
      >
        <QuestionSheet
          {...ring(clock, 5)}
          tray={
            <QuestionTray>
              <QuestionButton
                type="submit"
                data-testid="laqatha-answer-submit"
                disabled={disabled || !answer.trim()}
                note={lines.filmAnswer}
              >
                {sending ? "نرسل…" : "أرسل الجواب"}
              </QuestionButton>
            </QuestionTray>
          }
        >
          <QuestionField>
            <label>
              <span className="sr-only">اسم الفيلم</span>
              <input
                // eslint-disable-next-line jsx-a11y/no-autofocus -- the window is 25 seconds; every tap costs time
                autoFocus
                type="text"
                autoComplete="off"
                enterKeyHint="send"
                value={answer}
                onChange={(event) => onAnswer(event.target.value)}
                placeholder="اكتب اسم الفيلم"
                data-testid="laqatha-answer-input"
              />
            </label>
          </QuestionField>
        </QuestionSheet>
      </form>
    </QuestionFrame>
  );
}

/** One of the team types; the rest watch who. */
export function LaqathaPhoneMate({
  avatarKey,
  slot,
  title,
  reward,
}: {
  avatarKey: string | undefined;
  slot: TeamSlot;
  title: string;
  reward: number;
}) {
  return (
    <QuestionFrame testId="laqatha-answer-locked">
      <QuestionStage>
        <PlayerAvatar avatarKey={avatarKey} slot={slot} size={120} ring={5} />
        <QuestionTitle main>
          <bdi>{title}</bdi>
        </QuestionTitle>
        <QuestionLine>
          لكم <bdi dir="ltr">+{reward}</bdi> لو صح
        </QuestionLine>
      </QuestionStage>
    </QuestionFrame>
  );
}

/** The other side grabbed it: no clue is anywhere while it types. */
export function LaqathaPhoneRival({
  slot,
  title,
  line,
  reward,
  clock,
}: {
  slot: TeamSlot;
  title: ReactNode;
  line: string;
  /** No TV: what is at stake. */
  reward?: number | undefined;
  clock?: LaqathaClock | undefined;
}) {
  return (
    <QuestionFrame testId="laqatha-phone-wait">
      <QuestionStage>
        {reward === undefined ? (
          <QuestionTitle main>عيونكم على الشاشة</QuestionTitle>
        ) : (
          <>
            <LaqathaCoin value={reward} className={styles.coin ?? ""} />
            <QuestionTitle main>نقاط لو صح</QuestionTitle>
          </>
        )}
      </QuestionStage>
      <QuestionSheet tone="theirs" slot={slot} {...ring(clock, 5)}>
        <QuestionWaiting slot={slot} title={title}>
          <QuestionLine>{line}</QuestionLine>
        </QuestionWaiting>
      </QuestionSheet>
    </QuestionFrame>
  );
}

/** This side missed the film. With no TV it still reads the clues fall. */
export function LaqathaPhoneOut({
  slot,
  line,
  clues,
  clock,
}: {
  /** The side still in. */
  slot: TeamSlot;
  line: string;
  clues?: readonly LaqathaClueView[] | undefined;
  clock?: LaqathaClock | undefined;
}) {
  const copy = useLaqathaCopy();
  const noTv = useLaqathaNoTv();
  if (!clues)
    return (
      <QuestionFrame testId="laqatha-phone-out">
        <QuestionStage>
          <QuestionStamp tone="wrong">غلط!</QuestionStamp>
          <QuestionTitle main>{copy.out}</QuestionTitle>
          <QuestionLine>{line}</QuestionLine>
        </QuestionStage>
      </QuestionFrame>
    );
  return (
    <QuestionFrame testId="laqatha-phone-out">
      {clues.length ? (
        <ClueStage clues={clues} />
      ) : (
        <QuestionStage>
          <QuestionTitle main>{noTv.rivalTypes}</QuestionTitle>
        </QuestionStage>
      )}
      <QuestionSheet tone="theirs" slot={slot} {...ring(clock, 3)}>
        <QuestionWaiting slot={slot} title={copy.out}>
          <QuestionLine>{line}</QuestionLine>
          {clues.length > 0 && (
            <QuestionLine>{noTv.rivalPlays}</QuestionLine>
          )}
        </QuestionWaiting>
      </QuestionSheet>
    </QuestionFrame>
  );
}
