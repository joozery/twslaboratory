"use client";

import { Panel } from "@/components/ui/panel";
import { SectionHead } from "@/components/ui/section-head";
import { bangkokNow } from "@/lib/format";
import { finishedCount, progressOf, STATION_STATUS, type StationStatus } from "@/lib/stations";
import type { VisitRecord } from "@/lib/types";
import { useSave } from "@/lib/use-save";
import { useAllStations, useClinicStore } from "@/store/clinic-store";
import styles from "./stations.module.css";

const STATUSES = Object.keys(STATION_STATUS) as StationStatus[];

/** Every click is saved at once; other computers see it at their next check, within 10 seconds */
export function StationBoard({ record }: { record: VisitRecord }) {
  const store = useClinicStore();
  const { saving, error, save } = useSave();
  const progress = progressOf(useAllStations(), record);
  return (
    <Panel>
      <SectionHead title={`สถานะจุดตรวจแบบเรียลไทม์ (${progress.length} จุดตรวจ)`} note="คลิกเปลี่ยนสถานะแต่ละจุด เครื่องอื่นเห็นภายใน 10 วินาที">
        <span className={styles.count}>
          ความคืบหน้า: {finishedCount(progress)} / {progress.length} จุด
        </span>
      </SectionHead>
      <ul className={styles.board} aria-busy={saving}>
        {progress.map(({ id, label, status: now }, i) => {
          const mark = record.stations[id];
          return (
            <li key={id}>
              <h3>
                {i + 1}. {label}
              </h3>
              <span className={styles.status} data-status={now}>
                {STATION_STATUS[now].label}
              </span>
              {mark && mark.status !== "waiting" && (
                <span className={styles.by}>
                  {mark.by} · {bangkokNow(new Date(mark.at)).time}
                </span>
              )}
              <div role="group" aria-label={`สถานะ ${label}`}>
                {STATUSES.map((status) => (
                  <button
                    key={status}
                    type="button"
                    aria-pressed={now === status}
                    onClick={() => now !== status && save(() => store.setStation(record.id, id, status))}
                  >
                    {STATION_STATUS[status].short}
                  </button>
                ))}
              </div>
            </li>
          );
        })}
      </ul>
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
    </Panel>
  );
}
