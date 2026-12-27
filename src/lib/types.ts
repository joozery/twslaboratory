import type { TestId } from "./tests";

export type Sex = "male" | "female";

export type VisitRecord = {
  /** Registration number, TWS-YYYYMMDD-NNNN (also the barcode value) */
  id: string;
  /** ISO date in Bangkok time, YYYY-MM-DD */
  date: string;
  /** HH:mm */
  time: string;
  name: string;
  /** 13 digits, no dashes */
  citizenId: string;
  age: number | null;
  sex: Sex;
  company: string;
  department: string;
  tests: TestId[];
};

/** Form state: same shape, but with fields that may still be empty */
export type PersonDraft = {
  name: string;
  citizenId: string;
  age: string;
  sex: Sex | "";
  company: string;
  department: string;
};

export type FieldErrors = Partial<Record<keyof PersonDraft | "tests", string>>;
