import { requireUser } from "@/server/auth";
import { readBody, respond } from "@/server/http";
import { createStation } from "@/server/stations";

export function POST(request: Request) {
  return respond(async () => createStation(await requireUser("admin"), await readBody(request)));
}
