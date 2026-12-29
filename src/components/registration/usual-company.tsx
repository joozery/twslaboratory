"use client";

import { useState } from "react";
import { TextField } from "@radix-ui/themes";
import { ActionButton } from "@/components/ui/action-button";
import { MAX_LENGTH } from "@/lib/settings";
import { useSave } from "@/lib/use-save";
import { useCan, useClinicStore, useSettings } from "@/store/clinic-store";
import styles from "./workspace.module.css";

/** The company filled in for every new person, on all computers. Sits inside another form, so it is not one itself. */
export function UsualCompany() {
  const store = useClinicStore();
  const settings = useSettings();
  const admin = useCan("admin");
  const [typed, setTyped] = useState<string | null>(null);
  const { saving, error, save } = useSave();
  const value = typed ?? settings.company;
  const changed = value.trim() !== settings.company;
  const apply = () => {
    if (!changed || saving) return;
    save(async () => {
      await store.setSettings({ ...store.get().settings, company: value.trim() });
      setTyped(null);
    });
  };

  return (
    <div className={styles.usual}>
      <span>ชื่อบริษัทตั้งต้นสำหรับคนใหม่ (ใช้ร่วมกันทุกเครื่อง)</span>
      <div>
        <TextField.Root
          aria-label="ชื่อบริษัทตั้งต้นสำหรับคนใหม่"
          placeholder={admin ? "เช่น บริษัทไทย จำกัด" : "ยังไม่ได้ตั้ง"}
          maxLength={MAX_LENGTH.company}
          readOnly={!admin}
          variant={admin ? "surface" : "soft"}
          color={admin ? undefined : "gray"}
          value={value}
          onChange={(e) => setTyped(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== "Enter") return;
            e.preventDefault();
            apply();
          }}
        />
        {admin ? (
          <ActionButton disabled={!changed || saving} onClick={apply}>
            ตั้งค่า
          </ActionButton>
        ) : (
          <small>ผู้ดูแลเป็นผู้ตั้งค่า</small>
        )}
      </div>
      {error && (
        <p role="alert" className={styles.message}>
          {error}
        </p>
      )}
    </div>
  );
}
