"use client";

import { Badge, Button, Dialog, Flex } from "@radix-ui/themes";
import { Pencil, Printer } from "lucide-react";
import { maskCitizenId, SEX_LABEL, thaiDate } from "@/lib/format";
import { TEST_LABEL } from "@/lib/tests";
import { useRecords } from "@/store/clinic-store";
import { useRecordActions } from "./record-actions";
import styles from "./records.module.css";

export default function RecordDialog({ id, onClose }: { id: string; onClose: () => void }) {
  const records = useRecords();
  const { view, edit, print } = useRecordActions();
  const record = records.find((r) => r.id === id);
  if (!record) return null;
  const history = records.filter((r) => r.citizenId === record.citizenId);

  const details = [
    ["วันที่ตรวจ", `${thaiDate(record.date)} เวลา ${record.time} น.`],
    ["เลขบัตรประชาชน", maskCitizenId(record.citizenId)],
    ["อายุ / เพศ", `${record.age === null ? "ไม่ระบุ" : `${record.age} ปี`} / ${SEX_LABEL[record.sex]}`],
    ["บริษัท", record.company],
    ["แผนก / ตำแหน่ง", record.department || "-"],
  ];

  return (
    <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
      <Dialog.Content maxWidth="600px" aria-describedby={undefined}>
        <Dialog.Title mb="0">{record.name}</Dialog.Title>
        <p className={styles.dialogId}>{record.id}</p>
        <dl className={styles.details}>
          {details.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <h3 className={styles.dialogHeading}>รายการตรวจ {record.tests.length} รายการ</h3>
        <Flex gap="2" wrap="wrap">
          {record.tests.map((t) => (
            <Badge key={t} size="2">
              {TEST_LABEL[t]}
            </Badge>
          ))}
        </Flex>
        <h3 className={styles.dialogHeading}>ประวัติการตรวจ {history.length} ครั้ง</h3>
        <ul className={styles.history}>
          {history.map((r) => (
            <li key={r.id}>
              <button type="button" aria-current={r.id === id || undefined} onClick={() => view(r.id)}>
                <span>{thaiDate(r.date)}</span>
                <span>{r.id}</span>
                <span>{r.tests.length} รายการ</span>
              </button>
            </li>
          ))}
        </ul>
        <Flex gap="3" mt="5" justify="end" wrap="wrap">
          <Button variant="soft" color="gray" onClick={onClose}>
            ปิด
          </Button>
          <Button variant="soft" onClick={() => edit(record.id)}>
            <Pencil size={16} aria-hidden /> แก้ไขข้อมูล
          </Button>
          <Button onClick={() => print(record)}>
            <Printer size={16} aria-hidden /> พิมพ์ใบติดตัว
          </Button>
        </Flex>
      </Dialog.Content>
    </Dialog.Root>
  );
}
