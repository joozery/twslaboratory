import Link from "next/link";
import { Tooltip } from "@radix-ui/themes";
import * as m from "motion/react-m";
import { slide } from "@/components/motion/variants";
import type { NavItem } from "./nav-items";
import styles from "./sidebar.module.css";

type Props = { item: NavItem; active: boolean; collapsed: boolean; primary?: boolean; badge?: number };

export function SidebarItem({ item, active, collapsed, primary, badge }: Props) {
  const { icon: Icon, href, label } = item;
  const inner = (
    <>
      <span className={styles.icon}>
        <Icon size={20} strokeWidth={1.9} aria-hidden />
      </span>
      <span className={styles.text}>{label}</span>
    </>
  );
  const node = (
    <Link href={href} className={primary ? styles.primary : styles.item} aria-current={active ? "page" : undefined}>
      {active && !primary && (
        <m.span layoutId="sidebar-active" layoutDependency={href} transition={slide} className={styles.active} aria-hidden />
      )}
      {inner}
      {badge ? (
        <span className={styles.badge} title={`วันนี้ ${badge} คน`}>
          {badge}
        </span>
      ) : null}
    </Link>
  );
  if (!collapsed) return node;
  return (
    <Tooltip content={label} side="right">
      {node}
    </Tooltip>
  );
}
