"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import { Crown } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { teamIdentityOf } from "@/lib/team-identity";
import look from "@/components/look/look.module.css";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { moveMatchPlayer } from "@/features/match-setup";
import { setTeamCaptain } from "../../api/live-session-api";
import { LiveSessionContext } from "../../hooks/live-session-context";
import { localizeMatchError } from "../errors/match-errors";
import { CrownMark } from "./captain-crown";

/**
 * Whether this surface may change a team's captain. Set by the Match shell,
 * which knows the actor; a screen rendered outside it gets no control.
 */
export const CaptainControlContext = createContext(false);

/** Names a team's captain, or none, and reads the session again. */
export function useChooseCaptain() {
  const live = useContext(LiveSessionContext);
  const [pending, setPending] = useState(false);
  const choose = async (teamId: string, participantId: string | null) => {
    if (!live?.snapshot || pending) return;
    setPending(true);
    try {
      await setTeamCaptain(
        live.snapshot.sessionId,
        teamId,
        participantId,
        live.snapshot.revision,
      );
      live.resync?.();
    } catch {
      toast.error("تعذر تغيير القائد. حدّث الصفحة وحاول مرة ثانية.");
    } finally {
      setPending(false);
    }
  };
  return { pending, choose };
}

/** Moves a player to the other team; the server says when it may. */
function useMovePlayer() {
  const live = useContext(LiveSessionContext);
  const [moving, setMoving] = useState(false);
  const match = live?.snapshot?.match;
  const move = async (participantId: string, teamId: string) => {
    if (!live?.snapshot || !match || moving) return;
    setMoving(true);
    try {
      await moveMatchPlayer({
        sessionId: live.snapshot.sessionId,
        participantId,
        teamId,
        expectedMatchRevision: match.revision,
      });
    } catch (error) {
      toast.error(localizeMatchError(error).message);
    } finally {
      // Read again either way: a refusal often means this screen was behind.
      live.resync?.();
      setMoving(false);
    }
  };
  return {
    moving,
    move,
    canMove: match?.availableActions?.includes("match:move-player") ?? false,
  };
}

const OPTION =
  "flex min-h-[44px] w-full items-center justify-between gap-2 rounded-[14px] px-3.5 py-1 text-start text-[18px] font-bold leading-[24px] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--look-gold-deep)]";

/**
 * A team's captain in plain sight: «القائد: محمد» beside the team, or «اختاروا
 * القائد», and under it the short list that changes it. The one button and list
 * of the waiting room and of both screens before a challenge. Without
 * `onChoose` it only says who the captain is.
 */
