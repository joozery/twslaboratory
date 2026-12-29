"use client";

import { useMemo, useState } from "react";
import { CalendarDays, ChartColumn, ClipboardList, TableProperties, TrendingUp, Users } from "lucide-react";
import { Panel } from "@/components/ui/panel";
import { PillTabs } from "@/components/ui/pill-tabs";
import { StatCard } from "@/components/ui/stat-cards";
import { formatNumber, thaiDayMonth } from "@/lib/format";
import { buildReport, periodSummary, REPORT_KINDS, type Report, type ReportKind } from "@/lib/stats";
import { useClinicStore, useTests, useVisits, useWorkDate } from "@/store/clinic-store";
import { chartTitle, ReportChart } from "./report-chart";
import { MonthSelect, ReportExports } from "./report-controls";
import styles from "./reports.module.css";

const KINDS = (Object.keys(REPORT_KINDS) as ReportKind[]).map((value) => ({ value, label: REPORT_KINDS[value] }));

export function ReportView() {
  const { today } = useClinicStore();
  const records = useVisits();
  const catalog = useTests();
  const workMonth = useWorkDate().slice(0, 7);
  const [kind, setKind] = useState<ReportKind>("daily");
  const [picked, setPicked] = useState<string | null>(null);
  // the monthly report always covers every month
  const month = kind === "monthly" ? "all" : (picked ?? workMonth);

  const report = useMemo(() => buildReport(records, kind, month, catalog), [records, kind, month, catalog]);
  const summary = useMemo(() => periodSummary(records, month === "all" ? "" : month), [records, month]);

  return (
    <div className={styles.page}>
      <div className={styles.toolbar}>
        <PillTabs label="ประเภทรายงาน" value={kind} options={KINDS} onChange={setKind} />
        {kind !== "monthly" && <MonthSelect month={month} onChange={setPicked} />}
        <ReportExports report={report} />
      </div>

      <dl className={styles.summary}>
        <StatCard highlight label="ผู้รับบริการ (ครั้ง)" value={summary.visits} icon={Users} />
        <StatCard label="รายการตรวจ" value={summary.tests} icon={ClipboardList} />
        <StatCard label="เฉลี่ยรายการต่อคน" value={summary.testsPerVisit} icon={TrendingUp} />
        <StatCard
          label={summary.busiest ? `วันที่คนมากที่สุด ${thaiDayMonth(summary.busiest.date)}` : "วันที่คนมากที่สุด"}
          value={summary.busiest?.count ?? 0}
          icon={CalendarDays}
        />
      </dl>

      <div className={styles.split}>
        <Panel title={chartTitle(kind, month)} icon={ChartColumn} className={styles.chart}>
          <ReportChart kind={kind} month={month} report={report} records={records} today={today} />
        </Panel>
        <Panel title={report.title} icon={TableProperties}>
          <ReportTable report={report} />
        </Panel>
      </div>
    </div>
  );
}

function ReportTable({ report }: { report: Report }) {
  if (!report.rows.length) return <p className={styles.empty}>ยังไม่มีข้อมูลในช่วงนี้</p>;
  const cells = (row: (string | number)[]) =>
    row.map((cell, i) => (
      <td key={i} data-number={typeof cell === "number" || undefined}>
        {typeof cell === "number" ? formatNumber(cell) : cell}
      </td>
    ));
  return (
    <div className={styles.scroll} tabIndex={0} role="region" aria-label={report.title}>
      <table className={styles.table}>
        <thead>
          <tr>
            {report.columns.map((c, i) => (
              <th key={c} data-number={typeof report.total?.[i] === "number" || undefined}>
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {report.rows.map((row) => (
            <tr key={row[0]}>{cells(row)}</tr>
          ))}
        </tbody>
        {report.total && (
          <tfoot>
            <tr>{cells(report.total)}</tr>
          </tfoot>
        )}
      </table>
    </div>
  );
}
