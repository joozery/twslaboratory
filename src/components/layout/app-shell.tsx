"use client";

import { useCallback, useState } from "react";
import { MobileNav } from "./mobile-nav";
import { SIDEBAR_COOKIE } from "./nav-items";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";
import styles from "./layout.module.css";

export function AppShell({ defaultCollapsed, children }: { defaultCollapsed: boolean; children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(defaultCollapsed);

  // Kept in a cookie so the server renders the right width and nothing jumps on load
  const toggle = useCallback(() => {
    const next = !collapsed;
    setCollapsed(next);
    document.cookie = `${SIDEBAR_COOKIE}=${next ? 1 : 0}; path=/; max-age=31536000; samesite=lax`;
  }, [collapsed]);

  return (
    <div className={styles.shell} data-collapsed={collapsed || undefined}>
      <aside className={styles.sidebar}>
        <Sidebar collapsed={collapsed} onToggle={toggle} />
      </aside>
      <div className={styles.main}>
        <Topbar />
        <main className={styles.content}>{children}</main>
      </div>
      <MobileNav />
    </div>
  );
}
