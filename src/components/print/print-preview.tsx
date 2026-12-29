"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { ActionButton } from "@/components/ui/action-button";
import styles from "./print-preview.module.css";

type Props = { title: string; detail: string; tip: string; actions: React.ReactNode; children: React.ReactNode; onClose: () => void };

/** The full-screen page where someone checks what will be printed */
export function PrintPreview({ title, detail, tip, actions, children, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current;
    el?.showModal();
    return () => el?.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      className={styles.preview}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <header>
        <div>
          <h2>{title}</h2>
          <p>{detail}</p>
        </div>
        <div className={styles.actions}>
          {actions}
          <ActionButton aria-label="ปิด" onClick={onClose}>
            <X size={16} aria-hidden />
          </ActionButton>
        </div>
      </header>
      <div className={styles.body} tabIndex={0} role="group" aria-label="ตัวอย่างก่อนพิมพ์">
        <p className={styles.tip}>{tip}</p>
        {children}
      </div>
    </dialog>
  );
}
