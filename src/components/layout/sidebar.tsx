"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Settings2 } from "lucide-react";
import * as m from "motion/react-m";
import { InstallButton } from "@/components/ui/install-button";
import { postingLabel } from "@/lib/stations";
import { can, ROLE_LABEL } from "@/lib/users";
import { useClinicStore, useCurrentStations } from "@/store/clinic-store";
import { useStations } from "@/store/station-store";
import { isActive, navGroupsFor } from "./nav-items";
import { SidebarItem } from "./sidebar-item";
import { StationDialog } from "./station-dialog";
import styles from "./sidebar.module.css";

/** Desktop only; phones and tablets use MobileNav */
export function Sidebar() {
  const pathname = usePathname();
  const { me } = useClinicStore();
  const { posting } = useStations();
  const stations = useCurrentStations();
  const posted = can(me.role, "register");

  return (
    <div className={styles.sidebar}>
      <Link href="/" className={styles.brand} aria-label="TWS Laboratory หน้าแรก">
        <span className={styles.logo}>
          <Image src="/images/logo-clear.webp" alt="" width={48} height={33} unoptimized priority />
        </span>
        <span className={styles.brandText}>
          TWS LABORATORY
          <small>ระบบตรวจสุขภาพ</small>
        </span>
      </Link>

      <m.nav layoutScroll layoutRoot className={styles.nav} aria-label="เมนูหลัก">
        {navGroupsFor(me.role).map((group) => (
          <div key={group.label}>
            <p className={styles.groupLabel}>{group.label}</p>
            <ul>
              {group.items.map((item) => (
                <li key={item.href}>
                  <SidebarItem item={item} active={isActive(item, pathname)} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </m.nav>

      <div className={styles.foot}>
        <div className={styles.person}>
          <i aria-hidden>{me.name.replace(/^[เแโใไ]/, "")[0]?.toUpperCase()}</i>
          <span>
            {me.name}
            <small>
              {ROLE_LABEL[me.role]}
              {posted && ` · ${postingLabel(posting, stations)}`}
            </small>
          </span>
        </div>
        <InstallButton className={styles.install} />
        {posted && (
          <StationDialog>
            <button type="button" className={styles.posting}>
              <Settings2 size={15} aria-hidden /> เปลี่ยนจุดตรวจประจำการ
            </button>
          </StationDialog>
        )}
      </div>
    </div>
  );
}
