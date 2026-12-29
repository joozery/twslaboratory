import { useMemo, useSyncExternalStore } from "react";
import { parseFormat, type StickerFormat } from "./sticker";

const KEY = "tws_sticker";
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

const read = () => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
};

/** The sticker format of this computer */
export function useStickerFormat() {
  const raw = useSyncExternalStore(subscribe, read, () => null);
  const format = useMemo(() => parseFormat(raw), [raw]);
  const change = (patch: Partial<StickerFormat>) => {
    localStorage.setItem(KEY, JSON.stringify({ ...format, ...patch }));
    listeners.forEach((l) => l());
  };
  return [format, change] as const;
}
