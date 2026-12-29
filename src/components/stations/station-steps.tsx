import { finishedCount, STATION_STATUS, type Progress } from "@/lib/stations";
import styles from "./stations.module.css";

const describe = (s: Progress[number]) => `${s.label}: ${STATION_STATUS[s.status].label}`;

/** Small segments, one per station */
export function StationSteps({ progress }: { progress: Progress }) {
  return (
    <span className={styles.steps} title={progress.map(describe).join(", ")}>
      {progress.map((s) => (
        <i key={s.id} data-status={s.status} aria-hidden />
      ))}
      <span>
        {finishedCount(progress)}/{progress.length} จุด
      </span>
    </span>
  );
}

/** Numbered squares, for rows in a table */
export function StationDots({ progress }: { progress: Progress }) {
  return (
    <span
      className={styles.dots}
      role="img"
      aria-label={progress.map(describe).join(", ")}
    >
      {progress.map((s, i) => (
        <i key={s.id} data-status={s.status} title={describe(s)}>
          {i + 1}
        </i>
      ))}
    </span>
  );
}
