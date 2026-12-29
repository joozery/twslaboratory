"use client";

import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Select, TextField } from "@radix-ui/themes";
import {
  ArrowLeft, ArrowUpRight, Barcode, Building2, ChevronLeft, ChevronRight, Download, FileSpreadsheet, Printer, Search, Tags, Upload,
} from "lucide-react";
import * as m from "motion/react-m";
import { rise } from "@/components/motion/variants";
import { RiskLink } from "@/components/stations/risk-link";
import { StationDots } from "@/components/stations/station-steps";
import { ActionButton } from "@/components/ui/action-button";
import { Panel } from "@/components/ui/panel";
import { PillTabs } from "@/components/ui/pill-tabs";
import { exportRecords, exportRecordsCsv } from "@/lib/export-excel";
import { formatNumber, thaiDate, thaiMonth } from "@/lib/format";
import { barcodeOf, searchRecords } from "@/lib/records";
import { isComplete, isFinished, isRegistered, progressOf, stationsOn, type Station, type StationId } from "@/lib/stations";
import { stickersFor } from "@/lib/sticker";
import { downloadStickers, MAX_IMAGE_STICKERS } from "@/lib/sticker-image";
import { testCode } from "@/lib/tests";
import type { VisitRecord } from "@/lib/types";
import { useSave } from "@/lib/use-save";
import { useStickerFormat } from "@/lib/use-sticker-format";
import { useAllStations, useCan, useClinicStore, useRecords, useTests } from "@/store/clinic-store";
import { useRecordActions } from "./record-actions";
import styles from "./patients.module.css";

const ImportDialog = dynamic(() => import("./import-dialog"), { ssr: false });

/** Most people whose stickers are printed at once */
const MAX_PEOPLE = 200;
const PAGE_SIZE = 50;
const ALL = "all";

const STATES = {
  all: { label: "ทั้งหมด", match: () => true },
  registered: { label: "ลงทะเบียนแล้ว", match: isRegistered },
  waiting: { label: "ยังไม่ลงทะเบียน", match: (r: VisitRecord) => !isRegistered(r) },
  going: { label: "กำลังตรวจ (ยังไม่ครบทุกจุด)", match: (r: VisitRecord, all: Station[]) => isRegistered(r) && !isComplete(all, r) },
  complete: { label: "ตรวจครบทุกจุดแล้ว", match: (r: VisitRecord, all: Station[]) => isComplete(all, r) },
} satisfies Record<string, { label: string; match: (r: VisitRecord, all: Station[]) => boolean }>;
type State = keyof typeof STATES;

/** The company and department filter shares one menu; the first letter says which of the two was picked */
const COMPANY = "c:";
const DEPARTMENT = "d:";
const inPlace = (r: VisitRecord, place: string) =>
  place === ALL || (place.startsWith(COMPANY) ? r.company : r.department) === place.slice(2);

const names = (values: string[]) => [...new Set(values)].filter(Boolean).sort((a, b) => a.localeCompare(b, "th"));

/** A day, or a whole month as YYYY-MM */
const periodLabel = (date: string) => (date.length === 7 ? `เดือน${thaiMonth(date)}` : thaiDate(date));

type Props = {
  /** The report of this company only */
  company?: string;
  initialMonth?: string;
};

