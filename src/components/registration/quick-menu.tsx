"use client";

import Link from "next/link";
import { Switch } from "@radix-ui/themes";
import { History, Printer, Repeat, Users } from "lucide-react";
import { useRecordActions } from "@/components/records/record-actions";
import { Panel } from "@/components/ui/panel";
import { useRecords } from "@/store/clinic-store";
import styles from "./registration.module.css";

type Props = { continuous: boolean; onContinuousChange: (on: boolean) => void };

export function QuickMenu({ continuous, onContinuousChange }: Props) {
  const latest = useRecords().at(0);
  const { view, print } = useRecordActions();
  return (
    <Panel title="เมนูลัด">
      <div className={styles.quick}>
        <button type="button" disabled={!latest} onClick={() => latest && print(latest)}>
          <Printer size={19} aria-hidden /> พิมพ์ใบติดตัวล่าสุด
        </button>
        <Link href="/patients">
          <Users size={19} aria-hidden /> ดูข้อมูลผู้รับบริการ
        </Link>
        <button type="button" disabled={!latest} onClick={() => latest && view(latest.id)}>
          <History size={19} aria-hidden /> ประวัติของรายล่าสุด
        </button>
        <label>
          <Repeat size={19} aria-hidden />
          <span>
            ลงทะเบียนต่อเนื่อง
            <small>คงบริษัทและรายการตรวจไว้</small>
          </span>
          <Switch checked={continuous} onCheckedChange={onContinuousChange} />
        </label>
      </div>
    </Panel>
  );
}
