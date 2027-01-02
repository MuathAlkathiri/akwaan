"use client";

import { cn } from "@/lib/utils";
import chat from "../chat/chat.module.css";
import type { LiveSessionSnapshot } from "../model";
import { onPhoneOf, type FarCall } from "./use-far-call";
import { useRoomVoice } from "./use-voice-call";
import { VoiceMute } from "./voice-controls";
import styles from "./voice.module.css";

/**
 * The row of the call in a match with a TV: the one button that goes in, and
 * inside it the player's own voice and the way out.
 */
export function FarCallStrip({
  call,
  players,
}: {
  call: FarCall;
  players: LiveSessionSnapshot["participants"];
}) {
  const voice = useRoomVoice();
  const { far, roomPhone, pressed, enter, leave } = call;
  const holder = players.find((one) => one.id === roomPhone);
  return (
    <div data-testid="far-call" data-in={pressed} className={chat.strip}>
      <p className={styles.line} aria-live="polite">
        {pressed
          ? far && !holder
            ? "ننتظر جوال من الغرفة"
            : "أنت في المكالمة"
          : far
            ? "تسمعهم ويسمعونك"
            : holder
              ? onPhoneOf(holder.displayName)
              : "معكم واحد بعيد"}
      </p>
      {pressed ? (
        <>
          {voice ? (
            <VoiceMute />
          ) : (
            <span className={styles.button} data-waiting="true">
              يتصل
            </span>
          )}
          <button
            type="button"
            data-testid="far-call-leave"
            aria-label="اطلع من المكالمة"
            onClick={leave}
            className={styles.button}
          >
            اطلع
          </button>
        </>
      ) : (
        <button
          type="button"
          data-testid="far-call-enter"
          onClick={enter}
          // Gold while the call waits for this press; quiet once it has its phone.
          className={cn(styles.button, (far || !holder) && styles.enter)}
        >
          {far ? "ادخل المكالمة" : "خل جوالي للمكالمة"}
        </button>
      )}
    </div>
  );
}
