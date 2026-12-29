import { memo, useEffect, useRef, useState } from "react";
import { bangkokNow, formatNumber, thaiDate } from "@/lib/format";
import { barcodeOf } from "@/lib/records";
import { isRegistered, STATION_STATUS, stationsOn, statusOf } from "@/lib/stations";
import { testCode } from "@/lib/tests";
import type { VisitRecord } from "@/lib/types";
import { useAllStations, useSettings, useTests } from "@/store/clinic-store";
import { STICKER_LOGO } from "./label";
import styles from "./people-sheet.module.css";

export type Turn = "portrait" | "landscape";

/** Percent of the width per column, fixed so that a row is equally tall on every page. The last one is shared by the stations. */
const COLUMNS: Record<Turn, number[]> = {
  portrait: [3.8, 15.8, 11.5, 11.4, 11, 11.5, 35],
  landscape: [3, 12, 14, 15, 9, 17, 30],
};
const PAGE_MM: Record<Turn, number> = { portrait: 297, landscape: 210 };
/** Page margins, the page number, and a little to spare */
const RESERVED_MM = 16 + 7 + 2;

/** The report cut into A4 pages, or null until the rows have been measured. Render `ruler` once, off screen, to measure them. */
export function usePeoplePages(records: VisitRecord[], filters: string, turn: Turn) {
  const ref = useRef<HTMLDivElement>(null);
  const [cuts, setCuts] = useState<{ turn: Turn; starts: number[] } | null>(null);
  const ready = cuts?.turn === turn;

  useEffect(() => {
    if (ready) return;
    let stopped = false;
    document.fonts.ready.then(() => {
      const el = ref.current;
      if (stopped || !el) return;
      const height = (selector: string) => el.querySelector(selector)!.getBoundingClientRect().height;
      const room = ((PAGE_MM[turn] - RESERVED_MM) * 96) / 25.4 - height("thead");
      const top = el.querySelector("table")!.getBoundingClientRect().top - el.getBoundingClientRect().top;
      const starts = [0];
      let used = top;
      el.querySelectorAll("tbody tr").forEach((row, i) => {
        const h = row.getBoundingClientRect().height;
        if (used + h > room && i > starts[starts.length - 1]) {
          starts.push(i);
          used = 0;
        }
        used += h;
      });
      setCuts({ turn, starts });
    });
    return () => void (stopped = true);
  }, [ready, turn]);

  const all = { records, filters, turn };
  if (!ready) {
    const ruler = (
      <div ref={ref} className={styles.ruler} data-turn={turn} aria-hidden>
        <PeopleSheet {...all} from={0} to={records.length} />
      </div>
    );
    return { ruler, pages: null, count: 0 };
  }
  const { starts } = cuts;
  const pages = starts.map((from, i) => (
    <section key={from} className={styles.page} data-turn={turn}>
      <PeopleSheet {...all} from={from} to={starts[i + 1] ?? records.length} />
      <footer>
        หน้า {i + 1} / {starts.length}
      </footer>
    </section>
  ));
  return { ruler: null, pages, count: starts.length };
}

type SheetProps = { records: VisitRecord[]; filters: string; turn: Turn; from: number; to: number };

/** People `from` up to `to`, with the heading on the first page */
const PeopleSheet = memo(function PeopleSheet({ records, filters, turn, from, to }: SheetProps) {
  const { orgName } = useSettings();
  const tests = useTests();
  const now = bangkokNow();
  const all = useAllStations();
  // people of different days can have different stations: a column for each, a dash where it does not apply
  const passes = new Map([...new Set(records.map((r) => r.date))].map((d) => [d, new Set(stationsOn(all, d).map((s) => s.id))]));
  const stations = all.filter((s) => [...passes.values()].some((ids) => ids.has(s.id)));
  const wording = stations.length > 5 ? "short" : "label";
  const registered = records.filter(isRegistered).length;
  const companies = new Set(records.map((r) => r.company));
  const dates = new Set(records.map((r) => r.date));
  const [company] = companies;
  const [date] = dates;
  return (
    <article className={styles.sheet}>
      {from === 0 && (
      <header>
        {/* eslint-disable-next-line @next/next/no-img-element -- printed at once, so it must not load lazily */}
        <img src={STICKER_LOGO} alt="" />
        <div>
          <h1>{orgName}</h1>
          <p>รายงานผู้เข้ารับบริการและสถานะการลงทะเบียน</p>
          <p className={styles.company}>บริษัทที่ตรวจ: {companies.size === 1 ? company || "-" : `${companies.size} บริษัท`}</p>
          <p className={styles.filters}>เงื่อนไขรายงาน: {filters}</p>
        </div>
        <div>
          <p>
            พิมพ์เมื่อ: {thaiDate(now.date)} {now.time}
          </p>
          {dates.size === 1 && <p>วันที่ตรวจ: {thaiDate(date)}</p>}
          <p>
            <b>
              รวม {formatNumber(records.length)} ราย · ลงทะเบียนแล้ว {formatNumber(registered)} · ยังไม่ลงทะเบียน{" "}
              {formatNumber(records.length - registered)}
            </b>
          </p>
        </div>
      </header>
      )}
      <table>
        <colgroup>
          {[...COLUMNS[turn].slice(0, -1), ...stations.map(() => COLUMNS[turn].at(-1)! / stations.length)].map((width, i) => (
            <col key={i} style={{ width: `${width}%` }} />
          ))}
        </colgroup>
        <thead>
          <tr>
            <th>#</th>
            <th>บาร์โค้ด / HN</th>
            <th>ชื่อ-สกุล</th>
            <th>หน่วยงาน</th>
            <th>สถานะ</th>
            <th>รายการตรวจ</th>
            {stations.map((s) => (
              <th key={s.id} className={styles.station} data-upright={stations.length > 6 || undefined}>
                <span>{s.label}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {records.slice(from, to).map((r, i) => {
            return (
              <tr key={r.id}>
                <td>{from + i + 1}</td>
                <td className={styles.code}>
                  <b>{barcodeOf(r)}</b>
                  <small>HN: {r.hn || "-"}</small>
                </td>
                <td>
                  <b>{r.name}</b>
                </td>
                <td>
                  {r.department || "-"}
                  {companies.size > 1 && <small>{r.company}</small>}
                </td>
                <td className={styles.state}>
                  {isRegistered(r) ? "ลงทะเบียนแล้ว" : "ยังไม่ลงทะเบียน"}
                  {dates.size > 1 && <small>{thaiDate(r.date)}</small>}
                </td>
                <td className={styles.tests}>{r.tests.map((t) => testCode(tests, t)).join(", ") || "-"}</td>
                {stations.map((s) => {
                  const status = passes.get(r.date)?.has(s.id) ? statusOf(r, s.id) : undefined;
                  return (
                    <td key={s.id} className={styles.station} data-status={status}>
                      {status ? STATION_STATUS[status][wording] : "-"}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </article>
  );
});
