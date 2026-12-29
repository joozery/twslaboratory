import { redirect } from "next/navigation";
import { googleReady, googleSignInUrl } from "@/server/google";

export async function GET() {
  redirect(googleReady() ? await googleSignInUrl() : "/login?google=off");
}
