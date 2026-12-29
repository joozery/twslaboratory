"use client";

import { useMemo } from "react";
import { Building2, CalendarDays, ChartColumn, ClipboardList, Users } from "lucide-react";
import { BarList } from "@/components/charts/bar-list";
import { ColumnChart } from "@/components/charts/column-chart";
import { Panel } from "@/components/ui/panel";
import { StatCard } from "@/components/ui/stat-cards";
import { thaiDate, thaiDayMonth, thaiMonth } from "@/lib/format";
import { dailyCounts } from "@/lib/stats";
import { CATEGORY_LABEL, type TestCategory } from "@/lib/tests";
import { useStats, useTests, useVisits, useWorkDate } from "@/store/clinic-store";
import { TodayHero } from "./today-hero";
import styles from "./dashboard.module.css";

const CATEGORIES: TestCategory[] = ["lab", "general"];

export function Dashboard() {
  const records = useVisits();
  const tests = useTests();
  const date = useWorkDate();
  const stats = useStats();
  const daily = useMemo(
    () =>
      dailyCounts(records, date, 14).map((d) => ({
        key: d.date,
        label: thaiDayMonth(d.date),
        title: thaiDate(d.date),
        value: d.count,
      })),
    [records, date],
  );
  const month = thaiMonth(date.slice(0, 7));
  const maxTests = Math.max(1, ...stats.testCounts.values());

  return (
    <div className={styles.dashboard}>
      <TodayHero previousDay={daily[daily.length - 2].value} />
      <dl className={styles.tiles}>
        <StatCard label={`ผู้รับบริการ ${month}`} value={stats.monthPeople} icon={CalendarDays} />
        <StatCard label={`บริษัท ${month}`} value={stats.monthCompanies} icon={Building2} />
        <StatCard label="ผู้รับบริการสะสมทั้งหมด" value={stats.total} icon={Users} />
      </dl>

      <Panel title="ผู้รับบริการ 14 วันล่าสุด" icon={ChartColumn} className={styles.trend}>
        <ColumnChart data={daily} unit="คน" activeKey={date} />
      </Panel>

      <Panel title="บริษัทที่ใช้บริการมากที่สุด" icon={Building2} className={styles.companies}>
        <BarList data={stats.companyCounts.slice(0, 6)} />
      </Panel>

      <Panel title={`รายการตรวจ ${month}`} icon={ClipboardList} className={styles.tests}>
        <div className={styles.categories}>
          {CATEGORIES.map((category) => (
            <div key={category}>
              <h3>{CATEGORY_LABEL[category]}</h3>
              <BarList
                max={maxTests}
                data={tests
                  .filter((t) => t.category === category)
                  .map((t): [string, number] => [t.label, stats.testCounts.get(t.id) ?? 0])
                  .sort((a, b) => b[1] - a[1])
                  .slice(0, 8)}
              />
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}
