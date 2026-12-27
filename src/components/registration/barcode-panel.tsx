import { memo } from "react";
import { Barcode as BarcodeIcon, CircleCheck } from "lucide-react";
import { Sticker } from "@/components/print/sticker";
import { Barcode } from "@/components/ui/barcode";
import styles from "./registration.module.css";

type Props = { regNo: string; date: string; name: string; company: string; testCount: number };

export const BarcodePanel = memo(function BarcodePanel({ regNo, ...rest }: Props) {
  return (
    <div className={styles.barcodePanel}>
      <h3>
        <BarcodeIcon size={18} aria-hidden /> หมายเลขลงทะเบียน (Barcode 128)
      </h3>
      <div className={styles.barcodeBox}>
        <Barcode value={regNo} className={styles.barcode} />
        <strong>{regNo}</strong>
      </div>
      <p className={styles.standard}>
        <CircleCheck size={17} aria-hidden /> มาตรฐาน Code 128 ใช้ติดตามการตรวจ
      </p>
      <h3>ตัวอย่างใบติดตัวผู้รับบริการ</h3>
      <div className={styles.stickerFrame}>
        <Sticker id={regNo} {...rest} />
      </div>
    </div>
  );
});
