/**
 * The two team characters of the challenge lobby: a robot for the first team
 * and a one-eyed monster for the second, drawn in each team's own colour.
 * Decorative: the team's name beside them says who they are.
 */

const OUTLINE = "stroke-lobby-ink";

/** Team one: a round robot with an antenna. */
export function LobbyRobot({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 130" aria-hidden className={className}>
      <g
        className={OUTLINE}
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M60 24V10" fill="none" />
        <circle cx="60" cy="9" r="6" className="fill-team-a" />
        <rect
          x="38"
          y="92"
          width="44"
          height="30"
          rx="12"
          className="fill-team-a"
        />
        <rect
          x="16"
          y="24"
          width="88"
          height="72"
          rx="32"
          className="fill-team-a"
        />
        <rect
          x="28"
          y="44"
          width="64"
          height="32"
          rx="16"
          className="fill-lobby-panel"
        />
        <path d="M47 57v6M73 57v6" strokeWidth="7" fill="none" />
      </g>
    </svg>
  );
}

/** Team two: a horned, one-eyed monster. */
export function LobbyMonster({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 130" aria-hidden className={className}>
      <g
        className={OUTLINE}
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M38 38L26 16M82 38l12-22" fill="none" />
        <circle cx="25" cy="14" r="7" className="fill-team-b" />
        <circle cx="95" cy="14" r="7" className="fill-team-b" />
        <path
          d="M60 28c28 0 42 20 42 46 0 30-18 48-42 48S18 104 18 74c0-26 14-46 42-46z"
          className="fill-team-b"
        />
        <ellipse cx="60" cy="68" rx="25" ry="21" className="fill-white" />
        <circle cx="64" cy="69" r="9" className="fill-lobby-ink" />
        <path d="M46 101c8 8 20 8 28 0" fill="none" />
      </g>
    </svg>
  );
}

/** The character of the team at `index` in the preflight's team order. */
export const LOBBY_TEAM_CHARACTERS = [LobbyRobot, LobbyMonster] as const;
