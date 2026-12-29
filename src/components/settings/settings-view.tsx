"use client";

import { useState } from "react";
import { Button, TextField } from "@radix-ui/themes";
import { CircleCheck, ClipboardPen, DatabaseBackup, RotateCcw, Save } from "lucide-react";
import { Field } from "@/components/ui/field";
import { Panel } from "@/components/ui/panel";
import { DEFAULT_SETTINGS, isWebAddress, MAX_LENGTH, type Settings } from "@/lib/settings";
import { useSave } from "@/lib/use-save";
import { useClinicStore, useSettings } from "@/store/clinic-store";
import { OrganizationSection } from "./organization-section";
import { SettingSwitch } from "./setting-switch";
import { StickerSection } from "./sticker-section";
import styles from "./settings.module.css";

const same = (a: Settings, b: Settings) => JSON.stringify(a) === JSON.stringify(b);

export function SettingsView() {
  const store = useClinicStore();
  const saved = useSettings();
  const [draft, setDraft] = useState(saved);
  const [done, setDone] = useState(false);
  const { saving, error, save, clearError } = useSave();
  const change = (patch: Partial<Settings>) => {
    setDone(false);
    clearError();
    setDraft((d) => ({ ...d, ...patch }));
  };
  const badLink = draft.riskUrl.trim() !== "" && !isWebAddress(draft.riskUrl.trim());
  const complete = Boolean(draft.orgName.trim() && draft.branch.trim()) && !badLink;
  const dirty = !same(draft, saved);

  return (
    <form
      className={styles.page}
      noValidate
      autoComplete="off"
      onSubmit={(e) => {
        e.preventDefault();
        if (!complete || !dirty) return;
        const clean = {
          ...draft,
          orgName: draft.orgName.trim(),
          branch: draft.branch.trim(),
          phone: draft.phone.trim(),
          company: draft.company.trim(),
          riskUrl: draft.riskUrl.trim(),
        };
        save(async () => {
          await store.setSettings(clean);
          setDraft(clean);
          setDone(true);
        });
      }}
    >
      <OrganizationSection value={draft} onChange={change} />

      <Panel title="การลงทะเบียน" icon={ClipboardPen}>
        <div className={styles.fields}>
          <Field label="ชื่อบริษัทตั้งต้นสำหรับคนใหม่" htmlFor="set-company">
            <TextField.Root
              id="set-company"
              size="3"
              maxLength={MAX_LENGTH.company}
              value={draft.company}
              onChange={(e) => change({ company: e.target.value })}
            />
          </Field>
          <Field label="ลิงก์แอปปัจจัยเสี่ยง" htmlFor="set-risk" error={badLink ? "ลิงก์ต้องขึ้นต้นด้วย https://" : undefined}>
            <TextField.Root
              id="set-risk"
              size="3"
              type="url"
              inputMode="url"
              placeholder="https://"
              maxLength={MAX_LENGTH.riskUrl}
              color={badLink ? "red" : undefined}
              aria-invalid={badLink || undefined}
              aria-describedby={badLink ? "set-risk-error" : undefined}
              value={draft.riskUrl}
              onChange={(e) => change({ riskUrl: e.target.value })}
            />
          </Field>
        </div>
        <p className={styles.note}>เมื่อใส่ลิงก์แล้ว ปุ่ม “ส่งไปตรวจปัจจัยเสี่ยง” จะเปิดแอปนั้นในแท็บใหม่ โดยไม่ส่งข้อมูลผู้รับบริการไปด้วย</p>
        <SettingSwitch
          label="เปิดลงทะเบียนต่อเนื่องไว้เสมอ"
          hint="คงบริษัทและรายการตรวจไว้หลังบันทึก เหมาะกับการตรวจทั้งบริษัท"
          checked={draft.continuous}
          onChange={(continuous) => change({ continuous })}
        />
      </Panel>

      <StickerSection
        orgName={draft.orgName}
        value={draft.sticker}
        onChange={(patch) => change({ sticker: { ...draft.sticker, ...patch } })}
      />

      <Panel title="สำรองข้อมูล" icon={DatabaseBackup}>
        <p className={styles.note}>
          ข้อมูลเก็บในฐานข้อมูลแล้ว แต่ยังไม่มีการสำรองอัตโนมัติ
        </p>
      </Panel>

      <div className={styles.actions}>
        <Button
          type="button"
          size="3"
          variant="surface"
          color="gray"
          disabled={same(draft, DEFAULT_SETTINGS)}
          onClick={() => change(DEFAULT_SETTINGS)}
        >
          <RotateCcw size={17} aria-hidden /> ค่าเริ่มต้น
        </Button>
        <p role="status">
          {error ? (
            <span className={styles.failed}>{error}</span>
          ) : done && !dirty ? (
            <span className={styles.done}>
              <CircleCheck size={17} aria-hidden /> บันทึกแล้ว
            </span>
          ) : (
            dirty && "ยังไม่ได้บันทึก"
          )}
        </p>
        <Button type="submit" size="3" disabled={!dirty || !complete} loading={saving}>
          <Save size={17} aria-hidden /> บันทึก
        </Button>
      </div>
    </form>
  );
}
