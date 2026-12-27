import type { Metadata } from "next";
import { PageEnter } from "@/components/motion/page-enter";
import { RegisterWorkspace } from "@/components/registration/register-workspace";
import { requirePage } from "@/server/auth";

export const metadata: Metadata = { title: "ลงทะเบียนผู้รับบริการ" };

export default async function Page() {
  await requirePage("register");
  return (
    <PageEnter>
      <RegisterWorkspace />
    </PageEnter>
  );
}
