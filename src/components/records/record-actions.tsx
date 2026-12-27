"use client";

import { createContext, use, useCallback, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import type { PrintJob } from "@/components/print/print-host";
import type { Report } from "@/lib/stats";
import type { VisitRecord } from "@/lib/types";

// Not needed for first paint: each one is downloaded the first time it is used
const RecordDialog = dynamic(() => import("./record-dialog"), { ssr: false });
const EditDialog = dynamic(() => import("./edit-dialog"), { ssr: false });
const PrintHost = dynamic(() => import("@/components/print/print-host"), { ssr: false });

type Actions = {
  view: (id: string) => void;
  edit: (id: string) => void;
  print: (record: VisitRecord) => void;
  printReport: (report: Report) => void;
};

const ActionsContext = createContext<Actions | null>(null);

export function useRecordActions() {
  const actions = use(ActionsContext);
  if (!actions) throw new Error("useRecordActions must be used inside RecordActionsProvider");
  return actions;
}

/** One set of dialogs for the whole app, instead of one per table row */
export function RecordActionsProvider({ children }: { children: React.ReactNode }) {
  const [dialog, setDialog] = useState<{ mode: "view" | "edit"; id: string } | null>(null);
  const [job, setJob] = useState<PrintJob | null>(null);
  const close = useCallback(() => setDialog(null), []);

  const actions = useMemo<Actions>(
    () => ({
      view: (id) => setDialog({ mode: "view", id }),
      edit: (id) => setDialog({ mode: "edit", id }),
      print: (record) => setJob({ type: "sticker", record }),
      printReport: (report) => setJob({ type: "report", report }),
    }),
    [],
  );

  return (
    <ActionsContext value={actions}>
      {children}
      {dialog?.mode === "view" && <RecordDialog id={dialog.id} onClose={close} />}
      {dialog?.mode === "edit" && <EditDialog key={dialog.id} id={dialog.id} onClose={close} />}
      {job && <PrintHost job={job} onDone={() => setJob(null)} />}
    </ActionsContext>
  );
}
