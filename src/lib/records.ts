import type { TestId } from "./tests";
import type { FieldErrors, PersonDraft, VisitRecord } from "./types";
import { isValidCitizenId } from "./format";

export const EMPTY_PERSON: PersonDraft = {
  name: "", citizenId: "", age: "", sex: "", company: "", department: "", code: "", hn: "", phone: "", note: "",
};

/** What the barcode on the sticker says */
export const barcodeOf = (r: Pick<VisitRecord, "id" | "code">) => r.code || r.id;

export const regNoPrefix = (date: string) => `TWS-${date.replaceAll("-", "")}-`;

/** Expected next number, for display only: the server issues the real one when saving */
export function nextRegNo(records: VisitRecord[], date: string) {
  const prefix = regNoPrefix(date);
  let max = 0;
  for (const r of records) if (r.id.startsWith(prefix)) max = Math.max(max, Number(r.id.slice(prefix.length)));
  return prefix + String(max + 1).padStart(4, "0");
}

export function validate(person: PersonDraft, tests: TestId[]): FieldErrors {
  const e: FieldErrors = {};
  if (!person.name.trim()) e.name = "กรุณากรอกชื่อ - นามสกุล";
  // optional: company lists often come without it
  if (person.citizenId && !isValidCitizenId(person.citizenId)) e.citizenId = "เลขบัตรประชาชนไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง";
  if (person.age && Number(person.age) > 120) e.age = "กรุณาตรวจสอบอายุ";
  if (person.code && !/^[\x21-\x7e]{1,24}$/.test(person.code)) e.code = "ใช้ได้เฉพาะ A-Z, 0-9 และเครื่องหมาย ไม่เกิน 24 ตัว";
  if (!person.company.trim()) e.company = "กรุณากรอกชื่อบริษัท";
  if (tests.length === 0) e.tests = "กรุณาเลือกรายการตรวจอย่างน้อย 1 รายการ";
  return e;
}

export function toPersonDraft(r: VisitRecord): PersonDraft {
  return {
    name: r.name,
    citizenId: r.citizenId,
    age: r.age === null ? "" : String(r.age),
    sex: r.sex,
    company: r.company,
    department: r.department,
    code: r.code,
    hn: r.hn,
    phone: r.phone,
    note: r.note,
  };
}

export type RecordInput = Omit<VisitRecord, "id" | "date" | "time" | "stations">;

/** Call only after validate() came back empty */
export function fromDraft(person: PersonDraft, tests: TestId[]) {
  return {
    name: person.name.trim().replace(/\s+/g, " "),
    citizenId: person.citizenId,
    age: person.age ? Number(person.age) : null,
    sex: person.sex,
    company: person.company.trim(),
    department: person.department.trim(),
    code: person.code.trim(),
    hn: person.hn.trim(),
    phone: person.phone.trim(),
    note: person.note.trim(),
    tests: [...new Set(tests)],
  } satisfies RecordInput;
}

export function searchRecords(records: VisitRecord[], query: string) {
  const q = query.trim().toLowerCase();
  if (!q) return records;
  const digits = q.replace(/[\s-]/g, "");
  const byId = /^\d{3,}$/.test(digits);
  return records.filter(
    (r) =>
      [r.name, r.id, r.code, r.hn, r.department].some((v) => v.toLowerCase().includes(q)) ||
      (byId && (r.citizenId.includes(digits) || r.phone.replace(/\D/g, "").includes(digits))),
  );
}

/** The person a scanned code belongs to: on the working date if possible, otherwise the latest visit */
export function findByCode(records: VisitRecord[], scanned: string, date: string) {
  const code = scanned.trim().toLowerCase();
  if (!code) return undefined;
  const matches = records.filter((r) => [r.id, r.code, r.hn].some((v) => v.toLowerCase() === code));
  return matches.find((r) => r.date === date) ?? matches[0];
}
