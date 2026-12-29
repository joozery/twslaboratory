"use client";

import { memo, useState } from "react";
import { Checkbox, TextField } from "@radix-ui/themes";
import { Plus, Search, X } from "lucide-react";
import { ActionButton } from "@/components/ui/action-button";
import { Panel } from "@/components/ui/panel";
import { SectionHead } from "@/components/ui/section-head";
import { testCode, testLabel, testSpecimen, type TestId } from "@/lib/tests";
import { useTests } from "@/store/clinic-store";
import { AddTest } from "./add-test";
import styles from "./registration.module.css";

type Props = { selected: TestId[]; error?: string; onChange: (tests: TestId[]) => void };

/** What this person will be tested for: the chosen tests on top, the full list to pick from below */
export const TestPicker = memo(function TestPicker({ selected, error, onChange }: Props) {
  const [query, setQuery] = useState("");
  const [adding, setAdding] = useState(false);
  const all = useTests();
  const q = query.trim().toLowerCase();
  const visible = all
    .filter((t) => `${t.code} ${t.label}`.toLowerCase().includes(q))
    .sort((a, b) => a.code.localeCompare(b.code));
  const remove = (id: TestId) => onChange(selected.filter((t) => t !== id));

  return (
    <Panel>
      <SectionHead title={`รายการตรวจของบุคคลนี้ (${selected.length} รายการ)`} note="คลิกเพื่อเพิ่มหรือลดรายการตรวจได้ทันที">
        <ActionButton tone="sky" aria-expanded={adding} onClick={() => setAdding(!adding)}>
          <Plus size={14} aria-hidden /> เพิ่มรายการตรวจใหม่
        </ActionButton>
      </SectionHead>
      {adding && <AddTest onAdded={(id) => onChange([...selected, id])} onClose={() => setAdding(false)} />}

      {selected.length > 0 ? (
        <ul className={styles.chosen} aria-label="รายการที่เลือก">
          {selected.map((id) => (
            <li key={id}>
              <b>{testCode(all, id)}</b>
              <span>
                {testLabel(all, id)} <small>({testSpecimen(all, id)})</small>
              </span>
              <button type="button" aria-label={`เอา ${testCode(all, id)} ออก`} onClick={() => remove(id)}>
                <X size={15} aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className={styles.noneChosen}>ยังไม่ได้เลือกรายการตรวจ</p>
      )}
      {error && (
        <p className={styles.testsError} id="tests-error">
          {error}
        </p>
      )}

      <TextField.Root
        className={styles.testSearch}
        aria-label="ค้นหารายการตรวจ"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? "tests-error" : undefined}
        placeholder="ค้นหารายการตรวจจากคลังเพื่อเพิ่ม/ลด..."
        autoComplete="off"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
      >
        <TextField.Slot>
          <Search size={15} aria-hidden />
        </TextField.Slot>
      </TextField.Root>
      <div className={styles.testGrid} role="group" aria-label="คลังรายการตรวจ">
        {visible.map((t) => (
          <label key={t.id} className={styles.test}>
            <span>
              <b>{t.code}</b>
              {t.label}
            </span>
            <Checkbox checked={selected.includes(t.id)} onCheckedChange={(on) => (on ? onChange([...selected, t.id]) : remove(t.id))} />
          </label>
        ))}
        {visible.length === 0 && <p>ไม่พบรายการตรวจนี้ กด “เพิ่มรายการตรวจใหม่” ได้</p>}
      </div>
    </Panel>
  );
});
