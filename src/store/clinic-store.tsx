"use client";

import { createContext, use, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { api } from "@/lib/api";
import { bangkokNow } from "@/lib/format";
import { computeStats } from "@/lib/stats";
import type { Settings } from "@/lib/settings";
import { isRegistered, stationsOn, type Station, type StationDraft, type StationId, type StationStatus } from "@/lib/stations";
import type { Test, TestDraft } from "@/lib/tests";
import type { VisitRecord } from "@/lib/types";
import type { RecordInput } from "@/lib/records";
import { can, type Permission, type User, type UserDraft } from "@/lib/users";

type State = { records: VisitRecord[]; workDate: string; users: User[]; settings: Settings; tests: Test[]; stations: Station[] };
type Initial = Omit<State, "workDate"> & {
  me: User;
  today: string;
  time: string;
  syncedAt: string;
  /** The initial records start here; older ones are loaded afterwards */
  recentFrom: string;
};
/** A report list as it was when a person was opened from it */
export type ListView = { path: string; scroll: number; filters: Record<string, string>; page: number };
type Batch = { now: string; records: VisitRecord[] };

const SYNC_MS = 10_000;

// A small external store: components re-render only when the slice they read changes.
// Writes go to the server first; the screen changes only after the database has accepted them.
function createClinicStore({ me, today, time, syncedAt, recentFrom, ...data }: Initial) {
  let state: State = { ...data, workDate: today };
  /** What the server drew. Older visits can arrive while the page is still starting up, so that must use this. */
  const initial = state;
  let lastSync = syncedAt;
  let history: Promise<void> | null = null;
  let list: ListView | null = null;
  const listeners = new Set<() => void>();
  const set = (patch: Partial<State>) => {
    state = { ...state, ...patch };
    listeners.forEach((l) => l());
  };
  const merge = (changed: VisitRecord[]) => {
    const byId = new Map(state.records.map((r) => [r.id, r]));
    const fresh = changed.filter((r) => JSON.stringify(byId.get(r.id)) !== JSON.stringify(r));
    if (!fresh.length) return;
    for (const r of fresh) byId.set(r.id, r);
    set({ records: [...byId.values()].sort((a, b) => (a.id < b.id ? 1 : a.id > b.id ? -1 : 0)) });
  };
  return {
    me,
    today,
    initialTime: time,
    initial,
    get: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    setWorkDate: (workDate: string) => set({ workDate }),
    leaveList: (view: ListView) => void (list = view),
    listPath: () => list?.path ?? "/patients",
    /** The list that was left, if it is this one */
    leftList: (path: string) => (list?.path === path ? list : null),
    forgetList: () => void (list = null),
    /** Resolves to the saved record, with the number the server issued */
    async add(record: RecordInput & Pick<VisitRecord, "date" | "time">) {
      const saved = await api<VisitRecord>("POST", "records", record);
      merge([saved]);
      return saved;
    },
    async update(id: string, person: RecordInput & { register?: boolean }) {
      merge([await api<VisitRecord>("PATCH", `records/${id}`, person)]);
    },
    async setStation(id: string, station: StationId, status: StationStatus) {
      merge([await api<VisitRecord>("PATCH", `records/${id}/stations`, { station, status })]);
    },
    /** Returns how many were added and how many were already on that day's list */
    async importPeople(date: string, rows: RecordInput[]) {
      const { records, skipped } = await api<{ records: VisitRecord[]; skipped: number }>("POST", "records/import", { date, rows });
      merge(records);
      return { added: records.length, skipped };
    },
    async addTest(draft: TestDraft) {
      const test = await api<Test>("POST", "tests", draft);
      set({ tests: [...state.tests.filter((t) => t.id !== test.id), test] });
      return test;
    },
    async addStation(draft: StationDraft) {
      set({ stations: await api<Station[]>("POST", "stations", draft) });
    },
    async removeStation(id: StationId) {
      set({ stations: await api<Station[]>("DELETE", `stations/${id}`, {}) });
    },
    async addUser(draft: UserDraft) {
      const user = await api<User>("POST", "users", draft);
      set({ users: [...state.users, user] });
    },
    async updateUser(id: string, patch: UserDraft | { active: boolean }) {
      const user = await api<User>("PATCH", `users/${id}`, patch);
      set({ users: state.users.map((u) => (u.id === id ? user : u)) });
    },
    async setSettings(settings: Settings) {
      set({ settings: await api<Settings>("PUT", "settings", settings) });
    },
    /** Picks up registrations made on other computers */
    async sync() {
      const { now, records, tests, stations } = await api<Batch & { tests: Test[]; stations: Station[] }>("GET", `records?since=${lastSync}`);
      lastSync = now;
      // first, so a record never arrives before the tests it names
      if (tests.length !== state.tests.length) set({ tests });
      if (JSON.stringify(stations) !== JSON.stringify(state.stations)) set({ stations });
      merge(records);
    },
    /** Older visits, once per page load; tried again later if it fails */
    loadHistory() {
      history ??= api<Batch>("GET", `records?before=${recentFrom}`).then(
        ({ records }) => merge(records),
        () => void (history = null),
      );
      return history;
    },
  };
}

const StoreContext = createContext<ReturnType<typeof createClinicStore> | null>(null);

export function ClinicProvider({ initial, children }: { initial: Initial; children: React.ReactNode }) {
  const [store] = useState(() => createClinicStore(initial));

  useEffect(() => {
    // a failed check is simply repeated; saves report their own errors
    const check = () => {
      if (document.visibilityState !== "visible") return;
      store.loadHistory();
      store.sync().catch(() => {});
    };
    store.loadHistory();
    const timer = setInterval(check, SYNC_MS);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, [store]);

  return <StoreContext value={store}>{children}</StoreContext>;
}

/** The store itself (stable reference): use for writes and one-off reads in event handlers */
export function useClinicStore() {
  const store = use(StoreContext);
  if (!store) throw new Error("useClinicStore must be used inside ClinicProvider");
  return store;
}

/** Whether the signed-in user may do this; the server checks again */
export const useCan = (permission: Permission) => can(useClinicStore().me.role, permission);

export function useRecords() {
  const store = useClinicStore();
  return useSyncExternalStore(store.subscribe, () => store.get().records, () => store.initial.records);
}

/** People who really came: everyone except those still waiting on an imported list. Use this for all figures. */
export function useVisits() {
  const records = useRecords();
  return useMemo(() => records.filter(isRegistered), [records]);
}

/** Built-in tests plus the ones staff have added */
export function useTests() {
  const store = useClinicStore();
  return useSyncExternalStore(store.subscribe, () => store.get().tests, () => store.initial.tests);
}

/** Every station there has ever been. Which of them count depends on the day: see stationsOn() and progressOf(). */
export function useAllStations() {
  const store = useClinicStore();
  return useSyncExternalStore(store.subscribe, () => store.get().stations, () => store.initial.stations);
}

/** The stations in use today */
export function useCurrentStations() {
  const { today } = useClinicStore();
  const all = useAllStations();
  return useMemo(() => stationsOn(all, today), [all, today]);
}

export function useWorkDate() {
  const store = useClinicStore();
  return useSyncExternalStore(store.subscribe, () => store.get().workDate, () => store.initial.workDate);
}

export function useUsers() {
  const store = useClinicStore();
  return useSyncExternalStore(store.subscribe, () => store.get().users, () => store.initial.users);
}

export function useSettings() {
  const store = useClinicStore();
  return useSyncExternalStore(store.subscribe, () => store.get().settings, () => store.initial.settings);
}

export function useStats() {
  const records = useVisits();
  const date = useWorkDate();
  return useMemo(() => computeStats(records, date), [records, date]);
}

const subscribeClock = (tick: () => void) => {
  const timer = setInterval(tick, 5000);
  return () => clearInterval(timer);
};

/** Current HH:mm; re-renders only when the minute changes */
export function useClock() {
  const store = useClinicStore();
  return useSyncExternalStore(subscribeClock, () => bangkokNow().time, () => store.initialTime);
}
