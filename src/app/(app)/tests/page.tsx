import type { Metadata } from "next";
import { PageEnter } from "@/components/motion/page-enter";
import { TestsView } from "@/components/reports/tests-view";
import { requirePage } from "@/server/auth";

export const metadata: Metadata = { title: "รายการตรวจ" };

export default async function Page() {
  await requirePage("reports");
  return (
    <PageEnter>
      <TestsView />
    </PageEnter>
  );
}
