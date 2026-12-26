import { readFileSync } from "node:fs";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  MechanicTutorialRenderer,
  SAMPLE_COMBO_TUTORIAL_SCENARIO,
  SAMPLE_MARHALA_TUTORIAL_SCENARIO,
} from "@/features/challenge-explainer";
import { ExplainerClosed } from "@/features/challenge-explainer/components/explainer-closed";
import look from "@/components/look/look.module.css";
import { worldColour } from "@/lib/world-colour";

/** The explainer in the new look: its own page, around the real screens. */
const explainerPage = () =>
  screen
    .getByRole("region", { name: "شرح التحدي" })
    .closest("[data-look-stage]")!;
const glowOf = (node: Element) =>
  (node as HTMLElement).style.getPropertyValue("--look-glow");

describe("the explainer's page", () => {
  it("is the charcoal page, lit in the World's colour", () => {
    render(
      <MechanicTutorialRenderer
        scenario={SAMPLE_COMBO_TUTORIAL_SCENARIO}
        world={{ id: "w", name: "كرة القدم" }}
      />,
    );
    expect(glowOf(explainerPage())).toBe(worldColour("كرة القدم"));
  });

  it("takes the games' purple where there is no World", () => {
    render(
      <MechanicTutorialRenderer scenario={SAMPLE_COMBO_TUTORIAL_SCENARIO} />,
    );
    expect(glowOf(explainerPage())).toBe(worldColour(""));
  });

  it("keeps ink text on the phones it draws, as a real phone has", () => {
    render(
      <MechanicTutorialRenderer scenario={SAMPLE_COMBO_TUTORIAL_SCENARIO} />,
    );
    for (const phone of screen.getAllByTestId("scene-phone-frame")) {
      expect(phone).toHaveClass(look.light!);
    }
    expect(screen.getByTestId("scene-screen-frame")).not.toHaveClass(
      look.light!,
    );
  });

  it("draws the real screens in their own colours", () => {
    const css = readFileSync(
      "src/features/challenge-explainer/scene.module.css",
      "utf8",
    );
    // No repainting of the teams, or of a right and a wrong answer.
    expect(css).not.toMatch(/--team-\d/);
    expect(css).not.toMatch(/:global\(\.bg-/);
  });

  it("ends «المرحلة» on its result, not on an empty screen", () => {
    render(
      <MechanicTutorialRenderer scenario={SAMPLE_MARHALA_TUTORIAL_SCENARIO} />,
    );
    fireEvent.click(screen.getByRole("button", { name: /تحديد الفائز/ }));
    expect(screen.getByTestId("unified-challenge-result")).toBeInTheDocument();
  });
});

describe("the card when the explainer is not playing", () => {
  it("is the same page, with the challenge's name underlined", () => {
    render(
      <ExplainerClosed challengeName="مين أقرب" onReplay={() => undefined} />,
    );
    const card = screen.getByTestId("explainer-closed");
    expect(card).toHaveAttribute("data-look-stage");
    const title = screen.getByRole("heading", { name: "مين أقرب" });
    expect(title.querySelector("mark svg")).not.toBeNull();
    expect(screen.getByTestId("explainer-replay")).toHaveTextContent(
      "ذكّرني بالقواعد",
    );
  });
});
