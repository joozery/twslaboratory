import type { Sex } from "./types";

const MONTHS_SHORT = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
const MONTHS_LONG = [
  "มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน",
  "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม",
];

export const SEX_LABEL: Record<Sex | "", string> = { male: "ชาย", female: "หญิง", "": "ไม่ระบุเพศ" };

const bangkok = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Bangkok",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** Current date and time in Bangkok, whatever timezone the server or browser is in */
export function bangkokNow(at: Date = new Date()) {
  const p = Object.fromEntries(bangkok.formatToParts(at).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}` };
}

export function addDays(iso: string, days: number) {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** 2026-12-27 -> 27 ธ.ค. 2569 */
export function thaiDate(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTHS_SHORT[m - 1]} ${y + 543}`;
}

/** 2026-12-29 -> 29/12/69, for small labels */
export function shortThaiDate(iso: string) {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${String(Number(y) + 543).slice(2)}`;
}

export function thaiDayMonth(iso: string) {
  const [, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTHS_SHORT[m - 1]}`;
}

/** 2026-12 -> ธันวาคม 2569, or ธ.ค. 69 when short */
export function thaiMonth(month: string, short = false) {
  const [y, m] = month.split("-").map(Number);
  return short ? `${MONTHS_SHORT[m - 1]} ${String(y + 543).slice(2)}` : `${MONTHS_LONG[m - 1]} ${y + 543}`;
}

export const formatNumber = (n: number) => n.toLocaleString("en-US");

const ID_GROUPS = [1, 4, 5, 2, 1];

/** 1234567890123 -> 1-2345-67890-12-3 (also formats partial input) */
export function formatCitizenId(digits: string) {
  const parts: string[] = [];
  let at = 0;
  for (const size of ID_GROUPS) {
    if (at >= digits.length) break;
    parts.push(digits.slice(at, at + size));
    at += size;
  }
  return parts.join("-");
}

/** Hides the middle of the ID wherever the full number is not needed (PDPA) */
export function maskCitizenId(digits: string) {
  return digits ? `${digits[0]}-${digits.slice(1, 5)}-xxxxx-xx-${digits[12]}` : "";
}

export function isValidCitizenId(digits: string) {
  if (!/^\d{13}$/.test(digits)) return false;
  return citizenIdCheckDigit(digits.slice(0, 12)) === Number(digits[12]);
}

export function citizenIdCheckDigit(first12: string) {
  let sum = 0;
  for (let i = 0; i < 12; i++) sum += Number(first12[i]) * (13 - i);
  return (11 - (sum % 11)) % 10;
}
