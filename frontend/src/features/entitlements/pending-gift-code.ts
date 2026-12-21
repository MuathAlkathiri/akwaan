const STORAGE_KEY = "akwaan:pending-gift-code";

/**
 * A code a guest typed before signing in, kept for this tab only.
 *
 * Never in the address: a code is worth something, and an address is copied,
 * shared and logged.
 */
export function keepPendingGiftCode(code: string): void {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, code);
  } catch {
    // Signing in still works; the player types the code again.
  }
}

/** The kept code, once: reading it clears it. */
export function takePendingGiftCode(): string | null {
  try {
    const code = window.sessionStorage.getItem(STORAGE_KEY);
    window.sessionStorage.removeItem(STORAGE_KEY);
    return code;
  } catch {
    return null;
  }
}
