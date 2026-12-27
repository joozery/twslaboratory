import { TESTS, type TestId } from "./tests";
import type { FieldErrors, PersonDraft, VisitRecord } from "./types";
import { isValidCitizenId } from "./format";

export const EMPTY_PERSON: PersonDraft = { name: "", citizenId: "", age: "", sex: "", company: "", department: "" };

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
  if (person.citizenId.length !== 13) e.citizenId = "กรุณากรอกเลขบัตรประชาชนให้ครบ 13 หลัก";
  else if (!isValidCitizenId(person.citizenId)) e.citizenId = "เลขบัตรประชาชนไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง";
  if (person.age && Number(person.age) > 120) e.age = "กรุณาตรวจสอบอายุ";
  if (!person.sex) e.sex = "กรุณาเลือกเพศ";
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
  };
}

/** Call only after validate() came back empty */
export function fromDraft(person: PersonDraft, tests: TestId[]) {
  return {
    name: person.name.trim().replace(/\s+/g, " "),
    citizenId: person.citizenId,
    age: person.age ? Number(person.age) : null,
    sex: person.sex || "male",
    company: person.company.trim(),
    department: person.department.trim(),
    tests: TESTS.filter((t) => tests.includes(t.id)).map((t) => t.id),
  } satisfies Omit<VisitRecord, "id" | "date" | "time">;
}

/** People registered more than once in the same month: likely double entries */
export function findDuplicates(records: VisitRecord[]) {
  const groups = new Map<string, VisitRecord[]>();
  for (const r of records) {
    const key = `${r.citizenId}|${r.date.slice(0, 7)}`;
    const group = groups.get(key);
    if (group) group.push(r);
    else groups.set(key, [r]);
  }
  return [...groups.values()].filter((g) => g.length > 1);
}

export function searchRecords(records: VisitRecord[], query: string) {
  const q = query.trim().toLowerCase();
  if (!q) return records;
  const digits = q.replace(/[\s-]/g, "");
  const byId = /^\d{3,}$/.test(digits);
  return records.filter(
    (r) => r.name.toLowerCase().includes(q) || r.id.toLowerCase().includes(q) || (byId && r.citizenId.includes(digits)),
  );
}
