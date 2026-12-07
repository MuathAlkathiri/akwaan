import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  RYO_REVEAL_BEATS_MS,
  RyoStagedReveal,
  type RyoStagedRevealProps,
} from "@/features/live-game-session/components/ryo-staged-reveal";
import { teamIdentity } from "@/lib/team-identity";

const RESOLVED_AT = "2026-12-07T12:00:00.000Z";
const clock = { now: Date.parse(RESOLVED_AT) };

vi.mock(
  "@/features/live-game-session/hooks/live-session-clock-context",
  () => ({ useLiveSessionClock: () => clock.now }),
);

function props(
  overrides: Partial<RyoStagedRevealProps> = {},
): RyoStagedRevealProps {
  return {
    outcome: {
      correct: true,
      selectedAnswer: "ثمانية",
      correctAnswer: "ثمانية",
      decision: "trust",
      readMatchedOutcome: false,
      itemIndex: 0,
    },
    answering: { id: "team-a", name: "الصقور", identity: teamIdentity("1") },
    opposing: { id: "team-b", name: "النمور", identity: teamIdentity("2") },
    scoreEvents: [{ teamId: "team-b", delta: -1, createdAt: RESOLVED_AT }],
    revealEndsAt: new Date(Date.parse(RESOLVED_AT) + 9_000).toISOString(),
    lastItem: false,
    size: "stage",
    ...overrides,
  };
}

function at(ms: number) {
  clock.now = Date.parse(RESOLVED_AT) + ms;
}

describe("اقرأ خصمك staged reveal", () => {
  it("shows the right answer first, with the other team's read still face down", () => {
    at(0);
    render(<RyoStagedReveal {...props()} />);
    expect(screen.getByTestId("ryo-staged-reveal")).toHaveAttribute(
      "data-beat",
      "answer",
    );
    expect(screen.getByTestId("ryo-reveal-answer")).toHaveTextContent("ثمانية");
    expect(screen.getByTestId("ryo-reveal-answer")).toHaveTextContent("✅");
    expect(screen.getByTestId("ryo-reveal-answering")).toHaveTextContent(
      "الصقور",
    );
    // The read must not leak before its beat.
    expect(screen.getByTestId("ryo-reveal-read-pending")).toBeInTheDocument();
    expect(screen.queryByTestId("ryo-reveal-read")).toBeNull();
    expect(document.body).not.toHaveTextContent("شاكك فيهم");
    expect(screen.queryByTestId("ryo-reveal-point")).toBeNull();
  });

  it("turns the read over on its beat, then lands the point on the team it went to", () => {
    at(RYO_REVEAL_BEATS_MS.read);
    const { rerender } = render(<RyoStagedReveal {...props()} />);
    expect(screen.getByTestId("ryo-reveal-read")).toHaveTextContent(
      "شاكك فيهم",
    );
    expect(screen.getByTestId("ryo-reveal-read-verdict")).toHaveTextContent(
      "قراءة خاطئة",
    );
    expect(screen.queryByTestId("ryo-reveal-point")).toBeNull();

    at(RYO_REVEAL_BEATS_MS.point);
    rerender(<RyoStagedReveal {...props()} />);
    const point = screen.getByTestId("ryo-reveal-point");
    expect(point).toHaveTextContent("−1");
    expect(point).toHaveTextContent("تنخصم نقطة من");
    expect(point).toHaveTextContent("النمور");
  });

  it("names the team that won a point", () => {
    at(5_000);
    render(
      <RyoStagedReveal
        {...props({
          scoreEvents: [{ teamId: "team-b", delta: 1, createdAt: RESOLVED_AT }],
        })}
      />,
    );
    expect(screen.getByTestId("ryo-reveal-point")).toHaveTextContent("+1");
    expect(screen.getByTestId("ryo-reveal-point")).toHaveTextContent(
      "نقطة لـ",
    );
  });

  it("doubted and right: the reader loses one and the answering team gains one", () => {
    at(5_000);
    render(
      <RyoStagedReveal
        {...props({
          scoreEvents: [
            { teamId: "team-b", delta: -1, createdAt: RESOLVED_AT },
            { teamId: "team-a", delta: 1, createdAt: RESOLVED_AT },
          ],
        })}
      />,
    );
    const [reader, answerer] = screen.getAllByTestId("ryo-reveal-point");
    expect(reader).toHaveAttribute("data-team", "team-b");
    expect(reader).toHaveTextContent("−1");
    expect(reader).toHaveTextContent("النمور");
    expect(answerer).toHaveAttribute("data-team", "team-a");
    expect(answerer).toHaveTextContent("+1");
    expect(answerer).toHaveTextContent("الصقور");
  });

  it("gives the host «السؤال التالي» with the seconds left, and nobody else", () => {
    at(4_000);
    const onAdvance = vi.fn();
    const { rerender } = render(
      <RyoStagedReveal {...props({ onAdvance })} />,
    );
    const next = screen.getByTestId("ryo-reveal-next");
    expect(next).toHaveTextContent("السؤال التالي");
    expect(next).toHaveTextContent("(5)");
    fireEvent.click(next);
    expect(onAdvance).toHaveBeenCalledTimes(1);

    rerender(<RyoStagedReveal {...props()} />);
    expect(screen.queryByTestId("ryo-reveal-next")).toBeNull();
    expect(screen.getByTestId("ryo-staged-reveal")).toHaveTextContent(
      "السؤال التالي بعد",
    );
  });

  it("calls the last item's button «النتيجة»", () => {
    at(4_000);
    render(
      <RyoStagedReveal {...props({ onAdvance: () => {}, lastItem: true })} />,
    );
    expect(screen.getByTestId("ryo-reveal-next")).toHaveTextContent("النتيجة");
  });

  it("says when nobody answered", () => {
    at(5_000);
    render(
      <RyoStagedReveal
        {...props({
          outcome: {
            correct: false,
            selectedAnswer: null,
            correctAnswer: "ثمانية",
            decision: "steal",
            readMatchedOutcome: false,
            itemIndex: 1,
          },
        })}
      />,
    );
    expect(screen.getByTestId("ryo-reveal-answer")).toHaveAttribute(
      "data-verdict",
      "nobody",
    );
    expect(screen.getByTestId("ryo-reveal-answering")).toHaveTextContent(
      "ما جاوبوا",
    );
  });
});
