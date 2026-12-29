import { maskCitizenId, SEX_LABEL, thaiDate } from "./format";
import type { Report } from "./stats";
import { TEMPLATE_HEADER } from "./import-people";
import { barcodeOf } from "./records";
import { isRegistered, REGISTRATION, STATION_STATUS, stationsOn, statusOf, type Station } from "./stations";
import { saveFile } from "./sticker-image";
import { testCode, type Test } from "./tests";
import type { VisitRecord } from "./types";

type Value = string | number | null;

async function save(fileName: string, header: string[], rows: Value[][], widths: number[]) {
  // loaded only when someone actually exports
  const { default: writeExcelFile } = await import("write-excel-file/browser");
  const head = header.map((value) => ({ value, fontWeight: "bold" as const, backgroundColor: "#dcecfd" }));
  await writeExcelFile([head, ...rows], { columns: widths.map((width) => ({ width })) }).toFile(`${fileName}.xlsx`);
}

type Lists = { tests: readonly Test[]; stations: readonly Station[] };
type Column = { title: string; width: number; value: (r: VisitRecord) => Value };

/** One column per station that at least one of these people passes */
function recordTable(records: VisitRecord[], { tests, stations }: Lists) {
  const columns = columnsFor(
    tests,
    stations.filter((s) => s.id !== REGISTRATION && records.some((r) => stationsOn([s], r.date).length)),
  );
  return { titles: columns.map((c) => c.title), widths: columns.map((c) => c.width), rows: records.map((r) => columns.map((c) => c.value(r))) };
}

const columnsFor = (tests: readonly Test[], stations: Station[]): Column[] => [
  { title: "เลขที่ลงทะเบียน", width: 22, value: (r) => r.id },
  { title: "รหัสบาร์โค้ด", width: 22, value: barcodeOf },
  { title: "HN / รหัสพนักงาน", width: 18, value: (r) => r.hn },
  { title: "วันที่ตรวจ", width: 14, value: (r) => thaiDate(r.date) },
  { title: "เวลา", width: 8, value: (r) => (isRegistered(r) ? r.time : "") },
  { title: "ชื่อ - นามสกุล", width: 26, value: (r) => r.name },
  { title: "เลขบัตรประชาชน", width: 22, value: (r) => maskCitizenId(r.citizenId) },
  { title: "อายุ", width: 8, value: (r) => r.age },
  { title: "เพศ", width: 10, value: (r) => (r.sex ? SEX_LABEL[r.sex] : "") },
  { title: "เบอร์โทรศัพท์", width: 16, value: (r) => r.phone },
  { title: "บริษัท", width: 32, value: (r) => r.company },
  { title: "แผนก / ตำแหน่ง", width: 24, value: (r) => r.department },
  { title: "การลงทะเบียน", width: 18, value: (r) => (isRegistered(r) ? "ลงทะเบียนแล้ว" : "ยังไม่ลงทะเบียน") },
  ...stations.map((s) => ({
    title: s.label,
    width: 16,
    value: (r: VisitRecord) => (stationsOn([s], r.date).length ? STATION_STATUS[statusOf(r, s.id)].label : "-"),
  })),
  { title: "จำนวนรายการ", width: 14, value: (r) => r.tests.length },
  { title: "รายการตรวจ", width: 60, value: (r) => r.tests.map((t) => testCode(tests, t)).join(", ") },
  { title: "หมายเหตุ", width: 30, value: (r) => r.note },
];

export function exportRecords(records: VisitRecord[], lists: Lists, fileName: string) {
  const { titles, rows, widths } = recordTable(records, lists);
  return save(fileName, titles, rows, widths);
}

export function exportRecordsCsv(records: VisitRecord[], lists: Lists, fileName: string) {
  const cell = (value: Value) => {
    const text = String(value ?? "");
    // a leading = + - @ would run as a formula in Excel
    const safe = typeof value === "string" && /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
    return `"${safe.replaceAll('"', '""')}"`;
  };
  const { titles, rows } = recordTable(records, lists);
  const lines = [titles, ...rows].map((row) => row.map(cell).join(","));
  // the mark in front tells Excel that this is UTF-8
  saveFile(new Blob(["\uFEFF", lines.join("\r\n")], { type: "text/csv;charset=utf-8" }), `${fileName}.csv`);
}

export function exportTemplate() {
  return save(
    "ตัวอย่างไฟล์นำเข้า",
    TEMPLATE_HEADER,
    [
      ["นายตัวอย่าง ทดสอบ", "1001", "EMP-001", "", "ฝ่ายผลิต", 35, "ชาย", "0812345678", "CBC, FBS, UA, CXR, PE", ""],
      ["นางสาวสมมติ ทดสอบ", "1002", "EMP-002", "", "ฝ่ายบัญชี", 29, "หญิง", "0898765432", "CBC, UA, PE", "งดน้ำและอาหารแล้ว"],
    ],
    [26, 16, 20, 20, 20, 8, 8, 18, 36, 28],
  );
}

export function exportReport(report: Report) {
  return save(report.title, report.columns, report.total ? [...report.rows, report.total] : report.rows, report.columns.map((_, i) => [36, 26][i] ?? 20));
}
