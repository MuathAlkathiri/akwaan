"use client";

import { STATE_ACTION, StateCard } from "@/components/akwaan/state-card";
import { createPortal } from "react-dom";
import { useTurnSlot } from "./turn-slot";
import { PAUSED_POSITION_COPY, readPicker } from "../next-pick";
import { NextPickerHighlight } from "./next-picker-highlight";
import { DeciderSlotContext } from "./stage/decider-highlight";
import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { WorldRays } from "@/components/akwaan/world-rays";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  occurrenceLabel,
  prepareUnifiedChallenge,
  resumePausedChallenge,
} from "@/features/match-setup";
import { usePlayableWorlds } from "@/features/worlds/hooks/use-player-catalog";
import { useLiveSession } from "../../hooks/live-session-context";
import { WorldOrbit } from "./world-orbit";
import { ScopeAccordion } from "./scope-accordion";
import { useLaptopBoard } from "./use-laptop-board";
import { worldRayColor } from "../lobby-world-rays";
import { localizeMatchError } from "../errors/match-errors";
import { teamName } from "../presentation";
import { teamIdentityOf } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import type {
  MatchActor,
  MatchTeamStanding,
  UnifiedBoardPosition,
} from "../types";

/**
 * The Match board: three World occurrences, four positions each.
 *
 * Designed around the Worlds rather than around a flat grid of twelve. Each
 * occurrence is one column headed by its own artwork, so the host reads "this
 * World, these four challenges" instead of scanning a wall of identical cards.
 * A repeated World still gets its own column and its own artwork — the occurrence
 * label is what distinguishes them, because the two are genuinely separate boards
 * with separate Scopes.
 *
 * The artwork comes from the player World catalog the client already reads, keyed
 * by the `worldId` the board projection carries. Nothing about the Match contract
 * changed to get a picture onto this screen.
 */
/**
 * Where the board draws its World panels: a layer the Match shell lays behind
 * everything under its header, the full width and height of the screen. The
 * board fills it, because only the board knows where its planets are.
 */
export const BoardBackdropSlotContext = createContext<HTMLElement | null>(null);

