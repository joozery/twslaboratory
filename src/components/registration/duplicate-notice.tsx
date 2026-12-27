"use client";

import { Button, Callout, Flex } from "@radix-ui/themes";
import { History, TriangleAlert } from "lucide-react";
import { AnimatePresence } from "motion/react";
import * as m from "motion/react-m";
import { useRecordActions } from "@/components/records/record-actions";
import { thaiDate } from "@/lib/format";
import { toPersonDraft } from "@/lib/records";
import type { PersonDraft, VisitRecord } from "@/lib/types";

type Props = {
  history: VisitRecord[];
  sameDay?: VisitRecord;
  onReuse: (person: PersonDraft) => void;
};

/** Appears as soon as a known ID number is typed */
export function DuplicateNotice(props: Props) {
  return (
    <AnimatePresence initial={false}>
      {props.history.length > 0 && (
        <m.div
          key="notice"
          style={{ overflow: "hidden" }}
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
        >
          <Notice {...props} />
        </m.div>
      )}
    </AnimatePresence>
  );
}

function Notice({ history, sameDay, onReuse }: Props) {
  const { view, edit } = useRecordActions();
  const latest = history[0];
  return (
    <Callout.Root color={sameDay ? "red" : "blue"} mt="3" size="1" role={sameDay ? "alert" : "status"}>
      <Callout.Icon>{sameDay ? <TriangleAlert size={17} /> : <History size={17} />}</Callout.Icon>
      <Callout.Text>
        {sameDay
          ? `${sameDay.name} ลงทะเบียนวันที่ ${thaiDate(sameDay.date)} แล้ว (${sameDay.id}) บันทึกซ้ำไม่ได้ ให้แก้ไขรายการเดิมแทน`
          : `พบประวัติเดิมของ ${latest.name} ${history.length} ครั้ง ล่าสุด ${thaiDate(latest.date)}`}
      </Callout.Text>
      <Flex gap="4" gridColumn="2" wrap="wrap">
        {sameDay ? (
          <Button type="button" size="2" variant="ghost" onClick={() => edit(sameDay.id)}>
            แก้ไขรายการเดิม
          </Button>
        ) : (
          <>
            <Button type="button" size="2" variant="ghost" onClick={() => onReuse(toPersonDraft(latest))}>
              ใช้ข้อมูลเดิม
            </Button>
            <Button type="button" size="2" variant="ghost" onClick={() => view(latest.id)}>
              ดูประวัติ
            </Button>
          </>
        )}
      </Flex>
    </Callout.Root>
  );
}
