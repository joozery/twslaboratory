"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { Button, TextField } from "@radix-ui/themes";
import { Search, UserRoundPlus } from "lucide-react";
import { Panel } from "@/components/ui/panel";
import { PillTabs } from "@/components/ui/pill-tabs";
import { isLastAdmin, ROLE_LABEL, ROLES, type Role } from "@/lib/users";
import { useUsers } from "@/store/clinic-store";
import { RolePermissions } from "./role-permissions";
import { UserRow } from "./user-row";
import styles from "./users.module.css";

const UserDialog = dynamic(() => import("./user-dialog"), { ssr: false });

export function UsersView() {
  const users = useUsers();
  const [query, setQuery] = useState("");
  const [role, setRole] = useState<Role | "all">("all");
  // null = closed, "new" = adding, otherwise the id being edited
  const [editing, setEditing] = useState<string | null>(null);

  const q = query.trim().toLowerCase();
  const found = users.filter((u) => u.name.toLowerCase().includes(q) || u.username.includes(q));
  const shown = role === "all" ? found : found.filter((u) => u.role === role);

  return (
    <div className={styles.page}>
      <Panel>
        <div className={styles.controls}>
          <TextField.Root
            className={styles.search}
            size="3"
            aria-label="ค้นหาผู้ใช้งาน"
            placeholder="ค้นหาชื่อหรือชื่อผู้ใช้"
            autoComplete="off"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          >
            <TextField.Slot>
              <Search size={18} aria-hidden />
            </TextField.Slot>
          </TextField.Root>
          <Button size="3" onClick={() => setEditing("new")}>
            <UserRoundPlus size={18} aria-hidden /> เพิ่มผู้ใช้งาน
          </Button>
        </div>
        <PillTabs
          label="บทบาท"
          value={role}
          options={[
            { value: "all" as const, label: "ทั้งหมด", count: found.length },
            ...ROLES.map((r) => ({ value: r, label: ROLE_LABEL[r], count: found.filter((u) => u.role === r).length })),
          ]}
          onChange={setRole}
        />
      </Panel>

      <div className={styles.columns}>
        <Panel className={styles.list}>
          {shown.length ? (
            <ul>
              {shown.map((u) => (
                <UserRow key={u.id} user={u} locked={isLastAdmin(users, u.id)} onEdit={setEditing} />
              ))}
            </ul>
          ) : (
            <p className={styles.empty}>{users.length ? "ไม่พบผู้ใช้งานตามเงื่อนไขนี้" : "ยังไม่มีผู้ใช้งาน เริ่มจากเพิ่มผู้ดูแลระบบคนแรก"}</p>
          )}
        </Panel>
        <RolePermissions />
      </div>

      {editing && (
        <UserDialog key={editing} id={editing === "new" ? undefined : editing} onClose={() => setEditing(null)} />
      )}
    </div>
  );
}
