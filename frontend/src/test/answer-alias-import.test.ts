import { zipSync, strToU8 } from "fflate";
import { describe, expect, it } from "vitest";

import { readCharacterImport } from "@/features/answer-aliases/import-file";

describe("character import files", () => {
  it("reads names, alternate spellings and scopes from a Markdown table", async () => {
    const file = {
      name: "characters.md",
      size: 150,
      text: async () => "# الشخصيات\n| الاسم | الأسماء البديلة | النطاق |\n| --- | --- | --- |\n| إيتاتشي | Itachi؛ إيتاتشي أوتشيها | naruto |",
    } as File;

    await expect(readCharacterImport(file)).resolves.toEqual([{
      forms: ["إيتاتشي", "Itachi", "إيتاتشي أوتشيها"],
      scope: "naruto",
      location: "السطر 4",
    }]);
  });

  it("reads shared and inline Excel strings across worksheets", async () => {
    const bytes = zipSync({
      "xl/sharedStrings.xml": strToU8("<sst><si><t>الاسم</t></si><si><t>لوفي</t></si></sst>"),
      "xl/worksheets/sheet1.xml": strToU8('<worksheet><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c></row><row r="2"><c r="A2" t="s"><v>1</v></c></row></sheetData></worksheet>'),
      "xl/worksheets/sheet2.xml": strToU8('<worksheet><sheetData><row r="1"><c r="A1" t="inlineStr"><is><t>زورو</t></is></c></row></sheetData></worksheet>'),
    });
    const file = { name: "characters.xlsx", size: bytes.length, arrayBuffer: async () => bytes.buffer } as File;
    await expect(readCharacterImport(file)).resolves.toMatchObject([
      { forms: ["لوفي"] }, { forms: ["زورو"] },
    ]);
  });

  it("reports duplicate normalized forms with their row", async () => {
    const file = {
      name: "characters.md",
      size: 100,
      text: async () => "| name | aliases |\n| --- | --- |\n| إيتاتشي | ايتاتشي |",
    } as File;
    await expect(readCharacterImport(file)).rejects.toThrow("السطر 3");
  });
});
