import { arabicCount, type ArabicNounForms } from "@/lib/arabic-plural";
import type {
  Board,
  Offer,
  RegionPlace,
  RegionRow,
  ThrowState,
  Thrower,
} from "./bomb.api";
import { REGIONS, type RegionKey } from "./regions";
import type { BombResult } from "./result-link";

/** Every sentence of «قنبلة أكوان». A number, name or region here is real. */

const PEOPLE: ArabicNounForms = {
  one: "شخص",
  two: "شخصين",
  few: "أشخاص",
  many: "شخص",
  gender: "masculine",
};
const TURNS: ArabicNounForms = {
  one: "لعبة",
  two: "لعبتين",
  few: "لعبات",
  many: "لعبة",
  gender: "feminine",
};
export const people = (count: number) => arabicCount(count, PEOPLE);

const NAMELESS = "واحد ما اعترف";

/** Who threw it, or nothing when nobody can say. */
export function throwerName({ kind, name, region }: Thrower): string | null {
  if (kind === "maqmaq") return "مقمق";
  if (name) return name;
  return region ? `واحد من ${REGIONS[region]}` : null;
}

/**
 * The last one it went off on. Every second part is a name. Whoever signed
 * «أنا رميتها» was told everybody sees it, so their name is here too.
 */
export function lastLine(last: Board["last"]): string[] | null {
  if (!last) return null;
  const { kind, name } = last.thrower;
  return [
    "آخر مرة انفجرت عند ",
    last.name ?? NAMELESS,
    ...(kind !== "maqmaq" && name ? ["، ورماها عليه ", name] : []),
  ];
}

/**
 * The first screen's title, a line of it at a time, and the line under it when
 * its thrower has no name.
 */
export function arrival(offer: Offer | null): {
  title: [string] | [string, string];
  line: string | null;
} {
  if (!offer) return { title: ["القنبلة وصلتك"], line: null };
  const { kind, name } = offer.from;
  const thrower =
    kind === "maqmaq"
      ? "مقمق"
      : (name ?? (offer.linkState === "ok" ? "خويك" : null));
  return thrower
    ? { title: [`${thrower} رمى`, "عليك قنبلة"], line: null }
    : {
        title: ["القنبلة وصلتك"],
        line: `رماها عليك ${throwerName(offer.from) ?? "واحد"}`,
      };
}

/** Why a friend's link did not give the friend's bomb. */
export const LINK_LINES: Record<
  Exclude<Offer["linkState"], "none" | "ok">,
  string
> = {
  used: "قنبلة خويك مسكها أحد قبلك. هذي قنبلة ثانية",
  expired: "قنبلة خويك انتهى وقتها. هذي قنبلة ثانية",
  unknown: "الرابط هذا ما يشتغل. هذي قنبلة ثانية",
  own: "اللي في الرابط قنبلتك أنت. هذي قنبلة ثانية",
};

/** Nothing when it went off on the first to hold it. */
export const survivedBefore = (count: number, whom = "قبلك") =>
  count > 0 ? `${people(count)} ${count === 1 ? "نجا" : "نجوا"} ${whom}` : null;

/** What a turn did to the player's region; only when it moved. */
export function movedLine(place: RegionPlace | null): string | null {
  if (!place || place.moved === "same") return null;
  const verb = place.moved === "up" ? "رفعت" : "نزّلت";
  return `${verb} ${REGIONS[place.key]} إلى المركز ${place.place}`;
}

const ORDINALS = [
  "الأولى",
  "الثانية",
  "الثالثة",
  "الرابعة",
  "الخامسة",
  "السادسة",
  "السابعة",
  "الثامنة",
  "التاسعة",
  "العاشرة",
  "الحادية عشرة",
  "الثانية عشرة",
];

/** «الغربية الأولى اليوم، ومنطقتك؟», for a region that is ranked today. */
function rankLine(
  region: { key: RegionKey; place: number | null } | null,
): string | null {
  const rank = region?.place ? ORDINALS[region.place - 1] : undefined;
  return rank ? `${REGIONS[region!.key]} ${rank} اليوم، ومنطقتك؟` : null;
}

