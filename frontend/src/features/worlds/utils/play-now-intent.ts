const STORAGE_KEY = "akwaan:play-now";

/**
 * A guest pressed «العب الحين» and was sent to sign in. Kept for this tab only,
 * and read once: coming back signed in starts the pick, a refresh after it does
 * not start another Match.
 */
export function rememberPlayNow(): void {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, "1");
  } catch {
    // Without storage the player simply presses the button again.
  }
}

export function consumePlayNow(): boolean {
  try {
    const wanted = window.sessionStorage.getItem(STORAGE_KEY) !== null;
    window.sessionStorage.removeItem(STORAGE_KEY);
    return wanted;
  } catch {
    return false;
  }
}
