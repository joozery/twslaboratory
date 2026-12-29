import { requireUser } from "@/server/auth";
import { readBody, respond } from "@/server/http";
import { setStation } from "@/server/records";

export function PATCH(request: Request, { params }: RouteContext<"/api/records/[id]/stations">) {
  return respond(async () => setStation(await requireUser("patients"), (await params).id, await readBody(request)));
}
