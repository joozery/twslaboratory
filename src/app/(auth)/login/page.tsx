import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginScreen } from "@/components/auth/login-screen";
import { getCurrentUser } from "@/server/auth";
import { needsSetup } from "@/server/users";

export const metadata: Metadata = { title: "เข้าสู่ระบบ" };

export default async function Page() {
  if (await getCurrentUser()) redirect("/");
  return <LoginScreen setup={await needsSetup()} />;
}
