import type { Metadata } from "next";
import { AccountView } from "@/components/auth/account-view";
import { PageEnter } from "@/components/motion/page-enter";
import { requirePage } from "@/server/auth";

export const metadata: Metadata = { title: "บัญชีของฉัน" };

export default async function Page() {
  await requirePage();
  return (
    <PageEnter>
      <AccountView />
    </PageEnter>
  );
}
