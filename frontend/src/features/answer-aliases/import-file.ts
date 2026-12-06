import { draftProblems, normalizeAnswer } from "./model";

export const IMPORT_LIMIT = 2_000;
export const IMPORT_FORM_LIMIT = 120;
export const IMPORT_FILE_BYTES = 5 * 1024 * 1024;

export interface CharacterImportEntry {
  forms: string[];
  scopeId?: string;
}

interface FileRow {
  cells: string[];
  location: string;
}

const headers = {
  name: ["name", "الاسم"],
  aliases: ["aliases", "الأسماء البديلة", "طرق الكتابة"],
  scope: ["scope", "النطاق"],
};

function tableRows(rows: FileRow[], allowOneColumn: boolean) {
  const [first, ...rest] = rows;
  if (!first) return [];
  const columns = first.cells.map(normalizeAnswer);
  const find = (names: string[]) => columns.findIndex((col) => names.some((name) => normalizeAnswer(name) === col));
  const name = find(headers.name);
  const aliases = find(headers.aliases);
  const scope = find(headers.scope);
  if (name < 0) {
    if (allowOneColumn && rows.every(({ cells }) => cells.slice(1).every((cell) => !cell))) {
      return rows.map(({ cells, location }) => ({ name: cells[0], aliases: "", scope: "", location }));
    }
    throw new Error(`أضف عمود «الاسم» في ${first.location}.`);
  }
  return rest.map(({ cells, location }) => ({
    name: cells[name] ?? "",
    aliases: cells[aliases] ?? "",
    scope: cells[scope] ?? "",
    location,
  }));
}

function markdownRows(content: string) {
  const lines = content.split(/\r?\n/).map((line, index) => ({
    line: line.trim(), location: `السطر ${index + 1}`,
  })).filter(({ line }) => line && !/^#{1,6}\s/.test(line));
  if (!lines.some(({ line }) => line.includes("|"))) {
    return lines.map(({ line, location }) => ({
      name: line.replace(/^(?:[-*+]\s+|\d+[.)]\s+)/, ""),
      aliases: "", scope: "", location,
    }));
  }
  const rows: ReturnType<typeof tableRows> = [];
  let table: FileRow[] = [];
  for (const { line, location } of lines) {
    if (!line.includes("|")) continue;
    const cells = line.replace(/^\||\|$/g, "").split("|").map((cell) => cell.trim());
    if (cells.every((cell) => /^:?-{3,}:?$/.test(cell))) continue;
    if (headers.name.some((name) => cells.some((cell) => normalizeAnswer(name) === normalizeAnswer(cell)))) {
      rows.push(...tableRows(table, false));
      table = [];
    }
    table.push({ cells, location });
  }
  return rows.concat(tableRows(table, false));
}

function xml(bytes: Uint8Array) {
  const raw = new TextDecoder().decode(bytes);
  const doc = new DOMParser().parseFromString(raw, "application/xml");
  if (doc.querySelector("parsererror")) throw new Error("ملف Excel فيه بيانات تعذّر قراءتها.");
  return doc;
}

function textRuns(element: Element) {
  return Array.from(element.querySelectorAll("t")).map((node) => node.textContent ?? "").join("");
}

async function excelRows(file: File) {
  const { unzipSync } = await import("fflate");
  let expandedBytes = 0;
  const parts = unzipSync(new Uint8Array(await file.arrayBuffer()), {
    filter: ({ name, originalSize }) => {
      if (name !== "xl/sharedStrings.xml" && !/^xl\/worksheets\/sheet\d+\.xml$/.test(name)) return false;
      expandedBytes += originalSize;
      if (expandedBytes > 16 * 1024 * 1024) throw new Error("بيانات ملف Excel أكبر من الحد المسموح.");
      return true;
    },
  });
  const strings = parts["xl/sharedStrings.xml"]
    ? Array.from(xml(parts["xl/sharedStrings.xml"]).querySelectorAll("si")).map(textRuns)
    : [];
  return Object.entries(parts).filter(([name]) => name !== "xl/sharedStrings.xml").flatMap(([name, bytes]) => {
    const sheet = name.match(/sheet(\d+)/)?.[1];
    const rows = Array.from(xml(bytes).querySelectorAll("sheetData > row")).flatMap((row, index) => {
      const cells: string[] = [];
      for (const cell of Array.from(row.querySelectorAll("c"))) {
        const column = cell.getAttribute("r")?.match(/^([A-Z]{1,3})\d+$/)?.[1];
        const position = column
          ? Array.from(column).reduce((n, letter) => n * 26 + letter.charCodeAt(0) - 64, 0) - 1
          : cells.length;
        const value = cell.querySelector("v")?.textContent ?? "";
        const type = cell.getAttribute("t");
        cells[position] = (type === "s" ? strings[Number(value)] ?? ""
          : type === "inlineStr" ? textRuns(cell) : value).trim();
      }
      return cells.some(Boolean)
        ? [{ cells: Array.from(cells, (cell) => cell ?? ""), location: `ورقة ${sheet}، صف ${row.getAttribute("r") ?? index + 1}` }]
        : [];
    });
    return tableRows(rows, true);
  });
}

export async function readCharacterImport(file: File) {
  if (file.size > IMPORT_FILE_BYTES) throw new Error("حجم الملف يتجاوز 5 ميغابايت.");
  const extension = file.name.split(".").pop()?.toLowerCase();
  const rows = extension === "md" ? markdownRows(await file.text()) : extension === "xlsx" ? await excelRows(file) : null;
  if (!rows) throw new Error("اختر ملف Markdown (.md) أو Excel (.xlsx).");
  if (!rows.length || rows.length > IMPORT_LIMIT) throw new Error("الملف لازم يحتوي على 1 إلى 2000 شخصية.");
  return rows.map(({ name, aliases, scope, location }) => {
    const forms = [name, ...aliases.split(/[؛;\r\n]+/).map((form) => form.trim()).filter(Boolean)];
    const [problem] = draftProblems({ forms: forms.join("\n"), kind: "character", note: "" });
    if (!name || forms.some((form) => form.length > IMPORT_FORM_LIMIT || /[\r\n]/.test(form)) || problem) {
      throw new Error(`${location} — ${problem ?? "تأكد من الاسم ومن طول كل طريقة كتابة (120 حرف كحد أقصى)."}`);
    }
    return { forms, scope, location };
  });
}
