"use client";

import { useCallback, useDeferredValue, useMemo, useRef, useState } from "react";
import { Badge, Button, TextField } from "@radix-ui/themes";
import { CircleCheck, Printer, Save, Trash2, UserRoundPlus } from "lucide-react";
import * as m from "motion/react-m";
import { useRecordActions } from "@/components/records/record-actions";
import { DateField } from "@/components/ui/date-field";
import { Field } from "@/components/ui/field";
import { Panel } from "@/components/ui/panel";
import { EMPTY_PERSON, fromDraft, nextRegNo, validate } from "@/lib/records";
import type { TestId } from "@/lib/tests";
import { useSave } from "@/lib/use-save";
import type { FieldErrors, PersonDraft } from "@/lib/types";
import { useClinicStore, useClock, useRecords, useWorkDate } from "@/store/clinic-store";
import { BarcodePanel } from "./barcode-panel";
import { DuplicateNotice } from "./duplicate-notice";
import { PersonFields } from "./person-fields";
import { TestPicker } from "./test-picker";
import styles from "./registration.module.css";

const NO_TESTS: TestId[] = [];

export function RegistrationForm({ continuous }: { continuous: boolean }) {
  const store = useClinicStore();
  const records = useRecords();
  const workDate = useWorkDate();
  const clock = useClock();
  const { print } = useRecordActions();
  const formRef = useRef<HTMLFormElement>(null);

  const [person, setPerson] = useState<PersonDraft>(EMPTY_PERSON);
  const [tests, setTests] = useState<TestId[]>(NO_TESTS);
  // null = follow the clock until the user types a time
  const [manualTime, setManualTime] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [savedId, setSavedId] = useState<string | null>(null);
  const { saving, error: saveError, save, clearError } = useSave();

  const regNo = useMemo(() => nextRegNo(records, workDate), [records, workDate]);
  const errors: FieldErrors = useMemo(() => (submitted ? validate(person, tests) : {}), [submitted, person, tests]);
  const history = useMemo(
    () => (person.citizenId.length === 13 ? records.filter((r) => r.citizenId === person.citizenId) : []),
    [records, person.citizenId],
  );
  const sameDay = history.find((r) => r.date === workDate);
  const time = manualTime ?? clock;
  // the sticker preview may lag a frame behind so typing stays instant
  const previewPerson = useDeferredValue(person);

  const updatePerson = useCallback((patch: Partial<PersonDraft>) => {
    setSavedId(null);
    setPerson((p) => ({ ...p, ...patch }));
  }, []);

  const reset = (keepJob = false) => {
    setPerson((p) => (keepJob ? { ...EMPTY_PERSON, company: p.company, department: p.department } : EMPTY_PERSON));
    if (!keepJob) setTests(NO_TESTS);
    setManualTime(null);
    setSubmitted(false);
  };

  const submit = (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    const withPrint = (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "print";
    setSubmitted(true);
    const invalid = Object.keys(validate(person, tests)).length > 0;
    if (invalid || sameDay) {
      // wait for the error state to render, then jump to the first problem
      requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus());
      return;
    }
    setSavedId(null);
    save(async () => {
      const record = await store.add({ ...fromDraft(person, tests), date: workDate, time });
      reset(continuous);
      setSavedId(record.id);
      if (withPrint) print(record);
      else formRef.current?.querySelector<HTMLElement>("#reg-name")?.focus();
    });
  };

  return (
    <Panel title="ลงทะเบียนผู้รับบริการใหม่" icon={UserRoundPlus}>
      <div className={styles.formLayout}>
        <form ref={formRef} onSubmit={submit} noValidate autoComplete="off">
          <div className={styles.fields}>
            <Field label="เลขที่ลงทะเบียน" htmlFor="reg-no" required className={styles.half}>
              <TextField.Root id="reg-no" size="3" value={regNo} readOnly variant="soft" color="gray">
                <TextField.Slot side="right">
                  <Badge variant="soft">อัตโนมัติ</Badge>
                </TextField.Slot>
              </TextField.Root>
            </Field>
            <Field label="วันที่ตรวจ" required className={styles.quarter}>
              <DateField label="วันที่ตรวจ" value={workDate} onChange={store.setWorkDate} />
            </Field>
            <Field label="เวลา" htmlFor="reg-time" className={styles.quarter}>
              <TextField.Root
                id="reg-time"
                size="3"
                type="time"
                value={time}
                onChange={(e) => setManualTime(e.target.value || null)}
              />
            </Field>
            <PersonFields idPrefix="reg" person={person} errors={errors} onChange={updatePerson} />
          </div>

          <DuplicateNotice history={history} sameDay={sameDay} onReuse={updatePerson} />
          <TestPicker selected={tests} error={errors.tests} onChange={setTests} />

          <div className={styles.actions}>
            <Button type="button" size="3" variant="surface" color="gray" aria-label="ล้างข้อมูล" disabled={saving} onClick={() => { reset(); setSavedId(null); clearError(); }}>
              <Trash2 size={17} aria-hidden /> <span className={styles.wideOnly}>ล้างข้อมูล</span>
            </Button>
            <p role="status" className={styles.saved}>
              {saveError && <span className={styles.saveError}>{saveError}</span>}
              {savedId && (
                <m.span
                  key={savedId}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ type: "spring", stiffness: 500, damping: 24 }}
                >
                  <CircleCheck size={17} aria-hidden /> บันทึก {savedId} แล้ว
                </m.span>
              )}
            </p>
            <Button type="submit" value="print" size="3" variant="soft" disabled={saving}>
              <Printer size={17} aria-hidden /> บันทึกและพิมพ์<span className={styles.wideOnly}>บาร์โค้ด</span>
            </Button>
            <Button type="submit" value="save" size="3" loading={saving}>
              <Save size={17} aria-hidden /> บันทึก
            </Button>
          </div>
        </form>
        <BarcodePanel
          regNo={regNo}
          date={workDate}
          name={previewPerson.name}
          company={previewPerson.company}
          testCount={tests.length}
        />
      </div>
    </Panel>
  );
}
