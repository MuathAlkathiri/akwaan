import { TeamCharacter } from "@/components/look/look-character";
import styles from "../bomb.module.css";

const ROPE = "M238 66C252 8 300 -6 346 2";

/**
 * The first screen's picture: the one-eyed character on its planet has just
 * thrown the lit bomb at whoever looks. Drawn on 390×368, for this screen only;
 * the planet runs on under the button, and the page cuts it off.
 */
export function ThrownBomb() {
  return (
    <svg viewBox="0 0 390 368" aria-hidden="true" className={styles.scene}>
      <defs>
        <radialGradient id="bomb-body" cx=".36" cy=".3" r=".8">
          <stop offset="0" stopColor="#5a47b4" />
          <stop offset=".45" stopColor="#2c2463" />
          <stop offset="1" stopColor="#151130" />
        </radialGradient>
        <radialGradient id="bomb-heat">
          <stop offset="0" stopColor="#ffd98a" stopOpacity=".95" />
          <stop offset=".35" stopColor="#f5a742" stopOpacity=".42" />
          <stop offset="1" stopColor="#f5a742" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle className={styles.planet} cx="110" cy="598" r="437" />
      {/* On a short screen the picture is small and its planet would end beside
          the button: a wider one takes its place. */}
      <circle
        className={styles.planet}
        data-wide=""
        cx="110"
        cy="1061"
        r="900"
      />
      <g className={styles.cheer}>
        {/* A nested drawing fills this one, 390×368, before it is scaled. */}
        <g transform="translate(-9.9 -4) scale(.4814)">
          <TeamCharacter slot="2" pose="cheer" />
        </g>
      </g>
      <g className={styles.swoosh}>
        <path d="M118 104Q188 74 232 124" />
        <path d="M128 140Q172 128 200 156" opacity=".6" />
      </g>
      <g className={styles.thrown}>
        <g transform="translate(234 223.2) rotate(9) scale(.6348) translate(-210 -175)">
          <circle
            className={styles.heat}
            cx="352"
            cy="-2"
            r="120"
            fill="url(#bomb-heat)"
          />
          <g fill="none" strokeLinecap="round">
            <path d={ROPE} stroke="#f7f4ed" strokeWidth="34" />
            <path d={ROPE} stroke="#d9a441" strokeWidth="18" />
            <path
              d={ROPE}
              stroke="#8a5f1c"
              strokeWidth="18"
              strokeLinecap="butt"
              strokeDasharray="5 15"
            />
          </g>
          <rect
            x="176"
            y="50"
            width="100"
            height="62"
            rx="18"
            transform="rotate(12 226 80)"
            fill="#2c2463"
            stroke="#f7f4ed"
            strokeWidth="11"
          />
          <circle
            cx="200"
            cy="236"
            r="160"
            fill="url(#bomb-body)"
            stroke="#f7f4ed"
            strokeWidth="12"
          />
          <g fill="none" strokeLinecap="round">
            <path
              d="M78 214a126 126 0 0 1 68 -88"
              stroke="#efcf8e"
              strokeWidth="17"
            />
            <path
              d="M322 316a146 146 0 0 1 -86 60"
              stroke="#6a4fc9"
              strokeWidth="10"
              opacity=".8"
            />
          </g>
          <text x="200" y="292" className={styles.seven}>
            7
          </text>
          <text x="200" y="346" className={styles.seconds}>
            ثواني
          </text>
          <g className={styles.spark}>
            <path
              d="M352 -58L364 -20L400 -32L380 0L414 20L374 26L376 62L350 36L322 58L328 20L292 8L328 -8L318 -44L344 -24Z"
              fill="#f0564a"
              stroke="#1b173b"
              strokeWidth="6"
              strokeLinejoin="round"
            />
            <path
              d="M353 -28L360 -8L380 -10L368 6L382 20L361 20L354 38L344 20L324 20L336 5L326 -12L345 -9Z"
              fill="#ffe7ae"
            />
          </g>
        </g>
      </g>
    </svg>
  );
}
