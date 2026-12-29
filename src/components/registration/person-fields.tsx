"use client";

import { memo, useMemo, useState } from "react";
import { IconButton, Select, TextField } from "@radix-ui/themes";
import { RefreshCw } from "lucide-react";
import { Field } from "@/components/ui/field";
import { formatCitizenId } from "@/lib/format";
import type { FieldErrors, PersonDraft, Sex } from "@/lib/types";
import { useRecords } from "@/store/clinic-store";
import styles from "./registration.module.css";

/** The select cannot hold an empty value */
const UNKNOWN = "unknown";

type Props = {
  idPrefix: string;
  person: PersonDraft;
  /** The barcode when no code of its own is given: the registration number */
  autoCode: string;
  /** Only people who already have an ID number on file show it */
  withCitizenId?: boolean;
  errors: FieldErrors;
  onChange: (patch: Partial<PersonDraft>) => void;
};

/** Used for new and for registered people */
export const PersonFields = memo(function PersonFields({ idPrefix, person, autoCode, withCitizenId, errors, onChange }: Props) {
  const records = useRecords();
  const companies = useMemo(() => [...new Set(records.map((r) => r.company))].sort(), [records]);
  const departments = useMemo(() => [...new Set(records.map((r) => r.department))].filter(Boolean).sort(), [records]);
  // while someone retypes the code the field may be empty; afterwards it shows the automatic one again
  const [codeEmptied, setCodeEmptied] = useState(false);

  const control = (key: keyof PersonDraft) => ({
    id: `${idPrefix}-${key}`,
    "aria-invalid": errors[key] ? true : undefined,
    "aria-describedby": errors[key] ? `${idPrefix}-${key}-error` : undefined,
  });
  const input = (key: keyof PersonDraft) => ({
    ...control(key),
    size: "3" as const,
    color: errors[key] ? ("red" as const) : undefined,
    value: person[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => onChange({ [key]: e.target.value }),
  });
  const list = (name: string, values: string[]) => (
    <datalist id={`${idPrefix}-${name}`}>
      {values.map((v) => (
        <option key={v} value={v} />
      ))}
    </datalist>
  );

  return (
    <div className={styles.fields}>
      <Field label="ชื่อ-สกุล (แก้ไขได้)" htmlFor={`${idPrefix}-name`} required error={errors.name} className={styles.wide}>
        <TextField.Root {...input("name")} placeholder="เช่น นายสมชาย ใจดี" maxLength={150} />
      </Field>
      <Field label="รหัสบาร์โค้ด (Code 128)" htmlFor={`${idPrefix}-code`} required error={errors.code} className={styles.third}>
        <div className={styles.codeField}>
          <TextField.Root
            {...input("code")}
            className={styles.mono}
            autoCapitalize="none"
            spellCheck={false}
            value={person.code || (codeEmptied ? "" : autoCode)}
            onFocus={(e) => e.target.select()}
            onBlur={() => setCodeEmptied(false)}
            onChange={(e) => {
              const code = e.target.value.replace(/\s/g, "");
              setCodeEmptied(!code);
              onChange({ code: code === autoCode ? "" : code });
            }}
            // scanners press Enter after the code, which must not submit the form
            onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
          />
          <IconButton type="button" size="3" variant="surface" color="gray" title="ใช้เลขอัตโนมัติ" aria-label="ใช้เลขบาร์โค้ดอัตโนมัติ" onClick={() => onChange({ code: "" })}>
            <RefreshCw size={16} />
          </IconButton>
        </div>
      </Field>

      <Field label="ชื่อบริษัทที่ตรวจ (แสดงบนสติ๊กเกอร์บาร์โค้ด)" htmlFor={`${idPrefix}-company`} required error={errors.company} className={styles.wide}>
        <TextField.Root {...input("company")} list={`${idPrefix}-companies`} placeholder="เลือกหรือพิมพ์ชื่อบริษัท" maxLength={200} />
        {list("companies", companies)}
      </Field>
      <Field label="หน่วยงาน / แผนก" htmlFor={`${idPrefix}-department`} className={styles.third}>
        <TextField.Root {...input("department")} list={`${idPrefix}-departments`} placeholder="เช่น ฝ่ายผลิต" maxLength={200} />
        {list("departments", departments)}
      </Field>

      <Field label="HN / รหัสพนักงาน" htmlFor={`${idPrefix}-hn`} className={styles.third}>
        <TextField.Root {...input("hn")} className={styles.mono} placeholder="เช่น EMP-001" maxLength={40} />
      </Field>
      <Field label="อายุ (ปี)" htmlFor={`${idPrefix}-age`} error={errors.age} className={styles.sixth}>
        <TextField.Root
          {...input("age")}
          className={styles.mono}
          inputMode="numeric"
          placeholder="35"
          onChange={(e) => onChange({ age: e.target.value.replace(/\D/g, "").slice(0, 3) })}
        />
      </Field>
      <Field label="เพศ" htmlFor={`${idPrefix}-sex`} error={errors.sex} className={styles.sixth}>
        <Select.Root size="3" value={person.sex || UNKNOWN} onValueChange={(v) => onChange({ sex: v === UNKNOWN ? "" : (v as Sex) })}>
          <Select.Trigger {...control("sex")} color={errors.sex ? "red" : undefined} className={styles.select} />
          <Select.Content position="popper">
            <Select.Item value={UNKNOWN}>ไม่ระบุ</Select.Item>
            <Select.Item value="male">ชาย</Select.Item>
            <Select.Item value="female">หญิง</Select.Item>
          </Select.Content>
        </Select.Root>
      </Field>
      <Field label="เบอร์โทรศัพท์" htmlFor={`${idPrefix}-phone`} className={styles.third}>
        <TextField.Root {...input("phone")} className={styles.mono} type="tel" inputMode="tel" placeholder="08x-xxx-xxxx" maxLength={30} />
      </Field>

      {withCitizenId && (
        <Field label="เลขบัตรประชาชน" htmlFor={`${idPrefix}-citizenId`} error={errors.citizenId} className={styles.third}>
          <TextField.Root
            {...input("citizenId")}
            className={styles.mono}
            inputMode="numeric"
            placeholder="x-xxxx-xxxxx-xx-x"
            value={formatCitizenId(person.citizenId)}
            onChange={(e) => onChange({ citizenId: e.target.value.replace(/\D/g, "").slice(0, 13) })}
          />
        </Field>
      )}
      <Field label="หมายเหตุหน้างาน" htmlFor={`${idPrefix}-note`} className={withCitizenId ? styles.wide : styles.full}>
        <TextField.Root {...input("note")} placeholder="เช่น งดน้ำและอาหารครบ 8 ชม. / แพ้แอลกอฮอล์" maxLength={300} />
      </Field>
    </div>
  );
});
