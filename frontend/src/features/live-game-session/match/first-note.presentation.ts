export const FIRST_NOTE_MODE_KEY = "first-note";
export const FIRST_NOTE_NAME = "من أول نغمة";
/** Mirrors the server's floor on an opening bid; the server is the authority. */
export const FIRST_NOTE_OPENING_MIN_BID = 8;
/**
 * The most of a song the room ever hears, whatever the state says (owner,
 * 2026-12-16). It is also the highest bid: some Masters are whole tracks, and
 * nothing in this challenge needs more than the first 15 seconds of one.
 */
export const FIRST_NOTE_MAX_PLAYBACK_SECONDS = 15;
const json = <T>(value: unknown, fallback: T): T => {
  if (typeof value !== "string") return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
};
export interface FirstNoteView {
  phase:
    "preparing" | "auction" | "answering" | "steal" | "resolved" | "completed";
  songIndex: number;
  songCount: number;
  clue: { ar: string };
  clueLabel?: { ar: string };
  currentBidSeconds?: number;
  currentBidTeamId?: string;
  biddingTeamId?: string;
  answerOwnerTeamId?: string;
  finalBidSeconds?: number;
  /** During a steal, the clip length the stealing team earned with its own bid. */
  stealSeconds?: number;
  canBid: boolean;
  canPass: boolean;
  canAnswer: boolean;
  /** «شغّلوا المقطع» is this phone's to press. */
  canPlayClip: boolean;
  /** Every press so far; the shared screen plays once per new number. */
  clipPlaySequence: number;
  /** Who holds the acting team's turn, on every screen. */
  turnParticipantId?: string;
  /** Every bid of this song, in order. */
  bids: Array<{ teamId: string; seconds: number }>;
  /** In a steal: what the owning team answered, already judged wrong. */
  wrongAnswer?: { teamId: string; answer: string };
  /**
   * When the answering team's minute ends: the server's instant, one minute
   * after its clip. Absent until somebody plays the clip.
   */
  answerDeadlineAt?: string;
  /** The whole of that minute, for the ring. */
  answerSeconds: number;
  /** While a reveal holds: when the room moves on by itself. */
  advanceAt?: string;
  /**
   * Whether this phone holds its team's decision: the captain if the team
   * chose one, otherwise the rotation. True when the server says nothing, as
   * an older Run does: there the whole team may act.
   */
  isAssignedActor: boolean;
  /** Whose phone holds it, for a teammate's read-only screen. */
  assignedParticipantId?: string;
  /** When a teammate may act instead of a holder who has gone quiet. */
  standInAt?: string;
  audio?: { type: string; assets: Array<{ url: string; altText?: string }> };
  reveal?: {
    answers?: Record<string, string | null>;
    resolvedAt?: string;
    title: string;
    finalBidSeconds: number;
    auctionTeamId: string;
    winnerTeamId: string | null;
    stolen: boolean;
    points: Record<string, number>;
  };
  result?: {
    winnerTeamId: string | null;
    tie: boolean;
    points: Record<string, number>;
  };
}
export function readFirstNoteView(
  state: Record<string, string | number | boolean | null>,
): FirstNoteView {
  return {
    phase: String(state.phase ?? "preparing") as FirstNoteView["phase"],
    songIndex: Number(state.currentSongIndex ?? 0),
    songCount: Number(state.songCount ?? 3),
    clue: json(state.contextualClueJson, { ar: "" }),
    clueLabel: json(state.clueLabelJson, undefined),
    ...(typeof state.stealSeconds === "number"
      ? { stealSeconds: state.stealSeconds }
      : {}),
    ...(typeof state.currentBidSeconds === "number"
      ? { currentBidSeconds: state.currentBidSeconds }
      : {}),
    ...(typeof state.currentBidTeamId === "string"
      ? { currentBidTeamId: state.currentBidTeamId }
      : {}),
    ...(typeof state.biddingTeamId === "string"
      ? { biddingTeamId: state.biddingTeamId }
      : {}),
    ...(typeof state.answerOwnerTeamId === "string"
      ? { answerOwnerTeamId: state.answerOwnerTeamId }
      : {}),
    ...(typeof state.finalBidSeconds === "number"
      ? { finalBidSeconds: state.finalBidSeconds }
      : {}),
    canBid: state.canBid === true,
    canPass: state.canPass === true,
    canAnswer: state.canAnswer === true,
    canPlayClip: state.canPlayClip === true,
    clipPlaySequence: Number(state.clipPlaySequence ?? 0) || 0,
    ...(typeof state.turnParticipantId === "string"
      ? { turnParticipantId: state.turnParticipantId }
      : {}),
    bids: json<Array<{ teamId: string; seconds: number }>>(
      state.bidHistoryJson,
      [],
    ).filter(
      (bid) => typeof bid?.teamId === "string" && typeof bid?.seconds === "number",
    ),
    ...(state.wrongAnswerJson
      ? (() => {
          const wrong = json<{ teamId?: unknown; answer?: unknown } | null>(
            state.wrongAnswerJson,
            null,
          );
          return wrong &&
            typeof wrong.teamId === "string" &&
            typeof wrong.answer === "string"
            ? { wrongAnswer: { teamId: wrong.teamId, answer: wrong.answer } }
            : {};
        })()
      : {}),
    ...(typeof state.answerDeadlineAt === "string"
      ? { answerDeadlineAt: state.answerDeadlineAt }
      : {}),
    answerSeconds: Number(state.answerSeconds ?? 60) || 60,
    ...(typeof state.advanceAt === "string"
      ? { advanceAt: state.advanceAt }
      : {}),
    isAssignedActor: state.isAssignedActor !== false,
    ...(typeof state.assignedParticipantId === "string"
      ? { assignedParticipantId: state.assignedParticipantId }
      : {}),
    ...(typeof state.standInAt === "string"
      ? { standInAt: state.standInAt }
      : {}),
    ...(state.audioJson ? { audio: json(state.audioJson, undefined) } : {}),
    ...(state.revealJson ? { reveal: json(state.revealJson, undefined) } : {}),
    ...(state.resultJson ? { result: json(state.resultJson, undefined) } : {}),
  };
}

