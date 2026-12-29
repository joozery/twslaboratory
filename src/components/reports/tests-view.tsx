"use client";

import { useMemo, useState } from "react";
import {
  Bean, Bone, Candy, ClipboardList, Droplet, Droplets, Ear, Eye, FlaskConical, FlaskRound, Gauge, HeartPulse, Pill,
  Stethoscope, TestTube, Users, Wind, type LucideIcon,
} from "lucide-react";
import { MetricCard, MetricGrid } from "@/components/ui/metric-card";
import { StatCard } from "@/components/ui/stat-cards";
import { formatNumber, thaiDayMonth, thaiMonth } from "@/lib/format";
import { buildReport, countTests, previousMonth } from "@/lib/stats";
import { CATEGORY_LABEL, type TestCategory, type TestId } from "@/lib/tests";
import { useClinicStore, useTests, useVisits, useWorkDate } from "@/store/clinic-store";
import { MonthSelect, ReportExports } from "./report-controls";
import reportStyles from "./reports.module.css";
import styles from "./overview.module.css";

const ICONS: Partial<Record<TestId, LucideIcon>> = {
  cbc: Droplet, fbs: Candy, hba1c: Gauge, "bun-cr": Bean, lipid: Droplets, liver: FlaskRound, ua: TestTube, drug: Pill,
  xray: Bone, physical: Stethoscope, vision: Eye, hearing: Ear, lung: Wind, ekg: HeartPulse,
};
const CATEGORIES: TestCategory[] = ["lab", "general"];

export function TestsView() {
  const { today } = useClinicStore();
  const records = useVisits();
  const catalog = useTests();
  const date = useWorkDate();
  const [picked, setPicked] = useState<string | null>(null);
  const month = picked ?? date.slice(0, 7);
  const isAll = month === "all";

  const period = useMemo(() => countTests(records, isAll ? "" : month), [records, month, isAll]);
  const before = useMemo(() => (isAll ? null : countTests(records, previousMonth(month))), [records, month, isAll]);
  const day = useMemo(() => countTests(records, date), [records, date]);
  const report = useMemo(() => buildReport(records, "test", month, catalog), [records, month, catalog]);

  const dayLabel = date === today ? "วันนี้" : thaiDayMonth(date);
  const max = Math.max(1, ...period.counts.values());

  return (
    <div className={styles.page}>
      <div className={reportStyles.toolbar}>
        <MonthSelect month={month} onChange={setPicked} />
        <ReportExports report={report} />
      </div>

      <dl className={styles.summary}>
        <StatCard
          highlight
          label={`ตรวจทั้งหมด ${isAll ? "ทุกเดือน" : thaiMonth(month)} (ครั้ง)`}
          value={period.total}
          icon={ClipboardList}
        />
        <StatCard label="ผู้รับบริการในช่วงนี้" value={period.people} icon={Users} />
        <StatCard label={`รายการตรวจ${dayLabel}`} value={day.total} icon={FlaskConical} />
      </dl>

      {CATEGORIES.map((category) => {
        const tests = catalog.filter((t) => t.category === category);
        const total = tests.reduce((n, t) => n + (period.counts.get(t.id) ?? 0), 0);
        return (
          <section key={category} aria-label={CATEGORY_LABEL[category]}>
            <h2 className={styles.heading}>
              {CATEGORY_LABEL[category]}
              <span>
                {tests.length} รายการ ตรวจ {formatNumber(total)} ครั้ง
              </span>
            </h2>
            <MetricGrid>
              {tests.map((t) => {
                const count = period.counts.get(t.id) ?? 0;
                return (
                  <MetricCard
                    key={t.id}
                    icon={ICONS[t.id] ?? FlaskConical}
                    title={t.label}
                    value={count}
                    note={period.people ? `${Math.round((count / period.people) * 100)}% ของผู้รับบริการ` : undefined}
                    ratio={count / max}
                    foot={[
                      [dayLabel, formatNumber(day.counts.get(t.id) ?? 0)],
                      ...(before ? [["เดือนก่อน", formatNumber(before.counts.get(t.id) ?? 0)] as [string, string]] : []),
                    ]}
                  />
                );
              })}
            </MetricGrid>
          </section>
        );
      })}
    </div>
  );
}
