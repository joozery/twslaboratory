"use client";

import { createContext, use, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import type { PrintJob } from "@/components/print/print-host";
import type { Report } from "@/lib/stats";
import type { VisitRecord } from "@/lib/types";

// Not needed for first paint: downloaded the first time something is printed
const PrintHost = dynamic(() => import("@/components/print/print-host"), { ssr: false });

type Actions = {
  /** Stickers for one or many people; split prints one per container, preview shows them before printing */
  print: (records: VisitRecord | VisitRecord[], options?: { copies?: number; split?: boolean; preview?: boolean }) => void;
  printReferral: (record: VisitRecord) => void;
  /** The list of people, shown before printing */
  printPeople: (records: VisitRecord[], filters: string) => void;
  printReport: (report: Report) => void;
};

const ActionsContext = createContext<Actions | null>(null);

export function useRecordActions() {
  const actions = use(ActionsContext);
  if (!actions) throw new Error("useRecordActions must be used inside RecordActionsProvider");
  return actions;
}

/** Printing, for the whole app */
export function RecordActionsProvider({ children }: { children: React.ReactNode }) {
  const [job, setJob] = useState<PrintJob | null>(null);

  const actions = useMemo<Actions>(
    () => ({
      print: (records, { copies = 1, split = false, preview } = {}) =>
        setJob({ type: "sticker", records: [records].flat(), copies, split, preview }),
      printReferral: (record) => setJob({ type: "referral", record }),
      printPeople: (records, filters) => setJob({ type: "people", records, filters }),
      printReport: (report) => setJob({ type: "report", report }),
    }),
    [],
  );

  return (
    <ActionsContext value={actions}>
      {children}
      {job && <PrintHost job={job} onDone={() => setJob(null)} />}
    </ActionsContext>
  );
}
