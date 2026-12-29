import { Barcode } from "@/components/ui/barcode";
import { QrCode } from "@/components/ui/qr-code";
import { thaiDate } from "@/lib/format";
import type { StickerOptions } from "@/lib/settings";
import { useSettings } from "@/store/clinic-store";
import styles from "./print.module.css";

type Props = {
  id: string;
  date: string;
  name: string;
  company: string;
  testCount: number;
  /** The test or container this sticker is for */
  mark?: string;
  /** Override the saved settings, for the preview on the settings page */
  orgName?: string;
  options?: StickerOptions;
};

/** 80 x 50 mm. Sized in container units so the preview and the printed sticker are identical. */
export function Sticker({ id, date, name, company, testCount, mark, ...override }: Props) {
  const settings = useSettings();
  const show = override.options ?? settings.sticker;
  const [first, ...rest] = (override.orgName ?? settings.orgName).trim().split(/\s+/);
  return (
    <div className={styles.stickerBox}>
      <div className={styles.sticker}>
        <div className={styles.stickerHead}>
          <span>
            <b>{first}</b> {rest.join(" ")}
          </span>
          {show.qr && <QrCode value={id} className={styles.qr} />}
        </div>
        <Barcode value={id} className={styles.stickerBarcode} />
        <strong>{mark ? `${mark} · ${id}` : id}</strong>
        <dl>
          {show.name && (
            <>
              <dt>ชื่อ</dt>
              <dd>{name || "-"}</dd>
            </>
          )}
          {show.company && (
            <>
              <dt>บริษัท</dt>
              <dd>{company || "-"}</dd>
            </>
          )}
          <dt>วันที่ตรวจ</dt>
          <dd>
            {thaiDate(date)} {!mark && `(${testCount} รายการ)`}
          </dd>
        </dl>
      </div>
    </div>
  );
}
