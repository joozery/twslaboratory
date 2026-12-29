import { shortThaiDate } from "./format";
import { barcodeOf } from "./records";
import { bySpecimen, SPECIMENS, testCode, testSpecimen, type Test, type TestId } from "./tests";
import type { VisitRecord } from "./types";

/** Millimetres. The first two have the same shape, so they share one drawing. */
export const STICKER_SIZES = {
  "50x25": { label: "5×2.5 ซม. (50×25 มม.)", width: 50, height: 25 },
  "2x1in": { label: "2×1 นิ้ว (50.8×25.4 มม.)", width: 50.8, height: 25.4 },
  "80x50": { label: "8×5 ซม. (แบบเดิม)", width: 80, height: 50 },
} as const;
export const STICKER_COLORS = { black: "ขาว-ดำคมชัด (กึ่งมันกึ่งด้าน)", tws: "สี TWS" } as const;
export const STICKER_LAYOUTS = { standard: "มาตรฐาน", large: "บาร์โค้ดใหญ่", name: "ชื่อ + บาร์โค้ด" } as const;
export const BARCODE_WIDTHS = { full: "ยาวเต็มแผ่น (แนะนำ)", long: "ยาวขึ้น", normal: "ปกติ" } as const;

/** What one sticker covers */
export const STICKER_SPLITS = {
  test: "ดวงละ 1 รายการ",
  lab: "ดวงละ 1 รายการ เฉพาะแล็บ",
  specimen: "แยกตามหลอด / ปัสสาวะ",
  one: "รวมดวงเดียว",
} as const;

/** Chosen on each computer, because every desk has its own printer */
export type StickerFormat = {
  split: keyof typeof STICKER_SPLITS;
  size: keyof typeof STICKER_SIZES;
  color: keyof typeof STICKER_COLORS;
  layout: keyof typeof STICKER_LAYOUTS;
  barcode: keyof typeof BARCODE_WIDTHS;
};

export const DEFAULT_FORMAT: StickerFormat = { split: "test", size: "50x25", color: "black", layout: "standard", barcode: "full" };

export function parseFormat(raw: string | null): StickerFormat {
  let v: Partial<Record<keyof StickerFormat, unknown>> = {};
  try {
    v = Object(JSON.parse(raw ?? "{}"));
  } catch {
    // damaged value: fall back to the defaults
  }
  const pick = <T extends object>(value: unknown, all: T, fallback: keyof T) =>
    typeof value === "string" && Object.hasOwn(all, value) ? (value as keyof T) : fallback;
  return {
    split: pick(v.split, STICKER_SPLITS, DEFAULT_FORMAT.split),
    size: pick(v.size, STICKER_SIZES, DEFAULT_FORMAT.size),
    color: pick(v.color, STICKER_COLORS, DEFAULT_FORMAT.color),
    layout: pick(v.layout, STICKER_LAYOUTS, DEFAULT_FORMAT.layout),
    barcode: pick(v.barcode, BARCODE_WIDTHS, DEFAULT_FORMAT.barcode),
  };
}

export type StickerData = {
  code: string;
  name: string;
  company: string;
  date: string;
  tests: string;
  /** The test or container this sticker is for; missing when it covers everything */
  mark?: string;
};

type Person = Pick<VisitRecord, "id" | "code" | "date" | "name" | "company" | "tests">;

/** One sticker for each test or container, or a single one when there is nothing to split */
export function stickersFor(r: Person, all: readonly Test[], split: StickerFormat["split"]): StickerData[] {
  const base = { code: barcodeOf(r), name: r.name, company: r.company, date: r.date };
  const codes = (ids: TestId[]) => ids.map((id) => testCode(all, id)).join(", ");
  const groups = split === "one" ? [] : bySpecimen(all, r.tests);
  const parts =
    split === "specimen"
      ? groups.map((g) => ({ mark: SPECIMENS[g.specimen], tests: codes(g.tests) }))
      : (split === "test" ? r.tests : r.tests.filter((id) => groups.some((g) => g.tests.includes(id)))).map((id) => ({
          mark: codes([id]),
          tests: groups.some((g) => g.tests.includes(id)) ? testSpecimen(all, id) : "",
        }));
  if (split === "one" || !parts.length) return [{ ...base, tests: codes(r.tests) }];
  return parts.map((part) => ({ ...base, ...part }));
}

export const CANVAS = { width: 50, height: 25 };

