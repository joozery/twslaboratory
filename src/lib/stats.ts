import { addDays, thaiDate, thaiMonth } from "./format";
import { isComplete, isRegistered, type Station } from "./stations";
import { CATEGORY_LABEL, type Test, type TestId } from "./tests";
import type { VisitRecord } from "./types";

export type Stats = {
  dayPeople: number;
  dayTests: number;
  monthPeople: number;
  monthCompanies: number;
  total: number;
  testCounts: Map<TestId, number>;
  companyCounts: [string, number][];
};

/** Everything the summary cards need, in a single pass */
export function computeStats(records: VisitRecord[], date: string): Stats {
  const month = date.slice(0, 7);
  const testCounts = new Map<TestId, number>();
  const companies = new Map<string, number>();
  let dayPeople = 0;
  let dayTests = 0;
  let monthPeople = 0;
  for (const r of records) {
    if (r.date === date) {
      dayPeople++;
      dayTests += r.tests.length;
    }
    if (r.date.startsWith(month)) {
      monthPeople++;
      companies.set(r.company, (companies.get(r.company) ?? 0) + 1);
      for (const t of r.tests) testCounts.set(t, (testCounts.get(t) ?? 0) + 1);
    }
  }
  return {
    dayPeople,
    dayTests,
    monthPeople,
    monthCompanies: companies.size,
    total: records.length,
    testCounts,
    companyCounts: [...companies].sort((a, b) => b[1] - a[1]),
  };
}

/** Test totals for every record whose date starts with prefix: a day, a month, or "" for everything */
export function countTests(records: VisitRecord[], prefix: string) {
  const counts = new Map<TestId, number>();
  let people = 0;
  let total = 0;
  for (const r of records) {
    if (!r.date.startsWith(prefix)) continue;
    people++;
    total += r.tests.length;
    for (const t of r.tests) counts.set(t, (counts.get(t) ?? 0) + 1);
  }
  return { counts, people, total };
}

export type CompanyStats = { name: string; visits: number; tests: number; lastDate: string };

/** Busiest first; prefix works as in countTests */
export function companyStats(records: VisitRecord[], prefix: string): CompanyStats[] {
  const map = new Map<string, CompanyStats>();
  for (const r of records) {
    if (!r.date.startsWith(prefix)) continue;
    const c = map.get(r.company) ?? { name: r.company, visits: 0, tests: 0, lastDate: r.date };
    c.visits++;
    c.tests += r.tests.length;
    if (r.date > c.lastDate) c.lastDate = r.date;
    map.set(r.company, c);
  }
  return [...map.values()].sort((a, b) => b.visits - a.visits);
}

export type CompanyGroup = { name: string; people: number; registered: number; complete: number; lastDate: string };

/** Every company's list with how far it is, latest first; prefix works as in countTests */
export function companyGroups(records: VisitRecord[], stations: readonly Station[], prefix: string): CompanyGroup[] {
  const map = new Map<string, CompanyGroup>();
  for (const r of records) {
    if (!r.date.startsWith(prefix)) continue;
    const g = map.get(r.company) ?? { name: r.company, people: 0, registered: 0, complete: 0, lastDate: r.date };
    g.people++;
    if (isRegistered(r)) g.registered++;
    if (isComplete(stations, r)) g.complete++;
    if (r.date > g.lastDate) g.lastDate = r.date;
    map.set(r.company, g);
  }
  return [...map.values()].sort((a, b) => b.lastDate.localeCompare(a.lastDate) || b.people - a.people);
}

export function companyGroupsReport(groups: CompanyGroup[], period: string): Report {
  const rows = groups.map((g) => [g.name, g.people, g.registered, g.people - g.registered, g.complete]);
  return {
    title: `รายงานแยกตามบริษัท (${period})`,
    columns: ["บริษัท", "รายชื่อทั้งหมด", "ลงทะเบียนแล้ว", "ยังไม่ลงทะเบียน", "ตรวจครบทุกจุด"],
    rows,
    total: ["รวม", ...[1, 2, 3, 4].map((c) => rows.reduce((n, r) => n + Number(r[c]), 0))],
  };
}

