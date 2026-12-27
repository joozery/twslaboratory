"use client";

import type { LucideIcon } from "lucide-react";
import * as m from "motion/react-m";
import { rise } from "@/components/motion/variants";
import styles from "./ui.module.css";

type Props = {
  title?: string;
  icon?: LucideIcon;
  action?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
};

export function Panel({ title, icon: Icon, action, className, children }: Props) {
  return (
    <m.section
      variants={rise}
      className={className ? `${styles.panel} ${className}` : styles.panel}
      aria-label={title}
    >
      {title && (
        <div className={styles.panelHead}>
          {Icon && <Icon size={22} aria-hidden />}
          <h2>{title}</h2>
          {action && <div className={styles.panelAction}>{action}</div>}
        </div>
      )}
      {children}
    </m.section>
  );
}
