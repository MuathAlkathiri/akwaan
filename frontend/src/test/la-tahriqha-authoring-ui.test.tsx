import { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LaTahriqhaFields } from "@/features/world-management/components/content-items/la-tahriqha-fields";
import {
  emptyContentItemForm,
  type LaTahriqhaFormState,
} from "@/features/world-management/services/content-item-form.service";

/**
 * The dish editor as an author actually uses it.
 *
 * The one thing this screen exists to make hard to get wrong is the split — five
 * that belong in the dish, three that plausibly could — so the running count is
 * checked here rather than left to the save button to discover.
 */

const PANTRY = [
  { key: "رز", label: "رز" },
  { key: "دجاج", label: "دجاج" },
  { key: "طماطم", label: "طماطم" },
];
let latest: LaTahriqhaFormState | undefined;

function Harness() {
  const [value, setValue] = useState<LaTahriqhaFormState>({
    ...emptyContentItemForm("scope-food").laTahriqha,
    enabled: true,
  });
  latest = value;
  return <LaTahriqhaFields value={value} onChange={setValue} pantry={PANTRY} />;
}

describe("the لا تحرقها dish editor", () => {
  it("offers eight cards with the split already satisfied", () => {
    render(<Harness />);
    for (let index = 0; index < 8; index += 1) {
      expect(
        screen.getByTestId(`la-tahriqha-ingredient-${index}`),
      ).toBeInTheDocument();
    }
    expect(screen.getByTestId("la-tahriqha-balance")).toHaveTextContent(
      "5 صحيحة · 3 محتملة",
    );
  });

  it("keeps the running split honest as the author changes a card", () => {
    render(<Harness />);
    fireEvent.click(screen.getByTestId("la-tahriqha-correct-0"));
    expect(screen.getByTestId("la-tahriqha-balance")).toHaveTextContent(
      "4 صحيحة · 4 محتملة",
    );
    fireEvent.click(screen.getByTestId("la-tahriqha-correct-0"));
    expect(screen.getByTestId("la-tahriqha-balance")).toHaveTextContent(
      "5 صحيحة · 3 محتملة",
    );
  });

  it("records what the author types for a card and for the dish", () => {
    render(<Harness />);
    fireEvent.change(screen.getByTestId("la-tahriqha-dish-name"), {
      target: { value: "كبسة دجاج" },
    });
    fireEvent.change(screen.getByTestId("la-tahriqha-ingredient-0"), {
      target: { value: "أرز" },
    });
    expect(screen.getByTestId("la-tahriqha-dish-name")).toHaveValue(
      "كبسة دجاج",
    );
    expect(screen.getByTestId("la-tahriqha-ingredient-0")).toHaveValue("أرز");
  });

  it("leaves the dish window empty so an untouched field means the baseline", () => {
    render(<Harness />);
    expect(screen.getByTestId("la-tahriqha-timer")).toHaveValue("");
  });

  it("the intro text follows the mode: eight cards, or typed from the library", () => {
    render(<Harness />);
    expect(screen.getByTestId("la-tahriqha-intro")).toHaveTextContent("ثمانية مكوّنات");
    fireEvent.click(screen.getByTestId("la-tahriqha-mode-typed"));
    expect(screen.getByTestId("la-tahriqha-intro")).not.toHaveTextContent("ثمانية");
    expect(screen.getByTestId("la-tahriqha-intro")).toHaveTextContent("اسم الطبق فقط");
    fireEvent.click(screen.getByTestId("la-tahriqha-mode-cards"));
    expect(screen.getByTestId("la-tahriqha-intro")).toHaveTextContent("ثمانية مكوّنات");
  });

  it("switches to typed: hides the cards, shows five pickers, and back", () => {
    render(<Harness />);
    fireEvent.click(screen.getByTestId("la-tahriqha-mode-typed"));
    expect(screen.queryByTestId("la-tahriqha-ingredient-0")).toBeNull();
    for (let index = 0; index < 5; index += 1) {
      expect(screen.getByTestId(`la-tahriqha-key-${index}`)).toBeInTheDocument();
    }
    expect(latest?.inputMode).toBe("typed");
    fireEvent.click(screen.getByTestId("la-tahriqha-mode-cards"));
    expect(screen.getByTestId("la-tahriqha-ingredient-0")).toBeInTheDocument();
    expect(screen.queryByTestId("la-tahriqha-key-0")).toBeNull();
  });

  it("typed starts at five pickers; adds rows and removes them down to five", () => {
    render(<Harness />);
    fireEvent.click(screen.getByTestId("la-tahriqha-mode-typed"));
    expect(screen.queryByTestId("la-tahriqha-key-5")).toBeNull();
    // Five is the minimum: no row can be removed yet.
    expect(screen.queryByTestId("la-tahriqha-key-remove-0")).toBeNull();
    fireEvent.click(screen.getByTestId("la-tahriqha-key-add"));
    fireEvent.click(screen.getByTestId("la-tahriqha-key-add"));
    expect(screen.getByTestId("la-tahriqha-key-6")).toBeInTheDocument();
    expect(latest?.ingredientKeys).toHaveLength(7);
    fireEvent.change(screen.getByTestId("la-tahriqha-key-6"), {
      target: { value: "طماطم" },
    });
    fireEvent.change(screen.getByTestId("la-tahriqha-key-0"), {
      target: { value: "رز" },
    });
    expect(latest?.ingredientKeys?.[6]).toBe("طماطم");
    // Removing row 0 drops exactly that row.
    fireEvent.click(screen.getByTestId("la-tahriqha-key-remove-0"));
    expect(latest?.ingredientKeys).toHaveLength(6);
    expect(latest?.ingredientKeys?.[0]).toBe("");
    expect(latest?.ingredientKeys?.[5]).toBe("طماطم");
    fireEvent.click(screen.getByTestId("la-tahriqha-key-remove-5"));
    expect(latest?.ingredientKeys).toEqual(["", "", "", "", ""]);
    expect(screen.queryByTestId("la-tahriqha-key-remove-0")).toBeNull();
  });

  it("records a picked pantry key and the name keys", () => {
    render(<Harness />);
    fireEvent.click(screen.getByTestId("la-tahriqha-mode-typed"));
    fireEvent.change(screen.getByTestId("la-tahriqha-key-1"), {
      target: { value: "دجاج" },
    });
    fireEvent.change(screen.getByTestId("la-tahriqha-name-key-add"), {
      target: { value: "دجاج" },
    });
    expect(latest?.ingredientKeys?.[1]).toBe("دجاج");
    expect(latest?.nameKeys).toBe("دجاج");
  });

  it("keeps the non-essential keys apart from the name keys", () => {
    render(<Harness />);
    fireEvent.click(screen.getByTestId("la-tahriqha-mode-typed"));
    fireEvent.change(screen.getByTestId("la-tahriqha-extra-key-add"), {
      target: { value: "رز" },
    });
    expect(latest?.extraKeys).toBe("رز");
    expect(latest?.nameKeys ?? "").toBe("");
    fireEvent.click(screen.getByTestId("la-tahriqha-extra-key-remove-0"));
    expect(latest?.extraKeys).toBe("");
  });

  it("name keys are pantry pickers: none by default, add, change, remove", () => {
    render(<Harness />);
    fireEvent.click(screen.getByTestId("la-tahriqha-mode-typed"));
    // May be empty: no rows, only the add picker.
    expect(screen.queryByTestId("la-tahriqha-name-key-0")).toBeNull();
    const add = screen.getByTestId("la-tahriqha-name-key-add");
    expect(add.tagName).toBe("SELECT");
    fireEvent.change(add, { target: { value: "دجاج" } });
    fireEvent.change(screen.getByTestId("la-tahriqha-name-key-add"), {
      target: { value: "رز" },
    });
    // Serialised as the same «، » line the form always saved.
    expect(latest?.nameKeys).toBe("دجاج، رز");
    expect(screen.getByTestId("la-tahriqha-name-key-1")).toHaveValue("رز");
    fireEvent.change(screen.getByTestId("la-tahriqha-name-key-1"), {
      target: { value: "طماطم" },
    });
    expect(latest?.nameKeys).toBe("دجاج، طماطم");
    fireEvent.click(screen.getByTestId("la-tahriqha-name-key-remove-0"));
    expect(latest?.nameKeys).toBe("طماطم");
    fireEvent.click(screen.getByTestId("la-tahriqha-name-key-remove-0"));
    expect(latest?.nameKeys).toBe("");
    expect(screen.queryByTestId("la-tahriqha-name-key-0")).toBeNull();
  });

  it("a saved name key outside the pantry stays visible, flagged", () => {
    function Saved() {
      const [value, setValue] = useState<LaTahriqhaFormState>({
        ...emptyContentItemForm("scope-food").laTahriqha,
        enabled: true,
        inputMode: "typed",
        nameKeys: "دجاجة",
      });
      latest = value;
      return (
        <LaTahriqhaFields value={value} onChange={setValue} pantry={PANTRY} />
      );
    }
    render(<Saved />);
    expect(screen.getByTestId("la-tahriqha-name-key-0")).toHaveValue("دجاجة");
    expect(screen.getByTestId("la-tahriqha-name-key-0")).toHaveTextContent(
      "ليس في المكتبة",
    );
  });
});
