"use client";

import { useState } from "react";
import { Button, Dialog, TextField } from "@radix-ui/themes";
import { CircleCheck, Search, UserRoundPlus } from "lucide-react";
import { Panel } from "@/components/ui/panel";
import { PillTabs } from "@/components/ui/pill-tabs";
import { isLastAdmin, ROLE_LABEL, ROLES, type Role } from "@/lib/users";
import type { UserEvent } from "@/lib/user-events";
import { useUsers } from "@/store/clinic-store";
import { RoleCards } from "./role-cards";
import { UserEvents } from "./user-events";
import { UserForm } from "./user-form";
import { UserRow } from "./user-row";
import styles from "./users.module.css";

export function UsersView({ events }: { events: UserEvent[] }) {
  const users = useUsers();
  const [query, setQuery] = useState("");
  const [role, setRole] = useState<Role | "all">("all");
  // null = closed, "new" = adding, otherwise the id being edited
  const [dialog, setDialog] = useState<string | null>(null);
  const [added, setAdded] = useState("");

  const q = query.trim().toLowerCase();
  const found = users.filter((u) => u.name.toLowerCase().includes(q) || u.email.includes(q));
  const shown = role === "all" ? found : found.filter((u) => u.role === role);
  const editedUser = users.find((u) => u.id === dialog);

  const close = () => setDialog(null);

  return (
    <div className={styles.page}>
      <Panel className={styles.list}>
        <div className={styles.listHead}>
          <PillTabs
            label="บทบาท"
            value={role}
            options={[
              { value: "all" as const, label: "ทั้งหมด", count: found.length },
              ...ROLES.map((r) => ({ value: r, label: ROLE_LABEL[r], count: found.filter((u) => u.role === r).length })),
            ]}
            onChange={setRole}
          />
          <TextField.Root
            className={styles.search}
            size="3"
            aria-label="ค้นหาผู้ใช้งาน"
            placeholder="ค้นหาชื่อหรืออีเมล"
            autoComplete="off"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          >
            <TextField.Slot>
              <Search size={18} aria-hidden />
            </TextField.Slot>
          </TextField.Root>
          <Button
            size="3"
            onClick={() => {
              setAdded("");
              setDialog("new");
            }}
          >
            <UserRoundPlus size={18} aria-hidden /> เพิ่มผู้ใช้งาน
          </Button>
        </div>
        <p role="status" className={styles.added}>
          {added && (
            <>
              <CircleCheck size={16} aria-hidden /> เพิ่ม {added} แล้ว เข้าสู่ระบบด้วย Google ได้ทันที
            </>
          )}
        </p>
        {shown.length ? (
          <>
            <div className={styles.columnsHead} aria-hidden>
              <span>ผู้ใช้งาน</span>
              <span>อีเมล Google</span>
              <span>บทบาท</span>
              <span>การเข้าสู่ระบบ</span>
              <span>สถานะ</span>
            </div>
            <ul>
              {shown.map((u) => (
                <UserRow key={u.id} user={u} locked={isLastAdmin(users, u.id)} onEdit={setDialog} />
              ))}
            </ul>
          </>
        ) : (
          <p className={styles.empty}>ไม่พบผู้ใช้งานตามเงื่อนไขนี้</p>
        )}
      </Panel>

      <UserEvents events={events} />

      <RoleCards />

      <Dialog.Root open={dialog === "new" || editedUser !== undefined} onOpenChange={(open) => !open && close()}>
        <Dialog.Content maxWidth="480px" aria-describedby={undefined}>
          <Dialog.Title mb={editedUser ? undefined : "1"}>{editedUser ? "แก้ไขผู้ใช้งาน" : "เพิ่มผู้ใช้งาน"}</Dialog.Title>
          {!editedUser && <p className={styles.intro}>ระบบไม่ได้ส่งอีเมลแจ้ง กรุณาบอกเจ้าหน้าที่ให้เข้าสู่ระบบด้วยอีเมลนี้</p>}
          <UserForm
            key={dialog}
            user={editedUser}
            onCancel={close}
            onDone={(email) => {
              if (!editedUser) setAdded(email);
              close();
            }}
          />
        </Dialog.Content>
      </Dialog.Root>
    </div>
  );
}
