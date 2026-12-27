"use client";

import * as m from "motion/react-m";

/** Fill of a horizontal bar; the track must clip its overflow */
export function BarFill({ ratio }: { ratio: number }) {
  return (
    <m.i
      style={{ width: "100%" }}
      initial={{ x: "-100%" }}
      animate={{ x: `${ratio * 100 - 100}%` }}
      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
    />
  );
}