export function CaptainPicker({
  teamId,
  teamName,
  players,
  captainId,
  disabled = false,
  onChoose,
  className,
  buttonClassName,
  listClassName,
}: {
  teamId: string;
  teamName: string;
  players: readonly { id: string; displayName: string; connected: boolean }[];
  captainId: string | undefined;
  disabled?: boolean;
  onChoose?: (participantId: string | null) => void;
  className?: string;
  buttonClassName?: string;
  listClassName?: string;
}) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);

  // A tap anywhere else, or Escape, closes the list.
  useEffect(() => {
    if (!open) return;
    // On a phone the list may end under the fold.
    list.current?.scrollIntoView?.({ block: "nearest" });
    const onPointer = (event: Event) => {
      if (!box.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const captain = players.find((player) => player.id === captainId);
  const label = captain ? (
    // The name is cut at its own end, whichever way it is written.
    <span className="flex min-w-0 gap-1.5">
      <span className="flex-none">القائد:</span>{" "}
      <bdi className="min-w-0 truncate">{captain.displayName}</bdi>
    </span>
  ) : (
    <span className="min-w-0 truncate">اختاروا القائد</span>
  );
  const pill = cn(
    "inline-flex min-h-[42px] max-w-full min-w-0 items-center gap-2 rounded-full bg-[var(--look-surface-3)] px-4 text-[18px] font-bold leading-[26px] text-white",
    buttonClassName,
  );

  if (!onChoose) {
    return captain ? (
      <span
        data-testid={`captain-name-${teamId}`}
        className={cn("flex min-w-0 max-w-full", className)}
      >
        <span className={pill}>
          <CrownMark />
          {label}
        </span>
      </span>
    ) : null;
  }

  const pick = (participantId: string | null) => {
    setOpen(false);
    button.current?.focus();
    if (participantId !== (captain?.id ?? null)) onChoose(participantId);
  };
  const option = (id: string | null, words: string, away = false) => {
    const current = id === (captain?.id ?? null);
    return (
      <button
        key={id ?? "none"}
        type="button"
        disabled={disabled}
        aria-pressed={current}
        onClick={() => pick(id)}
        className={cn(
          OPTION,
          current
            ? "bg-[var(--look-gold)]"
            : "bg-white hover:bg-[var(--look-lavender-soft)]",
        )}
      >
        <span className="line-clamp-2 min-w-0 [overflow-wrap:anywhere]">
          <bdi>{words}</bdi>
        </span>
        {away && (
          <span className="flex-none text-[15px] text-[color:var(--look-on-soft)]">
            غير متصل
          </span>
        )}
        {current && id && <CrownMark />}
      </button>
    );
  };

  return (
    <div
      ref={box}
      className={cn("relative flex min-w-0 max-w-full", className)}
    >
      <button
        ref={button}
        type="button"
        data-testid={`captain-button-${teamId}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        disabled={disabled}
        onClick={() => setOpen(!open)}
        className={cn(
          pill,
          "transition-colors hover:bg-[var(--look-edge)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--look-gold-deep)] disabled:cursor-default",
          open && "ring-2 ring-[var(--look-gold)]",
        )}
      >
        <CrownMark />
        {label}
        <span className="sr-only">، {teamName}</span>
      </button>
      {open && (
        <div
          ref={list}
          role="dialog"
          aria-label="مين القائد؟"
          className={cn(
            look.light,
            // Over the players and the QR beside it.
            "absolute end-0 top-[calc(100%+8px)] z-40 box-border scroll-mb-28 flex w-[270px] flex-col gap-1.5 rounded-[22px] bg-[var(--look-cream)] p-3 text-[color:var(--look-ink)] shadow-[0_18px_40px_rgb(0_0_0/0.45)]",
            listClassName,
          )}
        >
          <strong className="px-1.5 text-[19px] font-normal leading-[30px] [font-family:var(--look-title-font)]">
            مين القائد؟
          </strong>
          {players.map((player) =>
            option(player.id, player.displayName, !player.connected),
          )}
          {option(null, "بدون قائد، بالتناوب")}
        </div>
      )}
    </div>
  );
}

/**
 * The crown: who decides for each team. It lives in the header during play and
 * beside «جاهزية اللاعبين» before a challenge, where the host is already
 * looking at who is on each side.
 */
export function CaptainControl({ compact = false }: { compact?: boolean }) {
  const allowed = useContext(CaptainControlContext);
  const snapshot = useContext(LiveSessionContext)?.snapshot;
  const { pending, choose } = useChooseCaptain();
  const { moving, move, canMove } = useMovePlayer();
  if (!allowed) return null;

  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          type="button"
          aria-label="تغيير قائد الفريق"
          className={cn(
            "grid shrink-0 place-items-center rounded-full bg-[var(--look-surface-3)] transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--look-gold-deep)]",
            compact ? "size-10" : "size-12",
          )}
        >
          <Crown
            className={cn(
              "fill-[var(--look-gold)] text-[color:var(--look-gold)]",
              compact ? "size-5" : "size-6",
            )}
            aria-hidden
          />
        </button>
      </DialogTrigger>
      <DialogContent dir="rtl" className="max-h-[calc(100dvh/var(--host-zoom,1)_-_2rem)] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>قائد الفريق</DialogTitle>
        </DialogHeader>
        <div className="space-y-5">
          {snapshot?.teams.map((team) => {
            const side = snapshot.participants.filter(
              (person) =>
                person.teamId === team.id &&
                person.role === "team-player" &&
                person.presence !== "removed",
            );
            const captainId = side.some(
              (person) => person.id === team.captainParticipantId,
            )
              ? team.captainParticipantId
              : undefined;
            const other = snapshot.teams.find((one) => one.id !== team.id);
            return (
              <div key={team.id}>
                <label
                  htmlFor={`match-captain-${team.id}`}
                  className="mb-1.5 flex items-center gap-2 text-small font-black"
                >
                  <span
                    className={`size-3 rounded-full ${teamIdentityOf(team.id, snapshot.teams).dot}`}
                    aria-hidden
                  />
                  {team.name} — قائد الفريق
                </label>
                <select
                  id={`match-captain-${team.id}`}
                  data-testid={`match-captain-${team.id}`}
                  value={captainId ?? ""}
                  disabled={pending || side.length === 0}
                  onChange={(event) =>
                    void choose(team.id, event.target.value || null)
                  }
                  className="bg-background focus-visible:ring-ring h-11 w-full rounded-[12px] border px-3 text-body font-bold focus-visible:ring-2 focus-visible:outline-none disabled:opacity-60"
                >
                  <option value="">بدون قائد</option>
                  {side.map((person) => (
                    <option key={person.id} value={person.id}>
                      {person.displayName}
                      {person.id === captainId ? " — القائد الحالي" : ""}
                      {person.presence === "connected" ? "" : " — غير متصل"}
                    </option>
                  ))}
                </select>
                <p className="text-muted-foreground mt-1.5 text-small font-bold">
                  بدون قائد = تناوب تلقائي بين لاعبي الفريق. تقدر تختار لاعبًا
                  غير متصل، وبيستلم أول ما يرجع جهازه.
                </p>
                {canMove && other && side.length > 0 && (
                  <ul
                    data-testid={`match-move-${team.id}`}
                    className="mt-2 divide-y"
                  >
                    {side.map((person) => (
                      <li
                        key={person.id}
                        className="flex min-h-12 items-center justify-between gap-3 py-0.5"
                      >
                        <bdi className="min-w-0 truncate text-body font-bold">
                          {person.displayName}
                        </bdi>
                        <button
                          type="button"
                          disabled={moving || pending}
                          onClick={() => void move(person.id, other.id)}
                          className="focus-visible:ring-ring min-h-11 flex-none rounded-[12px] border px-3 text-small font-bold focus-visible:ring-2 focus-visible:outline-none disabled:opacity-60"
                        >
                          انقله للفريق الثاني
                          <span className="sr-only">، {person.displayName}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
}
