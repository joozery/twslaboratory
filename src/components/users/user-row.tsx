"use client";

import { Badge, IconButton, Switch } from "@radix-ui/themes";
import { Pencil } from "lucide-react";
import { useSave } from "@/lib/use-save";
import { ROLE_LABEL, type Role, type User } from "@/lib/users";
import { useClinicStore } from "@/store/clinic-store";
import styles from "./users.module.css";

const ROLE_COLOR: Record<Role, "blue" | "teal" | "gray"> = { admin: "blue", registrar: "teal", viewer: "gray" };

type Props = { user: User; locked: boolean; onEdit: (id: string) => void };

/** locked: the only active admin, who must not be suspended */
export function UserRow({ user, locked, onEdit }: Props) {
  const store = useClinicStore();
  const { saving, error, save } = useSave();
  return (
    <li className={styles.row} data-inactive={!user.active || undefined}>
      <span className={styles.avatar} aria-hidden>
        {user.name.replace(/^[เแโใไ]/, "")[0]}
      </span>
      <div className={styles.person}>
        <b>{user.name}</b>
        <small>{user.username}</small>
        {error && (
          <small role="alert" className={styles.rowError}>
            {error}
          </small>
        )}
      </div>
      <Badge size="2" color={ROLE_COLOR[user.role]} className={styles.role}>
        {ROLE_LABEL[user.role]}
      </Badge>
      <label className={styles.active} title={locked ? "ต้องมีผู้ดูแลระบบที่ใช้งานได้อย่างน้อย 1 คน" : undefined}>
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
