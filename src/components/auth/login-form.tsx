"use client";

import { useState } from "react";
import { Button, TextField } from "@radix-ui/themes";
import { UserRound } from "lucide-react";
import { Field } from "@/components/ui/field";
import { api, openFresh } from "@/lib/api";
import { useSave } from "@/lib/use-save";
import { PasswordField } from "./password-field";
import styles from "./auth.module.css";

export function LoginForm() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const { saving, error, save } = useSave();
  return (
    <form
      className={styles.form}
      onSubmit={(e) => {
        e.preventDefault();
        save(async () => {
          await api("POST", "auth/login", { username, password });
          openFresh("/");
        });
      }}
    >
      <Field label="ชื่อผู้ใช้" htmlFor="login-username">
        <TextField.Root
          id="login-username"
          size="3"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          autoFocus
          required
          value={username}
          onChange={(e) => setUsername(e.target.value)}
        >
          <TextField.Slot>
            <UserRound size={17} aria-hidden />
          </TextField.Slot>
        </TextField.Root>
      </Field>
      <PasswordField
        id="login-password"
        label="รหัสผ่าน"
        optional
        autoComplete="current-password"
        value={password}
        onChange={setPassword}
      />
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
      <Button size="4" loading={saving} disabled={!username || !password}>
        เข้าสู่ระบบ
      </Button>
      <p className={styles.help}>ลืมรหัสผ่าน ติดต่อผู้ดูแลระบบเพื่อตั้งใหม่</p>
    </form>
  );
}
