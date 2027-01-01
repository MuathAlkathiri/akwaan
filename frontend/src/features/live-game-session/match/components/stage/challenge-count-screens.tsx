"use client";

import { useContext } from "react";
import { LookStage } from "@/components/look/look-stage";
import look from "@/components/look/look.module.css";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { CountFace, useCountStep, type CountStep } from "./challenge-count";
import { PhoneFrameBody } from "./phone-frame";
import {
  ChallengeAbortSlotContext,
  ChallengeTeamSlotContext,
  ChallengeWorldNameContext,
  useStageGlow,
} from "./stage-context";
import { TeamMascot } from "./team-mascot";
import styles from "./stage.module.css";

/**
 * «المواجهة»: the count's screen on the room's TV, for every challenge that
 * opens with one. The challenge's name and its World show from the first
 * instant, the two teams' characters walk in from their own sides, step closer
 * on every number, lean in on «1», and raise their arms on «يلا!». No sound
 * plays until a face appears.
 */
export function ChallengeTvCount({
  title,
  teams,
  startAt,
  rayColor,
  onStep,
  testId = "challenge-tv-count",
}: {
  /** The challenge's own name: «اقرأ خصمك», «القنبلة», «مين أقرب». */
  title: string;
  teams: ReadonlyArray<{ id: string; slot: TeamSlot }>;
  startAt: number;
  /** The World's colour, as the screen has it; it lights the page. */
  rayColor: string;
  onStep?: (step: CountStep) => void;
  testId?: string;
}) {
  const abort = useContext(ChallengeAbortSlotContext);
  const glow = useStageGlow(rayColor);
  const step = useCountStep(startAt, onStep);
  return (
    <CountScene
      testId={testId}
      surface="tv"
      title={title}
      step={step}
      glow={glow}
      // The first team stands on the right, as everywhere in the Match.
      figures={teams.slice(0, 2).map((team, index) => ({
        slot: team.slot,
        side: index === 0 ? 1 : -1,
      }))}
      className="min-h-[635px] flex-1 rounded-[28px]"
    >
      {abort && (
        <div className="absolute end-4 top-4 z-[5] flex items-center gap-3">
          {abort}
        </div>
      )}
    </CountScene>
  );
}

/** The same count on a phone, with that phone's own team. */
export function ChallengePhoneCount({
  title,
  startAt,
  testId = "challenge-phone-count",
  onStep,
}: {
  title: string;
  startAt: number;
  testId?: string;
  /** Called once per face as it appears, for a phone that is the screen. */
  onStep?: (step: CountStep) => void;
}) {
  const slot = useContext(ChallengeTeamSlotContext);
  const glow = useStageGlow();
  const step = useCountStep(startAt, onStep);
  return (
    <PhoneFrameBody>
      <CountScene
        testId={testId}
        surface="phone"
        title={title}
        step={step}
        glow={glow}
        figures={slot ? [{ slot, side: 0 }] : []}
        className="flex-1"
      >
        <span className={styles.countReady} data-shown={step === undefined}>
          جهزوا نفسكم
        </span>
      </CountScene>
    </PhoneFrameBody>
  );
}

/** «عالم كرة القدم»: some Worlds are stored with «عالم», some without. */
const worldLabel = (name: string) =>
  `عالم ${name.trim().replace(/^عالم\s+/, "")}`;

function CountScene({
  testId,
  surface,
  title,
  step,
  glow,
  figures,
  className,
  children,
}: {
  testId: string;
  surface: "tv" | "phone";
  title: string;
  step: CountStep | undefined;
  glow: string;
  figures: ReadonlyArray<{ slot: TeamSlot; side: 1 | 0 | -1 }>;
  className: string;
  children?: React.ReactNode;
}) {
  const world = useContext(ChallengeWorldNameContext);
  const beat = step ?? "before";
  const Scene = surface === "phone" ? "main" : "div";
  return (
    <LookStage
      glow={glow}
      data-testid={testId}
      data-step={beat}
      data-surface={surface}
      className={cn("relative overflow-hidden", styles.count, className)}
    >
      <div className={styles.countBox}>
        <Scene className={styles.countScene}>
          <div className={styles.countName}>
            <h1 className={cn(look.title, styles.countTitle)}>{title}</h1>
            {world && <p className={styles.countWorld}>{worldLabel(world)}</p>}
          </div>
          <CountFace step={step} className={styles.countFace} />
          {figures.map((figure) => (
            <div
              key={figure.slot}
              data-count-team={figure.slot}
              className={styles.countTeam}
              style={{ "--side": figure.side } as React.CSSProperties}
            >
              <i aria-hidden className={styles.countShade} />
              <span
                // Keyed by the beat, so every number replays the step.
                key={beat}
                className={cn(
                  styles.countBody,
                  step === 3
                    ? styles.countJump
                    : step !== undefined && styles.countStep,
                )}
              >
                <TeamMascot
                  slot={figure.slot}
                  pose={step === 3 ? "cheer" : "stand"}
                  className="block w-full overflow-visible"
                />
              </span>
            </div>
          ))}
          {children}
        </Scene>
      </div>
    </LookStage>
  );
}
