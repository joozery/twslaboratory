"use client";

import { useDeferredValue, useMemo, useState } from "react";
import { TextField } from "@radix-ui/themes";
import { Building2, ClipboardCheck, Search, Users } from "lucide-react";
import { MetricCard, MetricGrid } from "@/components/ui/metric-card";
import { StatCard } from "@/components/ui/stat-cards";
import { formatNumber, thaiDate, thaiMonth } from "@/lib/format";
import { companyGroups, companyGroupsReport } from "@/lib/stats";
import { useAllStations, useRecords } from "@/store/clinic-store";
import { MonthSelect, ReportExports } from "./report-controls";
import reportStyles from "./reports.module.css";
import styles from "./overview.module.css";

/** For staff: every company with a list, people who have not come yet included. Each opens its own report. */
export function CompanyGroups({ initialMonth }: { initialMonth?: string }) {
  const records = useRecords();
  const stations = useAllStations();
  const [month, setMonth] = useState(initialMonth ?? "all");
  const [query, setQuery] = useState("");
  const search = useDeferredValue(query).trim().toLowerCase();

  const groups = useMemo(() => companyGroups(records, stations, month === "all" ? "" : month), [records, stations, month]);
  const shown = groups.filter((g) => g.name.toLowerCase().includes(search));
  const period = month === "all" ? "ทุกเดือน" : thaiMonth(month);
  const sum = (key: "people" | "registered") => groups.reduce((n, g) => n + g[key], 0);

  const linkTo = (name: string) => `/companies?${new URLSearchParams({ name, ...(month !== "all" && { month }) })}`;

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
        <MonthSelect month={month} records={records} onChange={setMonth} />
        <ReportExports report={companyGroupsReport(shown, period)} />
      </div>

      <dl className={styles.summary}>
        <StatCard highlight label="บริษัท" value={groups.length} icon={Building2} />
        <StatCard label="รายชื่อทั้งหมด" value={sum("people")} icon={Users} />
        <StatCard label="ลงทะเบียนแล้ว" value={sum("registered")} icon={ClipboardCheck} />
      </dl>

      <section aria-label="รายชื่อบริษัท">
        <h2 className={styles.heading}>
          บริษัท {period}
          <span>กดที่บริษัทเพื่อดูรายชื่อและรายงาน</span>
        </h2>
        {shown.length === 0 ? (
          <p className={styles.empty}>{search ? "ไม่พบบริษัทที่ค้นหา" : "ยังไม่มีข้อมูลในช่วงนี้"}</p>
        ) : (
          <MetricGrid wide>
            {shown.map((g) => (
              <MetricCard
                key={g.name}
                href={linkTo(g.name)}
                icon={Building2}
                title={g.name}
                value={g.people}
                unit="ราย"
                note={`ลงทะเบียนแล้ว ${Math.floor((g.registered / g.people) * 100)}%`}
                ratio={g.registered / g.people}
                foot={[
                  ["ยังไม่ลงทะเบียน", formatNumber(g.people - g.registered)],
                  ["ครบทุกจุด", formatNumber(g.complete)],
                  ["ตรวจล่าสุด", thaiDate(g.lastDate)],
                ]}
              />
            ))}
          </MetricGrid>
        )}
      </section>
    </div>
  );
}
