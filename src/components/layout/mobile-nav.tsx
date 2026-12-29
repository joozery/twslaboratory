"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Theme } from "@radix-ui/themes";
import { LayoutGrid } from "lucide-react";
import { Dialog } from "radix-ui";
import * as m from "motion/react-m";
import { slide } from "@/components/motion/variants";
import { useClinicStore } from "@/store/clinic-store";
import { isActive, navGroupsFor } from "./nav-items";
import styles from "./mobile-nav.module.css";

/** Bottom tab bar for phones and tablets; everything that does not fit goes in the "more" sheet */
export function MobileNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [main, admin] = navGroupsFor(useClinicStore().me.role);
  const tabs = main.items;
  const more = admin?.items ?? [];
  const inMore = more.some((i) => isActive(i, pathname));

  return (
    <m.nav layoutRoot className={styles.bar} aria-label="เมนูหลัก">
      {tabs.map((item) => {
        const { href, icon: Icon, short } = item;
        const active = isActive(item, pathname);
        return (
          <Link
            key={href}
            href={href}
            className={styles.tab}
            aria-current={active ? "page" : undefined}
          >
            <span>
              {active && <Active href={href} />}
              <Icon size={22} strokeWidth={1.9} aria-hidden />
            </span>
            {short}
          </Link>
        );
      })}

      {more.length > 0 && <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Trigger className={styles.tab} data-active={inMore || undefined}>
          <span>
            {inMore && <Active href="more" />}
            <LayoutGrid size={22} strokeWidth={1.9} aria-hidden />
          </span>
          ผู้ดูแล
        </Dialog.Trigger>
        <Dialog.Portal>
          <Theme accentColor="blue" grayColor="slate" hasBackground={false}>
            <Dialog.Overlay className={styles.overlay} />
            <Dialog.Content className={styles.sheet} aria-describedby={undefined}>
              <Dialog.Title className={styles.sheetTitle}>เมนูผู้ดูแลระบบ</Dialog.Title>
              <ul>
                {more.map(({ label, icon: Icon, href, description }) => (
                  <li key={href}>
                    <Link href={href} aria-current={href === pathname ? "page" : undefined} onClick={() => setOpen(false)}>
                      <Icon size={22} strokeWidth={1.8} aria-hidden />
                      <span>
                        {label}
                        <small>{description}</small>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              <Dialog.Close className={styles.close}>ปิด</Dialog.Close>
            </Dialog.Content>
          </Theme>
        </Dialog.Portal>
      </Dialog.Root>}
    </m.nav>
  );
}

/** Highlight behind the icon, slides to the current tab */
function Active({ href }: { href: string }) {
  return (
    <m.i
      layoutId="tab-active"
      layoutDependency={href}
      transition={slide}
      className={styles.active}
      aria-hidden
    />
  );
}
