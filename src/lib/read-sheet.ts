/** Reads the first sheet of an .xlsx file, or a .csv file, into rows of text. Nothing leaves the browser. */
export async function readSheet(file: File): Promise<string[][]> {
  if (file.size > 10 * 1024 * 1024) throw new Error("ไฟล์ใหญ่เกิน 10 MB");
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  if (bytes[0] === 0x50 && bytes[1] === 0x4b) {
    try {
      return await readXlsx(buffer);
    } catch {
      throw new Error("อ่านไฟล์ Excel ไม่ได้ ลองบันทึกใหม่เป็น .xlsx");
    }
  }
  if (bytes[0] === 0xd0 && bytes[1] === 0xcf) throw new Error("ไฟล์ .xls แบบเก่ายังไม่รองรับ เปิดใน Excel แล้วบันทึกเป็น .xlsx");
  return parseCsv(decode(buffer));
}

/** Excel in Thai Windows saves CSV in its own encoding rather than UTF-8 */
function decode(buffer: ArrayBuffer) {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(buffer);
  } catch {
    return new TextDecoder("windows-874").decode(buffer);
  }
}

export function parseCsv(input: string) {
  const text = input.replace(/^\uFEFF/, "");
  const firstLine = text.slice(0, text.search(/\r|\n|$/));
  const separator = [",", ";", "\t"].reduce((a, b) => (firstLine.split(b).length > firstLine.split(a).length ? b : a));
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const endRow = () => {
    row.push(cell);
    rows.push(row);
    row = [];
    cell = "";
  };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (text[i + 1] === '"') cell += text[++i];
      else quoted = false;
    } else if (c === '"' && !cell) quoted = true;
    else if (c === separator) {
      row.push(cell);
      cell = "";
    } else if (c === "\n") endRow();
    else if (c !== "\r") cell += c;
  }
  if (cell || row.length) endRow();
  return rows;
}

/** An .xlsx file is a zip of XML files */
async function readXlsx(buffer: ArrayBuffer) {
  const files = listZip(buffer);
  const xml = async (path: string) => {
    const entry = files.get(path);
    if (!entry) return null;
    return new DOMParser().parseFromString(await unzip(buffer, entry), "text/xml");
  };
  const all = (node: Document | Element, name: string) => [...node.getElementsByTagNameNS("*", name)];

  const [workbook, links, strings] = await Promise.all([
    xml("xl/workbook.xml"),
    xml("xl/_rels/workbook.xml.rels"),
    xml("xl/sharedStrings.xml"),
  ]);
  if (!workbook || !links) throw new Error("not a workbook");
  const sheetId = [...all(workbook, "sheet")[0].attributes].find((a) => a.localName === "id" && a.prefix)?.value;
  const target = all(links, "Relationship").find((r) => r.getAttribute("Id") === sheetId)?.getAttribute("Target") ?? "";
  const sheet = await xml(target.startsWith("/") ? target.slice(1) : `xl/${target}`);
  if (!sheet) throw new Error("no sheet");

  // phonetic hints (rPh) are not part of the text
  const textOf = (node: Element) =>
    all(node, "t").filter((t) => (t.parentNode as Element).localName !== "rPh").map((t) => t.textContent).join("");
  const shared = strings ? all(strings, "si").map(textOf) : [];

  return all(sheet, "row").map((row) => {
    const cells: string[] = [];
    all(row, "c").forEach((c, i) => {
      const letters = c.getAttribute("r")?.replace(/\d+/g, "");
      const column = letters ? [...letters].reduce((n, l) => n * 26 + l.charCodeAt(0) - 64, 0) - 1 : i;
      const type = c.getAttribute("t");
      const value = all(c, "v")[0]?.textContent ?? "";
      if (type === "s") cells[column] = shared[Number(value)] ?? "";
      else if (type === "inlineStr") cells[column] = textOf(c);
      // long numbers such as ID numbers may be stored as 1.234E12
      else cells[column] = /^-?[\d.]+E\+?\d+$/i.test(value) ? String(Number(value)) : value;
    });
    return Array.from(cells, (v) => v ?? "");
  });
}

type Entry = { method: number; size: number; offset: number };

function listZip(buffer: ArrayBuffer) {
  const view = new DataView(buffer);
  let end = buffer.byteLength - 22;
  while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw new Error("not a zip");
  const files = new Map<string, Entry>();
  let at = view.getUint32(end + 16, true);
  for (let n = view.getUint16(end + 10, true); n > 0; n--) {
    const nameLength = view.getUint16(at + 28, true);
    files.set(new TextDecoder().decode(new Uint8Array(buffer, at + 46, nameLength)), {
      method: view.getUint16(at + 10, true),
      size: view.getUint32(at + 20, true),
      offset: view.getUint32(at + 42, true),
    });
    at += 46 + nameLength + view.getUint16(at + 30, true) + view.getUint16(at + 32, true);
  }
  return files;
}

async function unzip(buffer: ArrayBuffer, { method, size, offset }: Entry) {
  const view = new DataView(buffer);
  const start = offset + 30 + view.getUint16(offset + 26, true) + view.getUint16(offset + 28, true);
  const data = new Blob([new Uint8Array(buffer, start, size)]);
  if (method === 0) return data.text();
  return new Response(data.stream().pipeThrough(new DecompressionStream("deflate-raw"))).text();
}
