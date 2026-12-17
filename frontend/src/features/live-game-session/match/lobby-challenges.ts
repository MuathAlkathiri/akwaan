/**
 * The challenges whose host preflight is the challenge lobby
 * (`components/challenge-lobby.tsx`) rather than the old preflight.
 *
 * The lobby is an experiment, so this list is its only switch: add a
 * challenge's key to move it to the lobby, remove it to send it back.
 */
export const LOBBY_CHALLENGE_KEYS: readonly string[] = ["read-your-opponent"];

export function usesChallengeLobby(challengeKey: string): boolean {
  return LOBBY_CHALLENGE_KEYS.includes(challengeKey);
}
