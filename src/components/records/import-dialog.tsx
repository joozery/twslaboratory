"use client";

import { useMemo, useState } from "react";
import { Button, Callout, Dialog, Flex, TextField } from "@radix-ui/themes";
import { CircleCheck, Download, FileUp } from "lucide-react";
import { DateField } from "@/components/ui/date-field";
import { Field } from "@/components/ui/field";
import { exportTemplate } from "@/lib/export-excel";
import { readPeople, type ImportResult } from "@/lib/import-people";
import { readSheet } from "@/lib/read-sheet";
import { testCode } from "@/lib/tests";
import { useSave } from "@/lib/use-save";
import { useClinicStore, useTests } from "@/store/clinic-store";
import styles from "./import.module.css";

const PREVIEW = 5;
const PROBLEMS = 8;

/** Reads the file in the browser and shows what was understood before anything is saved */
export default function ImportDialog({ company: given, onClose }: { company?: string; onClose: () => void }) {
  const store = useClinicStore();
  const tests = useTests();
  const [company, setCompany] = useState(given ?? store.get().settings.company);
  const [date, setDate] = useState(store.get().workDate);
  const [file, setFile] = useState<{ name: string; rows: string[][] } | null>(null);
  const [readError, setReadError] = useState("");
  const [done, setDone] = useState<{ added: number; skipped: number } | null>(null);
  const { saving, error, save, clearError } = useSave();

  const { result, problem } = useMemo((): { result?: ImportResult; problem?: string } => {
    if (!file) return {};
    try {
      return { result: readPeople(file.rows, company.trim(), tests) };
    } catch (e) {
      return { problem: e instanceof Error ? e.message : "อ่านไฟล์ไม่ได้" };
    }
  }, [file, company, tests]);
  const count = result?.people.length ?? 0;

  const choose = async (chosen: File | undefined) => {
    if (!chosen) return;
    setReadError("");
    clearError();
    setFile(null);
    try {
      setFile({ name: chosen.name, rows: await readSheet(chosen) });
    } catch (e) {
      setReadError(e instanceof Error ? e.message : "อ่านไฟล์ไม่ได้");
    }
  };

  return (
    <Dialog.Root open onOpenChange={(open) => !open && !saving && onClose()}>
      <Dialog.Content maxWidth="720px" aria-describedby={undefined}>
        <Dialog.Title>นำเข้ารายชื่อจากไฟล์ Excel / CSV</Dialog.Title>
        {done ? (
          <>
            <Callout.Root color="green" role="status">
              <Callout.Icon>
                <CircleCheck size={18} />
              </Callout.Icon>
              <Callout.Text>
                นำเข้าแล้ว {done.added} คน อยู่ในแท็บ “ยังไม่ลงฯ”
                {done.skipped > 0 && ` ข้าม ${done.skipped} คนที่มีรายชื่อในวันนี้อยู่แล้ว`}
              </Callout.Text>
            </Callout.Root>
            <Flex justify="end" mt="4">
              <Button size="3" onClick={onClose}>
                เสร็จสิ้น
              </Button>
            </Flex>
          </>
        ) : (
          <>
            <div className={styles.about}>
              <p>
                รองรับ .xlsx และ .csv ใส่รายการตรวจรวมในคอลัมน์ “รายการตรวจ” หรือแยกคอลัมน์ตามรหัส เช่น CBC, FBS ก็ได้
              </p>
              <Button variant="surface" onClick={() => void exportTemplate()}>
                <Download size={16} aria-hidden /> ไฟล์ตัวอย่าง
              </Button>
            </div>
            <div className={styles.fields}>
              <Field label="บริษัทที่ตรวจ" htmlFor="import-company">
                <TextField.Root
                  id="import-company"
                  size="3"
                  placeholder="ใช้เมื่อในไฟล์ไม่มีชื่อบริษัท"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                />
              </Field>
              <Field label="วันที่ตรวจ">
                <DateField label="วันที่ตรวจ" value={date} onChange={setDate} />
              </Field>
            </div>
            <label className={styles.file}>
              <FileUp size={20} aria-hidden /> {file ? file.name : "เลือกไฟล์ Excel / CSV"}
              <input type="file" accept=".xlsx,.csv" onChange={(e) => {
                void choose(e.target.files?.[0]);
                // so the same file can be chosen again after it was corrected
                e.target.value = "";
              }} />
            </label>

            {(readError || problem || error) && (
              <Callout.Root color="red" mt="3" role="alert">
                <Callout.Text>{readError || problem || error}</Callout.Text>
              </Callout.Root>
            )}
            {result && (
              <div className={styles.result}>
                {count > 0 && (
                  <table>
                    <thead>
                      <tr>
                        <th>ชื่อ - นามสกุล</th>
                        <th>บาร์โค้ด / HN</th>
                        <th>บริษัท</th>
                        <th>รายการตรวจ</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.people.slice(0, PREVIEW).map((p, i) => (
                        <tr key={i}>
                          <td>{p.name}</td>
                          <td>{[p.code, p.hn].filter(Boolean).join(" / ") || "-"}</td>
                          <td>{p.company}</td>
                          <td>{p.tests.map((t) => testCode(tests, t)).join(", ") || "-"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
                {count > PREVIEW && <p>และอีก {count - PREVIEW} คน</p>}
                {result.unknownTests.length > 0 && (
                  <p data-warn>ไม่รู้จักรายการตรวจ: {result.unknownTests.join(", ")} (จะไม่ถูกนำเข้า)</p>
                )}
                {result.problems.length > 0 && (
                  <div data-warn>
                    นำเข้าไม่ได้ {result.problems.length} แถว
                    <ul>
                      {result.problems.slice(0, PROBLEMS).map((p) => (
                        <li key={p.row}>
                          แถวที่ {p.row}: {p.text}
                        </li>
                      ))}
                      {result.problems.length > PROBLEMS && <li>และอีก {result.problems.length - PROBLEMS} แถว</li>}
                    </ul>
                  </div>
                )}
              </div>
            )}
            <Flex gap="3" mt="5" justify="end">
              <Button size="3" variant="soft" color="gray" disabled={saving} onClick={onClose}>
                ยกเลิก
              </Button>
              <Button
                size="3"
                disabled={!count}
                loading={saving}
                onClick={() =>
                  save(async () => {
                    if (result) setDone(await store.importPeople(date, result.people));
                  })
                }
              >
                ยืนยันนำเข้า {count} คน
              </Button>
            </Flex>
          </>
        )}
      </Dialog.Content>
    </Dialog.Root>
  );
}
