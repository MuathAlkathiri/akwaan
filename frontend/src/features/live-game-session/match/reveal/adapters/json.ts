/**
 * Parse one JSON string field of a mechanic's state, or nothing.
 *
 * Only for fields no `*.presentation.ts` reader parses yet: where a reader
 * exists, the adapter goes through it so the two can never read one field two
 * ways.
 */
export function parseJsonField<T>(value: unknown): T | undefined {
  if (typeof value !== "string" || !value) return undefined;
  try {
    const parsed: unknown = JSON.parse(value);
    return typeof parsed === "object" && parsed !== null
      ? (parsed as T)
      : undefined;
  } catch {
    return undefined;
  }
}

/** The last entry of a JSON array field, or nothing. */
export function latestOf<T>(value: unknown): T | undefined {
  const list = parseJsonField<unknown[]>(value);
  return Array.isArray(list) && list.length > 0
    ? (list[list.length - 1] as T)
    : undefined;
}
