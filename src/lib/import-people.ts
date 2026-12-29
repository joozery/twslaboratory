import { EMPTY_PERSON, fromDraft, validate, type RecordInput } from "./records";
import type { Test } from "./tests";
import type { PersonDraft } from "./types";

type Column = keyof PersonDraft | "firstName" | "lastName" | "tests";

const HEADERS: Record<Column, string[]> = {
  name: ["ชื่อ-สกุล", "ชื่อ-นามสกุล", "ชื่อสกุล", "ชื่อนามสกุล", "ชื่อและนามสกุล", "name", "fullname"],
  firstName: ["ชื่อ", "ชื่อจริง", "firstname"],
  lastName: ["นามสกุล", "สกุล", "lastname", "surname"],
  code: ["รหัสบาร์โค้ด", "บาร์โค้ด", "barcode", "code"],
  hn: ["hn", "รหัสพนักงาน", "hn/รหัสพนักงาน", "เลขพนักงาน", "employeeid", "empid"],
  citizenId: ["เลขบัตรประชาชน", "บัตรประชาชน", "เลขประจำตัวประชาชน", "citizenid"],
  company: ["บริษัท", "ชื่อบริษัท", "company"],
  department: ["หน่วยงาน", "แผนก", "หน่วยงาน/แผนก", "แผนก/ตำแหน่ง", "ฝ่าย", "department"],
  age: ["อายุ", "อายุ(ปี)", "age"],
  sex: ["เพศ", "sex", "gender"],
  phone: ["เบอร์โทร", "เบอร์โทรศัพท์", "โทรศัพท์", "เบอร์", "phone", "tel"],
  note: ["หมายเหตุ", "หมายเหตุหน้างาน", "note", "remark"],
  tests: ["รายการตรวจ", "รายการตรวจสุขภาพ", "tests"],
};

/** The headings of the example file */
export const TEMPLATE_HEADER = [
  "ชื่อ-สกุล", "รหัสบาร์โค้ด", "HN / รหัสพนักงาน", "เลขบัตรประชาชน", "หน่วยงาน / แผนก", "อายุ", "เพศ", "เบอร์โทรศัพท์", "รายการตรวจ", "หมายเหตุ",
];

const plain = (s: string) => s.toLowerCase().replace(/[\s._*]/g, "").replace(/[–—]/g, "-");
const COLUMN_OF = new Map(
  (Object.keys(HEADERS) as Column[]).flatMap((c) => HEADERS[c].map((h): [string, Column] => [plain(h), c])),
);

const MALE = ["ชาย", "ช", "m", "male"];
const FEMALE = ["หญิง", "ญ", "f", "female"];
const NO = ["", "0", "-", "n", "no", "false", "ไม่", "ไม่ตรวจ"];

export type ImportResult = {
  people: RecordInput[];
  /** Rows that cannot be imported, by their number in the file */
  problems: { row: number; text: string }[];
  unknownTests: string[];
};

/** Works out which column is which from the headings, then checks every row */
export function readPeople(rows: string[][], company: string, catalog: readonly Test[]): ImportResult {
  const testOf = new Map(catalog.flatMap((t) => [t.code, t.id, t.label].map((k): [string, string] => [plain(k), t.id])));
  // the headings may come after a title
  const at = rows.slice(0, 15).findIndex((r) => r.some((c) => ["name", "firstName"].includes(COLUMN_OF.get(plain(c)) ?? "")));
  if (at < 0) throw new Error("ไม่พบคอลัมน์ “ชื่อ-สกุล” ในไฟล์ ลองเทียบกับไฟล์ตัวอย่าง");
  const columns = rows[at].map((h) => ({ field: COLUMN_OF.get(plain(h)), test: testOf.get(plain(h)) }));

  // an x means "yes" on its own, but "no" in a file that marks yes with / or a tick
  const ticked = rows.slice(at + 1).some((r) => columns.some(({ test }, c) => test && ["/", "✓", "✔"].includes(r[c]?.trim())));
  const no = ticked ? [...NO, "x"] : NO;

  const people: RecordInput[] = [];
  const problems: ImportResult["problems"] = [];
  const unknown = new Set<string>();
  const seen = new Set<string>();

  rows.slice(at + 1).forEach((cells, i) => {
    const row = at + 2 + i;
    if (!cells.some((c) => c.trim())) return;
    const v: Partial<Record<Column, string>> = {};
    const tests = new Set<string>();
    columns.forEach(({ field, test }, c) => {
      const value = (cells[c] ?? "").trim();
      if (field) v[field] ||= value;
      // a column per test: anything except "no" means yes
      else if (test && !no.includes(value.toLowerCase())) tests.add(test);
    });
    for (const name of (v.tests ?? "").split(/[,;\n|+]/).map((t) => t.trim()).filter(Boolean)) {
      const id = testOf.get(plain(name));
      if (id) tests.add(id);
      else unknown.add(name);
    }
    const sex = (v.sex ?? "").toLowerCase().replace(".", "");
    const phone = v.phone ?? "";
    const person: PersonDraft = {
      ...EMPTY_PERSON,
      name: v.name || [v.firstName, v.lastName].filter(Boolean).join(" "),
      code: v.code ?? "",
      hn: v.hn ?? "",
      citizenId: (v.citizenId ?? "").replace(/\D/g, ""),
      company: v.company || company,
      department: v.department ?? "",
      age: /^\d+(\.0+)?$/.test(v.age ?? "") ? String(Math.floor(Number(v.age))) : "",
      sex: MALE.includes(sex) ? "male" : FEMALE.includes(sex) ? "female" : "",
      // spreadsheets drop the zero in front of a phone number
      phone: /^[1-9]\d{7,8}$/.test(phone) ? `0${phone}` : phone,
      note: v.note ?? "",
    };
    const errors = validate(person, [...tests]);
    delete errors.tests;
    const keys = [person.citizenId, person.code && `code:${person.code}`].filter(Boolean);
    const problem = Object.values(errors)[0] ?? (keys.some((k) => seen.has(k)) ? "เลขบัตรหรือรหัสบาร์โค้ดซ้ำกับแถวก่อนหน้า" : undefined);
    if (problem) return void problems.push({ row, text: problem });
    keys.forEach((k) => seen.add(k));
    people.push(fromDraft(person, [...tests]));
  });
  return { people, problems, unknownTests: [...unknown] };
}
