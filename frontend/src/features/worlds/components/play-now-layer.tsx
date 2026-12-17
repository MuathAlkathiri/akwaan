"use client";

import { useEffect, useRef, type CSSProperties, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { FacePlanet } from "@/components/akwaan/state-card";
import { GoldPill, Spark, STICKER } from "@/components/akwaan/sticker";
import {
  OCCURRENCE_COUNT,
  type DraftOccurrence,
} from "@/features/match-setup/state/match-setup-draft";
import { cn } from "@/lib/utils";
import { usePlayableScopes } from "../hooks/use-player-catalog";
import type { PlayNowLayer as PlayNowLayerState } from "../hooks/use-play-now";
import type { PlayableWorld } from "../types";
import { motionAllowed } from "../utils/motion";
import { WorldDisc } from "./world-disc";

/** The beat between one card turning over and the next. */
const TURN_STAGGER_MS = 260;

/** How far each back has moved along the row at each third of the shuffle. */
const SHUFFLE_STEPS = [
  [1, 2],
  [1, -1],
  [-2, -1],
] as const;

const TITLES: Record<PlayNowLayerState["stage"], string> = {
  picking: "نجهّز لكم…",
  cards: "هذي عوالمكم الليلة",
  "nothing-playable": "ما لقينا عوالم جاهزة لكم الحين، اختاروا بأنفسكم",
  failed: "ما ضبطت معنا",
};

/** The white sticker pill, as the hero wears it. */
const WHITE_PILL =
  "inline-flex min-h-14 items-center justify-center rounded-full bg-white px-8 font-display text-h3 font-extrabold text-brand-navy transition-transform duration-150 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[hsl(var(--brand-gold))] disabled:pointer-events-none disabled:opacity-50 motion-reduce:transform-none";
const PILL_FOCUS =
  "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white";

/**
 * «هذي عوالمكم»: what «العب الحين» drew, shown before anything is created.
 *
 * It opens on the tap and the draw runs behind three shuffling card backs, so
 * the wait is the show. The cards then turn over in play order, and the host
 * says yes, or takes the set into the home page's own setup to change it.
 */
export function PlayNowLayer({
  state,
  worlds,
  onStart,
  onCustomise,
  onChooseYourself,
  onRetry,
  onClose,
}: {
  state: PlayNowLayerState;
  worlds: readonly PlayableWorld[];
  onStart: () => void;
  /** «غيّر»: load this set into the setup below. Creates nothing. */
  onCustomise: (occurrences: DraftOccurrence[]) => void;
  onChooseYourself: () => void;
  onRetry: () => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLElement>(null);
  const { stage } = state;
  const creating = stage === "cards" && state.creating;
  const title = TITLES[stage];

  // The controls of one stage are not those of the next (and are all disabled
  // while the Match is created), so focus is held by the layer itself and the
  // new title is what gets read.
  useEffect(() => {
    ref.current?.focus();
  }, [stage, creating]);

  useEffect(() => {
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
    };
  }, []);

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === "Escape") {
      onClose();
      return;
    }
    if (event.key !== "Tab") return;
    // The page behind is inert, the site header is not: Tab stays in here.
    const controls = Array.from(
      event.currentTarget.querySelectorAll<HTMLElement>(
        "button:not(:disabled)",
      ),
    );
    const first = controls[0];
    const last = controls[controls.length - 1];
    const active = document.activeElement;
    if (!first) {
      event.preventDefault();
    } else if (
      event.shiftKey &&
      (active === first || active === event.currentTarget)
    ) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return createPortal(
    <section
      ref={ref}
      role="dialog"
      aria-modal="true"
      aria-labelledby="play-now-title"
      aria-busy={stage === "picking" || creating}
      tabIndex={-1}
      dir="rtl"
      data-testid="play-now-layer"
      data-stage={stage}
      className="fixed inset-0 z-[100] flex flex-col outline-none"
      onKeyDown={onKeyDown}
    >
      <div
        aria-hidden="true"
        className="akwaan-orbit-fade-in absolute inset-0 bg-[hsl(var(--brand-navy)/.82)] backdrop-blur-[4px]"
      />

      <div className="relative flex shrink-0 justify-end px-4 pt-4 sm:px-8 sm:pt-5">
        <button
          type="button"
          aria-label="إغلاق"
          data-testid="play-now-close"
          disabled={creating}
          onClick={onClose}
          className={cn(
            "grid size-11 place-items-center rounded-full bg-white text-brand-navy disabled:opacity-50",
            STICKER.small,
            PILL_FOCUS,
          )}
        >
          <X className="size-5" aria-hidden />
        </button>
      </div>

      {/* The middle scrolls on a screen too short for it; the actions below
          never leave the thumb. `my-auto` centres without cutting the top. */}
      <div className="relative flex min-h-0 flex-1 flex-col overflow-y-auto px-4 pb-4 sm:px-8">
        <div className="mx-auto my-auto flex w-full max-w-[64rem] flex-col items-center gap-4 md:gap-7">
          <div className="flex flex-col items-center gap-1.5 text-center">
            <h1
              id="play-now-title"
              aria-live="polite"
              className={cn(
                "font-display font-black text-white",
                stage === "nothing-playable" ? "text-h2" : "text-display",
              )}
            >
              {title}
            </h1>
            {stage === "cards" && (
              <>
                <p
                  data-testid="play-now-big-screen"
                  className="text-lead font-bold text-white md:text-body md:font-normal md:text-white/80"
                >
                  أكوان أحلى على شاشة كبيرة: افتحها على التلفزيون أو اللابتوب
                </p>
                {state.redrawn && (
                  <p
                    role="status"
                    className="text-body font-bold text-[hsl(var(--brand-gold))]"
                  >
                    بدّلنا لكم العوالم، الأولى ما عاد فيها أسئلة تكفي.
                  </p>
                )}
              </>
            )}
          </div>

          {(stage === "picking" || stage === "cards") && (
            <WorldCards
              occurrences={stage === "cards" ? state.occurrences : undefined}
              worlds={worlds}
            />
          )}
          {stage === "nothing-playable" && (
            <FacePlanet mood="level" className="size-32" />
          )}
          {stage === "failed" && (
            <p
              role="alert"
              data-testid="play-now-failed"
              className={cn(
                "max-w-md rounded-[22px] bg-brand-lavender px-6 py-5 text-center text-lead font-bold text-brand-navy",
                STICKER.base,
              )}
            >
              {state.message}
            </p>
          )}
        </div>
      </div>

      {stage !== "picking" && (
        <div className="relative mx-auto flex w-full max-w-[64rem] shrink-0 flex-col items-center gap-3 px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-2 sm:px-8 md:pb-8">
          {stage === "cards" && state.error && (
            <p
              role="alert"
              data-testid="play-now-error"
              className="rounded-2xl bg-brand-lavender px-4 py-2.5 text-center text-body font-bold text-brand-navy"
            >
              {state.error}
            </p>
          )}
          <div className="flex w-full flex-col gap-4 pe-1.5 md:w-auto md:flex-row md:gap-5">
            {stage === "cards" ? (
              <>
                <GoldPill
                  data-testid="play-now-start"
                  disabled={creating}
                  onClick={onStart}
                  className={cn("sm:min-h-14", PILL_FOCUS)}
                >
                  {creating ? "نجهّز الغرفة…" : "يلا نجمع اللاعبين"}
                </GoldPill>
                <button
                  type="button"
                  data-testid="play-now-customise"
                  disabled={creating}
                  onClick={() => onCustomise(state.occurrences)}
                  className={cn(WHITE_PILL, STICKER.base)}
                >
                  غيّر
                </button>
              </>
            ) : stage === "nothing-playable" ? (
              <GoldPill
                data-testid="play-now-choose"
                onClick={onChooseYourself}
                className={PILL_FOCUS}
              >
                اختاروا بأنفسكم
              </GoldPill>
            ) : (
              <GoldPill
                data-testid="play-now-retry"
                onClick={onRetry}
                className={PILL_FOCUS}
              >
                جرّب مرة ثانية
              </GoldPill>
            )}
          </div>
        </div>
      )}
    </section>,
    document.body,
  );
}