export function UnifiedBoard({ actor }: { actor: MatchActor }) {
  const { snapshot, resync } = useLiveSession();
  const [pending, setPending] = useState<string>();
  const [error, setError] = useState<string>();
  // Fixed per chosen position, so a retry of the same click is a replay to the
  // server rather than a second preparation.
  const commandId = useRef<string>();
  // Host surfaces only: a participant has no user session, and a 401 here
  // would bounce the player to /login mid-Match.
  const worlds = usePlayableWorlds(actor !== "participant");

  const artworkByWorldId = useMemo(() => {
    const map = new Map<string, string>();
    for (const world of worlds.data ?? []) {
      const url = world.banner?.url ?? world.icon?.url;
      if (url) map.set(world.id, url);
    }
    return map;
  }, [worlds.data]);
  // Each World's ray colour, from the same catalog: by slug, never by name.
  const rayByWorldId = useMemo(() => {
    const map = new Map<string, string>();
    for (const world of worlds.data ?? []) {
      map.set(world.id, worldRayColor(world.slug));
    }
    return map;
  }, [worlds.data]);
  const backdropSlot = useContext(BoardBackdropSlotContext);
  const gridRef = useRef<HTMLDivElement>(null);

  const match = snapshot?.match;
  const unified = match?.unified;
  const turnSlot = useTurnSlot();
  const laptop = useLaptopBoard();

  /**
   * Choosing a tile *prepares* it; it does not start it.
   *
   * That is the fix an earlier phase exists for: a phone-required runtime used to
   * be created here and then fail because the players were not in the room. The
   * server now answers with a preflight, and the router renders it.
   */
  const prepare = useCallback(
    async (position: UnifiedBoardPosition) => {
      if (!snapshot || !match || pending) return;
      setPending(position.positionKey);
      setError(undefined);
      commandId.current ??= crypto.randomUUID();
      try {
        await prepareUnifiedChallenge({
          sessionId: snapshot.sessionId,
          expectedMatchRevision: match.revision,
          occurrenceIndex: position.occurrenceIndex,
          slotKey: position.slotKey,
          ...(unified?.selectingTeamId
            ? { selectingTeamId: unified.selectingTeamId }
            : {}),
          commandId: commandId.current,
        });
        commandId.current = undefined;
        // The snapshot is authoritative: the preflight comes from the server,
        // never from a local guess about what happened.
        resync?.();
      } catch (cause) {
        setError(localizeMatchError(cause).message);
      } finally {
        setPending(undefined);
      }
    },
    [match, pending, resync, snapshot, unified?.selectingTeamId],
  );

  /**
   * Reopening a paused position picks its challenge up where it was left —
   * same questions, same round, same scores (owner, 2026-12-21).
   */
  const resume = useCallback(
    async (position: UnifiedBoardPosition) => {
      if (!snapshot || !match || pending) return;
      setPending(position.positionKey);
      setError(undefined);
      commandId.current ??= crypto.randomUUID();
      try {
        await resumePausedChallenge({
          sessionId: snapshot.sessionId,
          expectedMatchRevision: match.revision,
          occurrenceIndex: position.occurrenceIndex,
          slotKey: position.slotKey,
          commandId: commandId.current,
        });
        commandId.current = undefined;
        resync?.();
      } catch (cause) {
        setError(localizeMatchError(cause).message);
        resync?.();
      } finally {
        setPending(undefined);
      }
    },
    [match, pending, resync, snapshot],
  );

  if (!snapshot || !match || !unified) return null;
  const standings: MatchTeamStanding[] =
    match.standings ??
    match.scoring.matchTotals.map((score) => ({
      ...score,
      name: teamName(snapshot, score.teamId),
    }));
  const isController = actor === "controller";
  const board = unified.board;
  // The server's own answer to "may the host start anything right now".
  const selectionOpen = match.availableActions.includes(
    "match:launch-challenge",
  );
  // One challenge waits on the board: it is finished before another opens.
  const somethingPaused = board.positions.some((position) =>
    Boolean(position.pausedAt),
  );
  const selectingTeamName = unified.selectingTeamId
    ? (standings.find((team) => team.teamId === unified.selectingTeamId)
        ?.name ?? teamName(snapshot, unified.selectingTeamId))
    : undefined;
  const activeIdentity = unified.selectingTeamId
    ? teamIdentityOf(
        unified.selectingTeamId,
        standings.map((team) => ({ id: team.teamId })),
      )
    : undefined;
  // Whose turn it is, said once and out loud: one gold sticker, with the
  // side's dot. Gold because it is game state; the dot because a team's
  // colour is never more than that.
  // Once the server names the player who picks, the room looks for them: the
  // same highlight, in the same place, as every other moment a player decides.
  const pickerNamed = Boolean(turnSlot && selectionOpen && readPicker(match));
  const turnSticker = selectingTeamName ? (
    <h1
      data-testid="selecting-team-board"
      className={cn(
        pickerNamed && "sr-only",
        "font-display inline-flex min-h-12 -rotate-1 items-center gap-3 text-balance rounded-2xl border-[3px] border-[hsl(var(--brand-navy))] bg-[hsl(var(--brand-gold))] px-5 text-center text-h2 font-extrabold text-[hsl(var(--brand-navy))] shadow-[5px_6px_0_hsl(var(--brand-navy))] sm:min-h-16 sm:px-7",
        // The board's big screens: the reference's size and its two
        // purple shadows. Phones keep theirs.
        "lg:text-[27px] lg:leading-[46px] lg:shadow-[5px_6px_0_hsl(var(--lobby-shadow-1)),10px_12px_0_hsl(var(--lobby-shadow-2))]",
      )}
    >
      <span
        aria-hidden
        className={cn(
          "size-5 shrink-0 rounded-full border-[3px] border-[hsl(var(--brand-navy))]",
          activeIdentity?.dot ?? "bg-[hsl(var(--brand-navy))]",
        )}
      />
      {somethingPaused
        ? PAUSED_POSITION_COPY.sticker
        : selectionOpen
          ? `دور ${selectingTeamName}، اختاروا تحديكم`
          : `دور ${selectingTeamName} — ما تقدرون تختارون تحدي الحين`}
    </h1>
  ) : null;

  return (
    <div
      className={cn(
        "flex flex-1 flex-col gap-4 md:min-h-0 md:gap-3",
        // The laptop design is drawn at its own px: the page's host zoom is
        // divided back out, and FitStage may shrink it but never enlarge it.
        laptop && "[zoom:calc(1/var(--host-zoom,1))]",
      )}
      data-testid="unified-board"
      {...(laptop ? { "data-fit-max-zoom": "1" } : {})}
    >
      {pickerNamed && (
        <DeciderSlotContext.Provider value={turnSlot}>
          <NextPickerHighlight snapshot={snapshot} />
        </DeciderSlotContext.Provider>
      )}
      {turnSticker &&
        (turnSlot ? (
          createPortal(turnSticker, turnSlot)
        ) : (
          <div className="flex justify-center">{turnSticker}</div>
        ))}
      {/* Read by a screen reader as a fraction; the room reads the pill in
          the header, beside the captain's crown. */}
      <p data-testid="board-progress" className="sr-only">
        {board.completedPositionCount}/{board.totalPositionCount}
      </p>

      {error && (
        <Alert variant="destructive" role="alert">
          <AlertDescription className="font-bold">{error}</AlertDescription>
        </Alert>
      )}

      {board.positions.length === 0 ? (
        <EmptyBoard onResync={() => resync?.()} />
      ) : (
        <div
          ref={gridRef}
          className={
            laptop
              ? "mx-auto my-auto grid w-full max-w-[1480px] grid-cols-3 gap-6 pb-2 pt-3"
              : "grid gap-10 md:min-h-0 md:flex-1 md:grid-cols-3 md:grid-rows-[minmax(0,1fr)] md:gap-6 xl:gap-10"
          }
        >
          {unified.occurrences.map((occurrence) => {
            // Sorted by slot, not left in whatever order the array arrived in: the
            // three columns showed their four challenges in different orders with no
            // reason a player could see, which reads as a bug. Slot order is the one
            // order the whole product names positions by.
            const positions = board.positions
              .filter(
                (position) =>
                  position.occurrenceIndex === occurrence.occurrenceIndex,
              )
              .slice()
              .sort((left, right) => left.slotKey.localeCompare(right.slotKey));
            const done = positions.filter(
              (position) => position.status === "completed",
            ).length;
            return (
              <section
                key={occurrence.occurrenceIndex}
                aria-label={`${occurrenceLabel(occurrence.occurrenceIndex)} · ${occurrence.worldName ?? ""}`}
                data-testid={`unified-occurrence-${occurrence.occurrenceIndex}`}
                data-board-world={occurrence.occurrenceIndex}
                data-world-ray={
                  rayByWorldId.get(occurrence.worldId) ?? worldRayColor(null)
                }
                className={cn(
                  "flex flex-col",
                  laptop ? "min-w-0 items-center" : "md:min-h-0",
                )}
              >
                {/* The artwork is the World's name on this screen: printing it
                    underneath as well put a caption under every orbit and made
                    three systems read as three cards. Which station this is,
                    and which World, still has to reach anybody who cannot see
                    the picture — so it is said here and only here. */}
                <span className="sr-only">
                  {occurrenceLabel(occurrence.occurrenceIndex)} ·{" "}
                  {occurrence.worldName ?? "عالم"} · {done} من{" "}
                  {positions.length}
                </span>

                {/* The orbit takes whatever height the screen has left and
                    stays square inside it, so three Worlds, their names and
                    the tally always fit one screen. */}
                <div
                  className={
                    laptop
                      ? "flex w-full justify-center"
                      : "md:grid md:min-h-0 md:flex-1 md:place-items-center md:[container-type:size]"
                  }
                >
                  <WorldOrbit
                    seed={occurrence.occurrenceIndex}
                    worldName={occurrence.worldName ?? "عالم"}
                    {...(artworkByWorldId.get(occurrence.worldId)
                      ? { artworkUrl: artworkByWorldId.get(occurrence.worldId) }
                      : {})}
                    positions={positions}
                    // Any available position, from any occurrence, at any time.
                    canSelect={(position) =>
                      isController &&
                      selectionOpen &&
                      position.status === "available" &&
                      position.launchability === "launchable" &&
                      !position.contentSpent
                    }
                    blockedReason={(position) =>
                      isController &&
                      !selectionOpen &&
                      position.status === "available" &&
                      position.launchability === "launchable"
                        ? somethingPaused
                          ? PAUSED_POSITION_COPY.blocked
                          : "ما تقدرون تختارون تحدي الحين."
                        : undefined
                    }
                    {...(pending ? { pendingKey: pending } : {})}
                    laptop={laptop}
                    standings={standings}
                    onSelect={(chosen) => void prepare(chosen)}
                    onResume={(position) =>
                      position.pausedAt && isController
                        ? void resume(position)
                        : resync?.()
                    }
                  />
                </div>

                {laptop ? (
                  <ScopeAccordion
                    key={match.id}
                    matchId={match.id}
                    occurrenceIndex={occurrence.occurrenceIndex}
                    worldName={occurrence.worldName ?? "عالم"}
                    scopes={occurrence.selectedScopes ?? []}
                    firstTurn={board.completedPositionCount === 0}
                  />
                ) : (
                  <>
                    {/* The World's name, then four dashes, one per challenge:
                        gold once it has been played. Who won each one is the dot
                        on its circle above.
                        No `dir` of its own: the page is right-to-left and so is
                        the slot order, so the first dash sits under the first
                        slot's circle instead of mirroring it. */}
                    <h2
                      aria-hidden
                      className="font-display mt-1 text-center text-h3 font-extrabold text-[hsl(var(--brand-navy))]"
                    >
                      {occurrence.worldName ?? "عالم"}
                    </h2>
                    <ol
                      aria-hidden
                      data-testid={`world-tally-${occurrence.occurrenceIndex}`}
                      className="mt-2.5 flex justify-center gap-1.5"
                    >
                      {positions.map((position) => (
                        <li
                          key={position.positionKey}
                          className={cn(
                            "h-2.5 w-[34px] rounded-full border-2 border-[hsl(var(--brand-navy))]",
                            position.status === "completed"
                              ? "bg-[hsl(var(--brand-gold))]"
                              : "bg-brand-mist",
                          )}
                        />
                      ))}
                    </ol>
                    <ScopeStickers
                      occurrenceIndex={occurrence.occurrenceIndex}
                      scopes={occurrence.selectedScopes ?? []}
                    />
                  </>
                )}
              </section>
            );
          })}
        </div>
      )}

      {backdropSlot &&
        board.positions.length > 0 &&
        createPortal(
          <BoardPanels slot={backdropSlot} grid={gridRef} />,
          backdropSlot,
        )}

      {!isController && board.positions.length > 0 && (
        <p className="surface-card p-4 text-center text-small text-muted-foreground">
          بانتظار المتحكّم لاختيار التحدي التالي.
        </p>
      )}
    </div>
  );
}

