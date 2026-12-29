"use client";

import { Badge, IconButton, Switch } from "@radix-ui/themes";
import { CircleCheck, Clock, Pencil, TriangleAlert } from "lucide-react";
import { useSave } from "@/lib/use-save";
import { ROLE_LABEL, type Role, type User } from "@/lib/users";
import { useClinicStore } from "@/store/clinic-store";
import styles from "./users.module.css";

const ROLE_COLOR: Record<Role, "blue" | "teal" | "gray"> = { admin: "blue", registrar: "teal", viewer: "gray" };

type Props = { user: User; locked: boolean; onEdit: (id: string) => void };

/** locked: the only admin who can get in, who must not be suspended */
export function UserRow({ user, locked, onEdit }: Props) {
  const store = useClinicStore();
  const { saving, error, save } = useSave();
  return (
    <li className={styles.row} data-inactive={!user.active || undefined}>
      <span className={styles.avatar} aria-hidden>
        {user.name.replace(/^[เแโใไ]/, "")[0]?.toUpperCase()}
      </span>
      <div className={styles.person}>
        <b>
          {user.name}
          {user.id === store.me.id && <span className={styles.me}>คุณ</span>}
        </b>
        {error && (
          <small role="alert" className={styles.rowError}>
            {error}
          </small>
        )}
      </div>
      <span className={styles.email}>{user.email || "-"}</span>
      <Badge size="2" color={ROLE_COLOR[user.role]} className={styles.role}>
        {ROLE_LABEL[user.role]}
      </Badge>
      <SignInState user={user} />
      <label className={styles.active} title={locked ? "ต้องมีผู้ดูแลระบบที่เข้าสู่ระบบได้อย่างน้อย 1 คน" : undefined}>
        <Switch
          checked={user.active}
          disabled={locked || saving}
          aria-label={`เปิดใช้งาน ${user.name}`}
          onCheckedChange={(active) => save(() => store.updateUser(user.id, { active }))}
        />
        <span>{user.active ? "ใช้งาน" : "ระงับ"}</span>
      </label>
      <IconButton variant="soft" size="2" aria-label={`แก้ไข ${user.name}`} title="แก้ไข" onClick={() => onEdit(user.id)}>
        <Pencil size={16} />
      </IconButton>
    </li>
  );
}

function SignInState({ user }: { user: User }) {
  if (!user.email)
    return (
      <span className={styles.state} data-state="missing">
        <TriangleAlert size={15} aria-hidden /> ต้องเพิ่มอีเมล
      </span>
    );
  return user.linked ? (
    <span className={styles.state} data-state="linked">
      <CircleCheck size={15} aria-hidden /> เคยเข้าใช้แล้ว
    </span>
  ) : (
    <span className={styles.state}>
      <Clock size={15} aria-hidden /> รอเข้าครั้งแรก
    </span>
  );
}
