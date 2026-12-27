"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import * as m from "motion/react-m";
import { useClinicStore, useRecords } from "@/store/clinic-store";
import { NAV_GROUPS, navItemsFor } from "./nav-items";
import { SidebarItem } from "./sidebar-item";
import styles from "./sidebar.module.css";

const PRIMARY = "/register";

/** Desktop only; phones and tablets use MobileNav */
export function Sidebar({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const pathname = usePathname();
  const { today, me } = useClinicStore();
  const allowed = navItemsFor(me.role);
  const primaryItem = allowed.find((item) => item.href === PRIMARY);
  const groups = NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => item !== primaryItem && allowed.includes(item)),
  })).filter((group) => group.items.length);
  const records = useRecords();
  const todayCount = records.filter((r) => r.date === today).length;

  return (
    <div className={styles.sidebar} data-collapsed={collapsed || undefined}>
      <Link href="/" className={styles.brand} aria-label="TWS Laboratory หน้าหลัก">
        {collapsed ? (
          <Image src="/images/logo-mark-clear.webp" alt="" width={40} height={34} unoptimized />
        ) : (
          <Image src="/images/logo-clear.webp" alt="" width={128} height={88} unoptimized priority />
        )}
      </Link>

      <button
        type="button"
        className={styles.toggle}
        onClick={onToggle}
        aria-expanded={!collapsed}
        aria-label={collapsed ? "ขยายเมนู" : "ย่อเมนู"}
        title={collapsed ? "ขยายเมนู" : "ย่อเมนู"}
      >
        <ChevronLeft size={16} aria-hidden />
      </button>

      <m.nav layoutScroll layoutRoot className={styles.nav} aria-label="เมนูหลัก">
        {primaryItem && <SidebarItem item={primaryItem} active={pathname === PRIMARY} collapsed={collapsed} primary />}
        {groups.map((group) => (
          <div key={group.label} className={styles.group} data-bottom={group.bottom}>
            <p className={styles.groupLabel}>{group.label}</p>
            <ul>
              {group.items.map((item) => (
                <li key={item.href}>
                  <SidebarItem
                    item={item}
                    active={item.href === pathname}
                    collapsed={collapsed}
                    badge={item.href === "/patients" ? todayCount : undefined}
                  />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </m.nav>
    </div>
  );
}
