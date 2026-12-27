"use client";

import { useEffect, useEffectEvent, useRef } from "react";
import { Button } from "@radix-ui/themes";
import styles from "./registration.module.css";

type Detector = { detect(source: HTMLVideoElement): Promise<{ rawValue: string }[]> };
type DetectorClass = new (options: { formats: string[] }) => Detector;

type Props = { onCode: (value: string) => void; onClose: (reason?: string) => void };

/** Uses the browser's built-in BarcodeDetector, so there is no scanning library to download */
export default function CameraScanner({ onCode, onClose }: Props) {
  const video = useRef<HTMLVideoElement>(null);
  const found = useEffectEvent(onCode);
  const fail = useEffectEvent(onClose);

  useEffect(() => {
    let stopped = false;
    let stream: MediaStream | undefined;
    let timer: ReturnType<typeof setTimeout>;

    (async () => {
      const Detector = (window as unknown as { BarcodeDetector?: DetectorClass }).BarcodeDetector;
      if (!Detector || !navigator.mediaDevices) {
        return fail("เบราว์เซอร์นี้ไม่รองรับการสแกนด้วยกล้อง ให้ใช้เครื่องยิงบาร์โค้ดหรือกรอกเลขที่แทน");
      }
      try {
        const detector = new Detector({ formats: ["code_128", "qr_code"] });
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        const el = video.current;
        if (stopped || !el) return stream.getTracks().forEach((t) => t.stop());
        el.srcObject = stream;
        await el.play();
        const scan = async () => {
          if (stopped) return;
          const [code] = await detector.detect(el).catch(() => []);
          if (stopped) return;
          if (code) return found(code.rawValue);
          timer = setTimeout(scan, 200);
        };
        scan();
      } catch {
        if (!stopped) fail("เปิดกล้องไม่ได้ กรุณาตรวจสอบสิทธิ์การใช้กล้อง");
      }
    })();

    return () => {
      stopped = true;
      clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  return (
    <div className={styles.camera}>
      <video ref={video} muted playsInline />
      <Button type="button" variant="soft" onClick={() => onClose()}>
        ปิดกล้อง
      </Button>
    </div>
  );
}
