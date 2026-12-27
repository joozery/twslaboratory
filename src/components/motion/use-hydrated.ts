import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** false while the server HTML is taking over, true for anything mounted later */
export const useHydrated = () =>
  useSyncExternalStore(subscribe, () => true, () => false);
