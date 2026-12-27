import { BarFill } from "@/components/motion/bar-fill";
import { formatNumber } from "@/lib/format";
import styles from "./charts.module.css";

/** Horizontal bars where every row carries its own label and value */
export function BarList({ data, max }: { data: [label: string, value: number][]; max?: number }) {
  // pass max to keep several lists on the same scale
  const scale = Math.max(1, max ?? Math.max(...data.map(([, v]) => v)));
  if (!data.length) return <p className={styles.empty}>ยังไม่มีข้อมูลในช่วงนี้</p>;
  return (
    <ul className={styles.bars}>
      {data.map(([label, value]) => (
        <li key={label}>
          <span>{label}</span>
          <b>{formatNumber(value)}</b>
          <i aria-hidden>
            <BarFill ratio={value / scale} />
          </i>
        </li>
      ))}
    </ul>
  );
}
