import { cookies } from "next/headers";
import { AppShell } from "@/components/layout/app-shell";
import { MotionProvider } from "@/components/motion/motion-provider";
import { RecordActionsProvider } from "@/components/records/record-actions";
import { bangkokNow } from "@/lib/format";
import { previousMonth } from "@/lib/stats";
import { POSTING_COOKIE } from "@/lib/stations";
import { can } from "@/lib/users";
import { requirePage } from "@/server/auth";
import { recordsFrom } from "@/server/records";
import { getSettings } from "@/server/settings";
import { listStations } from "@/server/stations";
import { listTests } from "@/server/tests";
import { listUsers } from "@/server/users";
import { ClinicProvider } from "@/store/clinic-store";
import { StationProvider } from "@/store/station-store";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const me = await requirePage();
  const jar = await cookies();
  // taken before reading, so nothing saved in between is missed by the first check for changes
  const syncedAt = new Date().toISOString();
  const now = bangkokNow();
  // this month and last month are enough for the first screen; the browser fetches the rest afterwards
  const recentFrom = `${previousMonth(now.date.slice(0, 7))}-01`;
  const [records, users, settings, tests, stations] = await Promise.all([
    recordsFrom(me, recentFrom),
    can(me.role, "admin") ? listUsers() : [],
    getSettings(),
    listTests(),
    listStations(),
  ]);
  return (
    <ClinicProvider
      initial={{
        me,
        records,
        recentFrom,
        users,
        settings,
        tests,
        stations,
        syncedAt,
        today: now.date,
        time: now.time,
      }}
    >
      <MotionProvider>
        <StationProvider initialPosting={jar.get(POSTING_COOKIE)?.value}>
          <RecordActionsProvider>
            <AppShell>{children}</AppShell>
          </RecordActionsProvider>
        </StationProvider>
      </MotionProvider>
    </ClinicProvider>
  );
}
