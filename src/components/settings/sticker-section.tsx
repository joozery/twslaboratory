import { Tag } from "lucide-react";
import { Sticker } from "@/components/print/sticker";
import { Panel } from "@/components/ui/panel";
import type { StickerOptions } from "@/lib/settings";
import { useClinicStore } from "@/store/clinic-store";
import { SettingSwitch } from "./setting-switch";
import styles from "./settings.module.css";

const OPTIONS: { key: keyof StickerOptions; label: string; hint: string }[] = [
  { key: "qr", label: "QR Code", hint: "สแกนด้วยกล้องมือถือได้ง่ายกว่าบาร์โค้ด" },
  { key: "name", label: "ชื่อผู้รับบริการ", hint: "ปิดได้หากไม่ต้องการให้เห็นชื่อบนใบ" },
  { key: "company", label: "ชื่อบริษัท", hint: "ช่วยแยกกลุ่มเมื่อตรวจหลายบริษัทพร้อมกัน" },
];

type Props = { orgName: string; value: StickerOptions; onChange: (patch: Partial<StickerOptions>) => void };

/** The preview uses the unsaved values, so changes are visible before saving */
export function StickerSection({ orgName, value, onChange }: Props) {
  const { today } = useClinicStore();
  return (
    <Panel title="ใบติดตัวขนาด 80 × 50 มม. (แบบเดิม)" icon={Tag}>
      <p className={styles.note}>ใช้เมื่อเครื่องนั้นเลือกสติ๊กเกอร์ขนาด 8 × 5 ซม. เท่านั้น ขนาดอื่นปรับได้ที่ปุ่ม “ปรับแต่ง” ในหน้าลงทะเบียน</p>
      <div className={styles.sticker}>
        <div className={styles.switches}>
          {OPTIONS.map(({ key, label, hint }) => (
            <SettingSwitch
              key={key}
              label={label}
              hint={hint}
              checked={value[key]}
              onChange={(on) => onChange({ [key]: on })}
            />
          ))}
        </div>
        <figure className={styles.preview}>
          <div>
            <Sticker
              id={`TWS-${today.replaceAll("-", "")}-0001`}
              date={today}
              name="นายตัวอย่าง ทดสอบ"
              company="บริษัท ตัวอย่าง จำกัด"
              testCount={5}
              orgName={orgName}
              options={value}
            />
          </div>
          <figcaption>ตัวอย่างขนาด 80 × 50 มม.</figcaption>
        </figure>
      </div>
    </Panel>
  );
}
