import type { Metadata } from "next";
import { PageEnter } from "@/components/motion/page-enter";
import { PatientsView } from "@/components/records/patients-view";
import { requirePage } from "@/server/auth";

export const metadata: Metadata = { title: "รายงานและดึงข้อมูล" };

export default async function Page() {
  await requirePage("patients");
  return (
    <PageEnter>
      <PatientsView />
    </PageEnter>
  );
}
