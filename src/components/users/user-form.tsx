"use client";

import { useState } from "react";
import { Button, Select, Text, TextField } from "@radix-ui/themes";
import { Mail, UserRound } from "lucide-react";
import { Field } from "@/components/ui/field";
import { isLastAdmin, PERMISSIONS, ROLE_LABEL, ROLES, validateUser, type Role, type User, type UserDraft } from "@/lib/users";
import { useSave } from "@/lib/use-save";
import { useClinicStore, useUsers } from "@/store/clinic-store";
import styles from "./users.module.css";

const EMPTY: UserDraft = { name: "", email: "", role: "registrar" };

const abilities = (role: Role) =>
  role === "admin"
    ? "ทำได้ทุกอย่าง"
    : PERMISSIONS.filter((p) => p.roles.includes(role))
        .map((p) => p.label)
        .join(", ");

type Props = { user?: User; onDone: (email: string) => void; onCancel: () => void };

/** Without a user it adds a new one */
export function UserForm({ user, onDone, onCancel }: Props) {
  const store = useClinicStore();
  const users = useUsers();
  const [draft, setDraft] = useState<UserDraft>(user ? { name: user.name, email: user.email, role: user.role } : EMPTY);
  // browsers can fill several fields at once, so each change builds on the latest draft
  const change = (patch: Partial<UserDraft>) => setDraft((d) => ({ ...d, ...patch }));
  const [submitted, setSubmitted] = useState(false);
  const { saving, error, save } = useSave();
  const problems = validateUser(draft, users.filter((u) => u.id !== user?.id));
  const errors = submitted ? problems : {};
  const prefix = user ? "edit" : "add";
  const roleLocked = user !== undefined && isLastAdmin(users, user.id);
  const isMe = user?.id === store.me.id;

  const input = (key: "name" | "email") => ({
    id: `${prefix}-user-${key}`,
    size: "3" as const,
    value: draft[key],
    color: errors[key] ? ("red" as const) : undefined,
    "aria-invalid": errors[key] ? true : undefined,
    "aria-describedby": errors[key] ? `${prefix}-user-${key}-error` : undefined,
  });

  return (
    <form
      noValidate
      autoComplete="off"
      className={styles.form}
      onSubmit={(e) => {
        e.preventDefault();
        setSubmitted(true);
        if (Object.keys(problems).length) return;
        const clean = { ...draft, name: draft.name.trim().replace(/\s+/g, " ") };
        save(async () => {
          await (user ? store.updateUser(user.id, clean) : store.addUser(clean));
          onDone(clean.email);
        });
      }}
    >
      <Field label="อีเมล Google" htmlFor={`${prefix}-user-email`} required error={errors.email}>
        <TextField.Root
          {...input("email")}
          type="email"
          inputMode="email"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="name@gmail.com"
          disabled={isMe}
          onChange={(e) => change({ email: e.target.value.trim().toLowerCase() })}
        >
          <TextField.Slot>
            <Mail size={17} aria-hidden />
          </TextField.Slot>
        </TextField.Root>
        {isMe && <p className={styles.note}>เปลี่ยนอีเมลของตัวเองไม่ได้ ให้ผู้ดูแลระบบคนอื่นเปลี่ยนให้</p>}
      </Field>
      <Field label="ชื่อ - นามสกุล" htmlFor={`${prefix}-user-name`} required error={errors.name}>
        <TextField.Root {...input("name")} placeholder="เช่น สมชาย ใจดี" onChange={(e) => change({ name: e.target.value })}>
          <TextField.Slot>
            <UserRound size={17} aria-hidden />
          </TextField.Slot>
        </TextField.Root>
      </Field>
      <Field label="บทบาท" htmlFor={`${prefix}-user-role`}>
        <Select.Root size="3" value={draft.role} disabled={roleLocked} onValueChange={(role) => change({ role: role as Role })}>
          <Select.Trigger id={`${prefix}-user-role`} className={styles.roleSelect} />
          <Select.Content position="popper">
            {ROLES.map((r) => (
              <Select.Item key={r} value={r}>
                {ROLE_LABEL[r]}
              </Select.Item>
            ))}
          </Select.Content>
        </Select.Root>
        <p className={styles.note}>
          {roleLocked ? "เปลี่ยนบทบาทไม่ได้ เพราะเป็นผู้ดูแลระบบคนเดียวที่เข้าสู่ระบบได้" : abilities(draft.role)}
        </p>
      </Field>
      {error && (
        <Text as="p" size="2" color="red" role="alert">
          {error}
        </Text>
      )}
      <div className={styles.formActions}>
        <Button type="button" size="3" variant="soft" color="gray" onClick={onCancel}>
          ยกเลิก
        </Button>
        <Button type="submit" size="3" loading={saving}>
          {user ? "บันทึกการแก้ไข" : "เพิ่มผู้ใช้งาน"}
        </Button>
      </div>
    </form>
  );
}