interface PanelGeometry {
  occurrenceIndex: number;
  ray: string;
  left: number;
  width: number;
  /** The planet's centre, in the panel's own px. */
  centerX: number;
  centerY: number;
}

const round = (value: number) => Math.round(value * 100) / 100;

/**
 * Where each World's panel and its planet are, in the slot's own px.
 *
 * Measured, never assumed: the board sits inside the host zoom, `FitStage` and
 * the laptop's own zoom, so the only way to know where a planet is on the
 * slot is to ask both for their boxes on screen and divide the zoom back out.
 * The panels meet halfway between two Worlds and the outer two run to the
 * screen's edges.
 */
function measurePanels(
  slot: HTMLElement,
  grid: HTMLElement | null,
): PanelGeometry[] | undefined {
  if (!grid || slot.offsetWidth === 0) return undefined;
  const box = slot.getBoundingClientRect();
  const scale = box.width / slot.offsetWidth || 1;
  const worlds = Array.from(
    grid.querySelectorAll<HTMLElement>("[data-board-world]"),
  )
    .map((section) => {
      const rect = section.getBoundingClientRect();
      const planet = section
        .querySelector<HTMLElement>("[data-planet]")
        ?.getBoundingClientRect();
      return {
        occurrenceIndex: Number(section.dataset.boardWorld),
        ray: section.dataset.worldRay ?? worldRayColor(null),
        left: (rect.left - box.left) / scale,
        right: (rect.right - box.left) / scale,
        centerX: planet
          ? (planet.left + planet.width / 2 - box.left) / scale
          : (rect.left + rect.width / 2 - box.left) / scale,
        centerY: planet
          ? (planet.top + planet.height / 2 - box.top) / scale
          : (rect.top + rect.height / 2 - box.top) / scale,
      };
    })
    .sort((a, b) => a.left - b.left);
  if (worlds.length === 0) return undefined;
  const slotWidth = slot.offsetWidth;
  return worlds.map((world, index) => {
    const left = index === 0 ? 0 : (worlds[index - 1]!.right + world.left) / 2;
    const right =
      index === worlds.length - 1
        ? slotWidth
        : (world.right + worlds[index + 1]!.left) / 2;
    return {
      occurrenceIndex: world.occurrenceIndex,
      ray: world.ray,
      left: round(left),
      width: round(right - left),
      centerX: round(world.centerX - left),
      centerY: round(world.centerY),
    };
  });
}

