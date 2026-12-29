"use client";

import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import * as m from "motion/react-m";
import { AnimatedNumber } from "@/components/motion/animated-number";
import { BarFill } from "@/components/motion/bar-fill";
import { rise } from "@/components/motion/variants";
import styles from "./metric-card.module.css";

type Props = {
  icon: LucideIcon;
  title: string;
  value: number;
  unit?: string;
  note?: string;
  /** 0 to 1, length of the bar */
  ratio: number;
  foot: [label: string, value: string][];
  /** Makes the whole card a link */
  href?: string;
};

export function MetricGrid({ children, wide }: { children: React.ReactNode; wide?: boolean }) {
  return (
    <ul className={styles.grid} data-wide={wide || undefined}>
      {children}
    </ul>
  );
}

/** Must sit inside a MetricGrid */
export function MetricCard({ icon: Icon, title, value, unit = "ครั้ง", note, ratio, foot, href }: Props) {
  return (
    <m.li variants={rise} className={styles.card}>
      <div className={styles.name}>
        <span className={styles.icon}>
          <Icon size={20} strokeWidth={1.8} aria-hidden />
        </span>
        <h3>{href ? <Link href={href}>{title}</Link> : title}</h3>
      </div>
      <p className={styles.count}>
        <AnimatedNumber value={value} /> <span>{unit}</span>
        {note && <small>{note}</small>}
      </p>
      <i className={styles.bar} aria-hidden>
        <BarFill ratio={ratio} />
      </i>
      <p className={styles.foot}>
        {foot.map(([label, text]) => (
          <span key={label}>
            {label} <b>{text}</b>
          </span>
        ))}
      </p>
    </m.li>
  );
}
