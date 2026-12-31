"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
} from "react";
import { Trophy } from "lucide-react";
import { cssZoomOf } from "@/components/layout/host-scale";
import { LookButton } from "@/components/look/look-button";
import { LookCharacter } from "@/components/look/look-character";
import { LookTitle } from "@/components/look/look-title";
import look from "@/components/look/look.module.css";
import {
  isDraftComplete,
  type MatchSetupDraft,
} from "@/features/match-setup/state/match-setup-draft";
import { ARABIC_NOUNS, arabicCount } from "@/lib/arabic-plural";
import { cn } from "@/lib/utils";
import { worldColour } from "@/lib/world-colour";
import { usePlayableScopes } from "../../hooks/use-player-catalog";
import type { PlayableWorld } from "../../types";
import { motionAllowed } from "../../utils/motion";
import { useFitText } from "../scope-capsule";
import {
  signatureOf,
  worldShortName,
  worldTitle,
  type WorldSignature,
} from "./home-challenges";
import { WorldPlanet } from "./world-planet";
import styles from "./home-worlds.module.css";

/** Who waits behind the counter for each World picked, in play order. */
const WAITING = ["moon", "star", "astronaut"] as const;
/** A planet's way from the wheel to its place. */
const FLIGHT_MS = 1_150;
/** The wheel turns on once the planet has left it. */
const TURN_AFTER_MS = 140;
/** Planets further round than this are out of sight. */
const REACH = 4;
/** A shorter sideways move than this is a tap. */
const DRAG_PX = 40;

/** The second half of a double click comes sooner than this. */
const DOUBLE_CLICK_MS = 350;

/** How far round the wheel a World stands: 0 in the middle, 1 to its left. */
function placeOf(index: number, middle: number, count: number): number {
  const ahead = (index - middle + count) % count;
  return ahead > count / 2 ? ahead - count : ahead;
}

interface Selection {
  draft: MatchSetupDraft;
  /** The draft kept from before has been read back. */
  restored: boolean;
  /** Something is open over the page, so nothing may move under it. */
  covered: boolean;
  submitting: boolean;
  onPick: (world: PlayableWorld) => void;
  onRemove: (occurrenceIndex: number) => void;
  onStart: () => void;
  /** The way on once every place is filled. */
  startLabel?: string;
}

/** The heading every state of the section shares, and where focus lands. */
export function HomeWorldsHeading({ one = false }: { one?: boolean }) {
  return (
    <div className={styles.heading}>
      <div id="worlds-title" tabIndex={-1} className="outline-none">
        <LookTitle
          as="h2"
          mark={one ? "عالمك" : "3 عوالم"}
          className={styles.title}
        >
          اختر{" "}
        </LookTitle>
      </div>
      {!one && <p>وبنلعبها بنفس ترتيبك</p>}
    </div>
  );
}

/**
 * «اختر 3 عوالم»: every open World on a wheel. The one in the middle is
 * described underneath and picked from there; three picks fill the three
 * places on the counter, whose front is the way into the Match.
 */
