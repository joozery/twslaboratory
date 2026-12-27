"use client";

import { memo, useMemo } from "react";
import { Select, TextField } from "@radix-ui/themes";
import { Building2, CircleCheck, IdCard, UserRound, Users } from "lucide-react";
import { Field } from "@/components/ui/field";
import { formatCitizenId, isValidCitizenId } from "@/lib/format";
import type { FieldErrors, PersonDraft, Sex } from "@/lib/types";
import { useRecords } from "@/store/clinic-store";
import styles from "./registration.module.css";

type Props = {
  idPrefix: string;
  person: PersonDraft;
  errors: FieldErrors;
  onChange: (patch: Partial<PersonDraft>) => void;
};

/** Used by both the registration form and the edit dialog; the parent provides the 12-column grid */
export const PersonFields = memo(function PersonFields({ idPrefix, person, errors, onChange }: Props) {
  const records = useRecords();
  const companies = useMemo(() => [...new Set(records.map((r) => r.company))].sort(), [records]);
  const departments = useMemo(() => [...new Set(records.map((r) => r.department))].filter(Boolean).sort(), [records]);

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

  return (
    <>
      <Field label="ชื่อ - นามสกุล" htmlFor={`${idPrefix}-name`} required error={errors.name} className={styles.half}>
        <TextField.Root {...input("name")} placeholder="เช่น นายสมชาย ใจดี">
          <TextField.Slot>
            <UserRound size={16} aria-hidden />
          </TextField.Slot>
        </TextField.Root>
      </Field>

      <Field
        label="เลขบัตรประชาชน"
        htmlFor={`${idPrefix}-citizenId`}
        required
        error={errors.citizenId}
        className={styles.half}
      >
        <TextField.Root
          {...input("citizenId")}
          inputMode="numeric"
          placeholder="x-xxxx-xxxxx-xx-x"
          value={formatCitizenId(person.citizenId)}
          onChange={(e) => onChange({ citizenId: e.target.value.replace(/\D/g, "").slice(0, 13) })}
        >
          <TextField.Slot>
            <IdCard size={16} aria-hidden />
          </TextField.Slot>
          {isValidCitizenId(person.citizenId) && (
            <TextField.Slot side="right">
              <CircleCheck size={18} color="#12804a" aria-label="เลขบัตรถูกต้อง" />
            </TextField.Slot>
          )}
        </TextField.Root>
      </Field>

      <Field label="อายุ" htmlFor={`${idPrefix}-age`} error={errors.age} className={styles.quarter}>
        <TextField.Root
          {...input("age")}
          inputMode="numeric"
          onChange={(e) => onChange({ age: e.target.value.replace(/\D/g, "").slice(0, 3) })}
        >
          <TextField.Slot side="right">ปี</TextField.Slot>
        </TextField.Root>
      </Field>

      <Field label="เพศ" htmlFor={`${idPrefix}-sex`} required error={errors.sex} className={styles.quarter}>
        <Select.Root size="3" value={person.sex} onValueChange={(v) => onChange({ sex: v as Sex })}>
          <Select.Trigger {...control("sex")} color={errors.sex ? "red" : undefined} placeholder="เลือกเพศ" className={styles.select} />
          <Select.Content position="popper">
            <Select.Item value="male">ชาย</Select.Item>
            <Select.Item value="female">หญิง</Select.Item>
          </Select.Content>
        </Select.Root>
      </Field>

      <Field label="ชื่อบริษัท" htmlFor={`${idPrefix}-company`} required error={errors.company} className={styles.half}>
        <TextField.Root {...input("company")} list={`${idPrefix}-companies`} placeholder="เลือกหรือพิมพ์ชื่อบริษัท">
          <TextField.Slot>
            <Building2 size={16} aria-hidden />
          </TextField.Slot>
        </TextField.Root>
        <datalist id={`${idPrefix}-companies`}>
          {companies.map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>
      </Field>

      <Field label="แผนก / ตำแหน่ง" htmlFor={`${idPrefix}-department`} className={styles.half}>
        <TextField.Root {...input("department")} list={`${idPrefix}-departments`} placeholder="เลือกหรือพิมพ์แผนก / ตำแหน่ง">
          <TextField.Slot>
            <Users size={16} aria-hidden />
          </TextField.Slot>
        </TextField.Root>
        <datalist id={`${idPrefix}-departments`}>
          {departments.map((d) => (
            <option key={d} value={d} />
          ))}
        </datalist>
      </Field>
    </>
  );
});
