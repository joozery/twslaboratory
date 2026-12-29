"use client";

import { useState } from "react";
import { Select } from "@radix-ui/themes";
import { Download, Printer, SlidersHorizontal, ZoomIn } from "lucide-react";
import { StickerFormatFields } from "@/components/print/sticker-format-fields";
import { StickerPreview } from "@/components/print/sticker-preview";
import { useRecordActions } from "@/components/records/record-actions";
import { ActionButton } from "@/components/ui/action-button";
import { Panel } from "@/components/ui/panel";
import { SectionHead } from "@/components/ui/section-head";
import { barcodeOf } from "@/lib/records";
import { STICKER_SIZES, stickersFor } from "@/lib/sticker";
import type { VisitRecord } from "@/lib/types";
import { useSave } from "@/lib/use-save";
import { useStickerFormat } from "@/lib/use-sticker-format";
import { useTests } from "@/store/clinic-store";
import { UsualCompany } from "./usual-company";
import styles from "./workspace.module.css";

const COPIES = [1, 2, 3, 4, 5];

type Props = {
  /** What the preview shows, including edits that are not saved yet */
  person: Pick<VisitRecord, "id" | "code" | "date" | "name" | "company" | "tests">;
  record?: VisitRecord;
  /** Why printing has to wait: paper always shows what is in the database */
  blocked?: string;
};

export function StickerPanel({ person, record, blocked }: Props) {
  const { print } = useRecordActions();
  const all = useTests();
  const [format] = useStickerFormat();
  const [copies, setCopies] = useState(1);
  const [adjusting, setAdjusting] = useState(true);
  const [zoomed, setZoomed] = useState(false);
  const { saving, error, save } = useSave();
  const { width, height } = STICKER_SIZES[format.size];
  const old = format.size === "80x50";
  const total = stickersFor(person, all, format.split).length * copies;
  const ready = record && !blocked ? record : null;

  return (
    <Panel>
      <SectionHead title="สติ๊กเกอร์บาร์โค้ด Code 128" note={`กระดาษกึ่งมันกึ่งด้าน Gloss Paper Label · ${width} × ${height} มม.`} />
      <ActionButton tone="sky" aria-expanded={adjusting} onClick={() => setAdjusting(!adjusting)}>
        <SlidersHorizontal size={14} aria-hidden /> ปรับแต่งขนาด / ระยะพิมพ์
      </ActionButton>
      {adjusting && <StickerFormatFields />}
      <UsualCompany />

      <div className={styles.previewBox}>
        <h3>ตัวอย่างจริงก่อนพิมพ์</h3>
        <div>
          <ActionButton tone="outline" small aria-pressed={zoomed} onClick={() => setZoomed(!zoomed)}>
            <ZoomIn size={13} aria-hidden /> {zoomed ? "ขนาดปกติ" : "ซูม 1.35×"}
          </ActionButton>
          <span>{total} ดวง</span>
        </div>
        <div className={styles.zoom} tabIndex={0} role="group" aria-label="ตัวอย่างสติ๊กเกอร์ทุกดวง" data-zoomed={zoomed || undefined}>
          <StickerPreview person={person} />
        </div>
      </div>

      <div className={styles.copies}>
        <span>พิมพ์ซ้ำอย่างละ:</span>
        <Select.Root value={String(copies)} onValueChange={(v) => setCopies(Number(v))}>
          <Select.Trigger aria-label="พิมพ์ซ้ำอย่างละ" />
          <Select.Content position="popper">
            {COPIES.map((n) => (
              <Select.Item key={n} value={String(n)}>
                {n} ดวง
              </Select.Item>
            ))}
          </Select.Content>
        </Select.Root>
      </div>
      <ActionButton tone="primary" className={styles.printButton} disabled={!ready} onClick={() => ready && print(ready, { copies })}>
        <Printer size={16} aria-hidden /> พิมพ์บาร์โค้ดทันที ({total} ดวง)
      </ActionButton>
      {!old && (
        <ActionButton
          tone="sky"
          className={styles.printButton}
          disabled={!ready || saving}
          onClick={() =>
            ready &&
            save(async () => {
              const { downloadStickers } = await import("@/lib/sticker-image");
              await downloadStickers(stickersFor(ready, all, format.split), format, `สติ๊กเกอร์-${barcodeOf(ready)}`);
            })
          }
        >
          <Download size={16} aria-hidden /> ดาวน์โหลดรูปสติ๊กเกอร์ (.png)
        </ActionButton>
      )}
      {error && (
        <p role="alert" className={styles.message}>
          {error}
        </p>
      )}
      <p className={styles.hint}>
        {blocked ?? (
          <>
            ในหน้าต่างพิมพ์ เลือกขนาดกระดาษ {width}×{height} mm ตั้งขอบเป็น <b>ไม่มี (None)</b> และมาตราส่วน <b>100%</b>
          </>
        )}
      </p>
    </Panel>
  );
}