/** 2026-01 -> 2025-12 */
export const previousMonth = (month: string) => addDays(`${month}-01`, -1).slice(0, 7);

export function dailyCounts(records: VisitRecord[], endDate: string, days: number) {
  const counts = new Map<string, number>();
  for (const r of records) counts.set(r.date, (counts.get(r.date) ?? 0) + 1);
  return Array.from({ length: days }, (_, i) => {
    const date = addDays(endDate, i - days + 1);
    return { date, count: counts.get(date) ?? 0 };
  });
}

export function monthlyCounts(records: VisitRecord[], endMonth: string, months: number) {
  const counts = new Map<string, number>();
  for (const r of records) counts.set(r.date.slice(0, 7), (counts.get(r.date.slice(0, 7)) ?? 0) + 1);
  const out: { month: string; count: number }[] = [];
  for (let month = endMonth; out.length < months; month = previousMonth(month)) {
    out.unshift({ month, count: counts.get(month) ?? 0 });
  }
  return out;
}

/** Headline figures; prefix works as in countTests */
export function periodSummary(records: VisitRecord[], prefix: string) {
  const days = new Map<string, number>();
  let visits = 0;
  let tests = 0;
  for (const r of records) {
    if (!r.date.startsWith(prefix)) continue;
    visits++;
    tests += r.tests.length;
    days.set(r.date, (days.get(r.date) ?? 0) + 1);
  }
  let busiest: { date: string; count: number } | null = null;
  for (const [date, count] of days) if (!busiest || count > busiest.count) busiest = { date, count };
  return { visits, tests, testsPerVisit: visits ? Math.round((tests / visits) * 10) / 10 : 0, busiest };
}

export const REPORT_KINDS = {
  daily: "รายวัน",
  monthly: "รายเดือน",
  company: "แยกตามบริษัท",
  test: "แยกตามรายการตรวจ",
} as const;
export type ReportKind = keyof typeof REPORT_KINDS;

export type Report = {
  title: string;
  columns: string[];
  /** First cell is the label, the rest are numbers or text */
  rows: (string | number)[][];
  total?: (string | number)[];
};

/** month: YYYY-MM, or "all" */
export function buildReport(records: VisitRecord[], kind: ReportKind, month: string, catalog: readonly Test[]): Report {
  const scoped = month === "all" || kind === "monthly" ? records : records.filter((r) => r.date.startsWith(month));
  const period = month === "all" || kind === "monthly" ? "ทั้งหมด" : thaiMonth(month);
  const title = `รายงาน${REPORT_KINDS[kind]} (${period})`;

  if (kind === "test") {
    const counts = new Map<string, number>();
    for (const r of scoped) for (const t of r.tests) counts.set(t, (counts.get(t) ?? 0) + 1);
    const rows = catalog.map((t) => [t.label, CATEGORY_LABEL[t.category], counts.get(t.id) ?? 0]);
    return {
      title,
      columns: ["รายการตรวจ", "ประเภท", "จำนวนครั้ง"],
      rows,
      total: ["รวม", "", rows.reduce((n, r) => n + Number(r[2]), 0)],
    };
  }

  const keyOf = (r: VisitRecord) => (kind === "daily" ? r.date : kind === "monthly" ? r.date.slice(0, 7) : r.company);
  const groups = new Map<string, { people: number; tests: number }>();
  let tests = 0;
  for (const r of scoped) {
    const g = groups.get(keyOf(r)) ?? { people: 0, tests: 0 };
    g.people++;
    g.tests += r.tests.length;
    tests += r.tests.length;
    groups.set(keyOf(r), g);
  }
  const entries = [...groups].sort((a, b) =>
    kind === "company" ? b[1].people - a[1].people : b[0].localeCompare(a[0]),
  );
  const label = (key: string) => (kind === "daily" ? thaiDate(key) : kind === "monthly" ? thaiMonth(key) : key);
  return {
    title,
    columns: [kind === "daily" ? "วันที่" : kind === "monthly" ? "เดือน" : "บริษัท", "ผู้รับบริการ (ครั้ง)", "รายการตรวจ"],
    rows: entries.map(([key, g]) => [label(key), g.people, g.tests]),
    total: ["รวม", scoped.length, tests],
  };
}