export function HomeWorlds({
  worlds,
  signatures,
  remaining,
  comingWorldIds,
  onSignature,
  ...selection
}: Selection & {
  worlds: readonly PlayableWorld[];
  signatures: Readonly<Record<string, WorldSignature>>;
  /** Questions each World still owes this player, when we know it. */
  remaining?: ReadonlyMap<string, number>;
  /** Worlds that are shown and not yet playable here: «قريب». */
  comingWorldIds?: ReadonlySet<string>;
  onSignature: (worldId: string, signature: WorldSignature) => void;
}) {
  const { draft, covered, onPick, onRemove, restored } = selection;
  const count = worlds.length;
  const [middle, setMiddle] = useState(count > 1 ? 1 : 0);
  const [spoken, setSpoken] = useState("");
  const at = middle % count;
  const world = worlds[at];

  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const sockets = useRef<(HTMLElement | null)[]>([]);
  const placeFor = (worldId: string) =>
    draft.occurrences.find((item) => item.worldId === worldId);
  const full = draft.occurrences.every((item) => item.worldId);

  // The second half of a double click would take the World straight back out,
  // or pick the one the wheel has just turned to.
  const pressedAt = useRef(0);
  const pickOrRemove = (event: MouseEvent, entry: PlayableWorld) => {
    const since = event.timeStamp - pressedAt.current;
    if (event.detail > 1 && since < DOUBLE_CLICK_MS) return;
    pressedAt.current = event.timeStamp;
    const picked = placeFor(entry.id);
    if (picked) onRemove(picked.occurrenceIndex);
    else if (!comingWorldIds?.has(entry.id)) onPick(entry);
  };

  const turnTo = (index: number, focus = false) => {
    const next = (index + count) % count;
    setMiddle(next);
    const signature = signatures[worlds[next].id];
    setSpoken(
      `${worldTitle(worlds[next].name)}${signature ? `، تحديه الخاص: ${signature.name}` : ""}`,
    );
    if (focus)
      buttons.current.get(worlds[next].id)?.focus({ preventScroll: true });
  };

  const landed = useLanding({
    worlds,
    draft,
    covered,
    restored,
    from: (worldId) => buttons.current.get(worldId)?.querySelector("img"),
    to: (index) => sockets.current[index],
    onLeave: (worldId) => {
      // With all three in, the wheel rests on the last pick.
      if (full) return;
      const start = worlds.findIndex((entry) => entry.id === worldId);
      for (let step = 1; step < count; step += 1) {
        const next = (start + step) % count;
        if (!placeFor(worlds[next].id)) {
          setMiddle(next);
          return;
        }
      }
    },
  });

  const onKeyDown = (event: KeyboardEvent) => {
    dragged.current = false;
    const step = { ArrowLeft: 1, ArrowRight: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    turnTo(at + step, true);
  };

  // A swipe turns the wheel, and the press it ends in is not a pick.
  const dragFrom = useRef<number | undefined>(undefined);
  const dragged = useRef(false);
  const onPointerDown = (event: PointerEvent) => {
    dragFrom.current = event.clientX;
    dragged.current = false;
  };
  const onPointerUp = (event: PointerEvent) => {
    const from = dragFrom.current;
    dragFrom.current = undefined;
    if (from === undefined || count < 2) return;
    const moved = event.clientX - from;
    if (Math.abs(moved) < DRAG_PX) return;
    dragged.current = true;
    turnTo(at + (moved > 0 ? 1 : -1));
  };

  return (
    <>
      <Glow colour={worldColour(world.slug)} />
      <ul
        data-testid="world-wheel"
        aria-label="العوالم"
        className={styles.wheel}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => (dragFrom.current = undefined)}
        onClickCapture={(event) => {
          if (!dragged.current) return;
          dragged.current = false;
          event.stopPropagation();
        }}
      >
        {worlds.map((entry, index) => {
          const occurrence = placeFor(entry.id);
          return (
            <WheelWorld
              key={entry.id}
              world={entry}
              place={placeOf(index, at, count)}
              order={occurrence && occurrence.occurrenceIndex + 1}
              finished={remaining?.get(entry.id) === 0}
              disabled={full && !occurrence}
              buttonRef={(element) => {
                if (element) buttons.current.set(entry.id, element);
                else buttons.current.delete(entry.id);
              }}
              onPress={(event) =>
                index === at ? pickOrRemove(event, entry) : turnTo(index)
              }
              onSignature={onSignature}
            />
          );
        })}
      </ul>
      <p aria-live="polite" className="sr-only">
        {spoken}
      </p>
      <div className={styles.band}>
        <WorldInfo
          world={world}
          signature={signatures[world.id] ?? null}
          remaining={remaining?.get(world.id)}
          occurrenceIndex={placeFor(world.id)?.occurrenceIndex}
          full={full}
          coming={comingWorldIds?.has(world.id)}
          onPress={pickOrRemove}
          {...selection}
        />
        <Counter
          worlds={worlds}
          landed={landed}
          sockets={sockets}
          {...selection}
        />
      </div>
    </>
  );
}

