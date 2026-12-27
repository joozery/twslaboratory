"use client";

import { useEffect, useEffectEvent } from "react";
import { createPortal } from "react-dom";
import { bangkokNow, thaiDate } from "@/lib/format";
import type { Report } from "@/lib/stats";
import type { VisitRecord } from "@/lib/types";
import { useSettings } from "@/store/clinic-store";
import { Sticker } from "./sticker";
import styles from "./print.module.css";

export type PrintJob = { type: "sticker"; record: VisitRecord } | { type: "report"; report: Report };

/** Mounts the printable content next to the app, opens the print dialog, then goes away */
export default function PrintHost({ job, onDone }: { job: PrintJob; onDone: () => void }) {
  const done = useEffectEvent(onDone);

  useEffect(() => {
    const finish = () => done();
    window.addEventListener("afterprint", finish);
    const timer = setTimeout(() => window.print(), 50);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("afterprint", finish);
    };
  }, [job]);

  return createPortal(
    <div data-print-root className={styles.root}>
      {job.type === "sticker" ? (
        <>
          <style>{"@page { size: 80mm 50mm; margin: 0 }"}</style>
          <div className={styles.stickerPage}>
            <Sticker {...job.record} testCount={job.record.tests.length} />
          </div>
        </>
      ) : (
        <>
          <style>{"@page { size: A4; margin: 14mm }"}</style>
          <ReportSheet report={job.report} />
        </>
      )}
    </div>,
    document.body,
  );
}

function ReportSheet({ report }: { report: Report }) {
  const { orgName, branch, phone } = useSettings();
  return (
    <article className={styles.report}>
      <h1>{orgName}</h1>
      <p>
        สาขา {branch}
        {phone && ` โทร. ${phone}`}
      </p>
      <h2>{report.title}</h2>
      <p>พิมพ์เมื่อ {thaiDate(bangkokNow().date)}</p>
      <table>
        <thead>
          <tr>
            {report.columns.map((c) => (
              <th key={c}>{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {report.rows.map((row, i) => (
            <tr key={i}>
              {row.map((cell, j) => (
                <td key={j}>{cell}</td>
              ))}
            </tr>
          ))}
          {report.total && (
            <tr className={styles.reportTotal}>
              {report.total.map((cell, j) => (
                <td key={j}>{cell}</td>
              ))}
            </tr>
          )}
        </tbody>
      </table>
    </article>
  );
}