/** The words in a result's picture, all of them the owner's. */
export function cardText({ outcome, count, region }: BombResult): {
  title: string;
  line: string | null;
  chip: string;
} {
  return {
    ...(outcome === "survived"
      ? { title: "نجيت منها", line: `أنا رقم ${count} اللي يمسكها` }
      : outcome === "blew-up"
        ? { title: "انفجرت عندي", line: survivedBefore(count, "قبلي") }
        : { title: "فجّرت خويي", line: "رميتها عليه وانفجرت في يده" }),
    chip: rankLine(region) ?? "دورك، عندك 7 ثواني",
  };
}

/** The words of a shared result; the link follows them. */
export function resultText(
  outcome: BombResult["outcome"],
  count: number,
  place: { key: RegionKey; place: number | null } | null,
): string {
  const result =
    outcome === "survived"
      ? `نجيت من قنبلة أكوان، ورقمي ${count}`
      : outcome === "friend"
        ? "فجّرت خويي، رميتها عليه وانفجرت في يده"
        : count > 0
          ? `انفجرت عندي بعد ${people(count)}`
          : "انفجرت عندي قنبلة أكوان";
  const rank = rankLine(place);
  return rank ? `${result}\n${rank}` : result;
}

export const linkText = (name: string) => `${name} رمى عليك قنبلة`;

const targetName = ({ to, target }: ThrowState) =>
  target?.name ??
  (to === "friend"
    ? "خويك"
    : target?.region
      ? `واحد من ${REGIONS[target.region]}`
      : "واحد");

/** Where the bomb is now, while its thrower looks on. */
export function whereLine(state: ThrowState): string {
  if (state.state === "waiting")
    return state.to === "friend"
      ? "القنبلة تنتظر خويك"
      : "القنبلة تنتظر أول واحد يدخل";
  if (state.state === "expired") return "خويك ما فتح الرابط، وراحت القنبلة";
  if (state.bomb.blewUp) return `انفجرت عند ${targetName(state)}`;
  const { region } = state.hops.at(-1) ?? { region: null };
  const who = region ? `واحد من ${REGIONS[region]}` : "واحد";
  if (state.hops.length > 1) return `الحين عند ${who}`;
  return state.state === "survived"
    ? `نجا ${targetName(state)}`
    : state.to === "friend"
      ? "خويك مسكها"
      : `رميتها على ${who}`;
}

/** What became of a throw, once it is over for the person right after. */
export function newsText(state: ThrowState): { title: string; line: string } {
  if (state.state === "blew-up")
    return {
      title: `رميتك فجّرت ${targetName(state)}`,
      line: `بعد ${people(state.bomb.count)}${state.canName ? ". اكتب اسمك ويشوفه الكل" : ""}`,
    };
  if (state.state === "expired")
    return {
      title: "راحت القنبلة",
      line: "خويك ما فتح الرابط",
    };
  return state.bomb.blewUp
    ? {
        title: "مو أنت اللي فجّرتها",
        line: `وصلت ${people(state.bomb.count)}، وبعدها انفجرت`,
      }
    : {
        title: `نجا ${targetName(state)}`,
        line: `القنبلة وصلت ${people(state.bomb.count)}`,
      };
}

export const rowLine = ({ blewUp }: RegionRow) =>
  blewUp === 0
    ? "ما انفجرت"
    : `انفجرت ${blewUp === 1 ? "مرة" : blewUp === 2 ? "مرتين" : `${blewUp} ${blewUp <= 10 ? "مرات" : "مرة"}`}`;

export const neededLine = (needed: number) =>
  `باقي ${arabicCount(needed, TURNS)} وتدخل الترتيب`;

/** The name arrived after the bomb had gone off on somebody else. */
export const NAME_LATE = "وصل اسمك، بس انفجرت بعدها عند واحد ثاني";
