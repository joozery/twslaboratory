import { startSession } from "@/server/auth";
import { readBody, respond } from "@/server/http";
import { createFirstAdmin } from "@/server/users";

/** Works once, while there is no account that can sign in */
export function POST(request: Request) {
  return respond(async () => {
    const user = await createFirstAdmin(await readBody(request));
    await startSession(user.id);
    return { ok: true };
  });
}
