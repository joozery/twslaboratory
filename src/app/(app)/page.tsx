import type { Metadata } from "next";
import { PageEnter } from "@/components/motion/page-enter";
import { Dashboard } from "@/components/reports/dashboard";
import { requirePage } from "@/server/auth";

export const metadata: Metadata = { title: "หน้าหลัก" };

export default async function Page() {
  await requirePage("reports");
  return (
    <PageEnter>
      <Dashboard />
    </PageEnter>
  );
}
