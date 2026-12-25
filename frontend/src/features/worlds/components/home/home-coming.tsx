import type { ReactNode } from "react";
import { SocialIcon } from "@/components/akwaan/social-icon";
import { LookTitle } from "@/components/look/look-title";
import { SOCIAL_LINKS } from "@/lib/social";
import type { PlayableWorld } from "../../types";
import { worldShortName } from "./home-challenges";
import styles from "./worlds-home.module.css";

const INK = "#1B173B";

/** What a sleeping planet wears, by the World's name without «ال». */
const ASLEEP: readonly {
  words: RegExp;
  fill: string;
  wears: ReactNode;
  /** Its glasses cover its eyes. */
  awake?: boolean;
}[] = [
  {
    words: /سيارات/,
    fill: "#B9A8EC",
    wears: (
      <g transform="translate(0 -80)">
        <path d="M-52 0v-20l22 -4 14 -22h36l18 22 18 4v20z" fill="#F08A4B" />
        <circle cx="-28" r="12" fill="#F7F4ED" />
        <circle cx="32" r="12" fill="#F7F4ED" />
      </g>
    ),
  },
  {
    words: /مشاهير/,
    fill: "#D9B168",
    awake: true,
    wears: (
      <>
        <path
          d="M-62 -8h54v14q-8 18 -28 18t-26 -20zM8 -8h54v14q-6 18 -26 18t-28 -20zM-10 -4h20"
          fill={INK}
        />
        <path d="M-8 44q10 6 22 -2" fill="none" strokeWidth="7" />
        <path
          transform="translate(0 -92) scale(.9)"
          d="M0 -30l9 20 22 2 -17 14 6 22 -20 -12 -20 12 6 -22 -17 -14 22 -2z"
          fill="#F7F4ED"
        />
      </>
    ),
  },
  {
    words: /معلومات/,
    fill: "#5FD39B",
    wears: (
      <>
        <path d="M-24 -76q-22 -56 24 -60 46 4 24 60z" fill="#F6DFA8" />
        <path d="M-18 -76h36" strokeWidth="13" />
      </>
    ),
  },
  {
    words: /مسلسلات/,
    fill: "#6A4FC9",
    wears: (
      <>
        <path d="M-10 -74L-36 -116M10 -74L36 -116" strokeWidth="9" />
        <circle cx="-38" cy="-120" r="9" fill="#D9B168" />
        <circle cx="38" cy="-120" r="9" fill="#D9B168" />
      </>
    ),
  },
  {
    words: /[أا]كل/,
    fill: "#FF8A70",
    wears: (
      <>
        <path d="M-52 -60q52 -62 104 0z" fill="#F7F4ED" />
        <path d="M-66 -58h132" strokeWidth="15" />
        <circle cy="-98" r="8" fill="#D9B168" />
      </>
    ),
  },
  {
    words: /دول/,
    fill: "#7FB4F5",
    wears: (
      <path
        d="M-68 -26q24 -26 46 -10t-8 32 -40 14zM30 -66q34 14 42 48 -30 6 -34 -14t-20 -20z"
        fill="#5FD39B"
        strokeWidth="5"
      />
    ),
  },
];
/** A World nobody has dressed yet sleeps in a nightcap. */
const NIGHTCAP = {
  fill: "#CFC5F0",
  awake: false,
  wears: (
    <>
      <path d="M-46 -60Q-20 -128 58 -104Q30 -90 40 -62z" fill="#6A4FC9" />
      <circle cx="62" cy="-102" r="10" fill="#F7F4ED" />
    </>
  ),
};

function SleepingPlanet({ name }: { name: string }) {
  const { fill, wears, awake } =
    ASLEEP.find(({ words }) => words.test(name)) ?? NIGHTCAP;
  return (
    <svg
      viewBox="-115 -145 230 225"
      aria-hidden="true"
      stroke={INK}
      strokeWidth="6.5"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <circle r="74" fill={fill} />
      {wears}
      {!awake && (
        <>
          <path
            d="M-32 6q10 11 20 0M12 6q10 11 20 0"
            fill="none"
            strokeWidth="7"
          />
          <ellipse cy="30" rx="6" ry="7" fill={INK} stroke="none" />
        </>
      )}
      <path
        d="M62 -76h20l-20 24h20M92 -104h14l-14 17h14"
        fill="none"
        stroke="#CFC5F0"
        strokeWidth="7"
      />
    </svg>
  );
}

/**
 * «عوالم جاية»: the Worlds the catalogue announces but has not opened, each
 * asleep, and the invitation to suggest the next one. A World's own picture is
 * its arrival, so none is shown here.
 */
export function HomeComing({
  upcoming,
}: {
  upcoming: readonly PlayableWorld[];
}) {
  return (
    <section
      id="next"
      aria-labelledby="upcoming-title"
      className={styles.coming}
    >
      <div id="upcoming-title">
        <LookTitle as="h2" mark="جاية" className={styles.heading}>
          عوالم{" "}
        </LookTitle>
      </div>
      <ul data-testid="upcoming-worlds" className={styles.asleep}>
        {upcoming.map((world) => (
          <li key={world.id} data-testid={`upcoming-world-${world.slug}`}>
            <SleepingPlanet name={world.name} />
            <b>{worldShortName(world.name)}</b>
          </li>
        ))}
      </ul>
      {SOCIAL_LINKS.length > 0 && (
        <div data-testid="suggest-world" className={styles.suggest}>
          <strong>في بالك عالم تبينا نضيفه؟ قول لنا</strong>
          <div>
            {SOCIAL_LINKS.map((link) => (
              <a
                key={link.id}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`اقترحه علينا في ${link.label} ${link.handle}`}
              >
                <SocialIcon platform={link.id} />
                {link.label}
              </a>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
