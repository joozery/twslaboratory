"use client";

import { useState } from "react";
import { Button, Select, TextField } from "@radix-ui/themes";
import { SPECIMENS, testProblem, type Specimen, type TestDraft, type TestId } from "@/lib/tests";
import { useSave } from "@/lib/use-save";
import { useClinicStore, useTests } from "@/store/clinic-store";
import styles from "./registration.module.css";

const EMPTY: TestDraft = { code: "", label: "", specimen: "clot" };

/** Adds a test to the shared list, and to the person on screen. Sits inside another form, so it is not one itself. */
export function AddTest({ onAdded, onClose }: { onAdded: (id: TestId) => void; onClose: () => void }) {
  const store = useClinicStore();
  const tests = useTests();
  const [draft, setDraft] = useState(EMPTY);
  const [problem, setProblem] = useState<string | null>(null);
  const { saving, error, save } = useSave();

  const change = (patch: Partial<TestDraft>) => {
    setProblem(null);
    setDraft((d) => ({ ...d, ...patch }));
  };
  const add = () => {
    const found = testProblem(draft, tests);
    setProblem(found);
    if (found) return;
    save(async () => {
      const test = await store.addTest(draft);
      onAdded(test.id);
      onClose();
    });
  };
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    add();
  };

  return (
    <div className={styles.addTest} role="group" aria-label="เพิ่มรายการตรวจใหม่">
      <TextField.Root
        aria-label="รหัสรายการตรวจ"
        placeholder="รหัส เช่น TSH"
        autoFocus
        value={draft.code}
        onKeyDown={onKeyDown}
        onChange={(e) => change({ code: e.target.value.toUpperCase().replace(/\s/g, "") })}
      />
      <TextField.Root
        aria-label="ชื่อรายการตรวจ"
        placeholder="ชื่อรายการตรวจ"
        maxLength={80}
        value={draft.label}
        onKeyDown={onKeyDown}
        onChange={(e) => change({ label: e.target.value })}
      />
      <Select.Root value={draft.specimen} onValueChange={(v) => change({ specimen: v as Specimen })}>
        <Select.Trigger aria-label="สิ่งส่งตรวจ" />
        <Select.Content position="popper">
          {(Object.keys(SPECIMENS) as Specimen[]).map((s) => (
            <Select.Item key={s} value={s}>
              {SPECIMENS[s]}
            </Select.Item>
          ))}
        </Select.Content>
      </Select.Root>
      <div style={{ display: "flex", gap: 8 }}>
        <Button type="button" loading={saving} onClick={add}>
          เพิ่มเข้าชุดตรวจ
        </Button>
        <Button type="button" variant="soft" color="gray" disabled={saving} onClick={onClose}>
          ยกเลิก
        </Button>
      </div>
      {(problem || error) && <p role="alert">{problem || error}</p>}
    </div>
  );
}
