"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { Button, TextField } from "@radix-ui/themes";
import { Barcode, ScanBarcode, Search } from "lucide-react";
import { useRecordActions } from "@/components/records/record-actions";
import { Panel } from "@/components/ui/panel";
import { useClinicStore } from "@/store/clinic-store";
import styles from "./registration.module.css";

const CameraScanner = dynamic(() => import("./camera-scanner"), { ssr: false });

/** USB/Bluetooth scanners type the code and press Enter, so the text field covers them too */
export function ScanPanel() {
  const store = useClinicStore();
  const { view } = useRecordActions();
  const [code, setCode] = useState("");
  const [message, setMessage] = useState("");
  const [camera, setCamera] = useState(false);

  const find = (raw: string) => {
    const id = raw.trim().toUpperCase();
    if (!id) return setMessage("กรุณากรอกเลขที่ลงทะเบียน");
    const record = store.get().records.find((r) => r.id === id);
    if (!record) return setMessage(`ไม่พบเลขที่ ${id}`);
    setMessage("");
    setCode("");
    view(record.id);
  };

  return (
    <Panel title="สแกนบาร์โค้ด" icon={ScanBarcode}>
      {camera ? (
        <CameraScanner
          onCode={(value) => {
            setCamera(false);
            find(value);
          }}
          onClose={(reason) => {
            setCamera(false);
            setMessage(reason ?? "");
          }}
        />
      ) : (
        <button type="button" className={styles.scanBox} onClick={() => setCamera(true)}>
          <Barcode size={52} strokeWidth={1.6} aria-hidden />
          เปิดกล้องสแกนเลขที่ลงทะเบียน
        </button>
      )}
      <form
        className={styles.scanForm}
        onSubmit={(e) => {
          e.preventDefault();
          find(code);
        }}
      >
        <label htmlFor="scan-code">หรือยิงบาร์โค้ด / กรอกเลขที่</label>
        <TextField.Root
          id="scan-code"
          size="3"
          placeholder="TWS-XXXXXXXX-XXXX"
          value={code}
          autoComplete="off"
          onChange={(e) => {
            setCode(e.target.value);
            setMessage("");
          }}
        >
          <TextField.Slot>
            <Search size={16} aria-hidden />
          </TextField.Slot>
        </TextField.Root>
        <Button size="3">ค้นหา</Button>
        <p role="status" className={styles.scanMessage}>
          {message}
        </p>
      </form>
    </Panel>
  );
}
