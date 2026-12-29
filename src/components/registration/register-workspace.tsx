"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { StationOverview } from "@/components/stations/station-overview";
import { UnsavedDialog } from "@/components/ui/unsaved-dialog";
import { useClinicStore, useRecords, useWorkDate } from "@/store/clinic-store";
import { ActionBar } from "./action-bar";
import { PatientDetail } from "./patient-detail";
import { PatientList } from "./patient-list";
import { RegistrationForm } from "./registration-form";
import styles from "./workspace.module.css";

export function RegisterWorkspace() {
  const store = useClinicStore();
  const records = useRecords();
  const workDate = useWorkDate();
  const firstOf = (date: string) => store.get().records.find((r) => r.date === date)?.id ?? null;
  const [query, setQuery] = useState("");
  // null = the form for a new person
  const [selected, setSelected] = useState<string | null>(() => firstOf(store.get().workDate));
  const [dirty, setDirty] = useState(false);
  // what to do once the user agrees to drop unsaved edits
  const [waiting, setWaiting] = useState<(() => void) | null>(null);
  const main = useRef<HTMLDivElement>(null);

  const ofDay = useMemo(() => records.filter((r) => r.date === workDate), [records, workDate]);
  const record = selected ? records.find((r) => r.id === selected) : undefined;

  const open = useCallback((next: string | null) => {
    setSelected(next);
    // on narrow screens the list and the details are stacked
    if (window.matchMedia("(max-width: 1080px)").matches)
      requestAnimationFrame(() => main.current?.scrollIntoView({ block: "start" }));
  }, []);
  const guard = (go: () => void) => (dirty ? setWaiting(() => go) : go());
  const select = (next: string | null) => {
    if (next !== selected) guard(() => open(next));
    else open(next);
  };
  const changeDate = (date: string) =>
    guard(() => {
      store.setWorkDate(date);
      setSelected(firstOf(date));
    });

  return (
    <div className={styles.workspace}>
      <StationOverview records={ofDay} date={workDate} onDate={changeDate} />
      <ActionBar query={query} onQuery={setQuery} onFound={select} onNew={() => select(null)} />
      <div className={styles.columns}>
        <PatientList records={ofDay} query={query} selected={selected} onSelect={select} />
        <div ref={main} className={styles.main}>
          {record && <PatientDetail key={record.id} record={record} onDirtyChange={setDirty} />}
          {/* stays mounted, so looking someone up does not lose a half-typed registration */}
          <div hidden={Boolean(record)}>
            <RegistrationForm onSaved={open} />
          </div>
        </div>
      </div>

      <UnsavedDialog open={waiting !== null} name={record?.name} onStay={() => setWaiting(null)} onLeave={() => waiting?.()} />
    </div>
  );
}
