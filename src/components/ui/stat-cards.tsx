"use client";

import type { LucideIcon } from "lucide-react";
import * as m from "motion/react-m";
import { AnimatedNumber } from "@/components/motion/animated-number";
import { rise } from "@/components/motion/variants";
import styles from "./stat-cards.module.css";

type CardProps = { label: string; value: number; icon: LucideIcon; highlight?: boolean };

/** One figure; must sit inside a <dl> */
export function StatCard({ label, value, icon: Icon, highlight }: CardProps) {
  return (
    <m.div variants={rise} className={styles.card} data-highlight={highlight || undefined}>
      <span className={styles.icon}>
        <Icon size={26} strokeWidth={1.8} aria-hidden />
      </span>
      <div>
        <dt>{label}</dt>
        <dd><AnimatedNumber value={value} /></dd>
      </div>
    </m.div>
  );
}
