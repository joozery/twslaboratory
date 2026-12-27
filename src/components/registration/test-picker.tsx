"use client";

import { memo, useState } from "react";
import { Button, Checkbox } from "@radix-ui/themes";
import { FlaskConical, Layers, Stethoscope } from "lucide-react";
import { CATEGORY_LABEL, TESTS, type TestCategory, type TestId } from "@/lib/tests";
import styles from "./registration.module.css";

const FILTERS = [
  { value: "all", label: "ทั้งหมด", icon: Layers },
  { value: "lab", label: CATEGORY_LABEL.lab, icon: FlaskConical },
  { value: "general", label: CATEGORY_LABEL.general, icon: Stethoscope },
] as const;

type Props = { selected: TestId[]; error?: string; onChange: (tests: TestId[]) => void };

export const TestPicker = memo(function TestPicker({ selected, error, onChange }: Props) {
  const [filter, setFilter] = useState<"all" | TestCategory>("all");
  const visible = TESTS.filter((t) => filter === "all" || t.category === filter);
  const allVisible = visible.every((t) => selected.includes(t.id));

  const toggleVisible = () => {
    const ids = new Set<TestId>(visible.map((t) => t.id));
    const others = selected.filter((id) => !ids.has(id));
    onChange(allVisible ? others : [...others, ...ids]);
  };

  return (
    <fieldset className={styles.tests}>
      <legend>
        รายการตรวจสุขภาพ<span className={styles.required}> *</span>
      </legend>
      <div className={styles.testsMeta}>
        <span aria-live="polite">เลือกแล้ว {selected.length} รายการ</span>
        <Button type="button" variant="ghost" size="2" onClick={toggleVisible}>
          {allVisible ? "ยกเลิกทั้งหมด" : "เลือกทั้งหมด"}
        </Button>
      </div>
      <div className={styles.testFilters} role="group" aria-label="ประเภทการตรวจ">
        {FILTERS.map(({ value, label, icon: Icon }) => (
          <button key={value} type="button" aria-pressed={filter === value} onClick={() => setFilter(value)}>
            <Icon size={17} aria-hidden /> {label}
          </button>
        ))}
      </div>
      <div className={styles.testGrid}>
        {visible.map((t, i) => (
          <label key={t.id} className={styles.test}>
            <Checkbox
              size="2"
              checked={selected.includes(t.id)}
              aria-invalid={error && i === 0 ? true : undefined}
              onCheckedChange={(on) => onChange(on ? [...selected, t.id] : selected.filter((id) => id !== t.id))}
            />
            {t.label}
          </label>
        ))}
      </div>
      {error && <p className={styles.testsError}>{error}</p>}
    </fieldset>
  );
});
