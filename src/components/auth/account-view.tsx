"use client";

import { useState } from "react";
import { Badge, Button } from "@radix-ui/themes";
import { CircleCheck, KeyRound, LogOut, UserRound } from "lucide-react";
import { Panel } from "@/components/ui/panel";
import { api, logout } from "@/lib/api";
import { useSave } from "@/lib/use-save";
import { passwordProblem, ROLE_LABEL } from "@/lib/users";
import { useClinicStore } from "@/store/clinic-store";
import { PasswordField } from "./password-field";
import styles from "./auth.module.css";

export function AccountView() {
  const { me } = useClinicStore();
  return (
    <div className={styles.account}>
      <Panel title="ข้อมูลบัญชี" icon={UserRound}>
        <div className={styles.profile}>
          <div>
            <b>{me.name}</b>
            <small>{me.username}</small>
          </div>
          <Badge size="2">{ROLE_LABEL[me.role]}</Badge>
          <Button size="3" variant="surface" color="gray" onClick={logout}>
            <LogOut size={17} aria-hidden /> ออกจากระบบ
          </Button>
        </div>
      </Panel>
      <Panel title="เปลี่ยนรหัสผ่าน" icon={KeyRound}>
        <ChangePassword username={me.username} />
      </Panel>
    </div>
  );
}

const EMPTY = { current: "", password: "", repeat: "" };

function ChangePassword({ username }: { username: string }) {
  const [form, setForm] = useState(EMPTY);
  const [submitted, setSubmitted] = useState(false);
  const [done, setDone] = useState(false);
  const { saving, error, save, clearError } = useSave();
  const change = (key: keyof typeof EMPTY) => (value: string) => {
    setDone(false);
    clearError();
    setForm((f) => ({ ...f, [key]: value }));
  };
  const weak = passwordProblem(form.password);
  const mismatch = form.repeat !== form.password ? "รหัสผ่านไม่ตรงกัน" : undefined;

  return (
    <form
      className={styles.form}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        setSubmitted(true);
        if (!form.current || weak || mismatch) return;
        save(async () => {
          await api("POST", "auth/password", { current: form.current, password: form.password });
          setForm(EMPTY);
          setSubmitted(false);
          setDone(true);
        });
      }}
    >
      {/* lets password managers know which account this is */}
      <input type="text" autoComplete="username" value={username} readOnly hidden />
      <PasswordField
        id="pw-current"
        label="รหัสผ่านปัจจุบัน"
        autoComplete="current-password"
        value={form.current}
        onChange={change("current")}
        error={submitted && !form.current ? "กรุณากรอกรหัสผ่านปัจจุบัน" : undefined}
      />
      <PasswordField
        id="pw-new"
        label="รหัสผ่านใหม่"
        autoComplete="new-password"
        placeholder="อย่างน้อย 8 ตัวอักษร"
        value={form.password}
        onChange={change("password")}
        error={submitted ? weak : undefined}
      />
      <PasswordField
        id="pw-repeat"
        label="ยืนยันรหัสผ่านใหม่"
        autoComplete="new-password"
        value={form.repeat}
        onChange={change("repeat")}
        error={submitted ? mismatch : undefined}
      />
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
      <Button size="3" loading={saving}>
        เปลี่ยนรหัสผ่าน
      </Button>
      <p role="status" className={styles.done}>
        {done && (
          <>
            <CircleCheck size={17} aria-hidden /> เปลี่ยนแล้ว อุปกรณ์อื่นถูกออกจากระบบทั้งหมด
          </>
        )}
      </p>
    </form>
  );
}
