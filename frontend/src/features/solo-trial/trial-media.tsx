"use client";

import { useEffect, useRef, useState } from "react";
import { Play, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import { trialFiles, type TrialChallenge, type TrialQuestion } from "./pack";

type Media = NonNullable<TrialQuestion["media"]>;

/** A load that has said nothing for this long is one that failed. */
const PATIENCE_MS = 12_000;

/**
 * A question's picture or clip. The question's clock waits for `onReady`: the
 * picture has loaded, or the clip was heard. One failure offers another try;
 * the second hands the question over to its alternate.
 */
export function TrialMedia({
  media,
  onReady,
  onGiveUp,
  className,
}: {
  media: Media;
  /** Given the address that worked, for showing the picture again. */
  onReady: (address: string) => void;
  onGiveUp: () => void;
  /** The picture's size, where a question's is not it. */
  className?: string;
}) {
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);
  const ready = useRef(false);

  const succeed = () => {
    if (ready.current) return;
    ready.current = true;
    onReady(addressOf({ media, attempt }));
  };
  const fail = () => {
    // Heard once already: the question stands, whatever a replay does.
    if (ready.current || failed) return;
    if (attempt > 0) onGiveUp();
    else setFailed(true);
  };

  if (failed) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-3xl border-[3px] border-dashed border-brand-dash px-4 py-5 text-center font-play">
        <p className="m-0 text-[19px] leading-[30px] text-brand-slate">
          {media.type === "image" ? "الصورة ما فتحت" : "الصوت ما اشتغل"}
        </p>
        <button
          type="button"
          onClick={() => {
            setFailed(false);
            setAttempt(attempt + 1);
          }}
          className="box-border h-[52px] rounded-full border-[2.5px] border-brand-navy bg-white px-6 text-[20px] font-bold shadow-[3px_4px_0_hsl(var(--brand-navy))]"
        >
          حاول مرة ثانية
        </button>
      </div>
    );
  }
  const props = {
    media,
    attempt,
    className,
    onReady: succeed,
    onFail: fail,
  };
  return media.type === "image" ? (
    <Picture key={attempt} {...props} />
  ) : (
    <Clip key={attempt} {...props} />
  );
}

interface AttemptProps {
  media: Media;
  attempt: number;
  className?: string;
  onReady: () => void;
  onFail: () => void;
}

/** A second try asks for another address, past whatever the first one cached. */
const addressOf = ({
  media,
  attempt,
}: Pick<AttemptProps, "media" | "attempt">) =>
  attempt ? `${media.url}?retry=${attempt}` : media.url;

function Picture(props: AttemptProps) {
  const [loaded, setLoaded] = useState(false);
  const image = useRef<HTMLImageElement>(null);
  const callbacks = useRef(props);
  useEffect(() => {
    callbacks.current = props;
  });

  useEffect(() => {
    if (loaded) return;
    // Preloaded pictures can be done before React listens for `load`.
    if (image.current?.complete && image.current.naturalWidth > 0) {
      setLoaded(true);
      callbacks.current.onReady();
      return;
    }
    const timer = window.setTimeout(
      () => callbacks.current.onFail(),
      PATIENCE_MS,
    );
    return () => window.clearTimeout(timer);
  }, [loaded]);

  return (
    <div className="flex justify-center">
      {!loaded && (
        <p
          role="status"
          className="m-0 py-8 font-play text-[19px] leading-[30px] text-brand-slate"
        >
          نجهّز الصورة…
        </p>
      )}
      {/* The trial's own files: the site's image helper would ask the server. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={image}
        src={addressOf(props)}
        alt={props.media.alt}
        draggable={false}
        onLoad={() => {
          setLoaded(true);
          props.onReady();
        }}
        onError={props.onFail}
        className={
          loaded
            ? cn(
                "max-h-[min(28dvh,270px)] max-w-full rounded-2xl border-[3px] border-brand-navy bg-brand-lavender object-contain",
                props.className,
              )
            : "absolute size-px opacity-0"
        }
      />
    </div>
  );
}

function Clip(props: AttemptProps) {
  const audio = useRef<HTMLAudioElement>(null);
  const [state, setState] = useState<"new" | "waiting" | "playing" | "heard">(
    "new",
  );
  const callbacks = useRef(props);
  useEffect(() => {
    callbacks.current = props;
  });

  // Counted from the tap: before it, the player has simply not asked yet.
  useEffect(() => {
    if (state !== "waiting") return;
    const timer = window.setTimeout(
      () => callbacks.current.onFail(),
      PATIENCE_MS,
    );
    return () => window.clearTimeout(timer);
  }, [state]);

  const play = () => {
    const node = audio.current;
    if (!node) return;
    if (state === "new") setState("waiting");
    node.currentTime = 0;
    // A refused tap leaves the button where it is; a broken file says `error`.
    node
      .play()
      ?.catch(() => setState((was) => (was === "waiting" ? "new" : was)));
  };

  return (
    <div className="flex justify-center">
      <audio
        ref={audio}
        src={addressOf(props)}
        preload="auto"
        onPlaying={() => {
          setState("playing");
          props.onReady();
        }}
        onEnded={() => setState("heard")}
        onError={props.onFail}
      />
      <button
        type="button"
        onClick={play}
        disabled={state === "waiting"}
        className="box-border flex h-[clamp(60px,10dvh,76px)] items-center justify-center gap-3 rounded-full border-[3px] border-brand-navy bg-[hsl(var(--brand-gold))] px-7 font-play text-[24px] font-bold shadow-[4px_5px_0_hsl(var(--brand-navy))] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_2px_0_hsl(var(--brand-navy))]"
      >
        {state === "new" || state === "waiting" ? (
          <Play className="size-6 fill-current" aria-hidden />
        ) : (
          <RotateCcw className="size-6" aria-hidden />
        )}
        {state === "new"
          ? "شغّل الصوت"
          : state === "waiting"
            ? "نجهّز الصوت…"
            : "إعادة"}
      </button>
    </div>
  );
}

/** Starts fetching a challenge's pictures and clips while its brief is read. */
export function preloadTrialMedia(challenge: TrialChallenge | undefined) {
  for (const media of challenge ? trialFiles(challenge) : []) {
    if (media.type === "image") new Image().src = media.url;
    else {
      const clip = new Audio();
      clip.preload = "auto";
      clip.src = media.url;
    }
  }
}
