import type { Metadata } from "next";
import { PageEnter } from "@/components/motion/page-enter";
import { PatientsView } from "@/components/records/patients-view";
import { requirePage } from "@/server/auth";

export const metadata: Metadata = { title: "ข้อมูลผู้รับบริการ" };

/** /patients?company=... opens the list already filtered (used by the companies page) */
export default async function Page({ searchParams }: PageProps<"/patients">) {
  await requirePage("patients");
  const { company } = await searchParams;
  const initialCompany = typeof company === "string" ? company : undefined;
  return (
    <PageEnter>
      <PatientsView key={initialCompany} initialCompany={initialCompany} />
    </PageEnter>
  );
}