/**
 * The three places. Backs while the draw runs, then the Worlds in play order.
 * One list for both, so the cards that were shuffling are the ones that turn.
 */
function WorldCards({
  occurrences,
  worlds,
}: {
  occurrences?: readonly DraftOccurrence[];
  worlds: readonly PlayableWorld[];
}) {
  const animated = motionAllowed();
  return (
    <ol
      data-testid="play-now-cards"
      data-motion={animated ? "animated" : "reduced"}
      aria-hidden={occurrences ? undefined : true}
      className={cn(
        "grid w-full list-none grid-cols-1 gap-4 p-0 pe-1.5 md:grid-cols-3 md:gap-7",
        "[--shuffle-x:0px] [--shuffle-y:calc(100%_+_1rem)]",
        "md:[--shuffle-x:calc(-100%_-_1.75rem)] md:[--shuffle-y:0px]",
      )}
    >
      {Array.from({ length: OCCURRENCE_COUNT }, (_, index) => {
        const occurrence = occurrences?.[index];
        const world = worlds.find((entry) => entry.id === occurrence?.worldId);
        return (
          <li
            key={index}
            className={cn(
              "relative grid min-h-[7.5rem] md:min-h-[21rem]",
              !occurrence && animated && "akwaan-card-shuffle",
            )}
            style={
              {
                "--step-1": SHUFFLE_STEPS[index]?.[0] ?? 0,
                "--step-2": SHUFFLE_STEPS[index]?.[1] ?? 0,
                "--turn-delay": `${index * TURN_STAGGER_MS}ms`,
              } as CSSProperties
            }
          >
            {world && occurrence && (
              <WorldCard
                world={world}
                order={index + 1}
                scopeIds={occurrence.selectedScopeIds}
              />
            )}
            {/* Still there under a card that has just turned; without motion
                there is no turn, so it simply goes. */}
            {(!occurrence || animated) && (
              <CardBack turning={Boolean(occurrence)} />
            )}
          </li>
        );
      })}
    </ol>
  );
}

