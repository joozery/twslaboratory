"use client";

import { useState } from "react";
import { Button, TextField } from "@radix-ui/themes";
import { Field } from "@/components/ui/field";
import { api, openFresh } from "@/lib/api";
import { useSave } from "@/lib/use-save";
import { passwordProblem, validateUser } from "@/lib/users";
import { PasswordField } from "./password-field";
import styles from "./auth.module.css";

export function SetupForm() {
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const { saving, error, save } = useSave();

  const problems = {
    ...validateUser({ name, username, role: "admin" }, []),
    ...(passwordProblem(password) && { password: passwordProblem(password) }),
    ...(repeat !== password && { repeat: "รหัสผ่านไม่ตรงกัน" }),
  };
  const errors: { name?: string; username?: string; password?: string; repeat?: string } = submitted ? problems : {};

  return (
    <form
      className={styles.form}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        setSubmitted(true);
        if (Object.keys(problems).length) return;
        save(async () => {
          await api("POST", "auth/setup", { name, username, password });
          openFresh("/");
        });
      }}
    >
      <Field label="ชื่อ - นามสกุล" htmlFor="setup-name" required error={errors.name}>
        <TextField.Root id="setup-name" size="3" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
      </Field>
      <Field label="ชื่อผู้ใช้" htmlFor="setup-username" required error={errors.username}>
        <TextField.Root
          id="setup-username"
          size="3"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="เช่น somchai.j"
          value={username}
          onChange={(e) => setUsername(e.target.value.trim().toLowerCase())}
        />
      </Field>
      <PasswordField
        id="setup-password"
        label="รหัสผ่าน"
        autoComplete="new-password"
        placeholder="อย่างน้อย 8 ตัวอักษร"
        value={password}
        onChange={setPassword}
        error={errors.password}
      />
      <PasswordField
        id="setup-repeat"
        label="ยืนยันรหัสผ่าน"
        autoComplete="new-password"
        value={repeat}
        onChange={setRepeat}
        error={errors.repeat}
      />
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
      <Button size="4" loading={saving}>
        สร้างบัญชีและเริ่มใช้งาน
      </Button>
    </form>
  );
}
