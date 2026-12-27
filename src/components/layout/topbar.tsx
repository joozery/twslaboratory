"use client";

import { usePathname } from "next/navigation";
import { MapPin } from "lucide-react";
import { DateField } from "@/components/ui/date-field";
import { useCan, useClinicStore, useSettings, useWorkDate } from "@/store/clinic-store";
import { AccountMenu } from "./account-menu";
import { DuplicateAlerts } from "./duplicate-alerts";
import { findNavItem } from "./nav-items";
import styles from "./layout.module.css";

const SYSTEM_PAGES = ["/users", "/settings", "/account"];

export function Topbar() {
  const page = findNavItem(usePathname());
  const store = useClinicStore();
  const workDate = useWorkDate();
  const { branch } = useSettings();
  const canSeePatients = useCan("patients");
  const Icon = page?.icon;
  return (
    <header className={styles.topbar}>
      {/* the illustration sheet has no picture for the system pages */}
      {page && Icon && SYSTEM_PAGES.includes(page.href) ? (
        <span aria-hidden className={styles.pageIcon}>
          <Icon size={24} strokeWidth={1.8} />
        </span>
      ) : (
        page && page.href !== "/" && <span aria-hidden className={styles.illustration} data-page={page.href} />
      )}
      <div className={styles.heading}>
        <h1>
          <span className={styles.longTitle}>{page?.label}</span>
          <span className={styles.shortTitle}>{page?.short ?? page?.label}</span>
        </h1>
        <p>{page?.description}</p>
      </div>
      <div className={styles.tools}>
        {!page?.noDate && (
          <div className={styles.workDate}>
            <DateField label="วันที่ตรวจ" value={workDate} onChange={store.setWorkDate} stacked />
          </div>
        )}
        <div className={styles.branch}>
          <MapPin size={18} aria-hidden />
          <span>
            <small>สาขา</small>
            {branch}
          </span>
        </div>
        {canSeePatients && <DuplicateAlerts />}
        <AccountMenu />
      </div>
    </header>
  );
}
