import { requireUser } from "@/server/auth";
import { readBody, respond } from "@/server/http";
import { createUser } from "@/server/users";

export function POST(request: Request) {
  return respond(async () => {
    const me = await requireUser("admin");
    return createUser(me, await readBody(request));
  });
}
