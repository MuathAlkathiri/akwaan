import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { BriefDrawing } from "./brief-drawings";

it("draws one point between the two sides of «اقرأ خصمك», not one each", () => {
  render(<BriefDrawing art="either-point" />);
  expect(screen.getAllByText("+1")).toHaveLength(1);
});
