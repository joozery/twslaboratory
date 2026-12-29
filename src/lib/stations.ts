import type { VisitRecord } from "./types";

export type StationId = string;
export type Station = {
  id: StationId;
  label: string;
  /** What happens there, printed on the A4 sheet; only the built-in stations have it */
  detail?: string;
  /** Added by an admin: people examined on this day or later pass it, earlier visits keep what they had */
  from?: string;
  /** Removed: people examined on this day or later no longer pass it */
  until?: string;
};
export type AddedStation = Station & { after: StationId };
export type StationDraft = Pick<AddedStation, "label" | "after">;

export const REGISTRATION = "registration";

const BUILT_IN: Station[] = [
  { id: REGISTRATION, label: "ลงทะเบียน", detail: "ตรวจสอบรายชื่อ ออกรหัสบาร์โค้ด และพิมพ์สติ๊กเกอร์" },
  { id: "vitals", label: "วัดสัญญาณชีพ", detail: "ชั่งน้ำหนัก ส่วนสูง ความดันโลหิต ชีพจร และดัชนีมวลกาย" },
  { id: "lab", label: "เจาะเลือด/แล็บ", detail: "เก็บตัวอย่างเลือด ปัสสาวะ และติดบาร์โค้ดสิ่งส่งตรวจ" },
  { id: "xray", label: "เอกซเรย์", detail: "ถ่ายภาพรังสีทรวงอก (Chest X-Ray)" },
  { id: "doctor", label: "พบแพทย์", detail: "ตรวจร่างกายและสรุปผลโดยแพทย์" },
];

export const MAX_STATIONS = 10;
export const MAX_STATION_LABEL = 40;

/** Every station there has ever been, in walking order. `added` must be oldest first. */
export function arrangeStations(added: AddedStation[]): Station[] {
  const list = [...BUILT_IN];
  for (const { after, ...station } of added) {
    const place = list.findIndex((s) => s.id === after);
    list.splice(place < 0 ? list.length : place + 1, 0, station);
  }
  return list;
}

/** The stations in use on one day */
export const stationsOn = (all: readonly Station[], date: string) =>
  all.filter((s) => (!s.from || s.from <= date) && (!s.until || date < s.until));

export function stationProblem({ label }: Pick<StationDraft, "label">, current: readonly Station[]) {
  const name = label.trim();
  if (!name) return "กรุณากรอกชื่อจุดตรวจ";
  if (name.length > MAX_STATION_LABEL) return `ชื่อจุดตรวจยาวได้ไม่เกิน ${MAX_STATION_LABEL} ตัวอักษร`;
  if (current.some((s) => s.label.toLowerCase() === name.toLowerCase())) return "มีจุดตรวจชื่อนี้แล้ว";
  if (current.length >= MAX_STATIONS) return `มีจุดตรวจได้ไม่เกิน ${MAX_STATIONS} จุด`;
  return null;
}

/** "all" is the control centre: staff who are not posted at one station */
export type Posting = StationId | "all";

export const STATION_STATUS = {
  waiting: { label: "รอดำเนินการ", short: "รอ" },
  active: { label: "กำลังตรวจ", short: "กำลัง" },
  done: { label: "ตรวจเสร็จสิ้น", short: "เสร็จ" },
  skipped: { label: "ข้าม", short: "ข้าม" },
} as const;

export type StationStatus = keyof typeof STATION_STATUS;

type Visit = Pick<VisitRecord, "stations" | "date">;

/** A record without a mark for the registration desk was registered there */
export const statusOf = ({ stations }: Pick<VisitRecord, "stations">, id: StationId): StationStatus =>
  (Object.hasOwn(stations, id) ? stations[id]?.status : undefined) ?? (id === REGISTRATION ? "done" : "waiting");

/** A skipped station needs nothing more, so it counts as finished */
export const isFinished = (status: StationStatus) => status === "done" || status === "skipped";

/** The stations this person passes, with how far they are at each */
export const progressOf = (all: readonly Station[], record: Visit) =>
  stationsOn(all, record.date).map((s) => ({ ...s, status: statusOf(record, s.id) }));
export type Progress = ReturnType<typeof progressOf>;

export const finishedCount = (progress: Progress) => progress.filter((s) => isFinished(s.status)).length;

/** False for people imported from a list who have not come to the desk yet */
export const isRegistered = (record: Pick<VisitRecord, "stations">) => isFinished(statusOf(record, REGISTRATION));

export const isComplete = (all: readonly Station[], record: Visit) => progressOf(all, record).every((s) => isFinished(s.status));

export const POSTING_COOKIE = "tws_station";

/** A station that is gone means no fixed station */
export const parsePosting = (value: unknown, current: readonly Station[]): Posting => current.find((s) => s.id === value)?.id ?? "all";

export const postingLabel = (posting: Posting, current: readonly Station[]) => {
  const index = current.findIndex((s) => s.id === posting);
  return index < 0 ? "ทุกจุดตรวจ" : `จุดที่ ${index + 1}: ${current[index].label}`;
};

/** Remembered on this device, so the server can render the right station */
export function savePosting(posting: Posting) {
  document.cookie = `${POSTING_COOKIE}=${posting}; path=/; max-age=31536000; samesite=lax`;
}
