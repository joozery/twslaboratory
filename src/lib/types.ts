import type { StationId, StationStatus } from "./stations";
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
  /** 13 digits, no dashes; empty when not known */
  citizenId: string;
  age: number | null;
  sex: Sex | "";
  company: string;
  department: string;
  /** Our own barcode for this person, e.g. from the company's list. Empty = the registration number is the barcode. */
  code: string;
  /** Hospital or employee number */
  hn: string;
  phone: string;
  note: string;
  tests: TestId[];
  /** Only the stations someone has touched; see progressOf() */
  stations: Partial<Record<StationId, StationMark>>;
};

export type StationMark = {
  status: StationStatus;
  /** Name of the member of staff */
  by: string;
  /** ISO time */
  at: string;
};

/** Form state: same shape, but with fields that may still be empty */
export type PersonDraft = {
  name: string;
  citizenId: string;
  age: string;
  sex: Sex | "";
  company: string;
  department: string;
  code: string;
  hn: string;
  phone: string;
  note: string;
};

export type FieldErrors = Partial<Record<keyof PersonDraft | "tests", string>>;