/** «ثانية», «ثانيتين», «5 ثواني», «11 ثانية». */
export function firstNoteSecondsLabel(count: number): string {
  if (count === 1) return "ثانية";
  if (count === 2) return "ثانيتين";
  if (count >= 3 && count <= 10) return `${count} ثواني`;
  return `${count} ثانية`;
}

/** «نقطة», «نقطتين», «3 نقاط», «11 نقطة». */
export function firstNotePointsLabel(count: number): string {
  if (count === 1) return "نقطة";
  if (count === 2) return "نقطتين";
  if (count >= 3 && count <= 10) return `${count} نقاط`;
  return `${count} نقطة`;
}

/** A correct answer pays 16 minus the seconds heard (mirrors the server). */
export const firstNoteReward = (seconds: number) =>
  FIRST_NOTE_MAX_PLAYBACK_SECONDS + 1 - seconds;

/**
 * The seconds a team hears if it steals: its own last bid, or the ceiling
 * when it never bid (mirrors the server's `firstNoteStealSeconds`).
 */
export function firstNoteStealSecondsFor(
  bids: FirstNoteView["bids"],
  teamId: string | undefined,
): number {
  const own = bids.filter((bid) => bid.teamId === teamId);
  return own.length
    ? own[own.length - 1]!.seconds
    : FIRST_NOTE_MAX_PLAYBACK_SECONDS;
}

/** The copy of «من أول نغمة»'s screens, word for word from the reference. */
export const FIRST_NOTE_COPY = {
  bidTitle: "من كم ثانية تعرفونها؟",
  songOf: (current: number, total: number) => `الأغنية ${current} من ${total}`,
  knowsIn: (team: string, seconds: number) =>
    `${team} يعرفونها من ${firstNoteSecondsLabel(seconds)}!`,
  passed: (team: string) => `${team} انسحبوا`,
  stealTitle: "غلط! فرصة سرقة",
  /** The steal opened because the owner's minute ran out. */
  stealTimeUpTitle: "خلص الوقت! فرصة سرقة",
  saidQuoted: (team: string, answer: string) => `${team} قالوا «${answer}»`,
  stealStamp: (team: string) => `${team} يسرقونها؟`,
  stealLine: (seconds: number) =>
    `يسمعون ${firstNoteSecondsLabel(seconds)} زي ما قالوا، ولو صح ${firstNotePointsLabel(firstNoteReward(seconds))}`,
  ifRight: (seconds: number) =>
    `لو صح ${firstNotePointsLabel(firstNoteReward(seconds))}`,
  ifRightYou: (seconds: number) =>
    `لو صح تاخذون ${firstNotePointsLabel(firstNoteReward(seconds))}`,
  stolen: "سرقوها!",
  known: "عرفوها!",
  nobody: "محد عرفها!",
  nobodyPoints: "محد أخذ نقاط",
  said: (answer: string) => `قالوا ${answer}`,
  saidSeconds: (seconds: number) => `قالوا ${firstNoteSecondsLabel(seconds)}`,
  waitingMiss: "ينتظرون غلطتهم",
  missed: "راحت عليهم",
  stoleFrom: (team: string) => `سرقوها من ${team}`,
  knewIn: (seconds: number) => `عرفوها من ${firstNoteSecondsLabel(seconds)}`,
  withdrew: "انسحبوا",
  ranOut: "خلص وقتهم",
  waiting: "ينتظرون",
  nextSong: (n: number) => `الأغنية ${n}`,
  toResult: "النتيجة",
  // Phones.
  youOpen: "أنتم تبدون",
  openRange: (min: number, max: number) => `من ${min} إلى ${max}`,
  weKnowIn: (seconds: number) => `نعرفها من ${firstNoteSecondsLabel(seconds)}`,
  pass: "ننسحب، خلهم يجاوبون",
  songTitle: "وش اسم الأغنية؟",
  play: "شغّلوا المقطع",
  playLine: (seconds: number) =>
    `${firstNoteSecondsLabel(seconds)}، ويطلع من الشاشة`,
  answerPlaceholder: "اسم الأغنية",
  send: "أرسلوا الجواب",
  listening: (team: string) => `${team} يسمعون`,
  stealChance: (seconds: number) =>
    `لو غلطوا تسرقونها، وتسمعون ${firstNoteSecondsLabel(seconds)} زي ما قلتوا`,
  deciding: (team: string) => `${team} يقررون`,
  youSaid: (seconds: number) => `قلتوا ${firstNoteSecondsLabel(seconds)}`,
  stealing: (team: string) => `${team} يحاولون يسرقونها`,
  stealNoPoints: "لو غلطوا، محد ياخذ نقاط",
} as const;
