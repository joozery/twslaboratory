"use client";

import { useState } from "react";
import { Button, Dialog, Flex, RadioCards, Text, TextField } from "@radix-ui/themes";
import { PasswordField } from "@/components/auth/password-field";
import { Field } from "@/components/ui/field";
import { isLastAdmin, passwordProblem, PERMISSIONS, ROLE_LABEL, ROLES, validateUser, type Role, type UserDraft } from "@/lib/users";
import { useSave } from "@/lib/use-save";
import { useClinicStore } from "@/store/clinic-store";
import styles from "./users.module.css";

/** Without an id it adds a new user */
export default function UserDialog({ id, onClose }: { id?: string; onClose: () => void }) {
  const store = useClinicStore();
  const users = store.get().users;
  const [draft, setDraft] = useState<UserDraft>(() => {
    const user = users.find((u) => u.id === id);
    return user
      ? { name: user.name, username: user.username, role: user.role }
      : { name: "", username: "", role: "registrar" };
  });
  const [password, setPassword] = useState("");
  const { saving, error, save } = useSave();
  const [submitted, setSubmitted] = useState(false);
  const problems = validateUser(draft, users.filter((u) => u.id !== id));
  // when editing, an empty password keeps the current one
  const passwordError = id && !password ? undefined : passwordProblem(password);
  const errors = submitted ? problems : {};
  const locked = id !== undefined && isLastAdmin(users, id);

  const input = (key: "name" | "username") => ({
    id: `user-${key}`,
    size: "3" as const,
    value: draft[key],
    color: errors[key] ? ("red" as const) : undefined,
    "aria-invalid": errors[key] ? true : undefined,
    "aria-describedby": errors[key] ? `user-${key}-error` : undefined,
  });

  return (
    <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
      <Dialog.Content maxWidth="520px" aria-describedby={undefined}>
        <Dialog.Title>{id ? "แก้ไขผู้ใช้งาน" : "เพิ่มผู้ใช้งาน"}</Dialog.Title>
        <form
          noValidate
          autoComplete="off"
          className={styles.form}
          onSubmit={(e) => {
            e.preventDefault();
            setSubmitted(true);
            if (Object.keys(problems).length || passwordError) return;
            const clean = { ...draft, password, name: draft.name.trim().replace(/\s+/g, " ") };
            save(async () => {
              await (id ? store.updateUser(id, clean) : store.addUser(clean));
              onClose();
            });
          }}
        >
          <Field label="ชื่อ - นามสกุล" htmlFor="user-name" required error={errors.name}>
            <TextField.Root {...input("name")} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
          </Field>
          <Field label="ชื่อผู้ใช้" htmlFor="user-username" required error={errors.username}>
            <TextField.Root
              {...input("username")}
              autoCapitalize="none"
              spellCheck={false}
              placeholder="เช่น somchai.j"
              onChange={(e) => setDraft({ ...draft, username: e.target.value.trim().toLowerCase() })}
            />
          </Field>
          <PasswordField
            id="user-password"
            label={id ? "ตั้งรหัสผ่านใหม่" : "รหัสผ่านเริ่มต้น"}
            optional={Boolean(id)}
            autoComplete="new-password"
            placeholder={id ? "เว้นว่างไว้หากไม่เปลี่ยน" : "อย่างน้อย 8 ตัวอักษร"}
            value={password}
            onChange={setPassword}
            error={submitted ? passwordError : undefined}
          />
          <Field label="บทบาท">
            <RadioCards.Root
              aria-label="บทบาท"
              columns="1"
              gap="2"
              value={draft.role}
              disabled={locked}
              onValueChange={(role) => setDraft({ ...draft, role: role as Role })}
            >
              {ROLES.map((r) => (
                <RadioCards.Item key={r} value={r}>
                  <span className={styles.roleOption}>
                    <b>{ROLE_LABEL[r]}</b>
                    <small>
                      {r === "admin"
                        ? "ทำได้ทุกอย่าง"
                        : PERMISSIONS.filter((p) => p.roles.includes(r))
                            .map((p) => p.label)
                            .join(", ")}
                    </small>
                  </span>
                </RadioCards.Item>
              ))}
            </RadioCards.Root>
            {locked && (
              <Text as="p" size="2" color="gray" mt="2">
                เปลี่ยนบทบาทไม่ได้ เพราะเป็นผู้ดูแลระบบที่ใช้งานได้คนเดียว
              </Text>
            )}
          </Field>
          {error && (
            <Text as="p" size="2" color="red" role="alert">
              {error}
            </Text>
          )}
          <Flex gap="3" justify="end">
            <Button type="button" size="3" variant="soft" color="gray" onClick={onClose}>
              ยกเลิก
            </Button>
            <Button type="submit" size="3" loading={saving}>
              {id ? "บันทึกการแก้ไข" : "เพิ่มผู้ใช้งาน"}
            </Button>
          </Flex>
        </form>
      </Dialog.Content>
    </Dialog.Root>
  );
}
