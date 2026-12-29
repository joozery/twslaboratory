"use client";

import { useState } from "react";
import { AlertDialog, Button, Flex, IconButton, Select, TextField } from "@radix-ui/themes";
import { MapPinned, Plus, Trash2 } from "lucide-react";
import { Panel } from "@/components/ui/panel";
import { thaiDate } from "@/lib/format";
import { MAX_STATION_LABEL, stationProblem, type Station } from "@/lib/stations";
import { useSave } from "@/lib/use-save";
import { useClinicStore, useCurrentStations } from "@/store/clinic-store";
import styles from "./settings.module.css";

/** Saved at once, unlike the form below it */
export function StationsSection() {
  const store = useClinicStore();
  const stations = useCurrentStations();
  const [label, setLabel] = useState("");
  const [after, setAfter] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [removing, setRemoving] = useState<Station | null>(null);
  const { saving, error, save, clearError } = useSave();
  // the doctor usually comes last, so a new station goes just before that
  const place = stations.some((s) => s.id === after) ? after : stations[Math.max(0, stations.length - 2)].id;

  const add = () => {
    const found = stationProblem({ label }, stations);
    setProblem(found);
    if (found) return;
    save(async () => {
      await store.addStation({ label: label.trim(), after: place });
      setLabel("");
      setAfter("");
    });
  };

  return (
    <div id="stations" className={styles.anchor}>
      <Panel title="จุดตรวจ" icon={MapPinned}>
        <ol className={styles.stations}>
          {stations.map((s, i) => (
            <li key={s.id}>
              <i aria-hidden>{i + 1}</i>
              <span>
                {s.label}
                {s.from && <small>เพิ่มเมื่อ {thaiDate(s.from)}</small>}
              </span>
              {s.from && (
                <IconButton variant="soft" color="red" aria-label={`ลบจุดตรวจ ${s.label}`} title="ลบ" onClick={() => setRemoving(s)}>
                  <Trash2 size={16} />
                </IconButton>
              )}
            </li>
          ))}
        </ol>
        <form
          noValidate
          autoComplete="off"
          className={styles.addStation}
          onSubmit={(e) => {
            e.preventDefault();
            add();
          }}
        >
          <TextField.Root
            size="3"
            aria-label="ชื่อจุดตรวจใหม่"
            placeholder="ชื่อจุดตรวจใหม่ เช่น ตรวจการได้ยิน"
            maxLength={MAX_STATION_LABEL}
            color={problem ? "red" : undefined}
            aria-invalid={problem ? true : undefined}
            value={label}
            onChange={(e) => {
              setProblem(null);
              clearError();
              setLabel(e.target.value);
            }}
          />
          <Select.Root size="3" value={place} onValueChange={setAfter}>
            <Select.Trigger aria-label="ลำดับของจุดตรวจใหม่" />
            <Select.Content position="popper">
              {stations.map((s, i) => (
                <Select.Item key={s.id} value={s.id}>
                  ต่อจาก {i + 1}. {s.label}
                </Select.Item>
              ))}
            </Select.Content>
          </Select.Root>
          <Button type="submit" size="3" loading={saving}>
            <Plus size={17} aria-hidden /> เพิ่มจุดตรวจ
          </Button>
        </form>
        {(problem || error) && (
          <p role="alert" className={styles.failed}>
            {problem || error}
          </p>
        )}
        <p className={styles.note}>มีผลกับผู้รับบริการที่ตรวจตั้งแต่วันที่เพิ่มเป็นต้นไป ข้อมูลวันก่อนหน้าไม่เปลี่ยน เครื่องอื่นเห็นภายใน 10 วินาที</p>
      </Panel>

      <AlertDialog.Root open={removing !== null} onOpenChange={(open) => !open && setRemoving(null)}>
        <AlertDialog.Content maxWidth="440px">
          <AlertDialog.Title>ลบจุดตรวจ “{removing?.label}”?</AlertDialog.Title>
          <AlertDialog.Description size="3">
            ผู้รับบริการตั้งแต่วันนี้จะไม่ต้องผ่านจุดนี้ สถานะที่บันทึกไว้วันนี้ของจุดนี้จะไม่แสดง ส่วนข้อมูลวันก่อนหน้ายังอยู่ครบ
          </AlertDialog.Description>
          <Flex gap="3" mt="4" justify="end">
            <AlertDialog.Cancel>
              <Button variant="soft" color="gray" size="3">
                ยกเลิก
              </Button>
            </AlertDialog.Cancel>
            <AlertDialog.Action>
              <Button color="red" size="3" onClick={() => removing && save(() => store.removeStation(removing.id))}>
                ลบจุดตรวจ
              </Button>
            </AlertDialog.Action>
          </Flex>
        </AlertDialog.Content>
      </AlertDialog.Root>
    </div>
  );
}
