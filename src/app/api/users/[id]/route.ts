import { requireUser } from "@/server/auth";
import { readBody, respond } from "@/server/http";
import { updateUser } from "@/server/users";

export function PATCH(request: Request, { params }: RouteContext<"/api/users/[id]">) {
  return respond(async () => {
    const me = await requireUser("admin");
    return updateUser(me, (await params).id, await readBody(request));
  });
}
