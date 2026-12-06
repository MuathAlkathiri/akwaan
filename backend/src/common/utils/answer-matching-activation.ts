/**
 * Which mechanics may judge with typo tolerance, from the server's environment.
 *
 * Off unless a deployment names a mechanic in
 * `ANSWER_MATCHING_TOLERANT_MECHANICS` (comma-separated runtime keys, for
 * example `marhala`). Nothing a client sends can turn it on: a guard carried in
 * a command payload is only ever used when this says so.
 */
export const TOLERANT_MATCHING_ENV = 'ANSWER_MATCHING_TOLERANT_MECHANICS';
export const ANSWER_ALIAS_EXPANSION_ENV = 'ANSWER_ALIAS_EXPANSION_MECHANICS';

export function isAliasExpansionEnabled(
  mechanicKey: string,
  env: Record<string, string | undefined> = process.env,
): boolean {
  return namedMechanicEnabled(env[ANSWER_ALIAS_EXPANSION_ENV], mechanicKey);
}

export function isTolerantAnswerMatchingEnabled(
  mechanicKey: string,
  env: Record<string, string | undefined> = process.env,
): boolean {
  return namedMechanicEnabled(env[TOLERANT_MATCHING_ENV], mechanicKey);
}

function namedMechanicEnabled(
  raw: string | undefined,
  mechanicKey: string,
): boolean {
  if (!raw) return false;
  return raw
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean)
    .includes(mechanicKey);
}
