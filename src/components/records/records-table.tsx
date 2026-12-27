"use client";

import { memo } from "react";
import { Badge, IconButton } from "@radix-ui/themes";
import { CircleCheck, Eye, Pencil, Printer } from "lucide-react";
import { thaiDate } from "@/lib/format";
import type { VisitRecord } from "@/lib/types";
import { useRecordActions } from "./record-actions";
import styles from "./records.module.css";

export function RecordsTable({ records }: { records: VisitRecord[] }) {
  if (!records.length) return <p className={styles.empty}>ไม่พบข้อมูลผู้รับบริการ</p>;
  return (
    <table className={styles.table}>
      <thead>
        <tr>
          <th>เลขที่ลงทะเบียน</th>
          <th>ชื่อ - นามสกุล</th>
          <th>บริษัท</th>
          <th>รายการตรวจ</th>
          <th>วันที่ / เวลา</th>
          <th>สถานะ</th>
          <th>จัดการ</th>
        </tr>
      </thead>
      <tbody>
        {records.map((r) => (
          <Row key={r.id} record={r} />
        ))}
      </tbody>
    </table>
  );
}

const Row = memo(function Row({ record: r }: { record: VisitRecord }) {
  const { view, edit, print } = useRecordActions();
  return (
    <tr>
      <td className={styles.regNo}>{r.id}</td>
      <td className={styles.name}>{r.name}</td>
      <td className={styles.company}>{r.company}</td>
      <td>
        <Badge size="2" radius="full">
          {r.tests.length} รายการ
        </Badge>
      </td>
      <td className={styles.when}>
        {thaiDate(r.date)} <span>{r.time} น.</span>
      </td>
      <td className={styles.status}>
        <Badge size="2" radius="full" color="green">
          <CircleCheck size={14} aria-hidden /> ลงทะเบียนแล้ว
        </Badge>
      </td>
      <td className={styles.rowActions}>
        <IconButton variant="ghost" size="2" aria-label={`พิมพ์ใบติดตัว ${r.name}`} title="พิมพ์ใบติดตัว" onClick={() => print(r)}>
          <Printer size={18} />
        </IconButton>
        <IconButton variant="ghost" size="2" aria-label={`ดูข้อมูล ${r.name}`} title="ดูข้อมูล" onClick={() => view(r.id)}>
          <Eye size={18} />
        </IconButton>
        <IconButton variant="ghost" size="2" aria-label={`แก้ไข ${r.name}`} title="แก้ไข" onClick={() => edit(r.id)}>
          <Pencil size={17} />
        </IconButton>
      </td>
    </tr>
  );
});
