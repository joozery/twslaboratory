export type TestCategory = "lab" | "general";

/** What is collected for a test; stickers can be printed one per container */
export const SPECIMENS = {
  edta: "EDTA (ม่วง)",
  clot: "Clotted Blood (แดง)",
  naf: "NaF (เทา)",
  urine: "ปัสสาวะ",
  none: "ไม่มีสิ่งส่งตรวจ",
} as const;
export type Specimen = keyof typeof SPECIMENS;

export type TestId = string;
/** code is the short name on stickers and in spreadsheets */
export type Test = { id: TestId; code: string; label: string; category: TestCategory; specimen: Specimen };

/** The built-in tests. Staff can add more, which are kept in the database: use useTests() for the full list. */
export const TESTS: readonly Test[] = [
  { id: "cbc", code: "CBC", label: "ความสมบูรณ์ของเม็ดเลือด (CBC)", category: "lab", specimen: "edta" },
  { id: "fbs", code: "FBS", label: "น้ำตาลในเลือด (FBS)", category: "lab", specimen: "naf" },
  { id: "hba1c", code: "HBA1C", label: "น้ำตาลสะสม (HbA1c)", category: "lab", specimen: "edta" },
  { id: "bun-cr", code: "BUN-CR", label: "การทำงานของไต (BUN / Creatinine)", category: "lab", specimen: "clot" },
  { id: "lipid", code: "LIPID", label: "ไขมันในเลือดรวม (Lipid Profile)", category: "lab", specimen: "clot" },
  { id: "chol", code: "CHOL", label: "ไขมันคอเลสเตอรอล (Cholesterol)", category: "lab", specimen: "clot" },
  { id: "trig", code: "TRIG", label: "ไขมันไตรกลีเซอไรด์ (Triglyceride)", category: "lab", specimen: "clot" },
  { id: "hdl-ldl", code: "HDL-LDL", label: "ไขมันดี-ไขมันเลว (HDL / LDL)", category: "lab", specimen: "clot" },
  { id: "liver", code: "LFT", label: "การทำงานของตับ (SGOT / SGPT / ALP)", category: "lab", specimen: "clot" },
  { id: "uric", code: "URIC", label: "กรดยูริกในเลือด (Uric Acid)", category: "lab", specimen: "clot" },
  { id: "hbsag", code: "HBSAG", label: "เชื้อไวรัสตับอักเสบบี (HBsAg)", category: "lab", specimen: "clot" },
  { id: "antihbs", code: "ANTIHBS", label: "ภูมิคุ้มกันไวรัสตับอักเสบบี (Anti-HBs)", category: "lab", specimen: "clot" },
  { id: "ua", code: "UA", label: "ตรวจปัสสาวะสมบูรณ์แบบ (UA)", category: "lab", specimen: "urine" },
  { id: "drug", code: "DRUG", label: "ตรวจสารเสพติด", category: "lab", specimen: "urine" },
  { id: "xray", code: "CXR", label: "เอกซเรย์ปอด (Chest X-Ray)", category: "general", specimen: "none" },
  { id: "physical", code: "PE", label: "ตรวจร่างกายโดยแพทย์ (Physical Exam)", category: "general", specimen: "none" },
  { id: "vision", code: "VISION", label: "ตรวจสมรรถภาพการมองเห็น (Vision Test)", category: "general", specimen: "none" },
  { id: "occ", code: "OCC", label: "ตาอาชีวะ", category: "general", specimen: "none" },
  { id: "hearing", code: "AUDIO", label: "ตรวจสมรรถภาพการได้ยิน (Audiometry)", category: "general", specimen: "none" },
  { id: "lung", code: "SPIRO", label: "ตรวจสมรรถภาพปอด (Spirometry)", category: "general", specimen: "none" },
  { id: "ekg", code: "EKG", label: "คลื่นไฟฟ้าหัวใจ (EKG 12-Lead)", category: "general", specimen: "none" },
];

/** Ticked for a new person until staff change them */
export const DEFAULT_TESTS: TestId[] = ["cbc", "fbs", "ua", "xray", "physical"];

export const CATEGORY_LABEL: Record<TestCategory, string> = {
  lab: "ตรวจทางห้องปฏิบัติการ",
  general: "ตรวจทั่วไปและเฉพาะทาง",
};

export type TestDraft = Pick<Test, "code" | "label" | "specimen">;

export function testProblem({ code, label }: TestDraft, all: readonly Test[]) {
  if (!/^[A-Z0-9][A-Z0-9-]{0,11}$/.test(code)) return "รหัสต้องเป็น A-Z, 0-9 หรือ - ไม่เกิน 12 ตัว";
  if (!label.trim()) return "กรุณากรอกชื่อรายการตรวจ";
  if (all.some((t) => t.code === code)) return `มีรหัส ${code} ในระบบแล้ว`;
  return null;
}

export const testSpecimen = (all: readonly Test[], id: TestId) => SPECIMENS[find(all, id)?.specimen ?? "none"];
const find = (all: readonly Test[], id: TestId) => all.find((t) => t.id === id);
export const testLabel = (all: readonly Test[], id: TestId) => find(all, id)?.label ?? id;
export const testCode = (all: readonly Test[], id: TestId) => find(all, id)?.code ?? id.toUpperCase();

/** One group per container that has to be collected, in the order of SPECIMENS */
export function bySpecimen(all: readonly Test[], ids: TestId[]) {
  return (Object.keys(SPECIMENS) as Specimen[])
    .filter((s) => s !== "none")
    .map((specimen) => ({ specimen, tests: ids.filter((id) => find(all, id)?.specimen === specimen) }))
    .filter((g) => g.tests.length > 0);
}
