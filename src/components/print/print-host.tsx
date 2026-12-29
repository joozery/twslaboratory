"use client";

import { useEffect, useEffectEvent, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Download, ExternalLink, Eye, FileCode, FileText, Printer } from "lucide-react";
import { ActionButton } from "@/components/ui/action-button";
import { PillTabs } from "@/components/ui/pill-tabs";
import { bangkokNow, formatNumber, thaiDate } from "@/lib/format";
import type { Report } from "@/lib/stats";
import type { VisitRecord } from "@/lib/types";
import { barcodeOf } from "@/lib/records";
import { STICKER_COLORS, STICKER_SIZES, STICKER_SPLITS, stickersFor } from "@/lib/sticker";
import { sheetHtml, sheetPdf } from "@/lib/sheet-file";
import { downloadStickers, MAX_IMAGE_STICKERS, saveFile } from "@/lib/sticker-image";
import { useSave } from "@/lib/use-save";
import { useStickerFormat } from "@/lib/use-sticker-format";
import { useSettings, useTests } from "@/store/clinic-store";
import { AnySticker } from "./any-sticker";
import { usePeoplePages, type Turn } from "./people-sheet";
import { PrintPreview } from "./print-preview";
import { ReferralSheet, useOnePage } from "./referral-sheet";
import styles from "./print.module.css";
import previewStyles from "./print-preview.module.css";

export type PrintJob =
  | { type: "sticker"; records: VisitRecord[]; copies: number; preview?: boolean }
  | { type: "people"; records: VisitRecord[]; filters: string }
  | { type: "referral"; record: VisitRecord }
  | { type: "report"; report: Report };

type HostProps<J = PrintJob> = { job: J; onDone: () => void };
type StickerJob = Extract<PrintJob, { type: "sticker" }>;

/** Lists of people, A4 sheets for one person and stickers from the report page are checked on screen first; the rest goes straight to the print dialog */
export default function PrintHost({ job, onDone }: HostProps) {
  if (job.type === "people") return <PeoplePreview job={job} onDone={onDone} />;
  if (job.type === "referral") return <ReferralPreview job={job} onDone={onDone} />;
  if (job.type === "sticker" && job.preview) return <StickerPreviewPage job={job} onDone={onDone} />;
  return <PrintNow job={job} onDone={onDone} />;
}

/** What reaches the paper. It sits next to the app, which is hidden while printing. */
function Paper({ children }: { children: React.ReactNode }) {
  return createPortal(
    <div data-print-root className={styles.root}>
      {children}
    </div>,
    document.body,
  );
}

/** Opens the print dialog by itself, then goes away */
function PrintNow({ job, onDone }: HostProps<Exclude<PrintJob, { type: "people" | "referral" }>>) {
  const done = useEffectEvent(onDone);

  useEffect(() => {
    const finish = () => done();
    window.addEventListener("afterprint", finish);
    const timer = setTimeout(() => window.print(), 150);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("afterprint", finish);
    };
  }, [job]);

  return (
    <Paper>
      {job.type === "sticker" && <StickerPages job={job} />}
      {job.type === "report" && (
        <>
          <style>{`@page { size: A4${job.report.columns.length > 5 ? " landscape" : ""}; margin: 0 }`}</style>
          <Margins>
            <ReportSheet report={job.report} />
          </Margins>
        </>
      )}
    </Paper>
  );
}

/**
 * Margins on every page that do not depend on the print dialog: "Margins: None", which the stickers need, stays
 * chosen there and would push the report to the edge of the paper. A table repeats its head and foot on each page.
 */
function Margins({ children }: { children: React.ReactNode }) {
  return (
    <table role="presentation" className={styles.margins}>
      <thead>
        <tr>
          <td />
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>{children}</td>
        </tr>
      </tbody>
      <tfoot>
        <tr>
          <td />
        </tr>
      </tfoot>
    </table>
  );
}

const TURNS = [
  { value: "portrait", label: "แนวตั้ง" },
  { value: "landscape", label: "แนวนอน" },
] as const;

/** Browsers suggest the page title as the name of a saved PDF */
function printAs(fileName: string) {
  const title = document.title;
  document.title = fileName;
  window.addEventListener("afterprint", () => (document.title = title), { once: true });
  window.print();
}

