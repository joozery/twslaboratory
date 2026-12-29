import { useEffect, useRef, useState } from "react";
import { Barcode } from "@/components/ui/barcode";
import { bangkokNow, SEX_LABEL, thaiDate } from "@/lib/format";
import { barcodeOf } from "@/lib/records";
import { isRegistered, progressOf, STATION_STATUS } from "@/lib/stations";
import { SPECIMENS } from "@/lib/tests";
import type { VisitRecord } from "@/lib/types";
import { useAllStations, useSettings, useTests } from "@/store/clinic-store";
import { STICKER_LOGO } from "./label";
import styles from "./referral-sheet.module.css";

const TICKS = { done: "[ ✓ ]", skipped: "[ - ]", active: "[   ]", waiting: "[   ]" } as const;

/** How much a sheet must shrink to stay on one page; null until measured. Put `ref` on the sheet that is on screen. */
export function useOnePage() {
  const ref = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState<number | null>(null);
  useEffect(() => {
    let stopped = false;
    document.fonts.ready.then(() => {
      const page = ref.current;
      if (stopped || !page) return;
      const { paddingTop, paddingBottom } = getComputedStyle(page);
      const room = page.clientHeight - parseFloat(paddingTop) - parseFloat(paddingBottom);
      const height = page.firstElementChild!.getBoundingClientRect().height;
      setZoom(height <= room + 1 ? 1 : (room * 0.985) / height);
    });
    return () => void (stopped = true);
  }, []);
  return { ref, zoom };
}

type Props = { record: VisitRecord; zoom: number | null; ref?: React.Ref<HTMLDivElement> };

/** The A4 page a person carries from station to station. Always one page. */
export function ReferralSheet({ record: r, zoom, ref }: Props) {
  const { orgName } = useSettings();
  const all = useTests();
  const progress = progressOf(useAllStations(), r);
  const tests = all.filter((t) => r.tests.includes(t.id));
  const now = bangkokNow();
  const [year, month, day] = now.date.split("-");
  const code = barcodeOf(r);
  const details: [label: string, value: string, wide?: boolean][] = [
    ["ชื่อ-นามสกุล", r.name, true],
    ["HN / รหัสพนักงาน", r.hn],
    ["หน่วยงาน / แผนก", r.department],
    ["อายุ / เพศ", `${r.age === null ? "-" : `${r.age} ปี`} · ${r.sex ? SEX_LABEL[r.sex] : "ไม่ระบุ"}`],
    ["สถานะลงทะเบียน", isRegistered(r) ? "ลงทะเบียนแล้ว" : "ยังไม่ลงทะเบียน"],
    ["หมายเหตุ", r.note, true],
    ["วันที่ตรวจ", thaiDate(r.date)],
  ];
  return (
    <div ref={ref} className={styles.page}>
      <article className={styles.sheet} style={{ zoom: zoom ?? 1 }}>
        <header>
          {/* eslint-disable-next-line @next/next/no-img-element -- printed at once, so it must not load lazily */}
          <img src={STICKER_LOGO} alt="" />
          <div>
            <h1>{orgName}</h1>
            <p>ใบนำทางตรวจสุขภาพประจำจุดตรวจ (Checkup Routing Slip)</p>
            <p className={styles.company}>หน่วยงาน / บริษัท: {r.company || "-"}</p>
          </div>
          <div className={styles.barcode}>
            <Barcode value={code} />
            <b>{code}</b>
            <small>
              พิมพ์เมื่อ: {day}/{month}/{Number(year) + 543} {now.time}
            </small>
          </div>
        </header>

        <section className={styles.person}>
          <h2>ข้อมูลผู้เข้ารับการตรวจสุขภาพ</h2>
          <dl>
            {details.map(([label, value, wide]) => (
              <div key={label} data-wide={wide}>
                <dt>{label}: </dt>
                <dd>{value || "-"}</dd>
              </div>
            ))}
          </dl>
        </section>

        <h2>รายการจุดตรวจ ({progress.length} จุดตรวจ) — สำหรับลงนาม / เช็คผ่านแต่ละจุด</h2>
        <table className={styles.stations}>
          <colgroup>
            <col style={{ width: "7%" }} />
            <col />
            <col style={{ width: "23%" }} />
            <col style={{ width: "20%" }} />
          </colgroup>
          <thead>
            <tr>
              <th className={styles.center}>ลำดับ</th>
              <th>จุดตรวจ</th>
              <th>สถานะปัจจุบัน</th>
              <th className={styles.center}>ลงชื่อเจ้าหน้าที่</th>
            </tr>
          </thead>
          <tbody>
            {progress.map((s, i) => (
              <tr key={s.id}>
                <td className={styles.center}>{i + 1}</td>
                <td>
                  <b>
                    จุดที่ {i + 1}: {s.label}
                  </b>
                  {s.detail && <small>{s.detail}</small>}
                </td>
                <td className={styles.status}>{`${TICKS[s.status]} ${STATION_STATUS[s.status].label}`}</td>
                <td className={`${styles.center} ${styles.sign}`}>...........................</td>
              </tr>
            ))}
          </tbody>
        </table>

        <h2>รายการตรวจทางห้องปฏิบัติการและตรวจพิเศษ ({tests.length} รายการ)</h2>
        <table>
          <colgroup>
            <col style={{ width: "6%" }} />
            <col style={{ width: "16%" }} />
            <col />
            <col style={{ width: "27%" }} />
          </colgroup>
          <thead>
            <tr>
              <th className={styles.center}>#</th>
              <th>รหัส</th>
              <th>รายการตรวจ</th>
              <th>สิ่งส่งตรวจ / หลอด</th>
            </tr>
          </thead>
          <tbody>
            {tests.map((t, i) => (
              <tr key={t.id}>
                <td className={styles.center}>{i + 1}</td>
                <td className={styles.code}>{t.code}</td>
                <td>{t.label}</td>
                <td className={styles.specimen}>{t.specimen === "none" ? "ทั่วไป" : SPECIMENS[t.specimen]}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <footer>
          <span>กรุณานำใบนำทางนี้ส่งคืนที่จุดลงทะเบียนเมื่อตรวจครบทุกจุด</span>
          <span>ลงชื่อผู้รับบริการ: ..................................................</span>
        </footer>
      </article>
    </div>
  );
}
