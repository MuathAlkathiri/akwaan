import { fireEvent, render, screen, within } from "@testing-library/react";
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
  importCharacters: vi.fn(),
  aliases: { isPending: false, isError: false, refetch: vi.fn(), data: [] as AnswerAlias[] },
  lastFilter: undefined as unknown,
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
  useScopes: () => ({
    data: [
      { id: "s1", name: "الدوري السعودي" },
      { id: "s2", name: "كأس العالم" },
    ],
  }),
}));
vi.mock("@/features/answer-aliases/api", () => ({
  useAnswerAliases: (_worldId: string, filter: unknown) => {
    api.lastFilter = filter;
    return api.aliases;
  },
  useSaveAnswerAlias: () => ({ mutate: api.save, isPending: false }),
  useImportAnswerAliases: () => ({ mutate: api.importCharacters, isPending: false }),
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

  it("previews an uploaded list and imports it only after confirming the scope", async () => {
    render(<AnswerAliasesScreen />);
    fireEvent.click(screen.getByRole("button", { name: "استيراد شخصيات" }));
    const file = new File(["- ناروتو"], "characters.md");
    Object.defineProperty(file, "text", { value: async () => "- ناروتو" });
    fireEvent.change(screen.getByLabelText("اختر الملف"), { target: { files: [file] } });
    expect(await screen.findByText("ناروتو")).toBeInTheDocument();
    const confirm = screen.getByRole("button", { name: "تأكيد الاستيراد" });
    expect(confirm).toBeDisabled();
    fireEvent.change(screen.getByLabelText("النطاق للأسماء اللي بدون نطاق في الملف"), {
      target: { value: "s1" },
    });
    fireEvent.click(confirm);
    expect(api.importCharacters).toHaveBeenCalledWith(
      [{ forms: ["ناروتو"], scopeId: "s1" }],
      expect.anything(),
    );
  });

  it("lets an unknown Scope in the file be chosen once for all its rows", async () => {
    render(<AnswerAliasesScreen />);
    fireEvent.click(screen.getByRole("button", { name: "استيراد شخصيات" }));
    const text = "| الاسم | النطاق |\n| --- | --- |\n| إيرين | attack-on-titan |\n| ميكاسا | attack-on-titan |";
    const file = new File([text], "characters.md");
    Object.defineProperty(file, "text", { value: async () => text });
    fireEvent.change(screen.getByLabelText("اختر الملف"), { target: { files: [file] } });
    const pick = await screen.findByLabelText("النطاق للأسماء المكتوب لها «attack-on-titan»");
    const confirm = screen.getByRole("button", { name: "تأكيد الاستيراد" });
    expect(confirm).toBeDisabled();
    fireEvent.change(pick, { target: { value: "s1" } });
    fireEvent.click(confirm);
    expect(api.importCharacters).toHaveBeenCalledWith(
      [{ forms: ["إيرين"], scopeId: "s1" }, { forms: ["ميكاسا"], scopeId: "s1" }],
      expect.anything(),
    );
  });

  it("creates an alias from lines", () => {
    render(<AnswerAliasesScreen />);
    fireEvent.click(screen.getByText("+ إجابة جديدة"));
    fireEvent.change(screen.getByTestId("alias-forms"), { target: { value: "ميسي\nليونيل ميسي" } });
    fireEvent.click(screen.getByText("احفظ"));
    expect(api.save).toHaveBeenCalledWith(
      {
        aliasId: undefined,
        input: { canonicalKey: "ميسي", forms: ["ميسي", "ليونيل ميسي"], kind: "", scopeIds: [] },
      },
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

  it("saves a one-spelling name with its kind and Scopes for answer suggestions", () => {
    render(<AnswerAliasesScreen />);
    fireEvent.click(screen.getByText("+ إجابة جديدة"));
    fireEvent.change(screen.getByTestId("alias-forms"), { target: { value: "سالم الدوسري" } });
    fireEvent.change(screen.getByTestId("alias-kind"), { target: { value: "player" } });
    fireEvent.click(within(screen.getByTestId("alias-scopes")).getByLabelText("الدوري السعودي"));
    fireEvent.click(screen.getByText("احفظ"));
    expect(api.save).toHaveBeenCalledWith(
      {
        aliasId: undefined,
        input: {
          canonicalKey: "سالم الدوسري",
          forms: ["سالم الدوسري"],
          kind: "player",
          scopeIds: ["s1"],
        },
      },
      expect.anything(),
    );
  });

  it("shows kind and Scopes in the list, World-wide when none", () => {
    api.aliases.data = [ronaldo, { ...ronaldo, _id: "a2", kind: "player", scopeIds: ["s2"] }];
    render(<AnswerAliasesScreen />);
    expect(screen.getByTestId("alias-classification-a1").textContent).toContain("كل العالم");
    expect(screen.getByTestId("alias-classification-a2").textContent).toContain("لاعب");
    expect(screen.getByTestId("alias-classification-a2").textContent).toContain("كأس العالم");
  });

  it("filters the list by Scope and kind", () => {
    render(<AnswerAliasesScreen />);
    fireEvent.change(screen.getByTestId("aliases-scope-filter"), { target: { value: "s1" } });
    fireEvent.change(screen.getByTestId("aliases-kind-filter"), { target: { value: "player" } });
    expect(api.lastFilter).toEqual({ scopeId: "s1", kind: "player" });
  });
});

describe("answer alias model — kinds", () => {
  it("allows one spelling only for a classified name", () => {
    expect(draftProblems({ forms: "رونالدو", note: "", kind: "player" })).toEqual([]);
    expect(draftProblems({ forms: "", note: "", kind: "player" })[0]).toContain("اكتب الاسم");
  });

  it("keeps an old row's draft unclassified and round-trips kind and Scopes", () => {
    expect(aliasToDraft(ronaldo)).toMatchObject({ kind: "", scopeIds: [] });
    expect(
      toAliasInput(aliasToDraft({ ...ronaldo, kind: "team", scopeIds: ["s1"] })),
    ).toMatchObject({ kind: "team", scopeIds: ["s1"] });
  });
});