/**
 * The three World panels behind the board, from under the header to the
 * bottom of the screen and edge to edge, with a navy line between them. Each
 * one's rays turn around its own planet.
 */
function BoardPanels({
  slot,
  grid,
}: {
  slot: HTMLElement;
  grid: React.RefObject<HTMLElement>;
}) {
  const [panels, setPanels] = useState<PanelGeometry[]>();
  const measureRef = useRef<() => void>();
  measureRef.current = () => {
    const next = measurePanels(slot, grid.current);
    setPanels((current) =>
      JSON.stringify(current) === JSON.stringify(next) ? current : next,
    );
  };

  // Every render of the board can move a planet (the turn sticker, a refit),
  // so this runs each time; it only sets state when something moved.
  useLayoutEffect(() => {
    measureRef.current?.();
  });

  useLayoutEffect(() => {
    if (typeof ResizeObserver === "undefined") return;
    let frame = 0;
    const remeasure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => measureRef.current?.());
    };
    const observer = new ResizeObserver(remeasure);
    observer.observe(slot);
    if (grid.current) {
      observer.observe(grid.current);
      grid.current
        .querySelectorAll("[data-board-world]")
        .forEach((section) => observer.observe(section));
    }
    window.addEventListener("resize", remeasure);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", remeasure);
    };
  }, [slot, grid]);

  if (!panels) return null;
  return (
    <div data-testid="board-world-panels" className="absolute inset-0">
      {panels.map((panel, index) => (
        <div
          key={panel.occurrenceIndex}
          data-testid={`board-world-panel-${panel.occurrenceIndex}`}
          data-ray-center={`${panel.left + panel.centerX},${panel.centerY}`}
          className="absolute inset-y-0"
          // The outer panels are pinned to the screen's edges, so a fraction
          // of a pixel lost to rounding never shows as a white hairline.
          style={
            index === 0
              ? { left: 0, width: panel.left + panel.width }
              : index === panels.length - 1
                ? { left: panel.left, right: 0 }
                : { left: panel.left, width: panel.width }
          }
        >
          <WorldRays
            color={panel.ray}
            centerX={panel.centerX}
            centerY={panel.centerY}
          />
          {index > 0 && (
            <span
              aria-hidden
              className="absolute inset-y-0 left-[-1.25px] w-[2.5px] bg-lobby-ink"
            />
          )}
        </div>
      ))}
    </div>
  );
}

