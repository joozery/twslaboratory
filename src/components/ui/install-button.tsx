"use client";

import { useState, useSyncExternalStore } from "react";
import { Button, Dialog, Flex } from "@radix-ui/themes";
import { Download } from "lucide-react";

type InstallEvent = Event & { prompt: () => Promise<unknown> };

// one offer per page load, shared by every install button on screen
let offer: InstallEvent | null = null;
let installed = false;
const listeners = new Set<() => void>();
const tell = () => listeners.forEach((l) => l());

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    offer = e as InstallEvent;
  });
  window.addEventListener("appinstalled", () => {
    installed = true;
    tell();
  });
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
const isInstalled = () => installed || window.matchMedia("(display-mode: standalone)").matches;

/** Hidden inside the installed app. Browsers that make no offer get instructions instead. */
export function InstallButton({ className }: { className?: string }) {
  const hidden = useSyncExternalStore(subscribe, isInstalled, () => false);
  const [help, setHelp] = useState(false);
  if (hidden) return null;
  return (
    <>
      <button
        type="button"
        className={className}
        onClick={() => {
          if (!offer) return setHelp(true);
          // the browser allows each offer to be used once
          offer.prompt().catch(() => setHelp(true));
          offer = null;
        }}
      >
        <Download size={15} aria-hidden /> <span>ติดตั้งแอปลงเครื่อง</span>
      </button>
      <Dialog.Root open={help} onOpenChange={setHelp}>
        <Dialog.Content maxWidth="460px">
          <Dialog.Title size="4">ติดตั้งแอปลงเครื่อง</Dialog.Title>
          <Dialog.Description size="2">ติดตั้งจากเมนูของเบราว์เซอร์ได้ดังนี้ ถ้าติดตั้งแล้ว ให้เปิดจากไอคอนบนเครื่อง</Dialog.Description>
          <ul style={{ paddingLeft: 20, fontSize: 14, lineHeight: 1.9 }}>
            <li>Chrome / Edge: กดไอคอนติดตั้งที่ท้ายช่องที่อยู่เว็บ</li>
            <li>iPhone / iPad: กดปุ่มแชร์ แล้วเลือก “เพิ่มไปยังหน้าจอโฮม”</li>
            <li>Safari บน Mac: เมนู ไฟล์ แล้วเลือก “เพิ่มไปยัง Dock”</li>
          </ul>
          <Flex justify="end">
            <Dialog.Close>
              <Button>เข้าใจแล้ว</Button>
            </Dialog.Close>
          </Flex>
        </Dialog.Content>
      </Dialog.Root>
    </>
  );
}
