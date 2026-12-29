"use client";

import { createContext, use, useCallback, useMemo, useState } from "react";
import { parsePosting, savePosting, type Posting } from "@/lib/stations";
import { useCurrentStations } from "./clinic-store";

type Stations = { posting: Posting; setPosting: (posting: Posting) => void };

const StationContext = createContext<Stations | null>(null);

/** Which station this device is used at */
export function StationProvider({ initialPosting, children }: { initialPosting?: string; children: React.ReactNode }) {
  const current = useCurrentStations();
  const [chosen, setPostingState] = useState(initialPosting);
  const setPosting = useCallback((next: Posting) => {
    savePosting(next);
    setPostingState(next);
  }, []);
  // checked every time, because a station can be removed while this page is open
  const posting = parsePosting(chosen, current);
  const value = useMemo(() => ({ posting, setPosting }), [posting, setPosting]);
  return <StationContext value={value}>{children}</StationContext>;
}

export function useStations() {
  const stations = use(StationContext);
  if (!stations) throw new Error("useStations must be used inside StationProvider");
  return stations;
}
