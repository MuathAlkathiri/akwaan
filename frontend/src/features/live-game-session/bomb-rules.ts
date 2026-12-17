/**
 * What a skip costs the team holding the bomb, in seconds.
 *
 * Mirrors `BOMB_SKIP_PENALTY_SECONDS` in the backend's
 * `bomb-gameplay.plugin.ts`, which is the one that actually deducts it. Every
 * player-facing line that names the cost reads it from here.
 */
export const BOMB_SKIP_PENALTY_SECONDS = 3;
