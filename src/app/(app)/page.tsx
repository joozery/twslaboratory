import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageEnter } from "@/components/motion/page-enter";
import { Dashboard } from "@/components/reports/dashboard";
import { can } from "@/lib/users";
import { requirePage } from "@/server/auth";

export const metadata: Metadata = { title: "หน้าหลัก" };

export default async function Page() {
  const me = await requirePage("reports");
  // staff start at the registration desk; the overview is for people who may only see reports
  if (can(me.role, "register")) redirect("/register");
  return (
    <PageEnter>
      <Dashboard />
    </PageEnter>
  );
}
