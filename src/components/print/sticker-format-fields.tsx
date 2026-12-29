"use client";

import { BARCODE_WIDTHS, STICKER_COLORS, STICKER_LAYOUTS, STICKER_SIZES, STICKER_SPLITS, type StickerFormat } from "@/lib/sticker";
import { useStickerFormat } from "@/lib/use-sticker-format";
import styles from "./print.module.css";

const labels = <T extends string>(all: Record<T, string>) => Object.entries(all) as [T, string][];
const SIZES = Object.entries(STICKER_SIZES).map(([key, s]) => [key, s.label] as [string, string]);

const FIELDS: { key: keyof StickerFormat; label: string; options: [string, string][] }[] = [
  { key: "split", label: "แยกดวง", options: labels(STICKER_SPLITS) },
  { key: "size", label: "ขนาดสติ๊กเกอร์", options: SIZES },
  { key: "color", label: "โหมดพิมพ์", options: labels(STICKER_COLORS) },
  { key: "layout", label: "รูปแบบบาร์โค้ด", options: labels(STICKER_LAYOUTS) },
  { key: "barcode", label: "ความยาวบาร์โค้ด", options: labels(BARCODE_WIDTHS) },
];

/** Applies at once and is remembered on this computer only */
export function StickerFormatFields() {
  const [format, change] = useStickerFormat();
  // the old 80 x 50 design has its own options on the settings page
  const fields = format.size === "80x50" ? FIELDS.slice(0, 2) : FIELDS;
  return (
    <div className={styles.format}>
      {fields.map(({ key, label, options }) => (
        <div key={key} role="group" aria-label={label}>
          <span>{label}:</span>
          <div>
            {options.map(([value, text]) => (
              <button key={value} type="button" aria-pressed={format[key] === value} onClick={() => change({ [key]: value })}>
                {text}
              </button>
            ))}
          </div>
        </div>
      ))}
      <p>จำไว้เฉพาะเครื่องนี้</p>
    </div>
  );
}