/**
 * Brand tints for a World's Scopes, by the order they were chosen in. Pale on
 * purpose: they tell four Scopes apart, they are not state. Team blue and pink
 * stay out of the set so a Scope never reads as belonging to a side.
 */
const SCOPE_TINTS = [
  "bg-[hsl(var(--brand-purple)/.16)]",
  "bg-[hsl(var(--brand-cyan)/.2)]",
  "bg-[hsl(var(--brand-gold)/.28)]",
  "bg-[hsl(var(--brand-navy)/.07)]",
] as const;

/**
 * The Scopes this World's questions come from, two to a row under its dashes.
 * The rows are a grid so the stickers stacked above each other share a width,
 * and they are deliberately not lined up with the dashes: a Scope is not one
 * challenge, and a sticker under a dash would say it was.
 */
function ScopeStickers({
  occurrenceIndex,
  scopes,
}: {
  occurrenceIndex: number;
  scopes: { scopeId: string; name: string }[];
}) {
  if (scopes.length === 0) return null;
  return (
    <ul
      data-testid={`world-scopes-${occurrenceIndex}`}
      aria-label="السكوبات"
      className="mt-3 grid grid-cols-[repeat(2,auto)] justify-center gap-x-2 gap-y-2"
    >
      {scopes.map((scope, index) => (
        <li
          key={scope.scopeId}
          className={cn(
            "max-w-48 truncate rounded-full border-2 border-[hsl(var(--brand-navy))] px-3 py-0.5 text-center text-small font-bold text-[hsl(var(--brand-navy))] shadow-[2px_2px_0_hsl(var(--brand-navy))]",
            SCOPE_TINTS[index % SCOPE_TINTS.length],
          )}
        >
          {scope.name || scope.scopeId}
        </li>
      ))}
    </ul>
  );
}

/**
 * A Match whose board came back with no positions at all. Never a normal state —
 * a configured Match has twelve — so it is reported rather than drawn as an empty
 * grid the host might mistake for "nothing left to play".
 */
function EmptyBoard({ onResync }: { onResync: () => void }) {
  return (
    <StateCard
      role="alert"
      data-testid="board-empty"
      size="screen"
      title="هالمباراة ما وصلتها تحديات"
      line="ما انحسب عليكم شي. حدّثوا اللوحة، ولو تكررت كلمونا."
      actions={
        <>
          <button
            type="button"
            onClick={onResync}
            className={STATE_ACTION.primary}
          >
            حدّث اللوحة
          </button>
          <a
            href="mailto:support@playakwaan.com"
            className={STATE_ACTION.secondary}
          >
            كلمنا
          </a>
        </>
      }
    />
  );
}
