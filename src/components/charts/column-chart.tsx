"use client";

import { Tooltip } from "@radix-ui/themes";
import * as m from "motion/react-m";
import { formatNumber } from "@/lib/format";
import styles from "./charts.module.css";

type Point = { key: string; label: string; title: string; value: number };

type Props = { data: Point[]; unit: string; activeKey?: string };

/** Single-series columns. Labels only the peak and the active column; the tooltip has the rest. */
export function ColumnChart({ data, unit, activeKey }: Props) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const peak = data.findIndex((d) => d.value === max);
  return (
    <ul className={styles.columns}>
      {data.map((d, i) => {
        const text = `${d.title}: ${formatNumber(d.value)} ${unit}`;
        return (
          <Tooltip key={d.key} content={text} delayDuration={0}>
            <li tabIndex={0} aria-label={text} data-active={d.key === activeKey || undefined}>
              <span className={styles.plot}>
                {(i === peak || d.key === activeKey) && <b>{formatNumber(d.value)}</b>}
                <m.i
                  initial={{ height: "0%" }}
                  animate={{ height: `${(d.value / max) * 82}%` }}
                  transition={{ duration: 0.5, delay: i * 0.015, ease: [0.22, 1, 0.36, 1] }}
                />
              </span>
              <span className={styles.tick} data-minor={(data.length - 1 - i) % 2 ? true : undefined}>
                {d.label}
              </span>
            </li>
          </Tooltip>
        );
      })}
    </ul>
  );
}
