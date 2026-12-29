"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { Checkbox, Select, TextField } from "@radix-ui/themes";
import { Camera, ScanBarcode, Search, Upload, UserRoundPlus } from "lucide-react";
import { ActionButton } from "@/components/ui/action-button";
import { Panel } from "@/components/ui/panel";
import { thaiDate } from "@/lib/format";
import { findByCode, searchRecords } from "@/lib/records";
import { postingLabel, REGISTRATION, stationsOn, type StationId } from "@/lib/stations";
import type { VisitRecord } from "@/lib/types";
import { useAllStations, useClinicStore, useWorkDate } from "@/store/clinic-store";
import { useStations } from "@/store/station-store";
import styles from "./workspace.module.css";

const ImportDialog = dynamic(() => import("@/components/records/import-dialog"), { ssr: false });
const CameraScanner = dynamic(() => import("./camera-scanner"), { ssr: false });

type Props = {
  query: string;
  onQuery: (query: string) => void;
  onFound: (id: string) => void;
  onNew: () => void;
};

/** USB/Bluetooth scanners type the code and press Enter, so the search field covers them too */
export function ActionBar({ query, onQuery, onFound, onNew }: Props) {
  const store = useClinicStore();
  const { posting } = useStations();
  const [message, setMessage] = useState<{ text: string; ok?: boolean } | null>(null);
  const [camera, setCamera] = useState(false);
  const [importing, setImporting] = useState(false);
  const [quick, setQuick] = useState(false);
  // follows the station of this device until another one is picked
  const [picked, setPicked] = useState<StationId | null>(null);
  // the day being worked on may have other stations than today
  const stations = stationsOn(useAllStations(), useWorkDate());
  const station = [picked, posting].find((id) => stations.some((s) => s.id === id)) ?? REGISTRATION;

  const pass = async (record: VisitRecord) => {
    const { workDate } = store.get();
    if (record.date !== workDate)
      return setMessage({ text: `${record.name} อยู่ในรายชื่อวันที่ ${thaiDate(record.date)} ไม่ใช่วันที่เลือก จึงยังไม่บันทึกสถานะ` });
    try {
      await store.setStation(record.id, station, "done");
      setMessage({ ok: true, text: `${record.name} ผ่าน${postingLabel(station, stations)} แล้ว` });
    } catch (e) {
      setMessage({ text: `${record.name}: ${e instanceof Error ? e.message : "บันทึกไม่สำเร็จ"} กรุณาสแกนใหม่` });
    }
  };

  const find = (raw: string) => {
    if (!raw.trim()) return setMessage({ text: "กรุณาสแกนบาร์โค้ดหรือพิมพ์ชื่อ" });
    const { records, workDate } = store.get();
    const exact = findByCode(records, raw, workDate);
    // a name opens the person when only one matches; otherwise it keeps filtering the list
    const named = exact ? [] : searchRecords(records.filter((r) => r.date === workDate), raw);
    const record = exact ?? (named.length === 1 ? named[0] : undefined);
    if (!record) return setMessage(named.length ? null : { text: `ไม่พบ “${raw.trim()}”` });
    onQuery("");
    setMessage(null);
    // only a scanned code may change a status, never a guess from a name
    if (quick && exact) void pass(record);
    else onFound(record.id);
  };

  return (
    <Panel>
      <form
        className={styles.bar}
        onSubmit={(e) => {
          e.preventDefault();
          find(query);
        }}
      >
        <TextField.Root
          className={styles.scan}
          size="3"
          aria-label="ค้นหาหรือสแกนบาร์โค้ด"
          placeholder="ค้นหาด้วยชื่อ หรือสแกนบาร์โค้ด / HN เพื่อแสดงรายการตรวจทั้งหมดทันที..."
          autoComplete="off"
          value={query}
          onChange={(e) => {
            onQuery(e.target.value);
            setMessage(null);
          }}
        >
          <TextField.Slot>
            <ScanBarcode size={19} aria-hidden />
          </TextField.Slot>
        </TextField.Root>
        <label className={styles.quick}>
          <Checkbox checked={quick} onCheckedChange={(on) => setQuick(on === true)} /> โหมดสแกนจุดตรวจด่วน
        </label>
        {quick && (
          <Select.Root size="3" value={station} onValueChange={(v) => setPicked(v)}>
            <Select.Trigger aria-label="จุดตรวจสำหรับสแกนด่วน" variant="soft" />
            <Select.Content position="popper">
              {stations.map((s) => (
                <Select.Item key={s.id} value={s.id}>
                  ยิงบาร์โค้ด → {s.label} เสร็จสิ้น
                </Select.Item>
              ))}
            </Select.Content>
          </Select.Root>
        )}
        <ActionButton type="submit">
          <Search size={16} aria-hidden /> ค้นหา / สแกน
        </ActionButton>
        {/* desks have a barcode scanner; phones use the camera instead */}
        <ActionButton className={styles.camera} onClick={() => setCamera(!camera)}>
          <Camera size={16} aria-hidden /> กล้อง
        </ActionButton>
        <ActionButton tone="outline" className={styles.import} onClick={() => setImporting(true)}>
          <Upload size={16} aria-hidden /> นำเข้า Excel / CSV
        </ActionButton>
        <ActionButton tone="primary" onClick={onNew}>
          <UserRoundPlus size={16} aria-hidden /> ลงทะเบียนใหม่
        </ActionButton>
      </form>
      {camera && (
        <div className={styles.cameraBox}>
          <CameraScanner
            onCode={(value) => {
              setCamera(false);
              find(value);
            }}
            onClose={(reason) => {
              setCamera(false);
              setMessage(reason ? { text: reason } : null);
            }}
          />
        </div>
      )}
      <p role="status" className={styles.message} data-ok={message?.ok}>
        {message?.text}
      </p>
      {importing && <ImportDialog onClose={() => setImporting(false)} />}
    </Panel>
  );
}