function PeoplePreview({ job: { records, filters }, onDone }: HostProps<Extract<PrintJob, { type: "people" }>>) {
  const [turn, setTurn] = useState<Turn>("portrait");
  const { ruler, pages, count } = usePeoplePages(records, filters, turn);
  return (
    <>
      <PrintPreview
        title={`หน้าเตรียมพิมพ์รายงานผู้เข้ารับบริการ (A4 ${turn === "portrait" ? "แนวตั้ง" : "แนวนอน"})`}
        detail={`จำนวน ${formatNumber(records.length)} รายการ${count ? ` · ${formatNumber(count)} หน้า` : ""} · ${filters}`}
        tip="ถ้าต้องการไฟล์ PDF ให้กดปุ่มพิมพ์ แล้วเลือกปลายทางเป็น “บันทึกเป็น PDF”"
        onClose={onDone}
        actions={
          <>
            <PillTabs label="แนวกระดาษ" value={turn} options={[...TURNS]} onChange={setTurn} />
            <ActionButton tone="primary" disabled={!pages} onClick={() => printAs(`รายงานผู้เข้ารับบริการ-${bangkokNow().date}`)}>
              <Printer size={14} aria-hidden /> สั่งพิมพ์ / บันทึก PDF
            </ActionButton>
          </>
        }
      >
        {ruler}
        <div className={previewStyles.pages}>{pages}</div>
      </PrintPreview>
      <Paper>
        <style>{`@page { size: A4 ${turn}; margin: 0 }`}</style>
        {pages}
      </Paper>
    </>
  );
}

function ReferralPreview({ job: { record }, onDone }: HostProps<Extract<PrintJob, { type: "referral" }>>) {
  const { ref, zoom } = useOnePage();
  const { saving, error, save } = useSave();
  const [pdf, setPdf] = useState<string | null>(null);
  const code = barcodeOf(record);
  const fileName = `ใบนำทาง-${code}`;
  const busy = zoom === null || saving;

  useEffect(() => {
    if (pdf) return () => URL.revokeObjectURL(pdf);
  }, [pdf]);

  const openTab = () => {
    // opened during the click itself, or the browser blocks it
    const tab = window.open("", "_blank");
    return save(async () => {
      if (!tab) throw new Error("เบราว์เซอร์บล็อกแท็บใหม่ กรุณาอนุญาตป๊อปอัปแล้วลองอีกครั้ง");
      try {
        tab.location.href = URL.createObjectURL(await sheetHtml(ref.current!, fileName, true));
      } catch (e) {
        tab.close();
        throw e;
      }
    });
  };

  return (
    <>
      <PrintPreview
        title={`ใบนำทางตรวจสุขภาพ (A4) · ${record.name}`}
        detail={`รหัสบาร์โค้ด ${code} · ${formatNumber(record.tests.length)} รายการตรวจ`}
        tip="เลือกขนาดกระดาษ A4 และมาตราส่วน 100%"
        onClose={onDone}
        actions={
          <>
            {error && (
              <span role="alert" className={previewStyles.error}>
                {error}
              </span>
            )}
            <ActionButton tone="primary" disabled={busy} onClick={() => printAs(fileName)}>
              <Printer size={14} aria-hidden /> สั่งพิมพ์ทันที
            </ActionButton>
            <ActionButton tone="green" disabled={busy} onClick={() => save(async () => saveFile(await sheetPdf(ref.current!), `${fileName}.pdf`))}>
              <FileText size={14} aria-hidden /> บันทึกไฟล์ PDF (.pdf)
            </ActionButton>
            <ActionButton
              tone="outline"
              disabled={busy}
              onClick={() => (pdf ? setPdf(null) : save(async () => setPdf(URL.createObjectURL(await sheetPdf(ref.current!)))))}
            >
              <Eye size={14} aria-hidden /> {pdf ? "กลับดูแบบฟอร์ม" : "ดูพรีวิว PDF"}
            </ActionButton>
            <ActionButton tone="sky" disabled={busy} onClick={openTab}>
              <ExternalLink size={14} aria-hidden /> เปิดแท็บพิมพ์แยก
            </ActionButton>
            <ActionButton
              disabled={busy}
              title="ไฟล์หน้าเว็บสำหรับเปิดพิมพ์ภายหลัง"
              onClick={() => save(async () => saveFile(await sheetHtml(ref.current!, fileName), `${fileName}.html`))}
            >
              <FileCode size={14} aria-hidden /> โหลด (.html)
            </ActionButton>
          </>
        }
      >
        {pdf && <iframe src={pdf} title={`PDF ${fileName}`} className={previewStyles.pdf} />}
        {/* stays in the page while the PDF is shown, because the files are made from it */}
        <div className={previewStyles.pages} style={pdf ? { display: "none" } : undefined}>
          <ReferralSheet ref={ref} record={record} zoom={zoom} />
        </div>
      </PrintPreview>
      <Paper>
        <style>{"@page { size: A4 portrait; margin: 0 }"}</style>
        <ReferralSheet record={record} zoom={zoom} />
      </Paper>
    </>
  );
}

