import { requireUser } from "@/server/auth";
import { readBody, respond } from "@/server/http";
import { createTest } from "@/server/tests";

export function POST(request: Request) {
  return respond(async () => createTest(await requireUser("register"), await readBody(request)));
}
