import { requireUser } from "@/server/auth";
import { readBody, respond } from "@/server/http";
import { removeStation } from "@/server/stations";

export function DELETE(request: Request, { params }: RouteContext<"/api/stations/[id]">) {
  return respond(async () => {
    await requireUser("admin");
    // the body is empty; reading it refuses requests forged by other sites
    await readBody(request);
    return removeStation((await params).id);
  });
}
