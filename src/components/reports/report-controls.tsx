"use client";

import { useMemo } from "react";
import { Button, Select } from "@radix-ui/themes";
import { FileSpreadsheet, Printer } from "lucide-react";
import { useRecordActions } from "@/components/records/record-actions";
import { exportReport } from "@/lib/export-excel";
import { thaiMonth } from "@/lib/format";
import type { Report } from "@/lib/stats";
import type { VisitRecord } from "@/lib/types";
import { useCan, useVisits } from "@/store/clinic-store";
import styles from "./reports.module.css";

type MonthProps = {
  /** YYYY-MM, or "all" */
  month: string;
  onChange: (month: string) => void;
  /** Whose months to offer; people who really came if left out */
  records?: VisitRecord[];
};

export function MonthSelect({ month, onChange, records: given }: MonthProps) {
  const visits = useVisits();
  const records = given ?? visits;
  const months = useMemo(() => {
    const set = new Set(records.map((r) => r.date.slice(0, 7)));
    if (month !== "all") set.add(month);
    return [...set].sort().reverse();
  }, [records, month]);
  return (
    <Select.Root size="3" value={month} onValueChange={onChange}>
      <Select.Trigger aria-label="เลือกเดือน" />
      <Select.Content position="popper">
        <Select.Item value="all">ทุกเดือน</Select.Item>
        {months.map((m) => (
          <Select.Item key={m} value={m}>
            {thaiMonth(m)}
          </Select.Item>
        ))}
      </Select.Content>
    </Select.Root>
  );
}

export function ReportExports({ report }: { report: Report }) {
  const { printReport } = useRecordActions();
  const canExport = useCan("export");
  return (
    <div className={styles.exports}>
      {canExport && (
        <Button size="3" variant="soft" onClick={() => exportReport(report)}>
          <FileSpreadsheet size={17} aria-hidden /> ส่งออก Excel
        </Button>
      )}
      <Button size="3" onClick={() => printReport(report)}>
        <Printer size={17} aria-hidden /> พิมพ์ / PDF
      </Button>
    </div>
  );
}
