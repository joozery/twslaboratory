"use client";

import { useDeferredValue, useMemo, useState } from "react";
import * as m from "motion/react-m";
import { rise } from "@/components/motion/variants";
import { RiskLink } from "@/components/stations/risk-link";
import { StationSteps } from "@/components/stations/station-steps";
import { PillTabs } from "@/components/ui/pill-tabs";
import { barcodeOf, searchRecords } from "@/lib/records";
import { isRegistered, progressOf } from "@/lib/stations";
import type { VisitRecord } from "@/lib/types";
import { useAllStations } from "@/store/clinic-store";
import styles from "./workspace.module.css";

const VIEWS = { all: "ทั้งหมด", registered: "ลงทะเบียน", waiting: "ยังไม่ลงฯ" } as const;
type View = keyof typeof VIEWS;

type Props = { records: VisitRecord[]; query: string; selected: string | null; onSelect: (id: string) => void };

/** Everyone on the list of the working date */
export function PatientList({ records, query, selected, onSelect }: Props) {
  const stations = useAllStations();
  const [view, setView] = useState<View>("all");
  const deferredQuery = useDeferredValue(query);
  const shown = useMemo(
    () => searchRecords(records, deferredQuery).filter((r) => view === "all" || isRegistered(r) === (view === "registered")),
    [records, deferredQuery, view],
  );

  return (
    <m.section variants={rise} className={styles.list} aria-labelledby="list-title">
      <div className={styles.listHead}>
        <h2 id="list-title">
          รายชื่อผู้เข้ารับการตรวจ <span>{shown.length} ราย</span>
        </h2>
        <PillTabs
          label="การลงทะเบียน"
          value={view}
          options={(Object.keys(VIEWS) as View[]).map((v) => ({ value: v, label: VIEWS[v] }))}
          onChange={setView}
        />
      </div>
      {shown.length ? (
        <ul>
          {shown.map((r) => (
            <li key={r.id} data-selected={r.id === selected || undefined}>
              <button type="button" className={styles.pick} aria-current={r.id === selected || undefined} onClick={() => onSelect(r.id)}>
                <span className={styles.who}>
                  <b>{r.name}</b>
                  <small data-waiting={!isRegistered(r) || undefined}>{isRegistered(r) ? "ลงทะเบียนแล้ว" : "ยังไม่ลงทะเบียน"}</small>
                </span>
                <small>{[barcodeOf(r), r.hn && `HN ${r.hn}`, r.department].filter(Boolean).join(" · ")}</small>
                <StationSteps progress={progressOf(stations, r)} />
              </button>
              <div className={styles.risk}>
                <span>ปัจจัยเสี่ยง 5 หมวด</span>
                <RiskLink small />
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className={styles.none}>{records.length ? "ไม่พบรายชื่อตามเงื่อนไขนี้" : "ยังไม่มีรายชื่อในวันที่เลือก"}</p>
      )}
    </m.section>
  );
}
