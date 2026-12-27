import { BarList } from "@/components/charts/bar-list";
import { ColumnChart } from "@/components/charts/column-chart";
import { addDays, thaiDate, thaiMonth } from "@/lib/format";
import { dailyCounts, monthlyCounts, type Report, type ReportKind } from "@/lib/stats";
import type { VisitRecord } from "@/lib/types";

type Props = { kind: ReportKind; month: string; report: Report; records: VisitRecord[]; today: string };

export const chartTitle = (kind: ReportKind, month: string) =>
  ({
    daily: month === "all" ? "ผู้รับบริการ 31 วันล่าสุด" : "ผู้รับบริการแต่ละวัน",
    monthly: "ผู้รับบริการ 12 เดือนล่าสุด",
    company: "ผู้รับบริการแต่ละบริษัท",
    test: "จำนวนครั้งแต่ละรายการตรวจ",
  })[kind];

export function ReportChart({ kind, month, report, records, today }: Props) {
  if (kind === "daily") {
    const { end, days } = dayRange(month, today);
    return (
      <ColumnChart
        unit="ครั้ง"
        activeKey={today}
        data={dailyCounts(records, end, days).map((d) => ({
          key: d.date,
          label: String(Number(d.date.slice(8))),
          title: thaiDate(d.date),
          value: d.count,
        }))}
      />
    );
  }
  if (kind === "monthly") {
    return (
      <ColumnChart
        unit="ครั้ง"
        activeKey={today.slice(0, 7)}
        data={monthlyCounts(records, today.slice(0, 7), 12).map((m) => ({
          key: m.month,
          label: thaiMonth(m.month, true),
          title: thaiMonth(m.month),
          value: m.count,
        }))}
      />
    );
  }
  // company rows are [name, visits, tests]; test rows are [name, category, count]
  const column = kind === "company" ? 1 : 2;
  const data = report.rows.map((r): [string, number] => [String(r[0]), Number(r[column])]);
  return <BarList data={data.sort((a, b) => b[1] - a[1])} />;
}

/** The whole month, or up to today for the current one */
function dayRange(month: string, today: string) {
  if (month === "all") return { end: today, days: 31 };
  const lastDay = addDays(`${addDays(`${month}-01`, 31).slice(0, 7)}-01`, -1);
  const end = month === today.slice(0, 7) ? today : lastDay;
  return { end, days: Number(end.slice(8)) };
}
