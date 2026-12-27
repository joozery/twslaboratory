import { checkCredentials, startSession } from "@/server/auth";
import { rawText, readBody, respond, text } from "@/server/http";

export function POST(request: Request) {
  return respond(async () => {
    const body = await readBody(request);
    const user = await checkCredentials(text(body.username, 30).toLowerCase(), rawText(body.password, 200));
    await startSession(user.id);
    return { ok: true };
  });
}
