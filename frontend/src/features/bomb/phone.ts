import { isPlace, type Place } from "./regions";

/**
 * What this phone keeps: a random id, the region its owner chose, and the
 * throw being followed. A browser that blocks storage plays on with the id it
 * was given for this visit.
 */
const PHONE = "akwaan.bomb.phone";
const PLACE = "akwaan.bomb.region";
const FOLLOWED = "akwaan.bomb.throw";

function read(store: "localStorage" | "sessionStorage", key: string) {
  try {
    return window[store].getItem(key);
  } catch {
    return null;
  }
}
function write(
  store: "localStorage" | "sessionStorage",
  key: string,
  value: string | null,
) {
  try {
    if (value === null) window[store].removeItem(key);
    else window[store].setItem(key, value);
  } catch {
    // Blocked or full.
  }
}

let visit: string | undefined;

export function bombPhoneId(): string {
  visit ??= read("localStorage", PHONE) ?? undefined;
  if (!visit) {
    visit = crypto.randomUUID();
    write("localStorage", PHONE, visit);
  }
  return visit;
}

export function keptPlace(): Place {
  const kept = read("localStorage", PLACE);
  return isPlace(kept) ? kept : null;
}
export const keepPlace = (place: Exclude<Place, null>) =>
  write("localStorage", PLACE, place);

/** Enough to come back to a throw after a reload, its private link included. */
export interface Followed {
  throwId: string;
  link: string | null;
  name: string;
  count: number;
}
export function keptThrow(): Followed | null {
  try {
    const kept = JSON.parse(read("sessionStorage", FOLLOWED) ?? "null");
    return typeof kept?.throwId === "string" ? (kept as Followed) : null;
  } catch {
    return null;
  }
}
export const keepThrow = (followed: Followed | null) =>
  write("sessionStorage", FOLLOWED, followed && JSON.stringify(followed));
