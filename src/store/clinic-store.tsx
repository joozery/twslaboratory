"use client";

import { createContext, use, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { api } from "@/lib/api";
import { bangkokNow } from "@/lib/format";
import { computeStats } from "@/lib/stats";
import type { Settings } from "@/lib/settings";
import type { VisitRecord } from "@/lib/types";
import { can, type Permission, type User, type UserDraft } from "@/lib/users";

type State = { records: VisitRecord[]; workDate: string; users: User[]; settings: Settings };
type Initial = Omit<State, "workDate"> & {
  me: User;
  today: string;
  time: string;
  syncedAt: string;
  /** The initial records start here; older ones are loaded afterwards */
  recentFrom: string;
};
type Batch = { now: string; records: VisitRecord[] };

const SYNC_MS = 10_000;

// A small external store: components re-render only when the slice they read changes.
// Writes go to the server first; the screen changes only after the database has accepted them.
function createClinicStore({ me, today, time, syncedAt, recentFrom, ...data }: Initial) {
  let state: State = { ...data, workDate: today };
  let lastSync = syncedAt;
  let history: Promise<void> | null = null;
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
    get: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    setWorkDate: (workDate: string) => set({ workDate }),
    /** Resolves to the saved record, with the number the server issued */
    async add(record: Omit<VisitRecord, "id">) {
      const saved = await api<VisitRecord>("POST", "records", record);
      merge([saved]);
      return saved;
    },
    async update(id: string, person: Omit<VisitRecord, "id" | "date" | "time">) {
      merge([await api<VisitRecord>("PATCH", `records/${id}`, person)]);
    },
    async addUser(draft: UserDraft & { password: string }) {
      const user = await api<User>("POST", "users", draft);
      set({ users: [...state.users, user] });
    },
    async updateUser(id: string, patch: (UserDraft & { password: string }) | { active: boolean }) {
      const user = await api<User>("PATCH", `users/${id}`, patch);
      set({ users: state.users.map((u) => (u.id === id ? user : u)) });
    },
    async setSettings(settings: Settings) {
      set({ settings: await api<Settings>("PUT", "settings", settings) });
    },
    /** Picks up registrations made on other computers */
    async sync() {
      const { now, records } = await api<Batch>("GET", `records?since=${lastSync}`);
      lastSync = now;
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
  return useSyncExternalStore(store.subscribe, () => store.get().records, () => store.get().records);
}

export function useWorkDate() {
  const store = useClinicStore();
  return useSyncExternalStore(store.subscribe, () => store.get().workDate, () => store.get().workDate);
}

export function useUsers() {
  const store = useClinicStore();
  return useSyncExternalStore(store.subscribe, () => store.get().users, () => store.get().users);
}

export function useSettings() {
  const store = useClinicStore();
  return useSyncExternalStore(store.subscribe, () => store.get().settings, () => store.get().settings);
}

export function useStats() {
  const records = useRecords();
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
