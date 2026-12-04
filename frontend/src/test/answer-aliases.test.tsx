import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  aliasSaveError,
  aliasToDraft,
  draftProblems,
  filterAliases,
  normalizeAnswer,
  toAliasInput,
  type AnswerAlias,
} from "@/features/answer-aliases/model";

const ronaldo: AnswerAlias = {
  _id: "a1",
  worldId: "w1",
  canonicalKey: "كريستيانو رونالدو",
  forms: ["رونالدو", "كريستيانو رونالدو", "CR7"],
  note: "لقبه",
};

const api = vi.hoisted(() => ({
  save: vi.fn(),
  remove: vi.fn(),
  aliases: { isPending: false, isError: false, refetch: vi.fn(), data: [] as AnswerAlias[] },
}));

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@/features/world-management/hooks/use-world-content", () => ({
  useWorlds: () => ({
    isError: false,
    data: [
      { id: "w1", name: "كرة القدم", status: "active" },
      { id: "w2", name: "قديم", status: "archived" },
    ],
  }),
}));
vi.mock("@/features/answer-aliases/api", () => ({
  useAnswerAliases: () => api.aliases,
  useSaveAnswerAlias: () => ({ mutate: api.save, isPending: false }),
  useDeleteAnswerAlias: () => ({ mutate: api.remove, isPending: false }),
}));

import { AnswerAliasesScreen } from "@/features/answer-aliases/answer-aliases-screen";

describe("answer alias model", () => {
  it("normalises like the server", () => {
    expect(normalizeAnswer("  الأهلي ")).toBe("اهلي");
    expect(normalizeAnswer("مدينة ٧")).toBe("مدينه 7");
  });

  it("needs two distinct spellings at least", () => {
    expect(draftProblems({ forms: "رونالدو", note: "" })).toHaveLength(1);
    expect(draftProblems({ forms: "الأهلي\nاهلي", note: "" })[0]).toContain("نفس الشي");
    expect(draftProblems({ forms: "رونالدو\nCR7", note: "" })).toEqual([]);
  });

  it("sends the first line as the main answer, and only spellings and note", () => {
    expect(toAliasInput({ forms: " رونالدو \n\nCR7\n", note: " " })).toEqual({
      canonicalKey: "رونالدو",
      forms: ["رونالدو", "CR7"],
    });
  });

  it("puts the saved main spelling first when editing", () => {
    expect(aliasToDraft(ronaldo).forms.split("\n")[0]).toBe("كريستيانو رونالدو");
  });

  it("searches across spellings", () => {
    expect(filterAliases([ronaldo], "cr7")).toHaveLength(1);
    expect(filterAliases([ronaldo], "ميسي")).toHaveLength(0);
  });

  it("explains a duplicate in Arabic", () => {
    expect(aliasSaveError(409, undefined)).toContain("مجموعة ثانية");
  });
});

describe("AnswerAliasesScreen", () => {
  beforeEach(() => {
    api.save.mockReset();
    api.aliases.data = [ronaldo];
  });

  it("lists the World's aliases with the main spelling marked, archived Worlds left out", () => {
    render(<AnswerAliasesScreen />);
    expect(screen.getByText("كريستيانو رونالدو")).toBeTruthy();
    expect(screen.getByText("CR7")).toBeTruthy();
    expect(screen.queryByRole("option", { name: "قديم" })).toBeNull();
  });

  it("creates an alias from lines", () => {
    render(<AnswerAliasesScreen />);
    fireEvent.click(screen.getByText("+ إجابة جديدة"));
    fireEvent.change(screen.getByTestId("alias-forms"), { target: { value: "ميسي\nليونيل ميسي" } });
    fireEvent.click(screen.getByText("احفظ"));
    expect(api.save).toHaveBeenCalledWith(
      { aliasId: undefined, input: { canonicalKey: "ميسي", forms: ["ميسي", "ليونيل ميسي"] } },
      expect.anything(),
    );
  });

  it("does not save a single spelling", () => {
    render(<AnswerAliasesScreen />);
    fireEvent.click(screen.getByText("+ إجابة جديدة"));
    fireEvent.change(screen.getByTestId("alias-forms"), { target: { value: "ميسي" } });
    fireEvent.click(screen.getByText("احفظ"));
    expect(api.save).not.toHaveBeenCalled();
    expect(screen.getByRole("alert").textContent).toContain("طريقة ثانية");
  });

  it("edits an existing alias by id", () => {
    render(<AnswerAliasesScreen />);
    fireEvent.click(screen.getByText("تعديل"));
    fireEvent.click(screen.getByText("احفظ"));
    expect(api.save.mock.calls[0][0].aliasId).toBe("a1");
  });
});
