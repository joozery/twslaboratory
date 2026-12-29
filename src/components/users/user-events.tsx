"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Panel } from "@/components/ui/panel";
import { bangkokNow, thaiDate } from "@/lib/format";
import { deviceOf, type UserChange, type UserEvent } from "@/lib/user-events";
import { ROLE_LABEL } from "@/lib/users";
import { useUsers } from "@/store/clinic-store";
import styles from "./user-events.module.css";

const ACTION: Record<UserEvent["action"], string> = {
  add: "เพิ่มผู้ใช้งาน",
  edit: "แก้ไขข้อมูล",
  suspend: "ระงับการใช้งาน",
  resume: "เปิดใช้งานอีกครั้ง",
};
const FIELD: Record<UserChange["field"], string> = { name: "ชื่อ", email: "อีเมล", role: "บทบาท" };

function describe(change: UserChange) {
  const [from, to] = change.field === "role" ? [ROLE_LABEL[change.from], ROLE_LABEL[change.to]] : [change.from, change.to];
  return `${FIELD[change.field]}: ${from || "-"} → ${to || "-"}`;
}

/** Who changed whose access, when, and from which device */
export function UserEvents({ events }: { events: UserEvent[] }) {
  const router = useRouter();
  const users = useUsers();
  const known = useRef(users);

  // a change made on this page adds a line here, which only the server has
  useEffect(() => {
    if (known.current === users) return;
    known.current = users;
    router.refresh();
  }, [users, router]);

  return (
    <Panel className={styles.panel}>
      <header>
        <h2>ประวัติการเพิ่มและเปลี่ยนสิทธิ์</h2>
        <p>บันทึกเวลา ผู้ทำรายการ เครื่อง และ IP ทุกครั้ง · แสดง 100 รายการล่าสุด</p>
      </header>
      {events.length ? (
        <div className={styles.scroll} tabIndex={0} role="group" aria-label="ประวัติการเพิ่มและเปลี่ยนสิทธิ์">
          <table>
            <thead>
              <tr>
                <th>เวลา</th>
                <th>รายการ</th>
                <th>ผู้ใช้งาน</th>
                <th>ทำโดย</th>
                <th>เครื่อง</th>
                <th>IP</th>
              </tr>
            </thead>
            <tbody>
              {events.map((e) => {
                const { date, time } = bangkokNow(new Date(e.at));
                return (
                  <tr key={e.id}>
                    <td className={styles.time}>
                      {thaiDate(date)}
                      <small>{time} น.</small>
                    </td>
                    <td>
                      <b data-action={e.action}>{ACTION[e.action]}</b>
                      {e.action === "add" && <small>บทบาท: {ROLE_LABEL[e.target.role]}</small>}
                      {e.changes.map((c) => (
                        <small key={c.field}>{describe(c)}</small>
                      ))}
                    </td>
                    <td>
                      {e.target.name}
                      <small>{e.target.email || "-"}</small>
                    </td>
                    <td>
                      {e.by.name}
                      <small>{e.by.email || "-"}</small>
                    </td>
                    <td title={e.userAgent}>{deviceOf(e.userAgent)}</td>
                    <td className={styles.ip}>{e.ip || "-"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <p className={styles.empty}>ยังไม่มีประวัติ เริ่มบันทึกตั้งแต่การเพิ่มหรือแก้ไขครั้งต่อไป</p>
      )}
    </Panel>
  );
}
