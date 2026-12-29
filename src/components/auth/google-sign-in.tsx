"use client";

import { useState } from "react";
import { Button, Select } from "@radix-ui/themes";
import { LogIn } from "lucide-react";
import { Field } from "@/components/ui/field";
import { parsePosting, postingLabel, savePosting, type Posting, type Station } from "@/lib/stations";
import styles from "./auth.module.css";

type Props = { ready: boolean; problem?: string; initialPosting: Posting; stations: Station[] };

export function GoogleSignIn({ ready, problem, initialPosting, stations }: Props) {
  const [posting, setPosting] = useState(initialPosting);
  return (
    <div className={styles.form}>
      <Field label="จุดตรวจที่ประจำการ (สลับภายหลังได้)" htmlFor="login-station">
        <Select.Root
          size="3"
          value={posting}
          onValueChange={(value) => {
            const next = parsePosting(value, stations);
            savePosting(next);
            setPosting(next);
          }}
        >
          <Select.Trigger id="login-station" className={styles.stationSelect} />
          <Select.Content position="popper">
            <Select.Item value="all">ทุกจุดตรวจ (ศูนย์ควบคุม)</Select.Item>
            {stations.map((s) => (
              <Select.Item key={s.id} value={s.id}>
                {postingLabel(s.id, stations)}
              </Select.Item>
            ))}
          </Select.Content>
        </Select.Root>
      </Field>
      {problem && (
        <p role="alert" className={styles.error}>
          {problem}
        </p>
      )}
      {ready ? (
        <Button size="4" asChild>
          {/* a plain link: this leaves the app for Google's own page */}
          <a href="/api/auth/google">
            <LogIn size={18} aria-hidden /> เข้าสู่ระบบด้วย Google
          </a>
        </Button>
      ) : (
        <Button size="4" disabled>
          <LogIn size={18} aria-hidden /> Google ยังไม่ได้ตั้งค่า
        </Button>
      )}
    </div>
  );
}
