import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  QuestionFrame,
  QuestionHeaderProvider,
  QuestionPicture,
  QuestionPrompt,
  QuestionSheet,
  QuestionStage,
  QuestionTray,
  SeamRing,
  promptSize,
} from "@/features/live-game-session/match/components/stage/question-frame";

/** The one frame every question on a phone is drawn in. */
describe("the phone's question frame", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("sizes the question by its length", () => {
    expect(promptSize("وش اسم هذا الملعب؟")).toBe("short");
    expect(promptSize("س".repeat(43))).toBe("medium");
    expect(promptSize("س".repeat(81))).toBe("long");
  });

  it("puts the timer on the seam, between the stage and the sheet", () => {
    render(
      <QuestionFrame testId="frame">
        <QuestionStage>
          <QuestionPrompt testId="q">وش اسم هذا الملعب؟</QuestionPrompt>
        </QuestionStage>
        <QuestionSheet
          timer={<SeamRing seconds={24} fraction={0.5} />}
          tray={<QuestionTray>زر</QuestionTray>}
        >
          الجواب
        </QuestionSheet>
      </QuestionFrame>,
    );
    const sheet = screen.getByTestId("question-sheet");
    expect(sheet).toHaveAttribute("data-tone", "mine");
    expect(sheet).toContainElement(screen.getByRole("timer"));
    expect(sheet).toContainElement(screen.getByTestId("question-tray"));
    expect(screen.getByTestId("question-stage")).toContainElement(
      screen.getByTestId("q"),
    );
  });

  it("takes the other side's colour only while waiting for them", () => {
    render(
      <QuestionSheet tone="theirs" slot="2">
        القنبلة عند فهد
      </QuestionSheet>,
    );
    expect(screen.getByTestId("question-sheet")).toHaveAttribute(
      "data-tone",
      "theirs",
    );
    expect(screen.getByTestId("question-sheet")).toHaveClass("bg-team-2-base");
  });

  it("draws the names and the score, and takes the shell's own header away", () => {
    const claim = vi.fn(() => () => undefined);
    render(
      <QuestionHeaderProvider
        value={{
          own: { name: "نورة", slot: "1" },
          other: { name: "فهد", slot: "2" },
          score: { own: 2, other: 1 },
          claim,
        }}
      >
        <QuestionFrame>
          <QuestionStage>سؤال</QuestionStage>
        </QuestionFrame>
      </QuestionHeaderProvider>,
    );
    expect(claim).toHaveBeenCalledTimes(1);
    const header = screen.getByTestId("question-header");
    expect(header).toHaveTextContent("نورة");
    expect(header).toHaveTextContent("فهد");
    expect(screen.getByTestId("phone-frame-score")).toHaveTextContent("2 : 1");
  });

  it.each([
    ["photo.jpg", 1600, 900, "fill"],
    ["portrait.jpg", 600, 900, "whole"],
    ["square.jpg", 900, 900, "whole"],
    ["logo.png", 1600, 900, "whole"],
  ])("shows %s %s×%s as %s", (file, width, height, fit) => {
    render(<QuestionPicture url={`/m/${file}`} alt="صورة" testId="pic" />);
    const image = screen.getByTestId("pic");
    Object.defineProperty(image, "naturalWidth", { value: width });
    Object.defineProperty(image, "naturalHeight", { value: height });
    fireEvent.load(image);
    expect(screen.getByTestId("question-picture")).toHaveAttribute(
      "data-fit",
      fit,
    );
  });

  it("shrinks to what the open keyboard leaves", () => {
    const view = Object.assign(new EventTarget(), {
      height: 380,
      offsetTop: 40,
      scale: 1,
    });
    vi.stubGlobal("visualViewport", view);
    render(
      <QuestionFrame testId="frame">
        <QuestionStage>
          <input aria-label="الجواب" />
        </QuestionStage>
      </QuestionFrame>,
    );
    const frame = screen.getByTestId("frame");
    expect(frame).not.toHaveAttribute("data-keyboard");
    fireEvent.focusIn(screen.getByLabelText("الجواب"));
    expect(frame).toHaveAttribute("data-keyboard", "open");
    expect(frame).toHaveStyle({ height: "380px", top: "40px" });
  });
});
