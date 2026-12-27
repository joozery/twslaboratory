"use client";

import { useLayoutEffect, useRef } from "react";
import { animate, useReducedMotion } from "motion/react";
import { formatNumber } from "@/lib/format";
import { useHydrated } from "./use-hydrated";

/** Counts to its value. Writes straight to the DOM, so counting never re-renders React. */
export function AnimatedNumber({ value }: { value: number }) {
  const hydrated = useHydrated();
  const reduced = useReducedMotion();
  const node = useRef<HTMLDataElement>(null);
  const shown = useRef<number>(null);

  useLayoutEffect(() => {
    const el = node.current;
    if (!el) return;
    // numbers already on screen in the server HTML stay put; later ones count from zero
    const from = shown.current ?? (hydrated ? 0 : value);
    shown.current = from;
    if (reduced || from === value) {
      shown.current = value;
      el.textContent = formatNumber(value);
      return;
    }
    const controls = animate(from, value, {
      duration: 0.6,
      ease: "easeOut",
      onUpdate: (v) => {
        shown.current = v;
        // whole steps while counting, then the exact value, which may have decimals
        el.textContent = formatNumber(v === value ? value : Math.round(v));
      },
    });
    el.textContent = formatNumber(Math.round(from));
    return () => controls.stop();
  }, [value, reduced, hydrated]);

  return (
    <data ref={node} value={value}>
      {formatNumber(value)}
    </data>
  );
}
