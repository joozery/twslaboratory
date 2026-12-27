import type { Metadata } from "next";
import { PageEnter } from "@/components/motion/page-enter";
import { ReportView } from "@/components/reports/report-view";
import { requirePage } from "@/server/auth";

export const metadata: Metadata = { title: "รายงานและสถิติ" };

export default async function Page() {
  await requirePage("reports");
  return (
    <PageEnter>
      <ReportView />
    </PageEnter>
  );
}
