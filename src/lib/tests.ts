export type TestCategory = "lab" | "general";

export const TESTS = [
  { id: "cbc", label: "CBC", category: "lab" },
  { id: "fbs", label: "FBS", category: "lab" },
  { id: "hba1c", label: "HbA1c", category: "lab" },
  { id: "bun-cr", label: "BUN / Creatinine", category: "lab" },
  { id: "lipid", label: "Lipid Profile", category: "lab" },
  { id: "liver", label: "Liver Function", category: "lab" },
  { id: "ua", label: "Urinalysis (UA)", category: "lab" },
  { id: "drug", label: "ตรวจสารเสพติด", category: "lab" },
  { id: "xray", label: "เอกซเรย์ (X-ray)", category: "general" },
  { id: "physical", label: "ตรวจร่างกายโดยแพทย์", category: "general" },
  { id: "vision", label: "ตรวจสายตา", category: "general" },
  { id: "hearing", label: "ตรวจการได้ยิน", category: "general" },
  { id: "lung", label: "ตรวจสมรรถภาพปอด", category: "general" },
  { id: "ekg", label: "EKG", category: "general" },
] as const satisfies readonly { id: string; label: string; category: TestCategory }[];

export type TestId = (typeof TESTS)[number]["id"];

export const TEST_LABEL = Object.fromEntries(TESTS.map((t) => [t.id, t.label])) as Record<TestId, string>;

export const CATEGORY_LABEL: Record<TestCategory, string> = {
  lab: "ตรวจทางห้องปฏิบัติการ",
  general: "ตรวจทั่วไปและเฉพาะทาง",
};
