"use client";

import { useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { LookButton } from "@/components/look/look-button";
import look from "@/components/look/look.module.css";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { useLiveSessionClock } from "../hooks/live-session-clock-context";
import { useLiveSession } from "../hooks/live-session-context";
import { phoneCanAct } from "../match/phone-turn";
import { setCopyPlays } from "../voice/call-quiet";
import { micIsOpen, onMicChange } from "../match/components/stage/phone-sound";
import type { ViewerClosed } from "../realtime/live-session-socket";
import { copyControls, onCopyState, type CopyBoard } from "./copy-bridge";
import styles from "./far-phone.module.css";
import { FAR_PROBLEMS } from "./far-problem";
import { rememberFarSeat, useFarSeat, type FarSeat } from "./far-seat";
import { copyStandsUp, FarViewProvider, useFarView } from "./far-view";
import type { FarProblem } from "./use-watched-room";

interface FarPhone {
  seat: FarSeat;
  muted: boolean;
  setMuted: (muted: boolean) => void;
  large: boolean;
  setLarge: (large: boolean) => void;
  setBoard: (board: CopyBoard | undefined) => void;
}

const FarPhoneContext = createContext<FarPhone | undefined>(undefined);

/**
 * The phone of a player who came by the room's far link. For everybody else it
 * is only its children. The Match under it keeps its place in the tree whichever
 * way they play, so changing the way loses nothing.
 */
export function FarPhoneProvider({
  participantId,
  children,
}: {
  participantId?: string;
  children: ReactNode;
}) {
  const { snapshot, snapshotReceivedAtMs } = useLiveSession();
  const nowMs = useLiveSessionClock();
  const known = useFarSeat(snapshot?.sessionId);
  const seat = snapshot?.screens === "phones" ? undefined : known;
  const [muted, setMuted] = useState(false);
  const [large, setLarge] = useState(false);
  const [board, setBoard] = useState<CopyBoard>();
  const onPhone = seat?.way === "phone";
  const serverNowMs = snapshot
    ? Date.parse(snapshot.serverTimestamp) +
      Math.max(0, nowMs - (snapshotReceivedAtMs ?? nowMs))
    : undefined;
  const copyUp =
    onPhone && copyStandsUp(snapshot, { participantId, serverNowMs, board });
  const view = useMemo(
    () => (onPhone ? { copyUp, board } : undefined),
    [board, copyUp, onPhone],
  );
  const phone = useMemo(
    () =>
      seat ? { seat, muted, setMuted, large, setLarge, setBoard } : undefined,
    [large, muted, seat],
  );
  return (
    <FarPhoneContext.Provider value={phone}>
      <FarViewProvider value={view}>{children}</FarViewProvider>
    </FarPhoneContext.Provider>
  );
}

const COPY_WIDTH = 1440;
const COPY_HEIGHT = 810;

/**
 * The live copy of the room's TV on this phone, with its sounds. One page for
 * the whole Match: it is moved out of sight while the phone has a full screen of
 * its own, never taken away, so its sound and its place are never lost.
 */
export function FarCopy() {
  const phone = useContext(FarPhoneContext);
  const view = useFarView();
  const { snapshot } = useLiveSession();
  if (!phone || !view) return null;
  return (
    <Copy
      phone={phone}
      copyUp={view.copyUp}
      playing={snapshot?.match?.stage.key === "challenge"}
      acts={
        snapshot?.match?.stage.key === "challenge" &&
        snapshot.gameplay !== undefined &&
        phoneCanAct(snapshot.gameplay)
      }
    />
  );
}

function Copy({
  phone,
  copyUp,
  playing,
  acts,
}: {
  phone: FarPhone;
  copyUp: boolean;
  playing: boolean;
  acts: boolean;
}) {
  const { seat, muted, large, setLarge, setBoard } = phone;
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [audioLocked, setAudioLocked] = useState(true);
  const [problem, setProblem] = useState<FarProblem | ViewerClosed>();
  const [attempt, setAttempt] = useState(0);

  useLayoutEffect(() => {
    const element = box.current;
    if (!element) return;
    const measure = () =>
      setSize({ width: element.clientWidth, height: element.clientHeight });
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  // Its controls are new with every load, so it is told everything again.
  const settle = useCallback(() => {
    const controls = copyControls(frame.current);
    controls?.mute(muted);
    controls?.holdCues(micIsOpen());
  }, [muted]);
  useEffect(settle, [settle]);
  useEffect(
    () =>
      onCopyState(
        () => frame.current,
        (state) => {
          if (state.audioLocked !== undefined)
            setAudioLocked(state.audioLocked);
          if (state.plays !== undefined) setCopyPlays(state.plays);
          if (state.board !== undefined) setBoard(state.board ?? undefined);
          if (state.problem !== undefined) {
            setProblem(state.problem ?? undefined);
            // A closed link takes the picture with it.
            if (state.problem) {
              setBoard(undefined);
              setCopyPlays(false);
            }
          }
          settle();
        },
      ),
    [setBoard, settle],
  );
  useEffect(
    () => onMicChange((open) => copyControls(frame.current)?.holdCues(open)),
    [],
  );
  // A copy that is taken away plays nothing.
  useEffect(() => () => setCopyPlays(false), []);
  // The copy never takes a touch, so the phone's own taps let it sound. An
  // iPhone counts the end of a touch, not its beginning.
  useEffect(() => {
    const unlock = () => {
      if (!micIsOpen()) copyControls(frame.current)?.unlock();
    };
    const gestures = ["pointerup", "click", "keydown"] as const;
    for (const gesture of gestures) {
      window.addEventListener(gesture, unlock, true);
    }
    return () => {
      for (const gesture of gestures) {
        window.removeEventListener(gesture, unlock, true);
      }
    };
  }, []);

  const shown = large ? "large" : copyUp ? "small" : "away";
  const turned = large && size.height > size.width;
  const [across, down] = turned
    ? [size.height, size.width]
    : [size.width, size.height];
  const scale = Math.min(across / COPY_WIDTH, down / COPY_HEIGHT);
  const told = problem ? FAR_PROBLEMS[problem] : undefined;
  // Any tap lets it sound; this only says so to whoever has not tapped yet.
  const silent = audioLocked && !muted && !told;
  return (
    <>
      {shown === "away" && silent && playing && (
        <button type="button" className={styles.wake}>
          شغّل الصوت
        </button>
      )}
      <div
        ref={box}
        data-testid="far-copy"
        data-shown={shown}
        className={styles.box}
        style={
          {
            "--scale": shown === "away" ? 0.01 : scale,
            "--turn": turned ? "90deg" : "0deg",
          } as CSSProperties
        }
      >
        <iframe
          key={attempt}
          ref={frame}
          title="شاشة المباراة في أكوان"
          src={`/far/${encodeURIComponent(seat.token)}/screen`}
          allow="autoplay; screen-wake-lock"
          tabIndex={-1}
          className={styles.frame}
        />
        {told && shown !== "away" ? (
          <div role="alert" className={styles.problem}>
            <strong className="text-[20px] font-normal leading-[28px] [font-family:var(--look-title-font)]">
              {told.title}
            </strong>
            <span className="text-[15px] leading-[22px]">{told.line}</span>
            {told.again && (
              <button
                type="button"
                className={styles.large}
                style={{ position: "static", pointerEvents: "auto" }}
                onClick={() => {
                  setProblem(undefined);
                  setAttempt((count) => count + 1);
                }}
              >
                {told.again}
              </button>
            )}
          </div>
        ) : null}
        {shown === "small" && !told && (
          <>
            <button
              type="button"
              data-testid="far-copy-enlarge"
              aria-label="كبّر الشاشة"
              className={styles.whole}
              onClick={() => setLarge(true)}
            />
            <span aria-hidden className={styles.large}>
              كبّر الشاشة
            </span>
            {silent && (
              <button
                type="button"
                className={cn(styles.back, styles.sound)}
                style={{ minHeight: 28, padding: "4px 11px", fontSize: 13 }}
              >
                شغّل الصوت
              </button>
            )}
          </>
        )}
        {shown === "large" && (
          <button
            type="button"
            data-testid="far-copy-back"
            data-turned={turned}
            data-turn={acts}
            className={styles.back}
            onClick={() => setLarge(false)}
          >
            {acts ? "دوركم! ارجع لأزرارك" : "ارجع لأزرارك"}
          </button>
        )}
      </div>
    </>
  );
}

/** «الشاشة»: everything a far player may change about what they see and hear. */
export function FarPhoneButton() {
  const phone = useContext(FarPhoneContext);
  return phone ? <ScreenMenu phone={phone} /> : null;
}

function ScreenMenu({ phone }: { phone: FarPhone }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const { seat, muted, setMuted, setLarge } = phone;
  const onPhone = seat.way === "phone";
  const does = (action: () => void) => () => {
    setOpen(false);
    action();
  };
  return (
    <>
      <button
        type="button"
        data-testid="far-phone-menu"
        onClick={() => setOpen(true)}
        className="min-h-9 shrink-0 rounded-full border border-[color:color-mix(in_srgb,var(--look-on)_22%,transparent)] px-3 font-play text-[14px] font-bold leading-none"
      >
        الشاشة
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          dir="rtl"
          aria-describedby={undefined}
          data-testid="far-phone-dialog"
          showCloseButton={false}
          className={cn(
            look.light,
            "gap-4 rounded-[26px] bg-[var(--look-cream)] p-5 text-center font-play text-[color:var(--look-ink)]",
          )}
        >
          <DialogTitle className="text-[26px] font-normal leading-[36px] [font-family:var(--look-title-font)]">
            كيف تبي تلعب؟
          </DialogTitle>
          <div className="flex flex-col gap-2.5">
            {onPhone ? (
              <>
                <LookButton
                  data-testid="far-phone-enlarge"
                  onClick={does(() => setLarge(true))}
                >
                  كبّر الشاشة
                </LookButton>
                <LookButton
                  tone="cream"
                  className="bg-white"
                  data-testid="far-phone-sound"
                  onClick={does(() => setMuted(!muted))}
                >
                  {muted ? "شغّل الصوت" : "اكتم الصوت"}
                </LookButton>
              </>
            ) : (
              <LookButton
                data-testid="far-phone-here"
                onClick={does(() => rememberFarSeat({ ...seat, way: "phone" }))}
              >
                كل شي على جوالي
              </LookButton>
            )}
            <LookButton
              tone="cream"
              className="bg-white"
              data-testid="far-phone-second-screen"
              onClick={does(() => {
                setLarge(false);
                rememberFarSeat({ ...seat, way: "screen" });
                router.push(
                  `/far/${encodeURIComponent(seat.token)}?way=screen`,
                );
              })}
            >
              على شاشة ثانية
            </LookButton>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="mx-auto min-h-11 rounded-full px-4 text-[17px] font-bold text-[color:var(--look-on-soft)] underline underline-offset-4"
            >
              ارجع
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
