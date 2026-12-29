"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, UserPen } from "lucide-react";
import { PatientDetail } from "@/components/registration/patient-detail";
import { ActionButton } from "@/components/ui/action-button";
import { UnsavedDialog } from "@/components/ui/unsaved-dialog";
import { thaiDate } from "@/lib/format";
import { useClinicStore, useRecords } from "@/store/clinic-store";
import workspace from "@/components/registration/workspace.module.css";
import styles from "./patients.module.css";

/** One person on a page of their own, opened from the report lists */
export function PatientEdit({ id }: { id: string }) {
  const store = useClinicStore();
  const router = useRouter();
  const record = useRecords().find((r) => r.id === id);
  // older visits arrive after the page is on screen
  const [searched, setSearched] = useState(false);
  const [dirty, setDirty] = useState(false);
  // where to go once the user agrees to drop unsaved edits
  const [leaving, setLeaving] = useState<string | null>(null);

  useEffect(() => {
    let here = true;
    void store.loadHistory().then(() => here && setSearched(true));
    return () => void (here = false);
  }, [store]);

  useEffect(() => {
    if (!dirty) return;
    const onUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    // the menu is outside this page, so its links are caught on their way
    const onClick = (e: MouseEvent) => {
      const link = e.target instanceof Element ? e.target.closest("a") : null;
      if (!link || link.target === "_blank" || link.origin !== location.origin || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      e.stopPropagation();
      setLeaving(link.pathname + link.search);
    };
    window.addEventListener("beforeunload", onUnload);
    window.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onUnload);
      window.removeEventListener("click", onClick, true);
    };
  }, [dirty]);

  // the list puts itself back where it was, so the page must not jump to the top
  const go = (path: string) => router.push(path, { scroll: path !== store.listPath() });
  const back = () => {
    const path = store.listPath();
    if (dirty) setLeaving(path);
    else go(path);
  };

  return (
    <div className={styles.page}>
      <div className={styles.company}>
        <ActionButton tone="outline" onClick={back}>
          <ArrowLeft size={15} aria-hidden /> กลับไปรายชื่อ
        </ActionButton>
        <h2>
          <UserPen size={20} aria-hidden /> แก้ไขข้อมูลผู้รับบริการ
        </h2>
        {record && (
          <span>
            {record.id} · ตรวจวันที่ {thaiDate(record.date)}
          </span>
        )}
      </div>
      {record ? (
        <div className={workspace.main}>
          <PatientDetail record={record} onDirtyChange={setDirty} />
        </div>
      ) : (
        <p role="status" className={`${styles.table} ${styles.empty}`}>
          {searched ? "ไม่พบผู้รับบริการรายนี้" : "กำลังโหลดข้อมูล..."}
        </p>
      )}
      <UnsavedDialog open={leaving !== null} name={record?.name} onStay={() => setLeaving(null)} onLeave={() => leaving && go(leaving)} />
    </div>
  );
}
