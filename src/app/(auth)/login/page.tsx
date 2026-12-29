import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { LoginScreen } from "@/components/auth/login-screen";
import { bangkokNow } from "@/lib/format";
import { googleProblem } from "@/lib/google-problems";
import { parsePosting, POSTING_COOKIE, stationsOn } from "@/lib/stations";
import { getCurrentUser } from "@/server/auth";
import { googleReady } from "@/server/google";
import { listStations } from "@/server/stations";
import { needsSetup } from "@/server/users";

export const metadata: Metadata = { title: "เข้าสู่ระบบ" };

export default async function Page({ searchParams }: PageProps<"/login">) {
  if (await getCurrentUser()) redirect("/");
  const stations = stationsOn(await listStations(), bangkokNow().date);
  return (
    <LoginScreen
      stations={stations}
      setup={await needsSetup()}
      google={googleReady()}
      problem={googleProblem((await searchParams).google)}
      posting={parsePosting((await cookies()).get(POSTING_COOKIE)?.value, stations)}
    />
  );
}
