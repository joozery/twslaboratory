import { maskCitizenId, SEX_LABEL, thaiDate } from "./format";
import type { Report } from "./stats";
import { TEST_LABEL } from "./tests";
import type { VisitRecord } from "./types";

type Value = string | number | null;

async function save(fileName: string, header: string[], rows: Value[][], widths: number[]) {
  // loaded only when someone actually exports
  const { default: writeExcelFile } = await import("write-excel-file/browser");
  const head = header.map((value) => ({ value, fontWeight: "bold" as const, backgroundColor: "#dcecfd" }));
  await writeExcelFile([head, ...rows], { columns: widths.map((width) => ({ width })) }).toFile(`${fileName}.xlsx`);
}

export function exportRecords(records: VisitRecord[], fileName: string) {
  return save(
    fileName,
    ["เลขที่ลงทะเบียน", "วันที่ตรวจ", "เวลา", "ชื่อ - นามสกุล", "เลขบัตรประชาชน", "อายุ", "เพศ", "บริษัท", "แผนก / ตำแหน่ง", "จำนวนรายการ", "รายการตรวจ"],
    records.map((r) => [
      r.id, thaiDate(r.date), r.time, r.name, maskCitizenId(r.citizenId), r.age, SEX_LABEL[r.sex],
      r.company, r.department, r.tests.length, r.tests.map((t) => TEST_LABEL[t]).join(", "),
    ]),
    [22, 14, 8, 26, 22, 8, 8, 32, 24, 14, 70],
  );
}

export function exportReport(report: Report) {
  return save(report.title, report.columns, report.total ? [...report.rows, report.total] : report.rows, [36, 26, 20]);
}
