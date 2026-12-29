"use client";

import { useCallback, useLayoutEffect, useState } from "react";
import { CircleCheck, FileText, Printer, Save, Undo2 } from "lucide-react";
import { useRecordActions } from "@/components/records/record-actions";
import { RiskLink } from "@/components/stations/risk-link";
import { RiskPanel } from "@/components/stations/risk-panel";
import { StationBoard } from "@/components/stations/station-board";
import { ActionButton } from "@/components/ui/action-button";
import { Panel } from "@/components/ui/panel";
import { fromDraft, toPersonDraft, validate } from "@/lib/records";
import { isRegistered } from "@/lib/stations";
import type { TestId } from "@/lib/tests";
import type { PersonDraft, VisitRecord } from "@/lib/types";
import { useSave } from "@/lib/use-save";
import { useClinicStore, useRecords } from "@/store/clinic-store";
import { PersonFields } from "./person-fields";
import { StickerPanel } from "./sticker-panel";
import { TestPicker } from "./test-picker";
import styles from "./workspace.module.css";

type Props = { record: VisitRecord; onDirtyChange: (dirty: boolean) => void };

/** One registered person: details, stations, tests and sticker. Needs a key, so each person starts clean. */
export function PatientDetail({ record, onDirtyChange }: Props) {
  const store = useClinicStore();
  const records = useRecords();
  const { print, printReferral } = useRecordActions();
  // null = nothing changed here, so updates from other computers show up by themselves
  const [draft, setDraft] = useState<{ person: PersonDraft; tests: TestId[] } | null>(null);
  const [saved, setSaved] = useState(false);
  const [checked, setChecked] = useState(false);
  const { saving, error, save, clearError } = useSave();

  const person = draft?.person ?? toPersonDraft(record);
  const tests = draft?.tests ?? record.tests;
  const dirty = draft !== null;
  const errors = validate(person, tests);
  const clash = records.find((r) => r.id !== record.id && r.date === record.date && (
    (person.citizenId && r.citizenId === person.citizenId) || (person.code && r.code === person.code)));
  const registered = isRegistered(record);
  const valid = !clash && Object.keys(errors).length === 0;

  // before paint, so a click right after saving already sees the new state
  useLayoutEffect(() => {
    onDirtyChange(dirty);
    return () => onDirtyChange(false);
  }, [dirty, onDirtyChange]);

  const edit = useCallback(
    (patch: { person?: Partial<PersonDraft>; tests?: TestId[] }) => {
      setSaved(false);
      setDraft((d) => {
        const base = d ?? { person: toPersonDraft(record), tests: record.tests };
        return { person: { ...base.person, ...patch.person }, tests: patch.tests ?? base.tests };
      });
    },
    [record],
  );
  const editPerson = useCallback((patch: Partial<PersonDraft>) => edit({ person: patch }), [edit]);
  const editTests = useCallback((next: TestId[]) => edit({ tests: next }), [edit]);

  return (
    <form
      noValidate
      autoComplete="off"
      className={styles.detail}
      onSubmit={(e) => {
        e.preventDefault();
        const action = (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value");
        const withPrint = action === "print";
        // Enter in a field only saves; registering takes a deliberate click
        const register = !registered && withPrint;
        setChecked(true);
        if (!valid || !(dirty || register || withPrint)) return;
        save(async () => {
          if (dirty || register) await store.update(record.id, { ...fromDraft(person, tests), register });
          setDraft(null);
          setSaved(true);
          const latest = store.get().records.find((r) => r.id === record.id);
          if (withPrint && latest) print(latest);
        });
      }}
    >
      <Panel>
        <div className={styles.detailHead}>
          <div>
            <small>สถานะ: {registered ? "ลงทะเบียนแล้ว" : "ยังไม่ลงทะเบียน"}</small>
            <h2>{record.name}</h2>
          </div>
          {dirty && (
            <ActionButton disabled={saving} onClick={() => { setDraft(null); clearError(); }}>
              <Undo2 size={15} aria-hidden /> ยกเลิกการแก้ไข
            </ActionButton>
          )}
          <ActionButton disabled={dirty} title={dirty ? "บันทึกข้อมูลก่อนพิมพ์" : undefined} onClick={() => printReferral(record)}>
            <FileText size={15} aria-hidden /> พิมพ์ใบนำตรวจ (A4)
          </ActionButton>
          <RiskLink />
          <ActionButton type="submit" value="save" disabled={!dirty || saving}>
            <Save size={15} aria-hidden /> บันทึกข้อมูล
          </ActionButton>
          <ActionButton type="submit" value="print" tone="primary" disabled={saving}>
            <Printer size={15} aria-hidden /> {registered ? "บันทึกและพิมพ์บาร์โค้ด" : "ลงทะเบียนและพิมพ์บาร์โค้ด"}
          </ActionButton>
        </div>
        <p role="status" className={styles.message} data-ok={saved || undefined}>
          {error || (clash && `เลขบัตรหรือรหัสบาร์โค้ดนี้มีในวันเดียวกันแล้ว (${clash.name} ${clash.id})`)}
          {saved && (
            <>
              <CircleCheck size={16} aria-hidden /> บันทึกข้อมูลแล้ว
            </>
          )}
        </p>
        <PersonFields
          idPrefix="detail"
          person={person}
          autoCode={record.id}
          withCitizenId={Boolean(record.citizenId)}
          errors={dirty || checked ? errors : {}}
          onChange={editPerson}
        />
      </Panel>

      <StationBoard record={record} />
      <RiskPanel />

      <div className={styles.pair}>
        <TestPicker selected={tests} error={dirty || checked ? errors.tests : undefined} onChange={editTests} />
        <StickerPanel
          person={{ ...person, id: record.id, date: record.date, tests }}
          record={record}
          blocked={dirty ? "บันทึกข้อมูลที่แก้ไขก่อน จึงจะพิมพ์หรือดาวน์โหลดได้" : undefined}
        />
      </div>
    </form>
  );
}
