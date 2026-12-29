import { requireUser } from "@/server/auth";
import { readBody, respond } from "@/server/http";
import { importRecords } from "@/server/records";

export function POST(request: Request) {
  return respond(async () => importRecords(await requireUser("register"), await readBody(request)));
}
