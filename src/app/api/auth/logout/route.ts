import { endSession } from "@/server/auth";
import { readBody, respond } from "@/server/http";

export function POST(request: Request) {
  return respond(async () => {
    await readBody(request);
    await endSession();
    return { ok: true };
  });
}
