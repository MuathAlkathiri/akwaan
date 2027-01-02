/** What happened on this phone, kept on this page alone. */
export interface ResultLine {
  /** Seconds since the page opened. */
  at: number;
  step: string;
  /** Absent for a plain fact: neither worked nor failed. */
  ok?: boolean;
  note?: string;
}

const started = Date.now();
export const secondsOpen = () => Math.round((Date.now() - started) / 1000);

export const seconds = (ms: number) => `${(ms / 1000).toFixed(1)} ث`;

export const verdict = ({ ok }: ResultLine) =>
  ok === undefined ? "" : ok ? "تمام" : "ما ضبط";

interface Hints {
  getHighEntropyValues?(names: string[]): Promise<{
    model?: string;
    platformVersion?: string;
    fullVersionList?: { brand: string; version: string }[];
  }>;
}

/**
 * The phone and its browser. An iPhone freezes the system's number in its user
 * agent, and only `Version/` still moves; an Android hides its model there and
 * tells it here.
 */
export async function describePhone(): Promise<string> {
  const agent = navigator.userAgent;
  const safari = /Version\/([\d.]+)/.exec(agent)?.[1];
  const hints = (navigator as Navigator & { userAgentData?: Hints })
    .userAgentData;
  const told = await hints
    ?.getHighEntropyValues?.(["model", "platformVersion", "fullVersionList"])
    .catch(() => undefined);
  const chrome = told?.fullVersionList?.find(({ brand }) =>
    /^(Google Chrome|Microsoft Edge|Samsung Internet|Opera)$/.test(brand),
  );
  const short = /iPhone|iPad/.test(agent)
    ? `iPhone${safari ? `, Safari ${safari}` : ""}`
    : [
        told?.model,
        /Android/.test(agent) &&
          told?.platformVersion &&
          `Android ${told.platformVersion}`,
        chrome && `${chrome.brand} ${chrome.version}`,
      ]
        .filter(Boolean)
        .join(", ");
  const home = window.matchMedia?.("(display-mode: standalone)").matches;
  return [short, home && "من الشاشة الرئيسية", agent]
    .filter(Boolean)
    .join("\n");
}

export function resultText(phone: string, lines: readonly ResultLine[]) {
  return [
    "اختبار الصوت",
    phone,
    "",
    ...lines.map((line, index) => {
      const said = [verdict(line), line.note].filter(Boolean).join("، ");
      return `${index + 1}. (${line.at} ث) ${line.step}${said ? `: ${said}` : ""}`;
    }),
  ].join("\n");
}

/** Sums of two small numbers, with what a recogniser may write for each. */
const NUMBERS: Record<number, string[]> = {
  5: ["5", "خمسه", "خمس"],
  6: ["6", "سته", "ست"],
  7: ["7", "سبعه", "سبع"],
  8: ["8", "ثمانيه", "ثمنيه", "ثمان"],
  9: ["9", "تسعه", "تسع"],
};

export interface Sum {
  text: string;
  answer: number;
}

export function sumNumber(index: number): Sum {
  const answer = 5 + (index % 5);
  return { text: `${answer - 2} + 2 = ?`, answer };
}

export function isAnswer(heard: string, { answer }: Sum): boolean {
  const words = heard
    .normalize("NFKC")
    .replace(/[\u0660-\u0669]/g, (digit) =>
      String(digit.charCodeAt(0) - 0x0660),
    )
    .replace(/[\u064B-\u065F]/g, "")
    .replace(/ة/g, "ه")
    .split(/[^\p{L}\p{N}]+/u);
  return words.some((word) => NUMBERS[answer]!.includes(word));
}