/** One World on the wheel, and the reader of its own challenge. */
function WheelWorld({
  world,
  place,
  order,
  finished,
  disabled,
  buttonRef,
  onPress,
  onSignature,
}: {
  world: PlayableWorld;
  place: number;
  order?: number;
  finished: boolean;
  disabled: boolean;
  buttonRef: (element: HTMLButtonElement | null) => void;
  onPress: (event: MouseEvent) => void;
  onSignature: (worldId: string, signature: WorldSignature) => void;
}) {
  const signature = signatureOf(usePlayableScopes(world.id).data);
  const { slug, name } = signature ?? {};
  useEffect(() => {
    onSignature(world.id, slug && name ? { slug, name } : null);
  }, [onSignature, world.id, slug, name]);

  // Going round the far side it would cross the whole wheel: it jumps instead.
  const last = useRef(place);
  const jump = Math.abs(last.current - place) > REACH - 1;
  useEffect(() => {
    last.current = place;
  }, [place]);

  const middle = place === 0;
  const hidden = Math.abs(place) > REACH;
  return (
    <li
      data-testid="world-card"
      data-place={place}
      data-side={place > 0 ? "left" : "right"}
      data-steps={Math.min(Math.abs(place), REACH + 1)}
      data-jump={jump || undefined}
    >
      <button
        ref={buttonRef}
        type="button"
        data-world-id={world.id}
        aria-label={world.name}
        aria-pressed={order !== undefined}
        aria-current={middle || undefined}
        disabled={disabled}
        // Out of sight, so out of the Tab order; the arrow keys still reach it.
        tabIndex={hidden ? -1 : undefined}
        onClick={onPress}
      >
        <WorldPlanet world={world} className={styles.planet} />
        {order !== undefined && <i className={styles.order}>{order}</i>}
        {finished && !middle && order === undefined && (
          <Trophy aria-hidden className={styles.trophy} strokeWidth={2.5} />
        )}
        <b>{worldShortName(world.name)}</b>
      </button>
    </li>
  );
}

/** The World in the middle: its name, its own challenge, and the pick. */
function WorldInfo({
  world,
  signature,
  remaining,
  occurrenceIndex,
  full,
  coming = false,
  submitting,
  onPress,
}: Selection & {
  onPress: (event: MouseEvent, world: PlayableWorld) => void;
  world: PlayableWorld;
  signature: WorldSignature;
  remaining?: number;
  occurrenceIndex?: number;
  full: boolean;
  coming?: boolean;
}) {
  const picked = occurrenceIndex !== undefined;
  // «ختمته! (كأس) عالم جديد بانتظارك» (owner, 2026-12-11): every question in
  // this World has been played on this account. Said as an achievement, with
  // a nudge to another World — questions are never repeated to refill it.
  const finished = remaining === 0;
  const title = worldTitle(world.name);
  const nameRef = useRef<HTMLParagraphElement>(null);
  useFitText(nameRef, title);
  return (
    <div data-testid="world-caption" className={styles.info}>
      <p
        ref={nameRef}
        data-testid="world-name"
        className={cn(styles.name, "whitespace-nowrap")}
      >
        {title}
      </p>
      {signature && (
        <p data-testid="world-signature" className={styles.signature}>
          <em>تحديه الخاص</em> <b>{signature.name}</b>
        </p>
      )}
      <p className={styles.facts}>
        {finished ? (
          <>
            <span data-testid="world-finished" className={styles.finished}>
              ختمته!
              {/* An icon, not the emoji: the interface has no pictographs. */}
              <Trophy className="size-5" strokeWidth={2.5} aria-label="كأس" />
            </span>
            <span data-testid="world-finished-nudge">عالم جديد بانتظارك</span>
          </>
        ) : (
          <>
            {world.scopeCount > 0 && (
              <span>{arabicCount(world.scopeCount, ARABIC_NOUNS.scope)}</span>
            )}
            {/* Not zeroed when unknown: «0 سؤال» to a signed-out visitor is
                a lie about an empty World. */}
            {remaining !== undefined && (
              <span data-testid="world-remaining">{remaining} سؤال</span>
            )}
          </>
        )}
      </p>
      <LookButton
        data-testid="world-pick"
        tone={full || picked || coming ? "quiet" : "gold"}
        disabled={submitting || coming || (full && !picked)}
        aria-label={
          coming
            ? `قريب: ${title}`
            : picked
              ? `إزالة ${world.name}`
              : `اختره: ${title}`
        }
        onClick={(event) => onPress(event, world)}
        className={cn(styles.pick, picked && styles.unpick)}
      >
        {coming ? "قريب" : picked ? "شيله" : "اختره"}
      </LookButton>
    </div>
  );
}

/**
 * The three places, who waits at each, and the counter they stand behind: it
 * counts down the picks and becomes the way into the Match once all are in.
 */
