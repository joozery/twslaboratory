import type { Metadata } from "next";
import { PageEnter } from "@/components/motion/page-enter";
import { CompaniesView } from "@/components/reports/companies-view";
import { requirePage } from "@/server/auth";

export const metadata: Metadata = { title: "ข้อมูลบริษัท" };

export default async function Page() {
  await requirePage("reports");
  return (
    <PageEnter>
      <CompaniesView />
    </PageEnter>
  );
}
