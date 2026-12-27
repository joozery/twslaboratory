import { requireUser } from "@/server/auth";
import { readBody, respond } from "@/server/http";
import { updateRecord } from "@/server/records";

export function PATCH(request: Request, { params }: RouteContext<"/api/records/[id]">) {
  return respond(async () => updateRecord(await requireUser("patients"), (await params).id, await readBody(request)));
}
