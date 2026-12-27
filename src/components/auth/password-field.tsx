"use client";

import { useState } from "react";
import { IconButton, TextField } from "@radix-ui/themes";
import { Eye, EyeOff, LockKeyhole } from "lucide-react";
import { Field } from "@/components/ui/field";

type Props = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: "current-password" | "new-password";
  error?: string;
  placeholder?: string;
  optional?: boolean;
};

export function PasswordField({ id, label, value, onChange, autoComplete, error, placeholder, optional }: Props) {
  const [visible, setVisible] = useState(false);
  return (
    <Field label={label} htmlFor={id} required={!optional} error={error}>
      <TextField.Root
        id={id}
        size="3"
        type={visible ? "text" : "password"}
        autoComplete={autoComplete}
        maxLength={200}
        placeholder={placeholder}
        color={error ? "red" : undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        <TextField.Slot>
          <LockKeyhole size={17} aria-hidden />
        </TextField.Slot>
        <TextField.Slot side="right">
          <IconButton
            type="button"
            variant="ghost"
            color="gray"
            aria-label={visible ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}
            onClick={() => setVisible(!visible)}
          >
            {visible ? <EyeOff size={18} /> : <Eye size={18} />}
          </IconButton>
        </TextField.Slot>
      </TextField.Root>
    </Field>
  );
}
