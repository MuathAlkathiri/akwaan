"use client";

import { STATE_ACTION, StateCard } from "@/components/akwaan/state-card";
import { LookStage } from "@/components/look/look-stage";
import { createPortal } from "react-dom";
import { useTurnSlot } from "./turn-slot";
import { PAUSED_POSITION_COPY, readPicker } from "../next-pick";
import { NextPickerHighlight } from "./next-picker-highlight";
import { DeciderSlotContext } from "./stage/decider-highlight";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  occurrenceLabel,
  prepareUnifiedChallenge,
  resumePausedChallenge,
} from "@/features/match-setup";
import { usePlayableWorlds } from "@/features/worlds/hooks/use-player-catalog";
import { useLiveSession } from "../../hooks/live-session-context";
import { KeyWordTitle } from "./key-word-title";
import { WorldOrbit } from "./world-orbit";
import { ScopeAccordion } from "./scope-accordion";
import { useLaptopBoard } from "./use-laptop-board";
import { localizeMatchError } from "../errors/match-errors";
import { teamName } from "../presentation";
import { teamIdentityOf } from "@/lib/team-identity";
import { knownWorldColour, worldColour } from "@/lib/world-colour";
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
 * Where the board lights the page: a layer the Match shell lays behind
 * everything, header included. The board fills it, because only the board
 * knows which World the room is looking at.
 */
export const BoardBackdropSlotContext = createContext<HTMLElement | null>(null);

export function UnifiedBoard({ actor }: { actor: MatchActor }) {
  const { snapshot, resync, watchOnly } = useLiveSession();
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
  // Each World's glow, from the same catalog: by slug first, since a name can
  // change in the admin.
  const glowOf = (worldId: string, worldName?: string) =>
    knownWorldColour(
      worlds.data?.find((world) => world.id === worldId)?.slug ?? "",
    ) ?? worldColour(worldName ?? "");
  // The World under the host's pointer or focus, then the last one picked.
  const [lookingAt, setLookingAt] = useState<number>();
  const [lastPicked, setLastPicked] = useState<number>();
  const backdropSlot = useContext(BoardBackdropSlotContext);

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
      setLastPicked(position.occurrenceIndex);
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
      setLastPicked(position.occurrenceIndex);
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
  // A copy of the TV is told of no action, and shows whose turn it is anyway.
  const selectionOpen =
    watchOnly || match.availableActions.includes("match:launch-challenge");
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
  // Whose turn it is, said once and out loud: the page's title, with the
  // side's dot before it.
  // Once the server names the player who picks, the room looks for them: the
  // same highlight, in the same place, as every other moment a player decides.
  const pickerNamed = Boolean(turnSlot && selectionOpen && readPicker(match));
  const turnSticker = selectingTeamName ? (
    <div
      data-testid="selecting-team-board"
      className={cn(
        pickerNamed && "sr-only",
        "flex min-w-0 flex-col items-center justify-center gap-x-4 gap-y-1 text-center sm:flex-row",
      )}
    >
      <span
        aria-hidden
        className={cn(
          "size-5 shrink-0 rounded-full border-2 border-white/80 sm:size-6",
          activeIdentity?.dot ?? "bg-[var(--look-edge)]",
        )}
      />
      <KeyWordTitle
        text={
          somethingPaused
            ? PAUSED_POSITION_COPY.sticker
            : selectionOpen
              ? `دور ${selectingTeamName}، اختاروا تحديكم`
              : `دور ${selectingTeamName} — ما تقدرون تختارون تحدي الحين`
        }
        className="min-w-0 text-[26px] leading-[38px] sm:text-[34px] sm:leading-[50px] lg:text-[42px] lg:leading-[60px]"
      />
    </div>
  ) : null;
  // One glow for the whole page: the World being looked at, the one last
  // picked, the one still waiting half-played, or the first.
  const lit =
    lookingAt ??
    lastPicked ??
    board.positions.find((position) => position.status === "in_progress")
      ?.occurrenceIndex ??
    0;

  return (
    <div
      className={cn(
        "flex flex-1 flex-col gap-4 pb-4 text-[color:var(--look-on)] md:min-h-0 md:gap-3",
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
        <p
          role="alert"
          className="mx-auto my-0 w-fit rounded-2xl bg-[var(--look-cream)] px-5 py-2 text-center text-body font-bold text-[color:var(--look-ink)]"
        >
          {error}
        </p>
      )}

      {board.positions.length === 0 ? (
        <EmptyBoard onResync={() => resync?.()} />
      ) : (
        <div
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
                onPointerEnter={() => setLookingAt(occurrence.occurrenceIndex)}
                onPointerLeave={() => setLookingAt(undefined)}
                onFocus={() => setLookingAt(occurrence.occurrenceIndex)}
                onBlur={() => setLookingAt(undefined)}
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
                      className="m-0 mt-1 text-center text-[30px] font-normal leading-[42px] [@media(max-height:500px)]:text-[22px] [@media(max-height:500px)]:leading-[30px] [font-family:var(--look-title-font)]"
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
                            "h-2 w-[34px] rounded-full",
                            position.status === "completed"
                              ? "bg-[var(--look-gold)]"
                              : "bg-white/20",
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
          unified.occurrences.map((occurrence) => (
            <BoardGlow
              key={occurrence.occurrenceIndex}
              glow={glowOf(occurrence.worldId, occurrence.worldName)}
              lit={occurrence.occurrenceIndex === lit}
            />
          )),
          backdropSlot,
        )}

      {!isController && !watchOnly && board.positions.length > 0 && (
        <p className="m-0 p-2 text-center text-body text-[color:var(--look-on-soft)]">
          بانتظار المتحكّم لاختيار التحدي التالي.
        </p>
      )}
    </div>
  );
}

/**
 * The page's light in one World's colour. Every World has its own layer and
 * only one is lit, so going from one to the next is a fade and nothing else.
 */
function BoardGlow({ glow, lit }: { glow: string; lit: boolean }) {
  return (
    <LookStage
      glow={glow}
      data-testid="board-glow"
      data-glow={glow}
      data-lit={lit ? "true" : "false"}
      className={cn(
        "absolute inset-0 transition-opacity duration-700 motion-reduce:transition-none",
        lit ? "opacity-100" : "opacity-0",
      )}
    >
      {null}
    </LookStage>
  );
}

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
      className="m-0 mt-3 list-none p-0 grid [@media(max-height:500px)]:hidden grid-cols-[repeat(2,auto)] justify-center gap-x-2 gap-y-2"
    >
      {scopes.map((scope) => (
        <li
          key={scope.scopeId}
          className="max-w-48 truncate rounded-full bg-[var(--look-surface-3)] px-3.5 py-1 text-center text-small font-bold text-white"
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
