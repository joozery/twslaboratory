"use client";

import { useDeferredValue, useMemo, useState } from "react";
import { TextField } from "@radix-ui/themes";
import { Building2, ClipboardList, Search, Users } from "lucide-react";
import { MetricCard, MetricGrid } from "@/components/ui/metric-card";
import { StatCard } from "@/components/ui/stat-cards";
import { formatNumber, thaiDayMonth, thaiMonth } from "@/lib/format";
import { buildReport, companyStats, previousMonth } from "@/lib/stats";
import { useCan, useTests, useVisits, useWorkDate } from "@/store/clinic-store";
import { MonthSelect, ReportExports } from "./report-controls";
import reportStyles from "./reports.module.css";
import styles from "./overview.module.css";

export function CompaniesView() {
  const records = useVisits();
  const catalog = useTests();
  const canSeePatients = useCan("patients");
  const workMonth = useWorkDate().slice(0, 7);
  const [picked, setPicked] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const search = useDeferredValue(query).trim().toLowerCase();
  const month = picked ?? workMonth;
  const isAll = month === "all";

  const companies = useMemo(() => companyStats(records, isAll ? "" : month), [records, month, isAll]);
  const before = useMemo(
    () => (isAll ? null : new Map(companyStats(records, previousMonth(month)).map((c) => [c.name, c.visits]))),
    [records, month, isAll],
  );
  const report = useMemo(() => buildReport(records, "company", month, catalog), [records, month, catalog]);

  const visits = companies.reduce((n, c) => n + c.visits, 0);
  const tests = companies.reduce((n, c) => n + c.tests, 0);
  const max = companies[0]?.visits ?? 1;
  const shown = companies.filter((c) => c.name.toLowerCase().includes(search));
  const period = isAll ? "ทุกเดือน" : thaiMonth(month);

  return (
    <div className={styles.page}>
      <div className={reportStyles.toolbar}>
        <TextField.Root
          className={styles.search}
          size="3"
          aria-label="ค้นหาบริษัท"
          placeholder="ค้นหาชื่อบริษัท"
          autoComplete="off"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        >
          <TextField.Slot>
            <Search size={18} aria-hidden />
          </TextField.Slot>
        </TextField.Root>
        <MonthSelect month={month} onChange={setPicked} />
        <ReportExports report={report} />
      </div>

      <dl className={styles.summary}>
        <StatCard highlight label="บริษัทที่ใช้บริการ" value={companies.length} icon={Building2} />
        <StatCard label="ผู้รับบริการ (ครั้ง)" value={visits} icon={Users} />
        <StatCard label="รายการตรวจ" value={tests} icon={ClipboardList} />
      </dl>

      <section aria-label="รายชื่อบริษัท">
        <h2 className={styles.heading}>
          บริษัท {period}
          <span>{`เรียงตามจำนวนผู้รับบริการ${canSeePatients ? " กดที่บริษัทเพื่อดูรายชื่อ" : ""}`}</span>
        </h2>
        {shown.length === 0 ? (
          <p className={styles.empty}>{search ? "ไม่พบบริษัทที่ค้นหา" : "ยังไม่มีข้อมูลในช่วงนี้"}</p>
        ) : (
          <MetricGrid wide>
            {shown.map((c) => (
              <MetricCard
                key={c.name}
                href={canSeePatients ? `/patients?company=${encodeURIComponent(c.name)}` : undefined}
                icon={Building2}
                title={c.name}
                value={c.visits}
                note={`${Math.round((c.visits / visits) * 100)}% ของทั้งหมด`}
                ratio={c.visits / max}
                foot={[
                  ["รายการตรวจ", formatNumber(c.tests)],
                  ["ล่าสุด", thaiDayMonth(c.lastDate)],
                  ...(before ? [["เดือนก่อน", formatNumber(before.get(c.name) ?? 0)] as [string, string]] : []),
                ]}
              />
            ))}
          </MetricGrid>
        )}
      </section>
    </div>
  );
}