function CardBack({ turning }: { turning: boolean }) {
  return (
    <span
      aria-hidden="true"
      data-testid="play-now-card-back"
      className={cn(
        "absolute inset-0 block rounded-[22px] bg-brand-purple p-2.5",
        STICKER.base,
        turning && "akwaan-card-turn-away pointer-events-none",
      )}
    >
      <span className="relative grid size-full place-items-center rounded-[14px] border-2 border-dashed border-brand-dash">
        <FacePlanet mood="happy" className="size-20 md:size-32" />
        <Spark
          className="absolute right-3 top-3 size-5"
          fill="hsl(var(--brand-gold))"
        />
        <Spark
          className="absolute bottom-3 left-3 size-5"
          fill="hsl(var(--brand-gold))"
        />
      </span>
    </span>
  );
}

function WorldCard({
  world,
  order,
  scopeIds,
}: {
  world: PlayableWorld;
  order: number;
  scopeIds: readonly string[];
}) {
  const scopes = usePlayableScopes(world.id).data ?? [];
  return (
    <article
      data-testid="play-now-world"
      className={cn(
        "akwaan-card-turn-in relative flex min-w-0 items-center gap-4 rounded-[22px] bg-brand-paper px-4 py-3",
        "md:flex-col md:gap-4 md:px-5 md:pb-6 md:pt-7 md:text-center",
        STICKER.base,
      )}
    >
      <span className="absolute -right-2 -top-2.5 z-10 grid size-9 place-items-center rounded-full border-[3px] border-brand-navy bg-[hsl(var(--brand-gold))] font-display text-body font-extrabold text-brand-navy md:-right-3 md:-top-3">
        {order}
      </span>
      {/* The margin is the orbit's reach past the disc on both sides. */}
      <WorldDisc
        world={world}
        className="mx-2 size-[4.75rem] shrink-0 md:size-[9.5rem]"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-1 md:w-full md:gap-2.5">
        <h2 className="font-display text-h3 font-extrabold text-brand-navy">
          {world.name}
        </h2>
        <ul className="m-0 flex list-none flex-wrap gap-x-2 gap-y-0.5 p-0 text-small font-semibold text-brand-slate md:flex-col md:items-center md:gap-y-1 md:text-body">
          {scopeIds.map((id) => {
            const name = scopes.find((scope) => scope.id === id)?.name;
            return name ? (
              <li
                key={id}
                className="[&:not(:last-child)]:after:ms-2 [&:not(:last-child)]:after:content-['·'] md:[&:not(:last-child)]:after:content-none"
              >
                {name}
              </li>
            ) : null;
          })}
        </ul>
      </div>
    </article>
  );
}
