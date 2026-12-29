import type { Metadata } from "next";
import { PageEnter } from "@/components/motion/page-enter";
import { UsersView } from "@/components/users/users-view";
import { requirePage } from "@/server/auth";
import { listUserEvents } from "@/server/user-events";

export const metadata: Metadata = { title: "จัดการผู้ใช้งาน" };

export default async function Page() {
  await requirePage("admin");
  return (
    <PageEnter>
      <UsersView events={await listUserEvents()} />
    </PageEnter>
  );
}
