"use client";

import { useMemo } from "react";
import { Building2, CalendarDays, ClipboardList, Users, type LucideIcon } from "lucide-react";
import * as m from "motion/react-m";
import { AnimatedNumber } from "@/components/motion/animated-number";
import { rise } from "@/components/motion/variants";
import { thaiDayMonth } from "@/lib/format";
import { dailyCounts } from "@/lib/stats";
import { useClinicStore, useRecords, useStats, useWorkDate } from "@/store/clinic-store";
import styles from "./stat-cards.module.css";

type CardProps = { label: string; value: number; icon: LucideIcon; highlight?: boolean; children?: React.ReactNode };

/** One figure; must sit inside a <dl> */
export function StatCard({ label, value, icon: Icon, highlight, children }: CardProps) {
  return (
    <m.div variants={rise} className={styles.card} data-highlight={highlight || undefined}>
      <span className={styles.icon}>
        <Icon size={26} strokeWidth={1.8} aria-hidden />
      </span>
      <div>
        <dt>{label}</dt>
        <dd><AnimatedNumber value={value} /></dd>
      </div>
      {children}
    </m.div>
  );
}

export function StatCards() {
  const { today } = useClinicStore();
  const records = useRecords();
  const date = useWorkDate();
  const stats = useStats();
  const recent = useMemo(() => dailyCounts(records, date, 8), [records, date]);
  const max = Math.max(1, ...recent.map((d) => d.count));
  const day = date === today ? "วันนี้" : ` ${thaiDayMonth(date)}`;
  const month = date.slice(0, 7) === today.slice(0, 7) ? "เดือนนี้" : "ในเดือนที่เลือก";

  return (
    <dl className={styles.grid}>
      <StatCard highlight label={`ผู้รับบริการ${day}`} value={stats.dayPeople} icon={Users} />
      <StatCard label={`รายการตรวจ${day}`} value={stats.dayTests} icon={ClipboardList} />
      <StatCard label={`ผู้รับบริการ${month}`} value={stats.monthPeople} icon={CalendarDays}>
        <span className={styles.spark} title="ผู้รับบริการ 8 วันล่าสุด" aria-hidden>
          {recent.map((d) => (
            <i key={d.date} style={{ height: `${(d.count / max) * 100}%` }} />
          ))}
        </span>
      </StatCard>
      <StatCard label={`บริษัทที่รับบริการ${month}`} value={stats.monthCompanies} icon={Building2} />
    </dl>
  );
}
