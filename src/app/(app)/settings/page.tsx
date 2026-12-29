import type { Metadata } from "next";
import { PageEnter } from "@/components/motion/page-enter";
import { SettingsView } from "@/components/settings/settings-view";
import { StationsSection } from "@/components/settings/stations-section";
import { requirePage } from "@/server/auth";

export const metadata: Metadata = { title: "ตั้งค่าระบบ" };

export default async function Page() {
  await requirePage("admin");
  return (
    <PageEnter>
      <StationsSection />
      <SettingsView />
    </PageEnter>
  );
}
