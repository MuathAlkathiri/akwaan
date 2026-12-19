import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ClosestPhonePointer } from "@/features/live-game-session/components/closest-phone-screen";
import {
  MarhalaPhoneLevel,
  MarhalaPhoneMoved,
  MarhalaPhoneThrow,
} from "@/features/live-game-session/components/marhala-phone-screen";
import {
  RyoPhoneChoose,
  RyoPhoneRead,
} from "@/features/live-game-session/components/ryo-phone-screen";
import type { RyoItem } from "@/features/live-game-session/components/ryo-view-model";

/**
 * The Match speaks to a team; the solo trial speaks to one person through the
 * same screens. Each screen takes other words, and says today's without them.
 */

const text = (value: string | RegExp) => screen.queryByText(value);
const body = () => document.body.textContent ?? "";
const timer = { seconds: 8, fraction: 0.5 };

describe("المرحلة on one person's phone", () => {
  const level = {
    position: 4,
    remaining: 6,
    disabled: false,
    onChoose: vi.fn(),
    levels: [
      {
        difficulty: "easy",
        label: "سهل",
        dice: "النرد 1 أو 2",
        available: true,
        stations: [],
      },
    ],
  };

  it("asks a team which level, or one person", () => {
    const { unmount } = render(<MarhalaPhoneLevel {...level} />);
    expect(text("وش تختارون؟")).toBeInTheDocument();
    expect(text("أنتم على 4")).toBeInTheDocument();
    unmount();
    render(
      <MarhalaPhoneLevel
        {...level}
        copy={{
          standing: (n) => `أنت على ${n}`,
          question: "وش تختار؟",
          hint: "الأرقام هي المحطات اللي ممكن توصلها",
        }}
      />,
    );
    expect(text("وش تختار؟")).toBeInTheDocument();
    expect(text("أنت على 4")).toBeInTheDocument();
    expect(text("الأرقام هي المحطات اللي ممكن توصلها")).toBeInTheDocument();
    expect(body()).not.toMatch(/تختارون|أنتم|توصلونها/);
  });

  const roll = {
    range: { min: 1, max: 2 },
    onThrow: vi.fn(),
    sending: false,
    disabled: false,
    reducedMotion: true,
  };
  const soloThrow = {
    stamp: "صح عليك!",
    rolled: (n: number) => `طلع لك ${n}`,
    range: (min: number, max: number) => `يطلع لك من ${min} إلى ${max}`,
    throw: "ارم النرد",
  };

  it("hands the die to a team, or one person", () => {
    const { unmount } = render(<MarhalaPhoneThrow {...roll} />);
    expect(text("ارموا النرد")).toBeInTheDocument();
    expect(text("صح عليكم!")).toBeInTheDocument();
    expect(text("يطلع لكم من 1 إلى 2")).toBeInTheDocument();
    unmount();
    const solo = render(<MarhalaPhoneThrow {...roll} copy={soloThrow} />);
    expect(text("ارم النرد")).toBeInTheDocument();
    expect(text("صح عليك!")).toBeInTheDocument();
    expect(text("يطلع لك من 1 إلى 2")).toBeInTheDocument();
    solo.rerender(<MarhalaPhoneThrow {...roll} rolled={2} copy={soloThrow} />);
    expect(text("طلع لك 2")).toBeInTheDocument();
    expect(body()).not.toMatch(/ارموا|لكم|عليكم/);
  });

  it("stamps where a move ended, in other words when asked", () => {
    const moved = { to: 10, title: "وصلت", line: "" };
    const { unmount } = render(<MarhalaPhoneMoved kind="finish" {...moved} />);
    expect(text("وصلتوا!")).toBeInTheDocument();
    unmount();
    const stamps = { finish: "وصلت!", plain: "صح عليك!" };
    const solo = render(
      <MarhalaPhoneMoved kind="finish" {...moved} stamps={stamps} />,
    );
    expect(text("وصلت!")).toBeInTheDocument();
    expect(text("وصلتوا!")).toBeNull();
    solo.rerender(<MarhalaPhoneMoved kind="up" {...moved} stamps={stamps} />);
    expect(text("قفزة!")).toBeInTheDocument();
  });
});

describe("اقرأ خصمك on one person's phone", () => {
  const item = {
    prompt: { ar: "وش اسمه؟" },
    options: [{ id: "a", label: { ar: "أتريوس" } }],
  } as unknown as RyoItem;
  const read = {
    item,
    seconds: 15,
    fraction: 0.75,
    answeringName: "معذه",
    answeringSlot: "2" as const,
    canAct: true,
    sending: false,
    onDecide: vi.fn(),
  };

  it("offers a team's two reads, or one person's", () => {
    const { unmount } = render(<RyoPhoneRead {...read} />);
    expect(text("متأكد منهم")).toBeInTheDocument();
    expect(text("بيعرفها؟")).toBeInTheDocument();
    expect(body()).toContain("لكم");
    unmount();
    render(
      <RyoPhoneRead
        {...read}
        copy={{
          title: "تصدّقه؟",
          decisions: {
            steal: { label: "متأكد منه", line: "عرفها لك نقطة" },
            trust: { label: "شاك فيه", line: "غلط لك نقطة" },
          },
        }}
        line="مختمها مرتين"
      />,
    );
    expect(text("متأكد منه")).toBeInTheDocument();
    expect(text("شاك فيه")).toBeInTheDocument();
    expect(text("تصدّقه؟")).toBeInTheDocument();
    expect(text("مختمها مرتين")).toBeInTheDocument();
    expect(body()).not.toMatch(/منهم|فيهم|لكم/);
  });

  it("turns the ring red later on a shorter clock when asked", () => {
    const urgent = () => screen.getByTestId("ring-timer").dataset.urgent;
    const nine = { ...read, seconds: 9 };
    const { unmount } = render(<RyoPhoneRead {...nine} />);
    expect(urgent()).toBe("true");
    unmount();
    const solo = render(<RyoPhoneRead {...nine} urgentFrom={5} />);
    expect(urgent()).toBe("false");
    solo.unmount();
    render(
      <RyoPhoneChoose
        item={item}
        seconds={9}
        fraction={0.5}
        canAct
        sending={false}
        onPick={vi.fn()}
        number=""
        setNumber={vi.fn()}
        onSendNumber={vi.fn()}
        urgentFrom={5}
      />,
    );
    expect(urgent()).toBe("false");
  });
});

describe("تذكّر اللون on one person's phone", () => {
  const pointer = {
    form: "hue" as const,
    timer,
    prompt: "وش كان لون السيارة؟",
    chosen: true,
    display: "200",
    slider: {
      min: 0,
      max: 359,
      step: 1,
      value: "200",
      valueText: "200",
      onChange: vi.fn(),
      onNudge: vi.fn(),
    },
    lockDisabled: false,
    sending: false,
    onLock: vi.fn(),
  };

  it("locks a team's colour, or one person's", () => {
    const { unmount } = render(<ClosestPhonePointer {...pointer} />);
    expect(text("ثبّتوا اللون")).toBeInTheDocument();
    expect(screen.getByTestId("ring-timer").dataset.urgent).toBe("true");
    unmount();
    render(
      <ClosestPhonePointer {...pointer} lockLabel="ثبّتها" urgentFrom={5} />,
    );
    expect(text("ثبّتها")).toBeInTheDocument();
    expect(text("ثبّتوا اللون")).toBeNull();
    expect(screen.getByTestId("ring-timer").dataset.urgent).toBe("false");
  });
});