function Counter({
  draft,
  worlds,
  landed,
  sockets,
  submitting,
  onRemove,
  onStart,
  startLabel = "كمّل لغرفة الانتظار",
}: Selection & {
  worlds: readonly PlayableWorld[];
  landed: ReadonlySet<string>;
  sockets: React.MutableRefObject<(HTMLElement | null)[]>;
}) {
  const picked = draft.occurrences.map((occurrence) => ({
    occurrence,
    world: worlds.find((entry) => entry.id === occurrence.worldId),
  }));
  const chosen = picked.filter(({ world }) => world).length;
  const count = draft.occurrences.length;
  const left = count - chosen;
  const ready = left === 0;
  // On a phone this line is under the fold when a World could not be prepared.
  const issueRef = useRef<HTMLParagraphElement>(null);
  const { issue } = draft;
  useEffect(() => {
    if (issue) issueRef.current?.scrollIntoView?.({ block: "center" });
  }, [issue]);
  return (
    <aside
      data-testid="world-selection-sidebar"
      aria-label="العوالم المختارة"
      // On a phone the front of the counter then follows the player down the
      // page, so the count and the way on stay in sight.
      data-pinned={chosen > 0}
      data-ready={ready}
      className={styles.counter}
    >
      {count > 1 && (
        <p className={styles.count}>
          عوالمك{" "}
          <span dir="ltr">
            {chosen}/{count}
          </span>
        </p>
      )}
      <ol className={cn(styles.places, count === 1 && "!justify-center")}>
        {picked.map(({ occurrence, world }, index) => {
          const here = world && landed.has(world.id) ? world : undefined;
          return (
            <li key={occurrence.occurrenceIndex}>
              <button
                type="button"
                ref={(element) => {
                  sockets.current[index] = element;
                }}
                disabled={!here || submitting}
                aria-label={
                  here ? `شيل ${here.name}` : `مكان العالم ${ORDINALS[index]}`
                }
                onClick={() => onRemove(occurrence.occurrenceIndex)}
                className={styles.socket}
              >
                {here && <WorldPlanet world={here} className="size-full" />}
              </button>
              <span
                aria-hidden="true"
                data-who={WAITING[index]}
                className={cn(styles.waiting, here && styles.hop)}
              >
                <LookCharacter
                  characterKey={WAITING[index]}
                  pose={here ? "cheer" : "stand"}
                />
              </span>
            </li>
          );
        })}
      </ol>
      <LookButton
        data-testid="worlds-home-start"
        tone={ready ? "gold" : "quiet"}
        // Picked is not yet ready: the last World may still be getting its Scopes.
        disabled={!isDraftComplete(draft, count) || submitting}
        onClick={onStart}
        className={styles.start}
      >
        {/* The disabled label counts down rather than scolding. */}
        {submitting
          ? "نجهّز الغرفة…"
          : ready
            ? startLabel
            : left === 1
              ? "باقي عالم"
              : left === 2
                ? "باقي عالمين"
                : `باقي ${left} عوالم`}
      </LookButton>
      {draft.issue && (
        <p
          ref={issueRef}
          role="alert"
          data-testid="worlds-home-start-error"
          className={styles.issue}
        >
          {draft.issue.message}
        </p>
      )}
    </aside>
  );
}

const ORDINALS = ["الأول", "الثاني", "الثالث"];

/** Two lights, so one World's colour fades into the next one's. */
function Glow({ colour }: { colour: string }) {
  const [lights, setLights] = useState([colour, colour]);
  const [on, setOn] = useState(0);
  if (lights[on] !== colour) {
    const other = 1 - on;
    setLights(other === 0 ? [colour, lights[1]] : [lights[0], colour]);
    setOn(other);
  }
  return (
    <span aria-hidden="true" className={styles.glow}>
      {lights.map((light, index) => (
        <i
          key={index}
          className={look.glow}
          data-on={index === on || undefined}
          style={{ "--look-glow": light } as React.CSSProperties}
        />
      ))}
    </span>
  );
}

/**
 * Which picked Worlds have reached their place on the counter.
 *
 * A World just picked flies there from the wheel; one that was already in the
 * draft when the page opened, or a whole set arriving at once, is simply there.
 */
