import { redirect } from "next/navigation";
import { finishGoogleSignIn } from "@/server/google";

/** Google sends the browser back here */
export async function GET(request: Request) {
  const problem = await finishGoogleSignIn(new URL(request.url).searchParams);
  redirect(problem ? `/login?google=${problem}` : "/");
}
