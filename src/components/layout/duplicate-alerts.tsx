"use client";

import { useMemo } from "react";
import { IconButton, Popover, Text } from "@radix-ui/themes";
import { Bell } from "lucide-react";
import { useRecordActions } from "@/components/records/record-actions";
import { thaiDayMonth } from "@/lib/format";
import { findDuplicates } from "@/lib/records";
import { useRecords, useWorkDate } from "@/store/clinic-store";
import styles from "./layout.module.css";

/** Bell: people registered more than once in the working month */
export function DuplicateAlerts() {
  const records = useRecords();
  const month = useWorkDate().slice(0, 7);
  const { view } = useRecordActions();
  const groups = useMemo(() => findDuplicates(records.filter((r) => r.date.startsWith(month))), [records, month]);

  return (
    <Popover.Root>
      <Popover.Trigger>
        <IconButton
          className={styles.bell}
          variant="surface"
          color="gray"
          size="3"
          radius="full"
          aria-label={`แจ้งเตือนข้อมูลซ้ำ ${groups.length} รายการ`}
        >
          <Bell size={18} />
          {groups.length > 0 && <span className={styles.bellCount}>{groups.length}</span>}
        </IconButton>
      </Popover.Trigger>
      <Popover.Content width="320px" align="end">
        <Text as="p" size="3" weight="bold">
          ข้อมูลที่อาจซ้ำ
        </Text>
        <Text as="p" size="2" color="gray" mb="2">
          {groups.length ? "ลงทะเบียนมากกว่า 1 ครั้งในเดือนนี้" : "ไม่พบข้อมูลซ้ำในเดือนนี้"}
        </Text>
        <ul className={styles.alerts}>
          {groups.slice(0, 8).map((g) => (
            <li key={g[0].id}>
              <Popover.Close>
                <button type="button" onClick={() => view(g[0].id)}>
                  <strong>{g[0].name}</strong>
                  <span>{g.map((r) => thaiDayMonth(r.date)).join(", ")}</span>
                </button>
              </Popover.Close>
            </li>
          ))}
        </ul>
      </Popover.Content>
    </Popover.Root>
  );
}
