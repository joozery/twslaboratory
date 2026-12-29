import Link from "next/link";
import * as m from "motion/react-m";
import { slide } from "@/components/motion/variants";
import type { NavItem } from "./nav-items";
import styles from "./sidebar.module.css";

export function SidebarItem({ item: { icon: Icon, href, label }, active }: { item: NavItem; active: boolean }) {
  return (
    <Link href={href} className={styles.item} aria-current={active ? "page" : undefined}>
      {active && (
        <m.span layoutId="sidebar-active" layoutDependency={href} transition={slide} className={styles.active} aria-hidden />
      )}
      <Icon size={17} strokeWidth={1.9} aria-hidden />
      {label}
    </Link>
  );
}
