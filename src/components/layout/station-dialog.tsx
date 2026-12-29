"use client";

import { Dialog, IconButton, Select } from "@radix-ui/themes";
import { ShieldCheck, X } from "lucide-react";
import { postingLabel } from "@/lib/stations";
import { can, ROLE_LABEL } from "@/lib/users";
import { useClinicStore, useCurrentStations } from "@/store/clinic-store";
import { useStations } from "@/store/station-store";
import styles from "./layout.module.css";

/** Which station this computer stands at. The child is the button that opens it. */
export function StationDialog({ children }: { children: React.ReactElement }) {
  const { me } = useClinicStore();
  const { posting, setPosting } = useStations();
  const stations = useCurrentStations();
  return (
    <Dialog.Root>
      <Dialog.Trigger>{children}</Dialog.Trigger>
      <Dialog.Content maxWidth="640px" aria-describedby={undefined}>
        <Dialog.Title size="4" className={styles.dialogTitle}>
          <ShieldCheck size={19} aria-hidden /> จัดการจุดตรวจประจำการและสิทธิ์เจ้าหน้าที่
          <Dialog.Close>
            <IconButton variant="ghost" color="gray" aria-label="ปิด">
              <X size={18} />
            </IconButton>
          </Dialog.Close>
        </Dialog.Title>
        <div className={styles.dialogBox}>
          <b>บัญชีที่กำลังใช้งาน · {me.email}</b>
          <div>
            <span>จุดตรวจประจำการของคุณ:</span>
            <Select.Root size="3" value={posting} onValueChange={setPosting}>
              <Select.Trigger aria-label="จุดตรวจประจำการ" />
              <Select.Content position="popper">
                <Select.Item value="all">ทุกจุดตรวจ (ศูนย์ควบคุม)</Select.Item>
                {stations.map((s) => (
                  <Select.Item key={s.id} value={s.id}>
                    {postingLabel(s.id, stations)}
                  </Select.Item>
                ))}
              </Select.Content>
            </Select.Root>
          </div>
          <small>จำไว้เฉพาะเครื่องนี้ และใช้เป็นจุดเริ่มต้นของโหมดสแกนจุดตรวจด่วน</small>
        </div>
        <p className={styles.dialogBox}>
          <span>
            <b>สิทธิ์ของคุณ ({ROLE_LABEL[me.role]}):</b> ใช้หน้า <b>ลงทะเบียนและบาร์โค้ด</b> และ <b>รายงานและดึงข้อมูล</b>
            {can(me.role, "admin") ? " รวมถึงจัดการผู้ใช้งานและตั้งค่าระบบ" : " ส่วนการจัดการผู้ใช้งานและตั้งค่าเป็นของผู้ดูแลระบบ"}
          </span>
        </p>
      </Dialog.Content>
    </Dialog.Root>
  );
}
