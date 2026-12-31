"use client";

import type { ReactNode } from "react";
import { BidiText } from "@/components/akwaan/bidi-text";
import type { TeamSlot } from "@/lib/team-identity";
import type { PhoneNav } from "../../../components/ryo-phone-screen";
import { PlayerAvatar } from "./player-badge";
import {
  QuestionButton,
  QuestionCharacter,
  QuestionFrame,
  QuestionLine,
  QuestionSheet,
  QuestionStage,
  QuestionStamp,
  QuestionTitle,
  QuestionTray,
  useOwnSlot,
} from "./question-frame";
import styles from "./question-frame.module.css";
import { signedPoint } from "./teams-stage";

/**
 * The two moments every challenge has around its questions, in the same frame:
 * how a question went, and a plain wait. Filled by the challenge, drawn here.
 */

/** The way on, in the tray: a button, or who holds it. */
export function QuestionNavTray({
  nav,
  testId = "ryo-phone-next",
}: {
  nav: PhoneNav;
  testId?: string;
}) {
  if (nav.kind === "none") return null;
  return (
    <QuestionTray>
      {nav.kind === "button" ? (
        <QuestionButton
          data-testid={testId}
          disabled={nav.busy}
          onClick={nav.onClick}
        >
          {nav.label}
        </QuestionButton>
      ) : (
        <span data-testid="ryo-phone-navigator" className={styles.navigator}>
          {nav.avatarKey && (
            <PlayerAvatar avatarKey={nav.avatarKey} slot={nav.slot} size={36} />
          )}
          <bdi>{nav.text}</bdi>
        </span>
      )}
    </QuestionTray>
  );
}

/** How a question went for whoever holds this phone. */
export function QuestionAfter({
  slot,
  delta,
  title,
  line,
  picture,
  stage,
  children,
  verdict,
  nav,
}: {
  slot: TeamSlot;
  /** This side's points from the question. */
  delta: number;
  title: string;
  line?: string;
  picture?: ReactNode;
  /** More of the result, on the stage (the numbers on their line). */
  stage?: ReactNode;
  /** `QuestionTiles`: the answer and what each side sent. */
  children?: ReactNode;
  /** «عجبني السؤال» / «فيه غلط؟», as the shell offers them. */
  verdict?: ReactNode;
  nav: PhoneNav;
}) {
  const cream = children || verdict;
  return (
    <QuestionFrame testId="ryo-phone-after" data-delta={delta}>
      <QuestionStage {...(picture ? { picture } : {})}>
        {!picture && (
          <QuestionCharacter
            slot={slot}
            size={stage || children ? "md" : "lg"}
            pose={delta > 0 ? "cheer" : delta < 0 ? "sad" : "stand"}
          />
        )}
        <QuestionTitle main>
          <BidiText>{title}</BidiText>
        </QuestionTitle>
        {line && (
          <QuestionLine>
            <BidiText>{line}</BidiText>
          </QuestionLine>
        )}
        {delta !== 0 && (
          <QuestionStamp
            tone={delta > 0 ? "right" : "wrong"}
            testId="ryo-phone-after-points"
            className={styles.points ?? ""}
          >
            <bdi dir="ltr">{signedPoint(delta)}</bdi>
          </QuestionStamp>
        )}
        {stage}
      </QuestionStage>
      {(cream || nav.kind !== "none") && (
        <QuestionSheet tray={<QuestionNavTray nav={nav} />}>
          {cream ? (
            <>
              {children}
              {verdict}
            </>
          ) : undefined}
        </QuestionSheet>
      )}
    </QuestionFrame>
  );
}

/** A wait that is nobody's turn: this side's character, and one line. */
export function QuestionPlain({
  children,
  testId,
  nav,
  timer,
}: {
  children: ReactNode;
  testId: string;
  nav?: PhoneNav;
  timer?: ReactNode;
}) {
  const own = useOwnSlot();
  return (
    <QuestionFrame>
      <QuestionStage>
        <QuestionCharacter slot={own} size="lg" pose="stand" />
        <QuestionTitle main testId={testId}>
          {children}
        </QuestionTitle>
      </QuestionStage>
      {((nav && nav.kind !== "none") || timer) && (
        <QuestionSheet
          {...(timer ? { timer } : {})}
          {...(nav ? { tray: <QuestionNavTray nav={nav} /> } : {})}
        />
      )}
    </QuestionFrame>
  );
}

/**
 * The gap between two questions, on the ground the questions stand on. A plain
 * page here would flash between two dark ones.
 */
export function QuestionPreparing() {
  const own = useOwnSlot();
  return (
    <QuestionFrame testId="challenge-preparing" data-preparing="recurring">
      <QuestionStage>
        <QuestionCharacter slot={own} size="lg" pose="stand" />
        <div role="status" aria-live="polite">
          <QuestionTitle main>السؤال التالي بعد لحظة…</QuestionTitle>
        </div>
      </QuestionStage>
    </QuestionFrame>
  );
}
