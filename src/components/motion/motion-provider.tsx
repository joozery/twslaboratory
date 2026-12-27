"use client";

import { domMax, LazyMotion, MotionConfig } from "motion/react";

/**
 * Wrap the app once. `strict` makes sure components use the light `m.*` elements
 * from "motion/react-m", never the full `motion.*` ones.
 */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return (
    <LazyMotion features={domMax} strict>
      <MotionConfig reducedMotion="user" transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}>
        {children}
      </MotionConfig>
    </LazyMotion>
  );
}
