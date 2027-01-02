import { useEffect } from "react";

/** Keeps the screen from dimming while `active`, where the browser can. */
export function useScreenAwake(active = true) {
  useEffect(() => {
    if (!active) return;
    let lock: { release: () => Promise<void> } | undefined;
    let left = false;
    const hold = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const next = await navigator.wakeLock?.request("screen");
        if (left) void next?.release();
        else lock = next;
      } catch {
        // Low battery, or a browser without it: the screen dims as usual.
      }
    };
    void hold();
    document.addEventListener("visibilitychange", hold);
    return () => {
      left = true;
      document.removeEventListener("visibilitychange", hold);
      void lock?.release();
    };
  }, [active]);
}
