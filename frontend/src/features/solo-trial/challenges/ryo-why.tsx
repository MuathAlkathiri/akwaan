import type { ReactNode } from "react";
import { signedPoint } from "@/features/live-game-session/match/components/stage/teams-stage";
import { cn } from "@/lib/utils";
import type { RyoTurn } from "../pack";
import { scoreRyoTurn, type Side } from "../rules";

type Read = "steal" | "trust";
const READS: readonly Read[] = ["steal", "trust"];
type Score = Record<Side, number>;

/** What each side got and why, in one sentence. */
export function ryoWhy(
  turn: RyoTurn,
  choice: string | null,
  opponentName: string,
): string {
  const name = opponentName;
  if (turn.by === "player") {
    const sure = turn.opponentRead === "steal";
    if (choice === turn.question.correctOptionId)
      return sure
        ? `جاوبت صح، بس ${name} كان متأكد منك، فالنقطة له.`
        : `جاوبت صح و${name} شك فيك، فالنقطة لك وتنقص منه نقطة.`;
    const missed = choice === null ? "خلص وقتك" : "غلطت";
    return sure
      ? `${missed}، بس ${name} كان متأكد منك، فتنقص منه نقطة.`
      : `${missed} و${name} شك فيك، فالنقطة له.`;
  }
  if (choice === null) return "ما اخترت، فتنحسب عليك قراءة غلط.";
  const sure = choice === "steal";
  if (turn.opponentOptionId === turn.question.correctOptionId)
    return sure
      ? `${name} عرفها وأنت متأكد منه، فالنقطة لك.`
      : `${name} عرفها وأنت شكيت فيه، فالنقطة له وتنقص منك نقطة.`;
  return sure
    ? `${name} غلط وأنت متأكد منه، فتنقص منك نقطة.`
    : `${name} غلط وأنت شكيت فيه، فالنقطة لك.`;
}

const CASES: Record<RyoTurn["by"], Record<Read, string>> = {
  player: { steal: "كان متأكد منك", trust: "كان شاك فيك" },
  opponent: { steal: "كنت متأكد منه", trust: "كنت شاك فيه" },
};

/** Points with their sign on the left, coloured only where they count. */
function Points({
  value,
  real,
  testId,
}: {
  value: number;
  real: boolean;
  testId?: string;
}) {
  return (
    <strong
      data-testid={testId}
      className={cn(
        "min-w-[52px] rounded-xl border-[2.5px] px-2 text-center text-[21px] font-bold leading-[32px]",
        !real
          ? "border-transparent"
          : value > 0
            ? "border-brand-navy bg-brand-mint"
            : value < 0
              ? "border-brand-navy bg-brand-coral"
              : "border-brand-navy bg-white",
      )}
    >
      <bdi dir="ltr">{signedPoint(value)}</bdi>
    </strong>
  );
}

function Case({
  read,
  title,
  score,
  real,
  opponentName,
}: {
  read: Read;
  title: string;
  score: Score;
  /** The read that was made, rather than the one that could have been. */
  real: boolean;
  opponentName: string;
}) {
  const row = (name: ReactNode, side: Side) => (
    <div className="flex items-center justify-between gap-2">
      <span className="min-w-0 truncate text-[18px] font-bold leading-7">
        {name}
      </span>
      <Points
        value={score[side]}
        real={real}
        testId={real ? `trial-points-${side}` : undefined}
      />
    </div>
  );
  return (
    <div
      data-testid={`trial-case-${read}`}
      className={cn(
        "relative box-border flex min-w-0 flex-1 flex-col gap-1.5 rounded-[20px] px-3 pb-2.5 pt-4",
        real
          ? "border-[3px] border-brand-navy bg-brand-lavender shadow-[4px_5px_0_hsl(var(--brand-navy))]"
          : "border-[2.5px] border-dashed border-brand-dash bg-white text-brand-slate",
      )}
    >
      {real && (
        <span className="absolute inset-x-0 -top-[15px] mx-auto w-fit rounded-full bg-brand-navy px-3 text-[15px] font-bold leading-[26px] text-white">
          اللي صار
        </span>
      )}
      <span className="whitespace-nowrap text-center text-[17px] font-bold leading-7">
        {real ? title : `لو ${title}`}
      </span>
      {row("أنت", "player")}
      {row(<bdi>{opponentName}</bdi>, "opponent")}
    </div>
  );
}

/**
 * Why a question was scored as it was: the sentence, then the read that was
 * made beside the one that was not. Every number comes from `scoreRyoTurn`.
 */
export function RyoWhy({
  turn,
  choice,
  opponentName,
}: {
  turn: RyoTurn;
  choice: string | null;
  opponentName: string;
}) {
  const happened = turn.by === "player" ? turn.opponentRead : choice;
  const got = scoreRyoTurn(turn, choice);
  // What happened stands first, which is the right-hand side.
  const order = [...READS].sort(
    (a, b) => Number(b === happened) - Number(a === happened),
  );
  return (
    <>
      <p
        data-testid="trial-why"
        className="m-0 max-w-[340px] text-[20px] font-bold leading-[31px] [text-wrap:balance]"
      >
        {ryoWhy(turn, choice, opponentName)}
      </p>
      {happened === null && (
        <div className="-mt-1 flex items-center justify-center gap-5 text-[18px] font-bold">
          <span className="flex items-center gap-2">
            أنت
            <Points value={got.player} real testId="trial-points-player" />
          </span>
          <span className="flex items-center gap-2">
            <bdi>{opponentName}</bdi>
            <Points value={got.opponent} real testId="trial-points-opponent" />
          </span>
        </div>
      )}
      <div className="flex w-full items-stretch gap-3 pt-2">
        {order.map((read) => (
          <Case
            key={read}
            read={read}
            title={CASES[turn.by][read]}
            score={
              turn.by === "player"
                ? scoreRyoTurn({ ...turn, opponentRead: read }, choice)
                : scoreRyoTurn(turn, read)
            }
            real={read === happened}
            opponentName={opponentName}
          />
        ))}
      </div>
    </>
  );
}
