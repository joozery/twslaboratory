"use client";

import { memo } from "react";
import { IconButton } from "@radix-ui/themes";
import { Pencil, Printer } from "lucide-react";
import { maskCitizenId, SEX_LABEL, thaiDate } from "@/lib/format";
import { TEST_LABEL } from "@/lib/tests";
import type { VisitRecord } from "@/lib/types";
import { useRecordActions } from "./record-actions";
import styles from "./patients.module.css";

const SHOWN_TESTS = 3;

/** First consonant of the given name, skipping the title and any vowel written in front */
const initial = (name: string) => name.replace(/^(นางสาว|นาย|นาง|น\.ส\.)\s*/, "").replace(/^[เแโใไ]/, "")[0] ?? "?";

export const PatientRow = memo(function PatientRow({ record: r, showDate }: { record: VisitRecord; showDate: boolean }) {
  const { view, edit, print } = useRecordActions();
  const hidden = r.tests.length - SHOWN_TESTS;
  return (
    <li className={styles.row}>
      <span className={styles.avatar} aria-hidden>
        {initial(r.name)}
      </span>
      <div className={styles.person}>
        {/* stretched over the whole row, so clicking anywhere opens the record */}
        <button type="button" className={styles.open} onClick={() => view(r.id)}>
          {r.name}
        </button>
        <small>
          {SEX_LABEL[r.sex]}
          {r.age !== null && ` ${r.age} ปี`}
          <span className={styles.citizenId}>{maskCitizenId(r.citizenId)}</span>
        </small>
      </div>
      <div className={styles.work}>
        {r.company}
        <small>{r.department || "ไม่ระบุแผนก"}</small>
      </div>
      <div className={styles.tests}>
        <b>{r.tests.length} รายการ</b>
        <small>
          {r.tests
            .slice(0, SHOWN_TESTS)
            .map((t) => TEST_LABEL[t])
            .join(", ")}
          {hidden > 0 && ` +${hidden}`}
        </small>
      </div>
      <div className={styles.visit}>
        {showDate && `${thaiDate(r.date)} `}
        {r.time} น.
        <small>{r.id}</small>
      </div>
      <div className={styles.actions}>
        <IconButton variant="soft" size="2" aria-label={`พิมพ์ใบติดตัว ${r.name}`} title="พิมพ์ใบติดตัว" onClick={() => print(r)}>
          <Printer size={17} />
        </IconButton>
        <IconButton variant="soft" size="2" aria-label={`แก้ไข ${r.name}`} title="แก้ไข" onClick={() => edit(r.id)}>
          <Pencil size={16} />
        </IconButton>
      </div>
    </li>
  );
});
