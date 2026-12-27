"use client";

import { useId } from "react";
import * as m from "motion/react-m";
import { slide } from "@/components/motion/variants";
import { formatNumber } from "@/lib/format";
import styles from "./pill-tabs.module.css";

type Props<T extends string> = {
  label: string;
  value: T;
  options: { value: T; label: string; count?: number }[];
  onChange: (value: T) => void;
};

export function PillTabs<T extends string>({ label, value, options, onChange }: Props<T>) {
  const id = useId();
  return (
    <div className={styles.tabs} role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
          {o.value === value && (
            <m.i layoutId={id} layoutDependency={value} transition={slide} className={styles.pill} aria-hidden />
          )}
          {o.label}
          {o.count !== undefined && <span>{formatNumber(o.count)}</span>}
        </button>
      ))}
    </div>
  );
}
