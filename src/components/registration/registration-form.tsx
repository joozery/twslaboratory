"use client";

import { useCallback, useDeferredValue, useMemo, useRef, useState } from "react";
import { CircleCheck, Printer, Save } from "lucide-react";
import { useRecordActions } from "@/components/records/record-actions";
import { ActionButton } from "@/components/ui/action-button";
import { Panel } from "@/components/ui/panel";
import { EMPTY_PERSON, fromDraft, nextRegNo, validate } from "@/lib/records";
import { DEFAULT_TESTS, type TestId } from "@/lib/tests";
import { useSave } from "@/lib/use-save";
import type { FieldErrors, PersonDraft } from "@/lib/types";
import { useClinicStore, useClock, useRecords, useSettings, useWorkDate } from "@/store/clinic-store";
import { PersonFields } from "./person-fields";
import { StickerPanel } from "./sticker-panel";
import { TestPicker } from "./test-picker";
import styles from "./workspace.module.css";

/** A new person. onSaved opens them, unless the settings say to keep registering. */
export function RegistrationForm({ onSaved }: { onSaved: (id: string) => void }) {
  const store = useClinicStore();
  const records = useRecords();
  const date = useWorkDate();
  const time = useClock();
  const { company: usualCompany, continuous } = useSettings();
  const { print } = useRecordActions();
  const formRef = useRef<HTMLFormElement>(null);

  const [fields, setFields] = useState<PersonDraft>(EMPTY_PERSON);
  // null = the usual company from the settings, until the user types another one
  const [company, setCompany] = useState<string | null>(null);
  const [tests, setTests] = useState<TestId[]>(DEFAULT_TESTS);
  const [submitted, setSubmitted] = useState(false);
  const [savedName, setSavedName] = useState("");
  const { saving, error, save } = useSave();

  const person = useMemo(() => ({ ...fields, company: company ?? usualCompany }), [fields, company, usualCompany]);
  const regNo = useMemo(() => nextRegNo(records, date), [records, date]);
  const sameCode = person.code ? records.find((r) => r.date === date && r.code === person.code) : undefined;
  const errors: FieldErrors = submitted ? validate(person, tests) : {};
  if (sameCode) errors.code = `${sameCode.name} ใช้รหัสนี้ในวันเดียวกันแล้ว`;
  // the sticker may lag a frame behind so typing stays instant
  const shown = useDeferredValue(person);

  const change = useCallback(({ company: typed, ...patch }: Partial<PersonDraft>) => {
    setSavedName("");
    if (typed !== undefined) setCompany(typed);
    setFields((p) => ({ ...p, ...patch }));
  }, []);

  const submit = (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    const withPrint = (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "print";
    setSubmitted(true);
    if (sameCode || Object.keys(validate(person, tests)).length) {
      // wait for the error state to render, then jump to the first problem
      requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus());
      return;
    }
    save(async () => {
      const record = await store.add({ ...fromDraft(person, tests), date, time });
      setFields({ ...EMPTY_PERSON, department: continuous ? person.department : "" });
      setSubmitted(false);
      if (continuous) {
        setSavedName(record.name);
        formRef.current?.querySelector<HTMLElement>("#reg-name")?.focus();
      } else {
        setCompany(null);
        setTests(DEFAULT_TESTS);
        onSaved(record.id);
      }
      if (withPrint) print(record);
    });
  };

  return (
    <form ref={formRef} onSubmit={submit} noValidate autoComplete="off" className={styles.detail}>
      <Panel>
        <div className={styles.detailHead}>
          <div>
            <small>แบบฟอร์มลงทะเบียนใหม่</small>
            <h2>เพิ่มผู้เข้ารับการตรวจใหม่</h2>
          </div>
          {/* first in the form, so Enter saves without printing */}
          <ActionButton type="submit" value="save" disabled={saving}>
            <Save size={15} aria-hidden /> บันทึกข้อมูล
          </ActionButton>
          <ActionButton type="submit" value="print" tone="primary" disabled={saving}>
            <Printer size={15} aria-hidden /> บันทึกและพิมพ์บาร์โค้ด
          </ActionButton>
        </div>
        <p role="status" className={styles.message} data-ok={!error || undefined}>
          {error ||
            (savedName && (
              <>
                <CircleCheck size={16} aria-hidden /> ลงทะเบียน {savedName} แล้ว
              </>
            ))}
        </p>
        <PersonFields idPrefix="reg" person={person} autoCode={regNo} errors={errors} onChange={change} />
      </Panel>
      <div className={styles.pair}>
        <TestPicker selected={tests} error={errors.tests} onChange={setTests} />
        <StickerPanel person={{ ...shown, id: regNo, date, tests }} blocked="บันทึกข้อมูลก่อน จึงจะพิมพ์หรือดาวน์โหลดได้" />
      </div>
    </form>
  );
}
