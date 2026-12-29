import type { Metadata } from "next";
import { PageEnter } from "@/components/motion/page-enter";
import { PatientEdit } from "@/components/records/patient-edit";
import { requirePage } from "@/server/auth";

export const metadata: Metadata = { title: "แก้ไขข้อมูลผู้รับบริการ" };

export default async function Page({ params }: PageProps<"/patients/[id]">) {
  await requirePage("patients");
  const { id } = await params;
  return (
    <PageEnter>
      <PatientEdit key={id} id={id} />
    </PageEnter>
  );
}
