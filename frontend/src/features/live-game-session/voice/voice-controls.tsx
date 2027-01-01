"use client";

import type { MouseEvent } from "react";
import { cn } from "@/lib/utils";
import { BOMB_TYPED } from "../components/bomb-view-model";
import { useRoomVoice } from "./use-voice-call";
import type { VoiceTo } from "./voice-channel";
import styles from "./voice.module.css";

/** The chat's own words for the same two. */
export const SPEAK_TO: Record<VoiceTo, string> = {
  all: "الكل",
  team: "فريقي بس",
};

/** A press that leaves a field its focus, and so the keyboard open. */
const keepFocus = (event: MouseEvent) => event.preventDefault();

/**
 * The player's own voice, off and on. With no microphone the same place asks
 * for one; the call is heard either way.
 */
export function VoiceMute({ className }: { className?: string }) {
  const voice = useRoomVoice();
  if (!voice || voice.mic === "asking" || voice.mic === "none") return null;
  if (voice.mic !== "open") {
    return (
      <button
        type="button"
        data-testid="voice-allow"
        onMouseDown={keepFocus}
        onClick={voice.allowMic}
        className={cn(styles.button, className)}
      >
        {voice.mic === "blocked" ? BOMB_TYPED.micBlocked : "شغّل المايك"}
      </button>
    );
  }
  const { muted, connected, quiet } = voice;
  return (
    <button
      type="button"
      data-testid="voice-mute"
      aria-label="اكتم صوتي"
      aria-pressed={muted}
      data-waiting={(!connected || quiet) && !muted ? "true" : undefined}
      onMouseDown={keepFocus}
      onClick={() => voice.setMuted(!muted)}
      className={cn(styles.button, className)}
    >
      {muted ? "مكتوم" : connected ? "اكتم" : "يتصل"}
    </button>
  );
}

/** Who hears this player. Nothing where there is one side to speak to. */
export function VoiceTo() {
  const voice = useRoomVoice();
  if (!voice?.choosesTo || voice.mic !== "open") return null;
  const { to, setTo, muted } = voice;
  return (
    <button
      type="button"
      data-testid="voice-to"
      data-to={to}
      data-waiting={muted ? "true" : undefined}
      onClick={() => setTo(to === "all" ? "team" : "all")}
      className={cn(styles.button, styles.to)}
    >
      <small>يسمعك</small>
      {SPEAK_TO[to]}
    </button>
  );
}
