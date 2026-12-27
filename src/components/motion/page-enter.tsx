"use client";

import * as m from "motion/react-m";
import { useHydrated } from "./use-hydrated";

/** Wraps a page; elements inside with the `rise` variants enter in sequence */
export function PageEnter({ children }: { children: React.ReactNode }) {
  const hydrated = useHydrated();
  return (
    <m.div
      initial={hydrated ? "hidden" : "shifted"}
      animate="show"
      variants={{ show: { transition: { staggerChildren: 0.035 } } }}
    >
      {children}
    </m.div>
  );
}