export function PatientsView({ company, initialMonth }: Props) {
  const store = useClinicStore();
  const router = useRouter();
  const everyone = useRecords();
  const records = useMemo(() => (company ? everyone.filter((r) => r.company === company) : everyone), [everyone, company]);
  const tests = useTests();
  const stations = useAllStations();
  const canExport = useCan("export");
  const canRegister = useCan("register");
  const { print, printPeople } = useRecordActions();
  const [format] = useStickerFormat();
  // coming back from editing someone: the list is as it was left
  const path = company ? `/companies?${new URLSearchParams({ name: company, ...(initialMonth && { month: initialMonth }) })}` : "/patients";
  const [left] = useState(() => store.leftList(path));
  const [state, setState] = useState<State>((left?.filters.state as State) ?? "all");
  const [query, setQuery] = useState(left?.filters.query ?? "");
  const [place, setPlace] = useState(left?.filters.place ?? ALL);
  const [unfinished, setUnfinished] = useState<StationId | typeof ALL>(left?.filters.unfinished ?? ALL);
  const [date, setDate] = useState(left?.filters.date ?? initialMonth ?? ALL);
  const [page, setPage] = useState(left?.page ?? 0);
  const [importing, setImporting] = useState(false);
  const { saving: drawing, error, save } = useSave();
  const deferredQuery = useDeferredValue(query);
  const top = useRef<HTMLDivElement>(null);

  useEffect(() => {
    store.forgetList();
    if (left) window.scrollTo({ top: left.scroll, behavior: "instant" });
  }, [store, left]);

  const dates = useMemo(() => [...new Set(records.map((r) => r.date))].sort().reverse(), [records]);
  const months = useMemo(
    () => [...new Set([...dates.map((d) => d.slice(0, 7)), ...(initialMonth ? [initialMonth] : [])])].sort().reverse(),
    [dates, initialMonth],
  );
  const companies = useMemo(() => names(records.map((r) => r.company)), [records]);
  const departments = useMemo(() => names(records.map((r) => r.department)), [records]);

  // the cards follow the date, so they always describe the same people as the table can show
  const ofDate = useMemo(() => (date === ALL ? records : records.filter((r) => r.date.startsWith(date))), [records, date]);
  // a station that was removed the day it was added never had anyone
  const passed = stations.filter((s) => ofDate.some((r) => stationsOn([s], r.date).length));
  const registered = ofDate.filter(isRegistered).length;
  const cards = [
    { label: date !== ALL ? `ทั้งหมด ${periodLabel(date)}` : company ? "รายชื่อทั้งหมด" : "ทั้งหมดในระบบ", value: ofDate.length },
    { label: "ลงทะเบียนแล้ว", value: registered, tone: "green" },
    { label: "ยังไม่ลงทะเบียน", value: ofDate.length - registered, tone: "red" },
    { label: "ตรวจครบทุกจุด", value: ofDate.filter((r) => isComplete(stations, r)).length, tone: "blue" },
  ];

  const results = useMemo(
    () =>
      searchRecords(ofDate, deferredQuery).filter(
        (r) => STATES[state].match(r, stations) && inPlace(r, place) && (unfinished === ALL || progressOf(stations, r).some((s) => s.id === unfinished && !isFinished(s.status))),
      ),
    [ofDate, deferredQuery, state, place, unfinished, stations],
  );
  const pages = Math.max(1, Math.ceil(results.length / PAGE_SIZE));
  const current = Math.min(page, pages - 1);
  const start = current * PAGE_SIZE;
  const none = results.length === 0;
  const tooMany = results.length > MAX_PEOPLE;
  const stickerCount = useMemo(() => results.reduce((n, r) => n + stickersFor(r, tests, format.split).length, 0), [results, tests, format.split]);
  const imageTooBig = stickerCount > MAX_IMAGE_STICKERS;
  const fileName = `${company ? company.replace(/[\\/:*?"<>|]/g, " ") : "ผู้รับบริการ"}-${date === ALL ? store.today : date}`;

  /** What the printed list says it contains */
  const filters = [
    STATES[state].label,
    date !== ALL && (date.length === 7 ? periodLabel(date) : `วันที่ ${thaiDate(date)}`),
    place !== ALL && place.slice(2),
    unfinished !== ALL && `ยังไม่เสร็จ: ${stations.find((s) => s.id === unfinished)?.label}`,
    deferredQuery.trim() && `ค้นหา “${deferredQuery.trim()}”`,
  ]
    .filter(Boolean)
    .join(" · ");

  /** Every filter starts again at the first page */
  const filter =
    <T,>(set: (value: T) => void) =>
    (value: T) => {
      set(value);
      setPage(0);
    };
  const goTo = (next: number) => {
    setPage(next);
    top.current?.scrollIntoView({ block: "start" });
  };

  return (
    <div className={styles.page}>
      {company && (
        <div className={styles.company}>
          <Link href={initialMonth ? `/companies?month=${initialMonth}` : "/companies"}>
            <ArrowLeft size={15} aria-hidden /> บริษัททั้งหมด
          </Link>
          <h2>
            <Building2 size={20} aria-hidden /> {company}
          </h2>
        </div>
      )}
      <m.dl variants={rise} className={styles.cards}>
        {cards.map(({ label, value, tone }) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd data-tone={tone}>
              {formatNumber(value)} <small>ราย</small>
            </dd>
          </div>
        ))}
      </m.dl>

      <Panel>
        <div className={styles.tools}>
          <PillTabs
            label="สถานะ"
            value={state}
            options={(Object.keys(STATES) as State[]).map((v) => ({ value: v, label: STATES[v].label }))}
            onChange={filter(setState)}
          />
          <div className={styles.buttons}>
            {canRegister && (
              <ActionButton tone="sky" onClick={() => setImporting(true)}>
                <Upload size={14} aria-hidden /> นำเข้า CSV / Excel
              </ActionButton>
            )}
            {canExport && (
              <>
                <ActionButton disabled={none} onClick={() => exportRecordsCsv(results, { tests, stations }, fileName)}>
                  <Download size={14} aria-hidden /> ดึงข้อมูล CSV
                </ActionButton>
                <ActionButton disabled={none} onClick={() => exportRecords(results, { tests, stations }, fileName)}>
                  <FileSpreadsheet size={14} aria-hidden /> ดึงข้อมูล Excel
                </ActionButton>
              </>
            )}
            <ActionButton disabled={none || tooMany} onClick={() => print(results, { preview: true })}>
              <Tags size={14} aria-hidden /> พิมพ์สติ๊กเกอร์ชุด
            </ActionButton>
            {format.size !== "80x50" && (
              <ActionButton
                tone="sky"
                disabled={none || imageTooBig || drawing}
                onClick={() =>
                  save(() => downloadStickers(results.flatMap((r) => stickersFor(r, tests, format.split)), format, `สติ๊กเกอร์-${store.today}`))
                }
              >
                <Download size={14} aria-hidden /> โหลดสติ๊กเกอร์ชุด (.png)
              </ActionButton>
            )}
            {canExport && (
              <ActionButton tone="primary" disabled={none} onClick={() => printPeople(results, filters)}>
                <Printer size={14} aria-hidden /> พิมพ์รายงาน PDF
              </ActionButton>
            )}
          </div>
        </div>
        <p role="status" className={styles.warning}>
          {error || (tooMany
              ? `พิมพ์สติ๊กเกอร์ชุดได้ครั้งละไม่เกิน ${MAX_PEOPLE} คน เลือกวันที่หรือหน่วยงานให้แคบลงก่อน`
              : imageTooBig &&
                format.size !== "80x50" &&
                `โหลดรูปได้ครั้งละไม่เกิน ${MAX_IMAGE_STICKERS} ดวง (ตอนนี้ ${formatNumber(stickerCount)} ดวง) แต่ยังสั่งพิมพ์ได้ตามปกติ`)}
        </p>
        <div className={styles.filters}>
          <TextField.Root
            size="3"
            aria-label="ค้นหาผู้รับบริการ"
            placeholder="ค้นหาชื่อ, HN, บาร์โค้ด, หน่วยงาน..."
            autoComplete="off"
            value={query}
            onChange={(e) => filter(setQuery)(e.target.value)}
          >
            <TextField.Slot>
              <Search size={16} aria-hidden />
            </TextField.Slot>
          </TextField.Root>
          <Select.Root size="3" value={date} onValueChange={filter(setDate)}>
            <Select.Trigger aria-label="กรองตามวันที่ตรวจ" />
            <Select.Content position="popper">
              <Select.Item value={ALL}>ทุกวันที่ตรวจ</Select.Item>
              <Select.Group>
                <Select.Label>ทั้งเดือน</Select.Label>
                {months.map((d) => (
                  <Select.Item key={d} value={d}>
                    {periodLabel(d)}
                  </Select.Item>
                ))}
              </Select.Group>
              <Select.Group>
                <Select.Label>วันที่</Select.Label>
                {dates.map((d) => (
                  <Select.Item key={d} value={d}>
                    {thaiDate(d)}
                  </Select.Item>
                ))}
              </Select.Group>
            </Select.Content>
          </Select.Root>
          <Select.Root size="3" value={place} onValueChange={filter(setPlace)}>
            <Select.Trigger aria-label={company ? "กรองตามหน่วยงาน" : "กรองตามหน่วยงานหรือบริษัท"} />
            <Select.Content position="popper">
              <Select.Item value={ALL}>{company ? "ทุกหน่วยงาน" : "ทุกหน่วยงาน / บริษัท"}</Select.Item>
              {!company && (
                <Select.Group>
                  <Select.Label>บริษัท</Select.Label>
                  {companies.map((c) => (
                    <Select.Item key={c} value={COMPANY + c}>
                      {c}
                    </Select.Item>
                  ))}
                </Select.Group>
              )}
              <Select.Group>
                <Select.Label>หน่วยงาน</Select.Label>
                {departments.map((d) => (
                  <Select.Item key={d} value={DEPARTMENT + d}>
                    {d}
                  </Select.Item>
                ))}
              </Select.Group>
            </Select.Content>
          </Select.Root>
          <Select.Root size="3" value={unfinished} onValueChange={(v) => filter(setUnfinished)(v)}>
            <Select.Trigger aria-label="กรองตามจุดตรวจ" />
            <Select.Content position="popper">
              <Select.Item value={ALL}>สถานะจุดตรวจทั้งหมด</Select.Item>
              {passed.map((s) => (
                <Select.Item key={s.id} value={s.id}>
                  ยังไม่เสร็จ: {s.label}
                </Select.Item>
              ))}
            </Select.Content>
          </Select.Root>
        </div>
      </Panel>
      {importing && <ImportDialog company={company} onClose={() => setImporting(false)} />}

      <m.section variants={rise} ref={top} className={styles.table} aria-label="รายชื่อผู้รับบริการ">
        <p role="status">
          แสดงผล <b>{formatNumber(results.length)}</b> รายการ · {STATES[state].label}
        </p>
        <div className={styles.scroll}>
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>บาร์โค้ด / HN</th>
                <th>ชื่อ-สกุล</th>
                <th>หน่วยงาน</th>
                <th>สถานะลงทะเบียน</th>
                <th>รายการตรวจ</th>
                <th>จุดตรวจ</th>
                <th>จัดการ</th>
              </tr>
            </thead>
            <tbody>
              {results.slice(start, start + PAGE_SIZE).map((r, i) => (
                <tr key={r.id}>
                  <td>{start + i + 1}</td>
                  <td className={styles.code}>
                    <b>{barcodeOf(r)}</b>
                    <small>HN: {r.hn || "-"}</small>
                  </td>
                  <td className={styles.name}>
                    <b>{r.name}</b>
                    <small>{[r.age !== null && `${r.age} ปี`, r.phone].filter(Boolean).join(" · ")}</small>
                  </td>
                  <td>
                    {r.department || "-"}
                    <small>{r.company}</small>
                  </td>
                  <td>
                    <span className={styles.state} data-waiting={!isRegistered(r) || undefined}>
                      {isRegistered(r) ? "ลงทะเบียนแล้ว" : "ยังไม่ลงทะเบียน"}
                    </span>
                    <small>
                      {thaiDate(r.date)}
                      {isRegistered(r) && ` ${r.time}`}
                    </small>
                  </td>
                  <td className={styles.tests}>{r.tests.map((t) => testCode(tests, t)).join(", ") || "-"}</td>
                  <td>
                    <StationDots progress={progressOf(stations, r)} />
                  </td>
                  <td>
                    <div className={styles.actions}>
                      <RiskLink small />
                      <ActionButton small tone="outline" aria-label={`พิมพ์บาร์โค้ด ${r.name}`} onClick={() => print(r, { preview: true })}>
                        <Barcode size={13} aria-hidden /> บาร์โค้ด
                      </ActionButton>
                      <ActionButton
                        small
                        aria-label={`แก้ไขหรือพิมพ์ ${r.name}`}
                        onClick={() => {
                          store.leaveList({ path, scroll: window.scrollY, filters: { state, query, place, unfinished, date }, page: current });
                          router.push(`/patients/${encodeURIComponent(r.id)}`);
                        }}
                      >
                        แก้ไข / พิมพ์ <ArrowUpRight size={13} aria-hidden />
                      </ActionButton>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {none && <p className={styles.empty}>{records.length ? "ไม่พบผู้รับบริการตามเงื่อนไขนี้" : "ยังไม่มีผู้รับบริการ"}</p>}
        </div>
        {pages > 1 && (
          <div className={styles.pager}>
            <ActionButton tone="outline" disabled={current === 0} onClick={() => goTo(current - 1)}>
              <ChevronLeft size={15} aria-hidden /> ก่อนหน้า
            </ActionButton>
            <span>
              หน้า {current + 1} / {pages}
            </span>
            <ActionButton tone="outline" disabled={current >= pages - 1} onClick={() => goTo(current + 1)}>
              ถัดไป <ChevronRight size={15} aria-hidden />
            </ActionButton>
          </div>
        )}
      </m.section>
    </div>
  );
}
