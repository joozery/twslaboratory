"use client";

import { CalendarDays } from "lucide-react";
import { thaiDate } from "@/lib/format";
import styles from "./ui.module.css";

type Props = { label: string; value: string; onChange: (iso: string) => void; stacked?: boolean };

/** Native date picker underneath (free, accessible, works on phones), Thai Buddhist-era date on top */
export function DateField({ label, value, onChange, stacked }: Props) {
  return (
    <div className={styles.date} data-stacked={stacked || undefined}>
      <CalendarDays size={18} aria-hidden />
      <span aria-hidden>
        {stacked && <small>{label}</small>}
        {thaiDate(value)}
      </span>
      <input
        type="date"
        aria-label={label}
        value={value}
        onChange={(e) => e.target.value && onChange(e.target.value)}
        onClick={(e) => e.currentTarget.showPicker?.()}
      />
    </div>
  );
}
