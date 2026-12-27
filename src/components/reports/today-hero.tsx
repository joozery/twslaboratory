"use client";

import Link from "next/link";
import { CalendarDays, ChartColumn, UserRoundPlus } from "lucide-react";
import * as m from "motion/react-m";
import { AnimatedNumber } from "@/components/motion/animated-number";
import { rise } from "@/components/motion/variants";
import { formatNumber, thaiDate } from "@/lib/format";
import { useCan, useClinicStore, useStats, useWorkDate } from "@/store/clinic-store";
import styles from "./dashboard.module.css";

export function TodayHero({ previousDay }: { previousDay: number }) {
  const { today } = useClinicStore();
  const date = useWorkDate();
  const canRegister = useCan("register");
  const { dayPeople, dayTests } = useStats();
  const diff = dayPeople - previousDay;
  const trend =
    diff === 0 ? "เท่ากับวันก่อนหน้า" : `${diff > 0 ? "มากกว่า" : "น้อยกว่า"}วันก่อนหน้า ${formatNumber(Math.abs(diff))} คน`;

  return (
    <m.section variants={rise} className={styles.hero} aria-label="สรุปประจำวัน">
      <p className={styles.heroDate}>
        <CalendarDays size={16} aria-hidden />
        {date === today ? "วันนี้ " : ""}
        {thaiDate(date)}
      </p>
      <div className={styles.people}>
        <h2>ผู้รับบริการ</h2>
        <p className={styles.heroValue}><AnimatedNumber value={dayPeople} /> <span>คน</span></p>
        <p className={styles.heroTrend}>{trend}</p>
      </div>
      <dl>
        <div>
          <dt>รายการตรวจ</dt>
          <dd><AnimatedNumber value={dayTests} /></dd>
        </div>
        <div>
          <dt>เฉลี่ยต่อคน</dt>
          <dd>{dayPeople ? (dayTests / dayPeople).toFixed(1) : "-"}</dd>
        </div>
      </dl>
      <div className={styles.heroActions}>
        {canRegister && (
          <Link href="/register">
            <UserRoundPlus size={18} aria-hidden /> ลงทะเบียนใหม่
          </Link>
        )}
        <Link href="/reports">
          <ChartColumn size={18} aria-hidden /> ดูรายงาน
        </Link>
      </div>
    </m.section>
  );
}
