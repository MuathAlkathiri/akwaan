"use client";

import { useSyncExternalStore } from "react";

/**
 * What this browser can do about putting أكوان on the home screen.
 *
 * Chrome fires `beforeinstallprompt` once, early, often before the footer that
 * offers it has mounted, so it is caught here when the module loads.
 */

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<unknown>;
}

/** `prompt`: the browser's own dialog. `ios`: the share-menu steps. */
export type InstallMode = "prompt" | "ios" | null;

let deferred: BeforeInstallPromptEvent | null = null;
let installed = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    // Holding the event also stops Chrome from raising its own banner: nothing
    // pops up until the player asks.
    event.preventDefault();
    deferred = event as BeforeInstallPromptEvent;
    emit();
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    installed = true;
    emit();
  });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const display = window.matchMedia?.("(display-mode: standalone)");
  display?.addEventListener?.("change", listener);
  return () => {
    listeners.delete(listener);
    display?.removeEventListener?.("change", listener);
  };
}

/** Opened from the home-screen icon: there is no browser bar and no Back. */
export function isStandalone(): boolean {
  return (
    window.matchMedia?.("(display-mode: standalone)").matches === true ||
    // Safari's own flag; it has no type.
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

/**
 * An iPhone or iPad browser whose share menu has «إضافة إلى الشاشة الرئيسية».
 * The browsers inside other apps (Snapchat, X, Instagram…) do not.
 */
function canAddFromShareMenu(): boolean {
  const { userAgent, maxTouchPoints } = navigator;
  const isIos =
    /iPhone|iPad|iPod/.test(userAgent) ||
    // iPadOS calls itself a Mac.
    (/Macintosh/.test(userAgent) && maxTouchPoints > 1);
  return (
    isIos &&
    /Safari\//.test(userAgent) &&
    !/FBAN|FBAV|Instagram|Snapchat|Twitter|Line\/|MicroMessenger|GSA\//.test(
      userAgent,
    )
  );
}

function installMode(): InstallMode {
  if (installed || isStandalone()) return null;
  if (deferred) return "prompt";
  return canAddFromShareMenu() ? "ios" : null;
}

export function useInstallMode(): InstallMode {
  return useSyncExternalStore(subscribe, installMode, () => null);
}

export function useStandalone(): boolean {
  return useSyncExternalStore(subscribe, isStandalone, () => false);
}

/** The browser allows each held event to be used once. */
export async function promptInstall(): Promise<void> {
  const event = deferred;
  if (!event) return;
  deferred = null;
  emit();
  await event.prompt();
}