function useLanding({
  worlds,
  draft,
  covered,
  restored,
  from,
  to,
  onLeave,
}: {
  worlds: readonly PlayableWorld[];
  draft: MatchSetupDraft;
  covered: boolean;
  restored: boolean;
  from: (worldId: string) => HTMLImageElement | null | undefined;
  to: (occurrenceIndex: number) => HTMLElement | null;
  /** The World is on its way: the wheel may turn to the next one. */
  onLeave: (worldId: string) => void;
}): ReadonlySet<string> {
  const picked = draft.occurrences.flatMap((item) =>
    item.worldId ? [item.worldId] : [],
  );
  const key = picked.join(" ");
  const [landed, setLanded] = useState<ReadonlySet<string>>(
    () => new Set(picked),
  );
  const known = useRef<ReadonlySet<string>>(new Set(picked));
  const opened = useRef(false);
  const latest = useRef({ from, to, onLeave });
  latest.current = { from, to, onLeave };

  useEffect(() => {
    // The World closes over the page first; what is under it waits.
    if (covered) return;
    const now = key ? key.split(" ") : [];
    const fresh = now.filter((id) => !known.current.has(id));
    known.current = new Set(now);
    const settle = () => setLanded(new Set(now));
    // What the page opened with did not just get picked.
    const opening = !opened.current;
    opened.current = restored;
    if (opening || fresh.length !== 1) {
      settle();
      return;
    }
    const [worldId] = fresh;
    const { from, to, onLeave } = latest.current;
    const planet = from(worldId);
    const place = to(now.indexOf(worldId));
    if (!planet || !place || !motionAllowed() || !planet.animate) {
      settle();
      onLeave(worldId);
      return;
    }
    setLanded(new Set(now.filter((id) => id !== worldId)));
    const flight = fly(planet, place);
    flight.finished.then(settle, settle);
    const turn = window.setTimeout(() => onLeave(worldId), TURN_AFTER_MS);
    return () => {
      window.clearTimeout(turn);
      flight.cancel();
    };
  }, [key, covered, restored]);

  // Worlds that left the draft leave the counter in the same frame.
  return new Set(
    [...landed].filter(
      (id) => picked.includes(id) && worlds.some((world) => world.id === id),
    ),
  );
}

/** Sends a copy of the planet to its place, in an arc. */
function fly(planet: HTMLImageElement, place: HTMLElement) {
  // The body may be scaled for a television; its children are placed before
  // that scale while rectangles are read after it.
  const zoom = cssZoomOf(document.body);
  const start = planet.getBoundingClientRect();
  const end = place.getBoundingClientRect();
  const copy = planet.cloneNode() as HTMLImageElement;
  copy.removeAttribute("class");
  copy.setAttribute("aria-hidden", "true");
  copy.style.cssText = `position:fixed;z-index:40;pointer-events:none;object-fit:contain;left:${start.left / zoom}px;top:${start.top / zoom}px;width:${start.width / zoom}px;height:${start.height / zoom}px`;
  document.body.append(copy);
  const x = (end.left + end.width / 2 - start.left - start.width / 2) / zoom;
  const y = (end.top + end.height / 2 - start.top - start.height / 2) / zoom;
  const size = end.width / start.width;
  const at = (dx: number, dy: number, scale: number, turn = 0) =>
    `translate(${dx}px, ${dy}px) scale(${scale}) rotate(${turn}deg)`;
  const flight = copy.animate(
    [
      { transform: at(0, 0, 1) },
      { transform: at(x * 0.12, -14, 1.04), offset: 0.16 },
      { transform: at(x * 0.6, y * 0.5, (1 + size) / 2, -5), offset: 0.6 },
      { transform: at(x, y + 5, size, 2), offset: 0.92 },
      { transform: at(x, y, size) },
    ],
    { duration: FLIGHT_MS, easing: "cubic-bezier(.45,0,.3,1)", fill: "both" },
  );
  const remove = () => copy.remove();
  flight.finished.then(remove, remove);
  return flight;
}

/** The section while the catalogue is on its way. */
export function WorldsLoading() {
  return (
    <div role="status" className={styles.loading}>
      <span className="sr-only">نحمّل العوالم</span>
      {[0, 1, 2].map((index) => (
        <span key={index} aria-hidden="true" />
      ))}
    </div>
  );
}

/** Keeps each World's signature as its Scopes arrive. */
export function useSignatures() {
  const [signatures, setSignatures] = useState<Record<string, WorldSignature>>(
    {},
  );
  const onSignature = useCallback(
    (worldId: string, signature: WorldSignature) =>
      setSignatures((known) =>
        known[worldId]?.slug === signature?.slug &&
        known[worldId]?.name === signature?.name
          ? known
          : { ...known, [worldId]: signature },
      ),
    [],
  );
  return [signatures, onSignature] as const;
}
