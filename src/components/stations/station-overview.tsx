"use client";

import Link from "next/link";
import { Plus } from "lucide-react";
import * as m from "motion/react-m";
import { rise } from "@/components/motion/variants";
import { DateField } from "@/components/ui/date-field";
import { isFinished, stationsOn, statusOf } from "@/lib/stations";
import type { VisitRecord } from "@/lib/types";
import { useAllStations, useCan } from "@/store/clinic-store";
import styles from "./stations.module.css";

/** How far the people of one day have come, station by station */
export function StationOverview({ records, date, onDate }: { records: VisitRecord[]; date: string; onDate: (date: string) => void }) {
  const stations = stationsOn(useAllStations(), date);
  const isAdmin = useCan("admin");
  return (
    <m.section variants={rise} aria-labelledby="stations-title">
      <div className={styles.overviewHead}>
        <h2 id="stations-title">ภาพรวมจุดตรวจ</h2>
        <span>· {stations.length} จุดตรวจ ·</span>
        <DateField label="วันที่ตรวจ" value={date} onChange={onDate} />
        {isAdmin && (
          <Link href="/settings#stations" className={styles.manage}>
            <Plus size={14} aria-hidden /> เพิ่มจุดตรวจ
          </Link>
        )}
      </div>
      <ul className={styles.overview} tabIndex={0} aria-label="จุดตรวจทั้งหมด">
        {stations.map(({ id, label }) => {
          const statuses = records.map((r) => statusOf(r, id));
          const done = statuses.filter(isFinished).length;
          const active = statuses.filter((s) => s === "active").length;
          const percent = records.length ? Math.round((done / records.length) * 100) : 0;
          return (
            <li key={id}>
              <p>
                {label}
                <span>{percent}%</span>
              </p>
              <div>
                <b>{done}</b> เสร็จ
                <span>
                  รอ {records.length - done - active} · กำลัง {active}
                </span>
              </div>
              <i aria-hidden>
                <i style={{ width: `${percent}%` }} />
              </i>
            </li>
          );
        })}
      </ul>
    </m.section>
  );
}
