"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, ListChecks } from "lucide-react";
import { RecordsTable } from "@/components/records/records-table";
import { Panel } from "@/components/ui/panel";
import { StatCards } from "@/components/ui/stat-cards";
import { useRecords, useSettings } from "@/store/clinic-store";
import { QuickMenu } from "./quick-menu";
import { RegistrationForm } from "./registration-form";
import { ScanPanel } from "./scan-panel";
import styles from "./registration.module.css";

export function RegisterWorkspace() {
  const [continuous, setContinuous] = useState(useSettings().continuous);
  return (
    <>
      <div className={styles.stats}>
        <StatCards />
      </div>
      <div className={styles.workspace}>
        <RegistrationForm continuous={continuous} />
        <div className={styles.side}>
          <ScanPanel />
          <QuickMenu continuous={continuous} onContinuousChange={setContinuous} />
        </div>
        <RecentRegistrations />
      </div>
    </>
  );
}

function RecentRegistrations() {
  const records = useRecords();
  return (
    <Panel
      className={styles.recent}
      title="รายการลงทะเบียนล่าสุด"
      icon={ListChecks}
      action={
        <Link href="/patients" className={styles.more}>
          ดูทั้งหมด <ArrowRight size={16} aria-hidden />
        </Link>
      }
    >
      <RecordsTable records={records.slice(0, 5)} />
    </Panel>
  );
}
