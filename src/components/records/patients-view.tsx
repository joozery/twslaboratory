"use client";

import { useDeferredValue, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Button, IconButton, Select, TextField } from "@radix-ui/themes";
import { ChevronLeft, ChevronRight, FileSpreadsheet, Search, SearchX, X } from "lucide-react";
import * as m from "motion/react-m";
import { rise } from "@/components/motion/variants";
import { Panel } from "@/components/ui/panel";
import { PillTabs } from "@/components/ui/pill-tabs";
import { exportRecords } from "@/lib/export-excel";
import { formatNumber, thaiDate, thaiMonth } from "@/lib/format";
import { findDuplicates, searchRecords } from "@/lib/records";
import type { VisitRecord } from "@/lib/types";
import { useCan, useClinicStore, useRecords } from "@/store/clinic-store";
import { PatientRow } from "./patient-row";
import styles from "./patients.module.css";

const PAGE_SIZE = 20;
const ALL = "all";
const VIEWS = { all: "ทั้งหมด", today: "วันนี้", month: "เดือนนี้", duplicates: "อาจซ้ำ" } as const;
type View = keyof typeof VIEWS;

/** Days normally; in the duplicates view, the visits of one person in one month */
const groupKey = (r: VisitRecord, view: View) =>
  view === "duplicates" ? `${r.citizenId}|${r.date.slice(0, 7)}` : r.date;

export function PatientsView({ initialCompany = ALL }: { initialCompany?: string }) {
  const { today } = useClinicStore();
  const records = useRecords();
  const canExport = useCan("export");
  const [query, setQuery] = useState("");
  const [company, setCompany] = useState(initialCompany);
  const [view, setView] = useState<View>("all");
  const [page, setPage] = useState(0);
  const deferredQuery = useDeferredValue(query);
  const top = useRef<HTMLDivElement>(null);

  const companies = useMemo(() => {
    const names = new Set(records.map((r) => r.company));
    if (initialCompany !== ALL) names.add(initialCompany);
    return [...names].sort();
  }, [records, initialCompany]);

  // search and company apply first, so the tab counts always match what each tab will show
  const byView = useMemo((): Record<View, VisitRecord[]> => {
    const match = (list: VisitRecord[]) =>
      searchRecords(company === ALL ? list : list.filter((r) => r.company === company), deferredQuery);
    const all = match(records);
    return {
      all,
      today: all.filter((r) => r.date === today),
      month: all.filter((r) => r.date.startsWith(today.slice(0, 7))),
      duplicates: match(findDuplicates(records).flat()),
    };
  }, [records, company, deferredQuery, today]);

  const results = byView[view];
  const pages = Math.max(1, Math.ceil(results.length / PAGE_SIZE));
  const current = Math.min(page, pages - 1);
  const start = current * PAGE_SIZE;

  const groups = useMemo(() => {
    const totals = new Map<string, number>();
    for (const r of results) totals.set(groupKey(r, view), (totals.get(groupKey(r, view)) ?? 0) + 1);
    const out = new Map<string, VisitRecord[]>();
    for (const r of results.slice(start, start + PAGE_SIZE)) {
      const key = groupKey(r, view);
      out.set(key, [...(out.get(key) ?? []), r]);
    }
    return [...out].map(([key, items]) => ({ key, items, total: totals.get(key) ?? 0 }));
  }, [results, view, start]);

  const goTo = (next: number) => {
    setPage(next);
    top.current?.scrollIntoView({ block: "start" });
  };
  const clear = () => {
    setQuery("");
    setCompany(ALL);
    setView("all");
    setPage(0);
  };

  return (
    <div ref={top} className={styles.page}>
      <Panel className={styles.filters}>
        <div className={styles.controls}>
          <TextField.Root
            className={styles.search}
            size="3"
            aria-label="ค้นหาผู้รับบริการ"
            placeholder="ค้นหาชื่อ เลขบัตรประชาชน หรือเลขที่ลงทะเบียน"
            autoComplete="off"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(0);
            }}
          >
            <TextField.Slot>
              <Search size={18} aria-hidden />
            </TextField.Slot>
            {query && (
              <TextField.Slot side="right">
                <IconButton variant="ghost" color="gray" size="1" aria-label="ล้างคำค้นหา" onClick={() => setQuery("")}>
                  <X size={16} />
                </IconButton>
              </TextField.Slot>
            )}
          </TextField.Root>
          <Select.Root
            size="3"
            value={company}
            onValueChange={(v) => {
              setCompany(v);
              setPage(0);
            }}
          >
            <Select.Trigger aria-label="กรองตามบริษัท" className={styles.company} />
            <Select.Content position="popper">
              <Select.Item value={ALL}>ทุกบริษัท</Select.Item>
              {companies.map((c) => (
                <Select.Item key={c} value={c}>
                  {c}
                </Select.Item>
              ))}
            </Select.Content>
          </Select.Root>
          {canExport && (
            <Button
              size="3"
              variant="soft"
              disabled={!results.length}
              onClick={() => exportRecords(results, `ผู้รับบริการ-${today}`)}
            >
              <FileSpreadsheet size={17} aria-hidden /> ส่งออก Excel
            </Button>
          )}
        </div>
        <PillTabs
          label="ช่วงข้อมูล"
          value={view}
          options={(Object.keys(VIEWS) as View[]).map((v) => ({ value: v, label: VIEWS[v], count: byView[v].length }))}
          onChange={(v) => {
            setView(v);
            setPage(0);
          }}
        />
      </Panel>

      {groups.map(({ key, items, total }) => (
        <m.section key={key} variants={rise} className={styles.group}>
          <h2>
            {view === "duplicates"
              ? `${items[0].name} ในเดือน${thaiMonth(items[0].date.slice(0, 7))}`
              : `${key === today ? "วันนี้ " : ""}${thaiDate(key)}`}
            <span>{view === "duplicates" ? `${total} ครั้ง` : `${total} คน`}</span>
          </h2>
          <ul>
            {items.map((r) => (
              <PatientRow key={r.id} record={r} showDate={view === "duplicates"} />
            ))}
          </ul>
        </m.section>
      ))}

      {results.length === 0 && (
        <Panel className={styles.empty}>
          <SearchX size={32} aria-hidden />
          <p>{records.length ? "ไม่พบผู้รับบริการตามเงื่อนไขนี้" : "ยังไม่มีผู้รับบริการ"}</p>
          {records.length ? (
            <Button variant="soft" onClick={clear}>
              ล้างตัวกรองทั้งหมด
            </Button>
          ) : (
            <Button asChild>
              <Link href="/register">ลงทะเบียนคนแรก</Link>
            </Button>
          )}
        </Panel>
      )}

      <div className={styles.pager}>
        <p role="status">
          {results.length > 0 &&
            `แสดง ${start + 1}-${Math.min(start + PAGE_SIZE, results.length)} จาก ${formatNumber(results.length)} รายการ`}
        </p>
        {pages > 1 && (
          <>
            <Button variant="surface" color="gray" disabled={current === 0} onClick={() => goTo(current - 1)}>
              <ChevronLeft size={16} aria-hidden /> ก่อนหน้า
            </Button>
            <span>
              {current + 1} / {pages}
            </span>
            <Button variant="surface" color="gray" disabled={current >= pages - 1} onClick={() => goTo(current + 1)}>
              ถัดไป <ChevronRight size={16} aria-hidden />
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