function StickerPreviewPage({ job, onDone }: HostProps<StickerJob>) {
  const [format] = useStickerFormat();
  const { saving, error, save } = useSave();
  const tests = useTests();
  const stickers = useStickers(job);
  const { records } = job;
  const count = formatNumber(stickers.length * job.copies);
  const size = STICKER_SIZES[format.size].label;
  const fileName = `สติ๊กเกอร์-${records.length === 1 ? barcodeOf(records[0]) : bangkokNow().date}`;
  return (
    <>
      <PrintPreview
        title={`หน้าเตรียมพิมพ์สติ๊กเกอร์บาร์โค้ด${records.length === 1 ? ` · ${records[0].name}` : ""}`}
        detail={`${size} · จำนวน ${count} ดวง (${STICKER_SPLITS[format.split]}) · ${STICKER_COLORS[format.color]}`}
        tip="ตั้งขนาดกระดาษของเครื่องพิมพ์ให้ตรงกับขนาดนี้ · ขอบกระดาษ: ไม่มี (None) · Scale: 100%"
        onClose={onDone}
        actions={
          <>
            {error && (
              <span role="alert" className={previewStyles.error}>
                {error}
              </span>
            )}
            <ActionButton tone="primary" onClick={() => printAs(fileName)}>
              <Printer size={14} aria-hidden /> สั่งพิมพ์สติ๊กเกอร์ ({count} ดวง)
            </ActionButton>
            {format.size !== "80x50" && (
              <ActionButton
                tone="sky"
                disabled={saving || stickers.length > MAX_IMAGE_STICKERS}
                onClick={() => save(() => downloadStickers(records.flatMap((r) => stickersFor(r, tests, format.split)), format, fileName))}
              >
                <Download size={14} aria-hidden /> โหลดรูป (.png)
              </ActionButton>
            )}
          </>
        }
      >
        <div className={previewStyles.stickers} data-single={stickers.length === 1 || undefined}>
          {stickers.map(({ title, drawing }, i) => (
            <figure key={i}>
              <figcaption>
                <span>ดวงที่ {i + 1}</span>
                <span>{title}</span>
              </figcaption>
              <div className={styles.stickerBox}>{drawing}</div>
            </figure>
          ))}
        </div>
      </PrintPreview>
      <Paper>
        <StickerPages job={job} />
      </Paper>
    </>
  );
}

/** One drawing per sticker, before copies */
function useStickers({ records }: StickerJob) {
  const [format] = useStickerFormat();
  const tests = useTests();
  return useMemo(
    () =>
      records.flatMap((r) =>
        stickersFor(r, tests, format.split).map((data) => ({
          title: [data.mark, data.code].filter(Boolean).join(" · "),
          drawing: <AnySticker data={data} testCount={r.tests.length} format={format} />,
        })),
      ),
    [records, format, tests],
  );
}

function StickerPages({ job }: { job: StickerJob }) {
  const [format] = useStickerFormat();
  const { width, height } = STICKER_SIZES[format.size];
  const pages = useStickers(job).flatMap(({ drawing }) => Array.from({ length: job.copies }, () => drawing));
  return (
    <>
      <style>{`@page { size: ${width}mm ${height}mm; margin: 0 }`}</style>
      {pages.map((sticker, i) => (
        <div key={i} className={styles.stickerPage} style={{ width: `${width}mm`, height: `${height}mm` }}>
          {sticker}
        </div>
      ))}
    </>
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