export type Shape =
  | { kind: "logo"; x: number; y: number; w: number; h: number }
  | { kind: "line"; y: number }
  | { kind: "bars"; x: number; y: number; w: number; h: number }
  | { kind: "text"; text: string; x: number; y: number; size: number; bold: boolean; anchor: "start" | "middle" | "end" };

const MARGIN = 1.3;
const RIGHT = CANVAS.width - MARGIN;
const INNER = CANVAS.width - MARGIN * 2;

/** Thai vowels and tone marks above or below a letter take no width */
const textWidth = (text: string, size: number) => text.replace(/[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/g, "").length * size * 0.6;

/** Shrinks long text a little, then cuts it */
function fit(text: string, size: number, room: number) {
  const smallest = size * 0.75;
  const wanted = Math.min(size, (size * room) / Math.max(textWidth(text, size), 0.01));
  if (wanted >= smallest) return { text, size: wanted };
  let cut = text;
  while (cut && textWidth(`${cut}…`, smallest) > room) cut = cut.slice(0, -1);
  return { text: `${cut.trimEnd()}…`, size: smallest };
}

/** A long list of tests continues on a second line, so that none is cut off */
function twoLines(tests: string) {
  if (textWidth(tests, 2) <= INNER) return [tests];
  const parts = tests.split(", ");
  let n = parts.length - 1;
  while (n > 1 && textWidth(parts.slice(0, n).join(", "), 1.9) > INNER) n--;
  return [`${parts.slice(0, n).join(", ")},`, parts.slice(n).join(", ")];
}

/** The drawing, in millimetres on a 50 x 25 label. Screen, paper and image file all use it, so they always match. */
export function stickerShapes(d: StickerData, { layout, barcode }: Pick<StickerFormat, "layout" | "barcode">): Shape[] {
  const line = (text: string, y: number, size: number, bold: boolean, room = INNER, x = MARGIN): Shape => ({
    kind: "text", x, y, bold, anchor: "start", ...fit(text, size, room),
  });
  const width = { full: INNER, long: INNER * 0.88, normal: INNER * 0.75 }[barcode];
  const bars = (y: number, h: number): Shape => ({ kind: "bars", x: (CANVAS.width - width) / 2, y, w: width, h });
  // name on the left, code on the right, half the width each
  const code = fit(d.code, 2.3, INNER * 0.5);
  const head: Shape[] = [
    line(d.name, 3.9, 2.7, true, INNER * 0.5 - 1),
    { kind: "text", x: RIGHT, y: 3.9, bold: true, anchor: "end", ...code },
  ];
  // which test the sticker is for has to be readable at arm's length
  const mark = (y: number): Shape[] => {
    const text = { ...fit(d.mark ?? "", 3.4, INNER * 0.7), kind: "text" as const, x: MARGIN, y, bold: true, anchor: "start" as const };
    const room = INNER - textWidth(text.text, text.size) - 2;
    return [text, { kind: "text", x: RIGHT, y, bold: false, anchor: "end", ...fit(d.tests, 2, room) }];
  };
  if (layout === "name" && d.mark) return [...head, bars(5.4, 14.2), ...mark(23.6)];
  if (layout === "name") return [...head, bars(5.4, 18.4)];

  const company = (y: number): Shape[] => [
    { kind: "logo", x: MARGIN, y: y - 2.5, w: 4.4, h: 3 },
    line(d.company, y, 2.2, true, INNER - 14.5, MARGIN + 5.1),
    { kind: "text", text: shortThaiDate(d.date), x: RIGHT, y, size: 1.9, bold: false, anchor: "end" },
  ];
  // a container with several tests lists them all, on two lines if needed
  const several = layout === "standard" && d.tests.includes(", ");
  if (d.mark && !several) {
    const [h, y] = layout === "large" ? [11.6, 19.9] : [9.8, 18.9];
    return [...head, bars(5.2, h), ...(layout === "large" ? [] : [{ kind: "line", y: 15.8 } as const]), ...company(y), ...mark(23.7)];
  }
  if (layout === "large") return [...head, bars(5.2, 14.4), { kind: "line", y: 20.4 }, ...company(23.6)];
  const [first, second] = twoLines(d.mark ? `${d.mark}: ${d.tests}` : d.tests);
  if (!second) return [...head, bars(5.2, 11.2), { kind: "line", y: 17.2 }, ...company(20.3), line(first, 23.6, 2, false)];
  return [...head, bars(5.2, 9.4), { kind: "line", y: 15.4 }, ...company(18.4), line(first, 21.3, 1.9, false), line(second, 23.9, 1.9, false)];
}
