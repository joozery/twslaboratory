"use client";

import { usePathname } from "next/navigation";
import { LogOut } from "lucide-react";
import { DateField } from "@/components/ui/date-field";
import { InstallButton } from "@/components/ui/install-button";
import { logout } from "@/lib/api";
import { postingLabel } from "@/lib/stations";
import { useCan, useClinicStore, useCurrentStations, useWorkDate } from "@/store/clinic-store";
import { useStations } from "@/store/station-store";
import { findNavItem } from "./nav-items";
import { StationDialog } from "./station-dialog";
import styles from "./layout.module.css";

export function Topbar() {
  const page = findNavItem(usePathname());
  const store = useClinicStore();
  const workDate = useWorkDate();
  const { posting } = useStations();
  const stations = useCurrentStations();
  const canRegister = useCan("register");
  return (
    <header className={styles.topbar}>
      <div className={styles.heading}>
        <span className={styles.crumb} aria-hidden>
          TWS LABORATORY <i>/</i>
        </span>
        <h1 title={page?.description}>
          <span className={styles.longTitle}>{page?.label}</span>
          <span className={styles.shortTitle}>{page?.short}</span>
        </h1>
      </div>
      <div className={styles.tools}>
        {page?.dated && (
          <div className={styles.workDate}>
            <DateField label="วันที่ตรวจ" value={workDate} onChange={store.setWorkDate} />
          </div>
        )}
        <InstallButton className={styles.install} />
        {canRegister && (
          <StationDialog>
            <button type="button" className={styles.station}>
              {postingLabel(posting, stations)}
            </button>
          </StationDialog>
        )}
        <button type="button" className={styles.logout} aria-label="ออกจากระบบ" onClick={logout}>
          <LogOut size={15} aria-hidden /> <span>ออกจากระบบ</span>
        </button>
      </div>
    </header>
  );
}
