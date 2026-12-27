import type { Transition, Variants } from "motion/react";

/** Cards and panels inside a PageEnter rise into place one after another */
export const rise: Variants = {
  hidden: { opacity: 0, y: 14 },
  // first load: already visible in the server HTML, so only the position moves
  shifted: { opacity: 1, y: 14 },
  show: { opacity: 1, y: 0 },
};

/** For highlights that slide between menu items or tabs */
export const slide: Transition = { type: "spring", stiffness: 480, damping: 38 };
