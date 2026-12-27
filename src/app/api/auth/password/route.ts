import { checkCredentials, endAllSessions, requireUser, startSession } from "@/server/auth";
import { rawText, readBody, respond } from "@/server/http";
import { setPassword } from "@/server/users";

/** Changing your own password signs out every other device */
export function POST(request: Request) {
  return respond(async () => {
    const user = await requireUser();
    const body = await readBody(request);
    await checkCredentials(user.username, rawText(body.current, 200));
    await setPassword(user.id, rawText(body.password, 200));
    await endAllSessions(user.id);
    await startSession(user.id);
    return { ok: true };
  });
}
