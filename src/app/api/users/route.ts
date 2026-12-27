import { requireUser } from "@/server/auth";
import { readBody, respond } from "@/server/http";
import { createUser } from "@/server/users";

export function POST(request: Request) {
  return respond(async () => {
    await requireUser("admin");
    return createUser(await readBody(request));
  });
}
