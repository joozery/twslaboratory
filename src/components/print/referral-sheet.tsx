import { Barcode } from "@/components/ui/barcode";
import { maskCitizenId, SEX_LABEL, thaiDate } from "@/lib/format";
import { barcodeOf } from "@/lib/records";
import { progressOf, STATION_STATUS } from "@/lib/stations";
import { SPECIMENS } from "@/lib/tests";
import type { VisitRecord } from "@/lib/types";
import { useAllStations, useSettings, useTests } from "@/store/clinic-store";
import { STICKER_LOGO } from "./label";
import styles from "./print.module.css";

/** The A4 page a person carries from station to station */
export function ReferralSheet({ record: r }: { record: VisitRecord }) {
  const { orgName, branch, phone } = useSettings();
  const all = useTests();
  const progress = progressOf(useAllStations(), r);
  const details = [
    ["ชื่อ - นามสกุล", r.name],
    ["HN / รหัสพนักงาน", r.hn],
    ["บริษัท", r.company],
    ["แผนก / ตำแหน่ง", r.department],
    ["อายุ / เพศ", [r.age !== null && `${r.age} ปี`, r.sex && SEX_LABEL[r.sex]].filter(Boolean).join(" / ")],
    ["เบอร์โทรศัพท์", r.phone],
    ["เลขบัตรประชาชน", maskCitizenId(r.citizenId)],
    ["วันที่ตรวจ", thaiDate(r.date)],
  ];
  return (
    <article className={`${styles.report} ${styles.referral}`}>
      <header>
        {/* eslint-disable-next-line @next/next/no-img-element -- printed at once, so it must not load lazily */}
        <img src={STICKER_LOGO} alt="" />
        <div>
          <h1>{orgName}</h1>
          <p>
            สาขา {branch}
            {phone && ` โทร. ${phone}`}
          </p>
        </div>
        <div>
          <Barcode value={barcodeOf(r)} className={styles.referralBarcode} />
          <b>{barcodeOf(r)}</b>
        </div>
      </header>
      <h2>ใบนำตรวจสุขภาพ</h2>
      <dl>
        {details.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value || "-"}</dd>
          </div>
        ))}
      </dl>
      {r.note && (
        <p>
          <b>หมายเหตุ:</b> {r.note}
        </p>
      )}
      <h2>จุดตรวจ</h2>
      <table>
        <thead>
          <tr>
            <th>จุดตรวจ</th>
            <th>สถานะ</th>
            <th>เวลา</th>
            <th>ผู้ตรวจ (ลงชื่อ)</th>
          </tr>
        </thead>
        <tbody>
          {progress.map((s, i) => (
            <tr key={s.id}>
              <td>
                {i + 1}. {s.label}
              </td>
              <td>{s.status === "waiting" ? "" : STATION_STATUS[s.status].label}</td>
              <td />
              <td />
            </tr>
          ))}
        </tbody>
      </table>
      <h2>รายการตรวจ {r.tests.length} รายการ</h2>
      <table>
        <thead>
          <tr>
            <th>รหัส</th>
            <th>รายการ</th>
            <th>สิ่งส่งตรวจ</th>
            <th>ตรวจแล้ว</th>
          </tr>
        </thead>
        <tbody>
          {all
            .filter((t) => r.tests.includes(t.id))
            .map((t) => (
              <tr key={t.id}>
                <td>{t.code}</td>
                <td>{t.label}</td>
                <td>{t.specimen === "none" ? "-" : SPECIMENS[t.specimen]}</td>
                <td>☐</td>
              </tr>
            ))}
        </tbody>
      </table>
    </article>
  );
}
