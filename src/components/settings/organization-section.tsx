import { TextField } from "@radix-ui/themes";
import { Building2 } from "lucide-react";
import { Field } from "@/components/ui/field";
import { Panel } from "@/components/ui/panel";
import { MAX_LENGTH, type Settings } from "@/lib/settings";
import styles from "./settings.module.css";

type Key = "orgName" | "branch" | "phone";
type Props = { value: Pick<Settings, Key>; onChange: (patch: Partial<Settings>) => void };

const FIELDS: { key: Key; label: string; empty?: string }[] = [
  { key: "orgName", label: "ชื่อหน่วยงาน", empty: "กรุณากรอกชื่อหน่วยงาน" },
  { key: "branch", label: "สาขา", empty: "กรุณากรอกชื่อสาขา" },
  { key: "phone", label: "เบอร์โทรศัพท์" },
];

export function OrganizationSection({ value, onChange }: Props) {
  return (
    <Panel title="ข้อมูลหน่วยงาน" icon={Building2}>
      <div className={styles.fields}>
        {FIELDS.map(({ key, label, empty }) => {
          const error = empty && !value[key].trim() ? empty : undefined;
          return (
            <Field key={key} label={label} htmlFor={`set-${key}`} required={Boolean(empty)} error={error}>
              <TextField.Root
                id={`set-${key}`}
                size="3"
                type={key === "phone" ? "tel" : "text"}
                maxLength={MAX_LENGTH[key]}
                color={error ? "red" : undefined}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? `set-${key}-error` : undefined}
                value={value[key]}
                onChange={(e) => onChange({ [key]: e.target.value })}
              />
            </Field>
          );
        })}
      </div>
      <p className={styles.note}>ชื่อและเบอร์โทรอยู่บนหัวรายงานที่พิมพ์ ชื่ออยู่บนใบติดตัว และสาขาอยู่บนแถบด้านบน</p>
    </Panel>
  );
}
